import { prisma } from '../config/db'
import { socketService } from './socket.service'

class TaskService {
  private activeTimeouts = new Map<string, NodeJS.Timeout>()

  async createTask(title: string, priority: string, requirement: number, duration: number) {
    const task = await prisma.task.create({
      data: {
        title,
        priority,
        status: 'PENDING',
        resourceRequirement: requirement,
        duration
      }
    })

    socketService.emit('task_update', task)
    return task
  }

  async getTasks() {
    return prisma.task.findMany({
      orderBy: { createdAt: 'desc' }
    })
  }

  async getPendingTasks() {
    return prisma.task.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' }
    })
  }

  async assignAndRunTask(taskId: string, resourceId: string) {
    this.clearTaskTimeout(taskId)

    const task = await prisma.task.findUnique({ where: { id: taskId } })
    const resource = await prisma.resource.findUnique({ where: { id: resourceId } })

    if (!task) throw new Error('Task not found')
    if (!resource) throw new Error('Resource not found')
    if (resource.status !== 'AVAILABLE') throw new Error(`Resource ${resource.name} is not available (Status: ${resource.status})`)

    const remainingCapacity = resource.capacity - resource.utilization
    if (task.resourceRequirement > remainingCapacity) {
      throw new Error(`Insufficient capacity on ${resource.name}. Required: ${task.resourceRequirement}, Free: ${remainingCapacity}`)
    }

    // Update resource utilization
    const updatedResource = await prisma.resource.update({
      where: { id: resourceId },
      data: {
        utilization: { increment: task.resourceRequirement }
      }
    })

    // Update task to RUNNING status
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        status: 'RUNNING',
        resourceId: resourceId,
        assignedAt: new Date()
      }
    })

    // Broadcast state updates
    const allResources = await prisma.resource.findMany()
    socketService.emit('resource_update', allResources)
    socketService.emit('task_update', updatedTask)

    // Schedule completion simulation
    const timeoutId = setTimeout(async () => {
      try {
        await this.completeTask(taskId)
      } catch (err) {
        console.error(`Error completing task ${taskId}:`, err)
      }
    }, task.duration * 1000)

    this.activeTimeouts.set(taskId, timeoutId)

    return { task: updatedTask, resource: updatedResource }
  }

  async completeTask(taskId: string) {
    this.clearTaskTimeout(taskId)

    const task = await prisma.task.findUnique({ where: { id: taskId } })
    if (!task || task.status !== 'RUNNING' || !task.resourceId) return

    const resourceId = task.resourceId
    const requirement = task.resourceRequirement

    // Update task to COMPLETED
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date()
      }
    })

    // Deduct utilization from the node
    const resource = await prisma.resource.findUnique({ where: { id: resourceId } })
    if (resource) {
      const newUtilization = Math.max(0, resource.utilization - requirement)
      await prisma.resource.update({
        where: { id: resourceId },
        data: { utilization: newUtilization }
      })
    }

    // Broadcast updates
    const allResources = await prisma.resource.findMany()
    socketService.emit('resource_update', allResources)
    socketService.emit('task_update', updatedTask)
  }

  async failTask(taskId: string) {
    this.clearTaskTimeout(taskId)

    const task = await prisma.task.findUnique({ where: { id: taskId } })
    if (!task || task.status !== 'RUNNING' || !task.resourceId) return

    const resourceId = task.resourceId
    const requirement = task.resourceRequirement

    // Update task to FAILED
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        status: 'FAILED',
        completedAt: new Date()
      }
    })

    // Deduct utilization from the node
    const resource = await prisma.resource.findUnique({ where: { id: resourceId } })
    if (resource) {
      const newUtilization = Math.max(0, resource.utilization - requirement)
      await prisma.resource.update({
        where: { id: resourceId },
        data: { utilization: newUtilization }
      })
    }

    // Broadcast updates
    const allResources = await prisma.resource.findMany()
    socketService.emit('resource_update', allResources)
    socketService.emit('task_update', updatedTask)
  }

  private clearTaskTimeout(taskId: string) {
    const timeoutId = this.activeTimeouts.get(taskId)
    if (timeoutId) {
      clearTimeout(timeoutId)
      this.activeTimeouts.delete(taskId)
    }
  }

  async startupCleanup() {
    const runningTasks = await prisma.task.findMany({
      where: { status: 'RUNNING' }
    })

    if (runningTasks.length === 0) return

    console.log(`Cleaning up ${runningTasks.length} orphaned RUNNING tasks on startup.`)
    for (const t of runningTasks) {
      await prisma.task.update({
        where: { id: t.id },
        data: { status: 'FAILED', completedAt: new Date() }
      })
    }

    // Reset resources utilization to 0 since tasks are failed
    await prisma.resource.updateMany({
      data: { utilization: 0.0 }
    })
  }
}

export const taskService = new TaskService()

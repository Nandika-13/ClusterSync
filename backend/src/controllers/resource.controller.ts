import { Request, Response } from 'express'
import { prisma } from '../config/db'
import { socketService } from '../services/socket.service'
import { taskService } from '../services/task.service'

export const getResources = async (req: Request, res: Response) => {
  try {
    const resources = await prisma.resource.findMany({
      include: {
        tasks: {
          where: {
            status: 'RUNNING'
          }
        }
      }
    })
    res.json(resources)
  } catch (error: any) {
    res.status(500).json({ error: error.message })
  }
}

export const toggleResourceStatus = async (req: Request, res: Response) => {
  const { id } = req.params
  const { status } = req.body // AVAILABLE, MAINTENANCE, OFFLINE

  try {
    const resource = await prisma.resource.findUnique({ where: { id } })
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' })
    }

    // If resource is placed under maintenance/offline, fail any active running tasks on it
    if (status === 'MAINTENANCE' || status === 'OFFLINE' || status === 'BUSY') {
      const runningTasks = await prisma.task.findMany({
        where: { resourceId: id, status: 'RUNNING' }
      })

      for (const t of runningTasks) {
        await taskService.failTask(t.id)
      }
    }

    const updated = await prisma.resource.update({
      where: { id },
      data: {
        status,
        utilization: (status === 'MAINTENANCE' || status === 'OFFLINE') ? 0.0 : resource.utilization
      }
    })

    const all = await prisma.resource.findMany()
    socketService.emit('resource_update', all)

    res.json(updated)
  } catch (error: any) {
    res.status(500).json({ error: error.message })
  }
}

import { prisma } from '../config/db'
import { taskService } from './task.service'
import { socketService } from './socket.service'

class OptimizerService {
  async runOptimization(algorithm: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING') {
    const startTime = Date.now()
    
    // Broadcast started event
    socketService.emit('optimization_event', {
      status: 'started',
      log: `Starting optimization run using ${algorithm}...`
    })

    // Fetch available resources and pending tasks
    const resources = await prisma.resource.findMany({
      where: { status: 'AVAILABLE' }
    })

    const pendingTasks = await prisma.task.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' } // Process oldest tasks first
    })

    if (resources.length === 0) {
      socketService.emit('optimization_event', {
        status: 'completed',
        log: 'Optimization aborted: No AVAILABLE resource nodes found.'
      })
      return { success: false, reason: 'No resources available' }
    }

    if (pendingTasks.length === 0) {
      socketService.emit('optimization_event', {
        status: 'completed',
        log: 'Optimization completed: No PENDING tasks to allocate.'
      })
      return { success: true, allocated: 0 }
    }

    // Calculate initial average utilization percentage
    const allResourcesBefore = await prisma.resource.findMany()
    const avgUtilBefore = allResourcesBefore.reduce((acc, r) => acc + (r.utilization / r.capacity), 0) / allResourcesBefore.length * 100

    let allocatedCount = 0
    const allocations: { taskId: string; resourceId: string }[] = []

    // Map to track local capacity simulation during the allocation loop
    const resourceMap = new Map(resources.map(r => [r.id, { ...r }]))

    if (algorithm === 'ROUND_ROBIN') {
      let resourceIndex = 0
      for (const task of pendingTasks) {
        let checkedCount = 0
        let assigned = false

        while (checkedCount < resources.length) {
          const res = resources[resourceIndex]
          const localRes = resourceMap.get(res.id)!
          const remainingCap = localRes.capacity - localRes.utilization

          if (task.resourceRequirement <= remainingCap) {
            localRes.utilization += task.resourceRequirement
            allocations.push({ taskId: task.id, resourceId: res.id })
            
            socketService.emit('optimization_event', {
              status: 'progress',
              log: `[Round Robin] Mapping task "${task.title}" (${task.resourceRequirement} units) to resource "${res.name}"`
            })

            allocatedCount++
            assigned = true
            
            // Advance pointer for next round robin task
            resourceIndex = (resourceIndex + 1) % resources.length
            break
          }

          // Advance pointer to next resource
          resourceIndex = (resourceIndex + 1) % resources.length
          checkedCount++
        }

        if (!assigned) {
          socketService.emit('optimization_event', {
            status: 'progress',
            log: `[Round Robin] Task "${task.title}" could not be mapped (no nodes with sufficient capacity).`
          })
        }
      }
    } else if (algorithm === 'GREEDY_BIN_PACKING') {
      // Best Fit Decreasing (BFD)
      // Sort tasks by requirement size descending
      const sortedTasks = [...pendingTasks].sort((a, b) => b.resourceRequirement - a.resourceRequirement)

      for (const task of sortedTasks) {
        let bestResource = null
        let bestRemainingCapAfter = Infinity

        // Find the node with the smallest remaining capacity that can still fit the task
        for (const res of resources) {
          const localRes = resourceMap.get(res.id)!
          const remainingCap = localRes.capacity - localRes.utilization

          if (task.resourceRequirement <= remainingCap) {
            const leftover = remainingCap - task.resourceRequirement
            if (leftover < bestRemainingCapAfter) {
              bestRemainingCapAfter = leftover
              bestResource = localRes
            }
          }
        }

        if (bestResource) {
          bestResource.utilization += task.resourceRequirement
          allocations.push({ taskId: task.id, resourceId: bestResource.id })

          socketService.emit('optimization_event', {
            status: 'progress',
            log: `[Greedy Packing] Mapping task "${task.title}" (${task.resourceRequirement} units) to best-fit resource "${bestResource.name}"`
          })

          allocatedCount++
        } else {
          socketService.emit('optimization_event', {
            status: 'progress',
            log: `[Greedy Packing] Task "${task.title}" (${task.resourceRequirement} units) could not be mapped (too large for available nodes).`
          })
        }
      }
    }

    // Commit allocations to database sequentially
    for (const alloc of allocations) {
      try {
        await taskService.assignAndRunTask(alloc.taskId, alloc.resourceId)
      } catch (err) {
        console.error(`Allocation write error for task ${alloc.taskId} -> ${alloc.resourceId}:`, err)
      }
    }

    const allResourcesAfter = await prisma.resource.findMany()
    const avgUtilAfter = allResourcesAfter.reduce((acc, r) => acc + (r.utilization / r.capacity), 0) / allResourcesAfter.length * 100
    const durationMs = Date.now() - startTime

    // Log the run
    const run = await prisma.optimizationRun.create({
      data: {
        algorithmUsed: algorithm,
        tasksAllocatedCount: allocatedCount,
        avgUtilizationBefore: avgUtilBefore,
        avgUtilizationAfter: avgUtilAfter,
        runTimeMs: durationMs
      }
    })

    socketService.emit('optimization_event', {
      status: 'completed',
      log: `Optimization completed! Allocated ${allocatedCount}/${pendingTasks.length} tasks in ${durationMs}ms. Avg utilization increased from ${avgUtilBefore.toFixed(1)}% to ${avgUtilAfter.toFixed(1)}%.`,
      data: run
    })

    return {
      success: true,
      allocatedCount,
      run
    }
  }
}

export const optimizerService = new OptimizerService()

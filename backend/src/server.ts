import http from 'http'
import app from './app'
import { socketService } from './services/socket.service'
import { taskService } from './services/task.service'
import { optimizerService } from './services/optimizer.service'
import { simulationService } from './services/simulation.service'
import { prisma } from './config/db'

const server = http.createServer(app)
const io = socketService.init(server)

// WebSocket Event Subscriptions
io.on('connection', (socket) => {
  // Trigger optimizer via socket command
  socket.on('trigger_optimization', async (payload: { algorithm: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING' }) => {
    try {
      await optimizerService.runOptimization(payload.algorithm)
    } catch (err: any) {
      socket.emit('optimization_event', {
        status: 'completed',
        log: `Optimization failed: ${err.message}`
      })
    }
  })

  // Manually map task to resource via socket command
  socket.on('manual_assign', async (payload: { taskId: string; resourceId: string }) => {
    try {
      await taskService.assignAndRunTask(payload.taskId, payload.resourceId)
    } catch (err: any) {
      socket.emit('system_alert', {
        type: 'ERROR',
        message: `Manual assignment failed: ${err.message}`
      })
    }
  })

  // Change resource node online/offline status via socket command
  socket.on('toggle_resource', async (payload: { resourceId: string; status: string }) => {
    try {
      const { resourceId, status } = payload
      const resource = await prisma.resource.findUnique({ where: { id: resourceId } })
      if (!resource) return

      if (status === 'MAINTENANCE' || status === 'OFFLINE') {
        const runningTasks = await prisma.task.findMany({
          where: { resourceId, status: 'RUNNING' }
        })
        for (const t of runningTasks) {
          await taskService.failTask(t.id)
        }
      }

      await prisma.resource.update({
        where: { id: resourceId },
        data: {
          status,
          utilization: (status === 'MAINTENANCE' || status === 'OFFLINE') ? 0.0 : resource.utilization
        }
      })

      const all = await prisma.resource.findMany()
      socketService.emit('resource_update', all)
    } catch (err: any) {
      console.error('Error toggling resource state:', err)
    }
  })

  // Toggle live simulation loop via socket command
  socket.on('toggle_simulation', async (payload: { enabled: boolean; taskSpawnRateSeconds: number; autoOptimize?: boolean; algorithm?: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING' }) => {
    try {
      const { enabled, taskSpawnRateSeconds, autoOptimize, algorithm } = payload
      
      if (taskSpawnRateSeconds !== undefined) {
        simulationService.setSpawnRate(Number(taskSpawnRateSeconds))
      }

      if (autoOptimize !== undefined && algorithm !== undefined) {
        simulationService.setAutoOptimize(!!autoOptimize, algorithm)
      }

      if (enabled) {
        await simulationService.start()
      } else {
        simulationService.stop()
      }

      // Broadcast current status to all clients
      socketService.emit('simulation_status_update', {
        active: simulationService.isSimulationActive(),
        autoOptimize: simulationService.isAutoOptimizeActive(),
        algorithm: simulationService.getAlgorithm(),
        taskSpawnRateSeconds: simulationService.getSpawnRate()
      })
    } catch (err: any) {
      console.error('Error toggling simulation via WebSocket:', err)
    }
  })
})

const PORT = process.env.PORT || 4000

async function bootstrap() {
  // Clean up any stale state before accepting connections
  await taskService.startupCleanup()

  server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`)
  })
}

bootstrap().catch((err) => {
  console.error('Bootstrap failed to start HTTP server:', err)
})

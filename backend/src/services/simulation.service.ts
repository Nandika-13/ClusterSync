import { prisma } from '../config/db'
import { socketService } from './socket.service'
import { taskService } from './task.service'
import { optimizerService } from './optimizer.service'

class SimulationService {
  private tickInterval: NodeJS.Timeout | null = null
  private simulationActive = false
  private autoOptimizeActive = false
  private currentAlgorithm: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING' = 'GREEDY_BIN_PACKING'
  private taskSpawnIntervalSeconds = 3.0 // Spawn task every 3s by default (every 2 ticks)
  private ticksElapsed = 0

  // Maps to hold custom background base noises for resource node simulation
  private resourceNoises = new Map<string, number>()

  async start() {
    if (this.simulationActive) return
    this.simulationActive = true
    this.ticksElapsed = 0

    // Set initial baseline noises for each node
    const resources = await prisma.resource.findMany()
    for (const r of resources) {
      if (!this.resourceNoises.has(r.id)) {
        // Default noise baseline of 2-8% of the node's capacity
        const baseNoise = r.capacity * (0.02 + Math.random() * 0.06)
        this.resourceNoises.set(r.id, baseNoise)
      }
    }

    console.log('Starting Live Simulation Engine (1.5s ticks)...')
    this.tickInterval = setInterval(async () => {
      try {
        await this.tick()
      } catch (err) {
        console.error('Error in simulation tick loop:', err)
      }
    }, 1500)
  }

  stop() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval)
      this.tickInterval = null
    }
    this.simulationActive = false
    console.log('Live Simulation Engine stopped.')
  }

  isSimulationActive() {
    return this.simulationActive
  }

  setAutoOptimize(active: boolean, algorithm: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING') {
    this.autoOptimizeActive = active
    this.currentAlgorithm = algorithm
  }

  isAutoOptimizeActive() {
    return this.autoOptimizeActive
  }

  getAlgorithm() {
    return this.currentAlgorithm
  }

  setSpawnRate(seconds: number) {
    this.taskSpawnIntervalSeconds = seconds
  }

  getSpawnRate() {
    return this.taskSpawnIntervalSeconds
  }

  private async tick() {
    this.ticksElapsed++

    // 1. Resource Fluctuations: introduce +/- 1-3% noise to available resource loads
    const resources = await prisma.resource.findMany()
    for (const r of resources) {
      if (r.status === 'MAINTENANCE' || r.status === 'OFFLINE') {
        this.resourceNoises.set(r.id, 0)
        await prisma.resource.update({
          where: { id: r.id },
          data: { utilization: 0 }
        })
        continue
      }

      // Read current base noise or initialize, then fluctuate
      let noise = this.resourceNoises.get(r.id) || (r.capacity * 0.05)
      const maxDelta = r.capacity * 0.02 // fluctuation step size
      const delta = (Math.random() * 2 - 1) * maxDelta
      
      // Constraint: clamp noise between 2% and 15% of resource max capacity
      noise = Math.max(r.capacity * 0.02, Math.min(r.capacity * 0.15, noise + delta))
      this.resourceNoises.set(r.id, noise)

      // Calculate task resource workload
      const runningTasks = await prisma.task.findMany({
        where: { resourceId: r.id, status: 'RUNNING' }
      })
      const activeTaskLoad = runningTasks.reduce((sum, t) => sum + t.resourceRequirement, 0)

      // Total utilization = active workload + micro-fluctuation noise
      const totalUtil = Math.min(r.capacity, activeTaskLoad + noise)
      
      await prisma.resource.update({
        where: { id: r.id },
        data: { utilization: Number(totalUtil.toFixed(2)) }
      })
    }

    // 2. Auto-Task Generator: Spawn a random task according to user configure rates
    const ticksPerSpawn = Math.max(1, Math.round(this.taskSpawnIntervalSeconds / 1.5))
    if (this.ticksElapsed % ticksPerSpawn === 0) {
      await this.generateRandomTask()
    }

    // 3. Active Evaluation: trigger optimization algorithm on all pending tasks if autopilot is active
    if (this.autoOptimizeActive) {
      const pendingCount = await prisma.task.count({ where: { status: 'PENDING' } })
      if (pendingCount > 0) {
        await optimizerService.runOptimization(this.currentAlgorithm)
      }
    }

    // 4. Broadcast updates to client
    const updatedResources = await prisma.resource.findMany()
    socketService.emit('resource_update', updatedResources)

    const pendingTasks = await prisma.task.count({ where: { status: 'PENDING' } })
    const runningTasks = await prisma.task.count({ where: { status: 'RUNNING' } })
    const completedTasks = await prisma.task.count({ where: { status: 'COMPLETED' } })
    const failedTasksCount = await prisma.task.count({ where: { status: 'FAILED' } })

    // Compute average system utilization percentage
    const avgUtil = updatedResources.length > 0 
      ? updatedResources.reduce((acc, r) => acc + (r.utilization / r.capacity), 0) / updatedResources.length * 100
      : 0

    socketService.emit('metrics_tick', {
      timestamp: new Date().toISOString(),
      globalCpuAvg: Number(avgUtil.toFixed(1)),
      pendingTasks,
      runningTasks,
      completedTasks,
      failedTasksCount
    })
  }

  private async generateRandomTask() {
    const titles = [
      'Image Rendering Pipeline',
      'Database Index Rebuild',
      'Telemetry Data Processing',
      'ML Inference Batch',
      'Log Archive Compression',
      'API Webhook Dispatcher',
      'Cryptographic Key Rotation',
      'Security Audit Scan',
      'Docker Image Build',
      'Backup Mirror Synchronization'
    ]
    const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
    
    const title = `${titles[Math.floor(Math.random() * titles.length)]} #${Math.floor(100 + Math.random() * 900)}`
    const priority = priorities[Math.floor(Math.random() * priorities.length)]
    
    // Resource requirements between 10 and 55 capacity units
    const requirement = Math.floor(10 + Math.random() * 45)
    
    // Duration between 5 and 20 seconds
    const duration = Math.floor(5 + Math.random() * 15)

    await taskService.createTask(title, priority, requirement, duration)
  }
}

export const simulationService = new SimulationService()

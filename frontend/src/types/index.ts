export interface Resource {
  id: string
  name: string
  type: 'CPU_NODE' | 'MEMORY_NODE' | 'GPU_NODE'
  status: 'AVAILABLE' | 'BUSY' | 'MAINTENANCE' | 'OFFLINE'
  capacity: number
  utilization: number
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  title: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  status: 'PENDING' | 'ASSIGNED' | 'RUNNING' | 'COMPLETED' | 'FAILED'
  resourceRequirement: number
  duration: number
  resourceId: string | null
  assignedAt: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface OptimizationRun {
  id: string
  algorithmUsed: string
  tasksAllocatedCount: number
  avgUtilizationBefore: number
  avgUtilizationAfter: number
  runTimeMs: number
  createdAt: string
}

export interface SimulationStatus {
  active: boolean
  autoOptimize: boolean
  algorithm: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING'
  taskSpawnRateSeconds: number
}

export interface MetricsTick {
  timestamp: string
  globalCpuAvg: number
  pendingTasks: number
  runningTasks: number
  completedTasks: number
  failedTasksCount: number
}

export interface SocketLog {
  timestamp: string
  direction: 'INCOMING' | 'OUTGOING'
  event: string
  details: string
}

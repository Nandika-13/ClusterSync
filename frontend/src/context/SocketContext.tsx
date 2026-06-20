import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { io } from 'socket.io-client'
import type { Socket } from 'socket.io-client'
import type { Resource, Task, OptimizationRun, SimulationStatus, MetricsTick, SocketLog } from '../types'

interface SocketContextType {
  socket: Socket | null
  isConnected: boolean
  activeClients: number
  resources: Resource[]
  tasks: Task[]
  metrics: MetricsTick | null
  simulationStatus: SimulationStatus
  logs: SocketLog[]
  optimizationRuns: OptimizationRun[]
  toggleSimulation: (enabled: boolean, taskSpawnRateSeconds: number, autoOptimize: boolean, algorithm: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING') => void
  triggerManualOptimization: (algorithm: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING') => void
  manualAssign: (taskId: string, resourceId: string) => void
  toggleResource: (resourceId: string, status: 'AVAILABLE' | 'MAINTENANCE') => void
  createManualTask: (title: string, priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL', requirement: number, duration: number) => Promise<void>
  clearLogs: () => void
}

const SocketContext = createContext<SocketContextType | undefined>(undefined)

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [activeClients, setActiveClients] = useState(1)
  const [resources, setResources] = useState<Resource[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [metrics, setMetrics] = useState<MetricsTick | null>(null)
  const [simulationStatus, setSimulationStatus] = useState<SimulationStatus>({
    active: false,
    autoOptimize: false,
    algorithm: 'GREEDY_BIN_PACKING',
    taskSpawnRateSeconds: 3
  })
  const [logs, setLogs] = useState<SocketLog[]>([])
  const [optimizationRuns, setOptimizationRuns] = useState<OptimizationRun[]>([])

  // Helper to add frame logs
  const addLog = (direction: 'INCOMING' | 'OUTGOING', event: string, details: string) => {
    setLogs((prev) => [
      {
        timestamp: new Date().toLocaleTimeString(),
        direction,
        event,
        details
      },
      ...prev.slice(0, 99) // Keep last 100 logs
    ])
  }

  // Fetch initial REST state
  const fetchInitialData = async () => {
    try {
      const [resResources, resTasks, resRuns, resSim] = await Promise.all([
        fetch(`${BACKEND_URL}/api/resources`).then((r) => r.json()),
        fetch(`${BACKEND_URL}/api/tasks`).then((r) => r.json()),
        fetch(`${BACKEND_URL}/api/tasks/logs`).then((r) => r.json()),
        fetch(`${BACKEND_URL}/api/simulation/status`).then((r) => r.json())
      ])

      setResources(resResources)
      setTasks(resTasks)
      setOptimizationRuns(resRuns)
      setSimulationStatus(resSim)

      // Synthesize initial metrics
      const activeCount = resResources.length
      const avgUtil = activeCount > 0 
        ? resResources.reduce((acc: number, r: Resource) => acc + (r.utilization / r.capacity), 0) / activeCount * 100
        : 0

      setMetrics({
        timestamp: new Date().toISOString(),
        globalCpuAvg: Number(avgUtil.toFixed(1)),
        pendingTasks: resTasks.filter((t: Task) => t.status === 'PENDING').length,
        runningTasks: resTasks.filter((t: Task) => t.status === 'RUNNING').length,
        completedTasks: resTasks.filter((t: Task) => t.status === 'COMPLETED').length,
        failedTasksCount: resTasks.filter((t: Task) => t.status === 'FAILED').length
      })
    } catch (err) {
      console.error('Error fetching initial database state:', err)
    }
  }

  useEffect(() => {
    fetchInitialData()

    const socketInstance = io(BACKEND_URL, {
      reconnectionDelayMax: 10000,
      transports: ['websocket']
    })

    socketInstance.on('connect', () => {
      setIsConnected(true)
      addLog('INCOMING', 'connect', `Connected to backend socket: ${socketInstance.id}`)
    })

    socketInstance.on('disconnect', () => {
      setIsConnected(false)
      addLog('INCOMING', 'disconnect', 'Disconnected from server')
    })

    socketInstance.on('connection_status', (data: { status: string; activeClients: number }) => {
      setActiveClients(data.activeClients)
      addLog('INCOMING', 'connection_status', JSON.stringify(data))
    })

    socketInstance.on('metrics_tick', (data: MetricsTick) => {
      setMetrics(data)
      // Throttle metrics logging slightly to avoid spamming the terminal drawer
      if (Math.random() < 0.25) {
        addLog('INCOMING', 'metrics_tick', `Util: ${data.globalCpuAvg}%, Pending: ${data.pendingTasks}, Running: ${data.runningTasks}`)
      }
    })

    socketInstance.on('resource_update', (data: Resource[]) => {
      setResources(data)
      addLog('INCOMING', 'resource_update', `Received ${data.length} resource status frames`)
    })

    socketInstance.on('task_update', (data: Task) => {
      setTasks((prev) => {
        const index = prev.findIndex((t) => t.id === data.id)
        if (index === -1) {
          return [data, ...prev]
        }
        const updated = [...prev]
        updated[index] = data
        return updated
      })
      addLog('INCOMING', 'task_update', `Task "${data.title}" updated state -> ${data.status}`)
    })

    socketInstance.on('optimization_event', (data: { status: string; log: string; data?: any }) => {
      addLog('INCOMING', 'optimization_event', `[${data.status.toUpperCase()}] ${data.log}`)
      
      // If completed, append the run log
      if (data.status === 'completed' && data.data) {
        setOptimizationRuns((prev) => [data.data, ...prev])
      }
    })

    socketInstance.on('simulation_status_update', (data: SimulationStatus) => {
      setSimulationStatus(data)
      addLog('INCOMING', 'simulation_status_update', JSON.stringify(data))
    })

    socketInstance.on('system_alert', (data: { type: string; message: string }) => {
      addLog('INCOMING', 'system_alert', `[${data.type}] ${data.message}`)
    })

    setSocket(socketInstance)

    return () => {
      socketInstance.disconnect()
    }
  }, [])

  // Outgoing Triggers
  const toggleSimulation = (enabled: boolean, taskSpawnRateSeconds: number, autoOptimize: boolean, algorithm: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING') => {
    if (!socket) return
    const payload = { enabled, taskSpawnRateSeconds, autoOptimize, algorithm }
    socket.emit('toggle_simulation', payload)
    addLog('OUTGOING', 'toggle_simulation', JSON.stringify(payload))
  }

  const triggerManualOptimization = (algorithm: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING') => {
    if (!socket) return
    socket.emit('trigger_optimization', { algorithm })
    addLog('OUTGOING', 'trigger_optimization', `Algorithm: ${algorithm}`)
  }

  const manualAssign = (taskId: string, resourceId: string) => {
    if (!socket) return
    socket.emit('manual_assign', { taskId, resourceId })
    addLog('OUTGOING', 'manual_assign', `Task: ${taskId} -> Resource: ${resourceId}`)
  }

  const toggleResource = (resourceId: string, status: 'AVAILABLE' | 'MAINTENANCE') => {
    if (!socket) return
    socket.emit('toggle_resource', { resourceId, status })
    addLog('OUTGOING', 'toggle_resource', `Resource: ${resourceId} status -> ${status}`)
  }

  const createManualTask = async (title: string, priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL', requirement: number, duration: number) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, priority, resourceRequirement: requirement, duration })
      })
      if (!response.ok) throw new Error('Failed to create manual task')
      const created = await response.json()
      addLog('OUTGOING', 'create_task (REST)', `Created: "${created.title}"`)
    } catch (err) {
      console.error(err)
    }
  }

  const clearLogs = () => {
    setLogs([])
  }

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        activeClients,
        resources,
        tasks,
        metrics,
        simulationStatus,
        logs,
        optimizationRuns,
        toggleSimulation,
        triggerManualOptimization,
        manualAssign,
        toggleResource,
        createManualTask,
        clearLogs
      }}
    >
      {children}
    </SocketContext.Provider>
  )
}

export const useSocketContext = () => {
  const context = useContext(SocketContext)
  if (context === undefined) {
    throw new Error('useSocketContext must be used within a SocketProvider')
  }
  return context
}

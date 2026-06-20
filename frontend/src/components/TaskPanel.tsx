import { useState, useEffect } from 'react'
import { useSocketContext } from '../context/SocketContext'
import { Play, ClipboardList, PlusCircle, AlertCircle } from 'lucide-react'
import type { Task } from '../types'

// Component to handle countdown timer for running tasks
function RunningTaskRow({ task, resourceName }: { task: Task; resourceName: string }) {
  const [timeLeft, setTimeLeft] = useState(0)

  useEffect(() => {
    if (!task.assignedAt) return

    const calculateTimeLeft = () => {
      const assignedTime = new Date(task.assignedAt!).getTime()
      const elapsedSeconds = Math.floor((Date.now() - assignedTime) / 1000)
      const remaining = Math.max(0, task.duration - elapsedSeconds)
      setTimeLeft(remaining)
    }

    calculateTimeLeft()
    const timer = setInterval(calculateTimeLeft, 1000)

    return () => clearInterval(timer)
  }, [task.assignedAt, task.duration])

  const percentage = Math.min(100, Math.round(((task.duration - timeLeft) / task.duration) * 100))

  return (
    <tr className="border-b border-white/5 hover:bg-white/1 bg-slate-900/10">
      <td className="px-4 py-3 text-xs font-bold text-white max-w-[150px] truncate">{task.title}</td>
      <td className="px-4 py-3 text-2xs font-semibold">
        <span className={`px-2 py-0.5 rounded text-4xs font-extrabold tracking-wider ${
          task.priority === 'CRITICAL' ? 'bg-rose-500/20 text-rose-300' :
          task.priority === 'HIGH' ? 'bg-orange-500/20 text-orange-300' :
          task.priority === 'MEDIUM' ? 'bg-cyan-500/20 text-cyan-300' :
          'bg-slate-500/20 text-slate-300'
        }`}>
          {task.priority}
        </span>
      </td>
      <td className="px-4 py-3 text-2xs text-slate-300 font-semibold">{resourceName}</td>
      <td className="px-4 py-3 text-2xs text-cyan-400 font-bold">{task.resourceRequirement} units</td>
      <td className="px-4 py-3 text-2xs font-semibold">
        <div className="flex items-center gap-3">
          <div className="w-16 bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div className="bg-cyan-500 h-1.5 transition-all duration-1000" style={{ width: `${percentage}%` }}></div>
          </div>
          <span className="text-white font-mono text-xs">{timeLeft}s</span>
        </div>
      </td>
    </tr>
  )
}

export default function TaskPanel() {
  const { tasks, resources, createManualTask, manualAssign } = useSocketContext()
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Form State
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM')
  const [requirement, setRequirement] = useState(25)
  const [duration, setDuration] = useState(10)
  const [errorMsg, setErrorMsg] = useState('')

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setErrorMsg('Task Title is required.')
      return
    }
    setErrorMsg('')
    await createManualTask(title, priority, requirement, duration)
    setTitle('')
    setShowCreateModal(false)
  }

  // Segment tasks
  const runningTasks = tasks.filter((t) => t.status === 'RUNNING')
  const pendingTasks = tasks.filter((t) => t.status === 'PENDING')

  const getResourceName = (resId: string | null) => {
    if (!resId) return 'Unassigned'
    return resources.find((r) => r.id === resId)?.name || 'Unknown Node'
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* 1. Running Tasks Panel */}
      <div className="p-6 rounded-2xl glass-panel border border-white/5 flex flex-col justify-between h-[420px]">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-2 text-cyan-400">
            <Play className="w-4 h-4" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider">Active Running Tasks</h2>
          </div>
          <span className="text-xs text-slate-400 font-bold bg-slate-900 px-2.5 py-1 rounded-lg">
            {runningTasks.length} Active
          </span>
        </div>

        <div className="flex-1 overflow-y-auto mt-4 pr-1">
          {runningTasks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2">
              <AlertCircle className="w-8 h-8 opacity-40 text-slate-400" />
              <p className="text-xs font-semibold text-slate-400">No tasks currently running in cluster</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="text-slate-500 text-3xs font-extrabold uppercase tracking-wider border-b border-white/5">
                  <th className="px-4 py-2">Task</th>
                  <th className="px-4 py-2">Priority</th>
                  <th className="px-4 py-2">Resource</th>
                  <th className="px-4 py-2">Req</th>
                  <th className="px-4 py-2">Timer</th>
                </tr>
              </thead>
              <tbody>
                {runningTasks.map((t) => (
                  <RunningTaskRow 
                    key={t.id} 
                    task={t} 
                    resourceName={getResourceName(t.resourceId)} 
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 2. Pending Tasks Panel */}
      <div className="p-6 rounded-2xl glass-panel border border-white/5 flex flex-col justify-between h-[420px]">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-2 text-purple-400">
            <ClipboardList className="w-4 h-4" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider">Pending Task Queue</h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowCreateModal(!showCreateModal)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/35 text-cyan-400 text-2xs font-bold transition-all duration-300"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Inject Task
            </button>
            <span className="text-xs text-slate-400 font-bold bg-slate-900 px-2.5 py-1 rounded-lg">
              {pendingTasks.length} Queued
            </span>
          </div>
        </div>

        {/* Inline Create Modal Card overlay */}
        {showCreateModal ? (
          <form onSubmit={handleCreate} className="mt-4 p-4 rounded-xl bg-slate-900/60 border border-white/10 flex flex-col gap-3">
            <h3 className="text-2xs font-extrabold text-white uppercase tracking-wider">Configure Manual Compute Task</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2 flex flex-col gap-1">
                <label className="text-3xs text-slate-400 uppercase font-bold">Task Name</label>
                <input 
                  type="text" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Analytics Batch Script" 
                  className="px-3 py-1.5 rounded bg-slate-950 border border-white/10 text-white focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-3xs text-slate-400 uppercase font-bold">Priority</label>
                <select 
                  value={priority} 
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded bg-slate-950 border border-white/10 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-3xs text-slate-400 uppercase font-bold">Load Required</label>
                <input 
                  type="number" 
                  min="5" 
                  max="150"
                  value={requirement} 
                  onChange={(e) => setRequirement(Number(e.target.value))}
                  className="px-3 py-1.5 rounded bg-slate-950 border border-white/10 text-white focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-3xs text-slate-400 uppercase font-bold">Duration (Seconds)</label>
                <input 
                  type="number" 
                  min="3" 
                  max="60"
                  value={duration} 
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="px-3 py-1.5 rounded bg-slate-950 border border-white/10 text-white focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div className="flex items-end gap-2">
                <button 
                  type="submit" 
                  className="w-full py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition duration-300 text-xs cursor-pointer"
                >
                  Create
                </button>
              </div>
            </div>
            {errorMsg && <p className="text-rose-400 text-3xs font-semibold">{errorMsg}</p>}
          </form>
        ) : null}

        <div className="flex-1 overflow-y-auto mt-4 pr-1">
          {pendingTasks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2">
              <ClipboardList className="w-8 h-8 opacity-40 text-slate-400" />
              <p className="text-xs font-semibold text-slate-400">Queue is empty</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="text-slate-500 text-3xs font-extrabold uppercase tracking-wider border-b border-white/5">
                  <th className="px-4 py-2">Task</th>
                  <th className="px-4 py-2">Priority</th>
                  <th className="px-4 py-2">Req Load</th>
                  <th className="px-4 py-2">Duration</th>
                  <th className="px-4 py-2 text-right">Manual Assign</th>
                </tr>
              </thead>
              <tbody>
                {pendingTasks.map((t) => (
                  <tr key={t.id} className="border-b border-white/5 hover:bg-white/1">
                    <td className="px-4 py-3 text-xs font-bold text-white max-w-[150px] truncate">{t.title}</td>
                    <td className="px-4 py-3 text-2xs font-semibold">
                      <span className={`px-2 py-0.5 rounded text-4xs font-extrabold tracking-wider ${
                        t.priority === 'CRITICAL' ? 'bg-rose-500/20 text-rose-300' :
                        t.priority === 'HIGH' ? 'bg-orange-500/20 text-orange-300' :
                        t.priority === 'MEDIUM' ? 'bg-cyan-500/20 text-cyan-300' :
                        'bg-slate-500/20 text-slate-300'
                      }`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-2xs text-cyan-400 font-bold">{t.resourceRequirement} units</td>
                    <td className="px-4 py-3 text-2xs text-slate-400 font-semibold">{t.duration}s</td>
                    <td className="px-4 py-3 text-right">
                      {/* Manual Assignment Options */}
                      <select
                        onChange={(e) => {
                          const resId = e.target.value
                          if (resId) {
                            manualAssign(t.id, resId)
                          }
                          e.target.value = ''
                        }}
                        className="bg-slate-900 hover:bg-slate-950 border border-white/10 text-slate-300 px-2 py-1 rounded text-3xs font-semibold focus:outline-none focus:border-cyan-500"
                        defaultValue=""
                      >
                        <option value="" disabled>Select Node</option>
                        {resources
                          .filter((r) => r.status === 'AVAILABLE')
                          .map((r) => {
                            const freeCap = Math.max(0, r.capacity - r.utilization)
                            const fits = t.resourceRequirement <= freeCap
                            return (
                              <option 
                                key={r.id} 
                                value={r.id} 
                                disabled={!fits}
                              >
                                {r.name} ({fits ? `Free: ${freeCap.toFixed(0)}` : 'Full'})
                              </option>
                            )
                          })}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

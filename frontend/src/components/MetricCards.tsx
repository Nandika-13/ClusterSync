import { useSocketContext } from '../context/SocketContext'
import { Activity, Clock, CheckCircle2, AlertTriangle, Layers } from 'lucide-react'

export default function MetricCards() {
  const { metrics } = useSocketContext()

  const items = [
    {
      title: 'Cluster Average Load',
      value: metrics ? `${metrics.globalCpuAvg}%` : '0%',
      icon: Activity,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/5',
      border: 'glow-border-cyan'
    },
    {
      title: 'Pending Queue',
      value: metrics ? metrics.pendingTasks : 0,
      icon: Clock,
      color: 'text-amber-400',
      bg: 'bg-amber-500/5',
      border: 'glow-border-purple'
    },
    {
      title: 'Active Running',
      value: metrics ? metrics.runningTasks : 0,
      icon: Layers,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/5',
      border: 'glow-border-purple'
    },
    {
      title: 'Tasks Succeeded',
      value: metrics ? metrics.completedTasks : 0,
      icon: CheckCircle2,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/5',
      border: 'glow-border-emerald'
    },
    {
      title: 'Failed/Terminated',
      value: metrics ? metrics.failedTasksCount : 0,
      icon: AlertTriangle,
      color: 'text-rose-400',
      bg: 'bg-rose-500/5',
      border: 'glow-border-rose'
    }
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {items.map((item, idx) => (
        <div 
          key={idx} 
          className={`p-5 rounded-2xl glass-panel ${item.border} flex flex-col justify-between transition-all duration-300 hover:scale-[1.02]`}
        >
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">{item.title}</span>
            <div className={`p-2 rounded-lg ${item.bg} ${item.color} border border-white/5`}>
              <item.icon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-white tracking-tight leading-none">
              {item.value}
            </h3>
          </div>
        </div>
      ))}
    </div>
  )
}

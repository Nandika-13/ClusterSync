import { useEffect, useState } from 'react'
import { useSocketContext } from '../context/SocketContext'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { TrendingUp, Award } from 'lucide-react'

interface HistoryPoint {
  time: string
  load: number
}

export default function MetricCharts() {
  const { metrics, optimizationRuns } = useSocketContext()
  const [loadHistory, setLoadHistory] = useState<HistoryPoint[]>([])

  useEffect(() => {
    if (!metrics) return

    setLoadHistory((prev) => {
      const timeString = new Date(metrics.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      const newPoint = { time: timeString, load: metrics.globalCpuAvg }
      
      const updated = [...prev, newPoint]
      if (updated.length > 15) {
        return updated.slice(updated.length - 15)
      }
      return updated
    })
  }, [metrics])

  // Process optimization run logs for display
  const runData = [...optimizationRuns]
    .slice(0, 8)
    .reverse()
    .map((r, index) => ({
      name: `Run #${index + 1}`,
      algo: r.algorithmUsed === 'GREEDY_BIN_PACKING' ? 'Greedy' : 'RR',
      speed: r.runTimeMs,
      allocated: r.tasksAllocatedCount
    }))

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Chart 1: Cluster load trend (2/3 width) */}
      <div className="p-6 rounded-2xl glass-panel border border-white/5 md:col-span-2 flex flex-col justify-between h-[280px]">
        <div className="flex items-center gap-2 text-cyan-400 border-b border-white/5 pb-3">
          <TrendingUp className="w-4 h-4" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider">Cluster Average Load Trend</h3>
        </div>

        <div className="flex-1 min-h-0 mt-4 text-xs font-mono">
          {loadHistory.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500 italic">
              Waiting for metrics feed tick to start charting...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={loadHistory} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="loadGlow" cx="0%" cy="0%" r="100%">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#475569" fontSize={8} tickLine={false} />
                <YAxis domain={[0, 100]} stroke="#475569" fontSize={8} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.08)', borderRadius: '8px' }}
                  labelStyle={{ color: '#94a3b8', fontSize: '10px' }}
                  itemStyle={{ color: '#06b6d4', fontSize: '11px', fontWeight: 'bold' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="load" 
                  stroke="#06b6d4" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#loadGlow)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Chart 2: Scheduling Speed runs (1/3 width) */}
      <div className="p-6 rounded-2xl glass-panel border border-white/5 flex flex-col justify-between h-[280px]">
        <div className="flex items-center gap-2 text-purple-400 border-b border-white/5 pb-3">
          <Award className="w-4 h-4" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider">Optimizer Speed (ms)</h3>
        </div>

        <div className="flex-1 min-h-0 mt-4 text-xs font-mono">
          {runData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500 italic text-center px-4">
              No optimization logs. Click "Force Schedule" or toggle Autopilot to generate data.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={runData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#475569" fontSize={8} tickLine={false} />
                <YAxis stroke="#475569" fontSize={8} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.08)', borderRadius: '8px' }}
                  labelStyle={{ color: '#94a3b8', fontSize: '10px' }}
                  itemStyle={{ color: '#a855f7', fontSize: '11px', fontWeight: 'bold' }}
                />
                <Bar dataKey="speed" fill="#a855f7" radius={[4, 4, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}

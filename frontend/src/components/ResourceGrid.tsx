import { useSocketContext } from '../context/SocketContext'
import { Server, ToggleLeft, ToggleRight, Database, Cpu, Zap } from 'lucide-react'

export default function ResourceGrid() {
  const { resources, toggleResource } = useSocketContext()

  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'CPU_NODE': return Cpu
      case 'GPU_NODE': return Zap
      case 'MEMORY_NODE': return Database
      default: return Server
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'AVAILABLE': return 'bg-emerald-500 text-emerald-300'
      case 'BUSY': return 'bg-amber-500 text-amber-300'
      case 'MAINTENANCE': return 'bg-orange-500 text-orange-300'
      case 'OFFLINE': return 'bg-slate-600 text-slate-400'
      default: return 'bg-slate-500 text-slate-300'
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white tracking-wide">Compute Resources</h2>
        <span className="text-xs text-slate-400 font-semibold">{resources.length} Nodes Configured</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {resources.map((res) => {
          const NodeIcon = getNodeIcon(res.type)
          const loadPercent = Math.min(100, Math.round((res.utilization / res.capacity) * 100))
          
          // Determine utilization ring color
          let ringColor = 'stroke-cyan-400'
          let glowColor = 'shadow-cyan-900/10'
          if (res.status === 'MAINTENANCE' || res.status === 'OFFLINE') {
            ringColor = 'stroke-slate-700'
          } else if (loadPercent >= 80) {
            ringColor = 'stroke-rose-500'
            glowColor = 'shadow-rose-900/30'
          } else if (loadPercent >= 50) {
            ringColor = 'stroke-orange-500'
            glowColor = 'shadow-orange-950/20'
          }

          const radius = 34
          const circumference = 2 * Math.PI * radius
          const strokeDashoffset = circumference - (loadPercent / 100) * circumference

          const isOnline = res.status !== 'MAINTENANCE' && res.status !== 'OFFLINE'

          return (
            <div 
              key={res.id} 
              className={`p-6 rounded-2xl glass-panel border border-white/5 flex flex-col justify-between relative transition-all duration-300 hover:border-white/15 ${glowColor} hover:shadow-lg`}
            >
              {/* Card Top */}
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl border border-white/5 bg-slate-900/50 text-slate-400`}>
                    <NodeIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm tracking-wide">{res.name}</h3>
                    <p className="text-2xs text-slate-500 font-semibold">{res.type.replace('_', ' ')}</p>
                  </div>
                </div>

                <span className={`px-2.5 py-0.5 rounded-full text-3xs font-extrabold tracking-wider uppercase ${getStatusColor(res.status)} bg-opacity-10 border border-current`}>
                  {res.status}
                </span>
              </div>

              {/* Card Middle: Utilization Ring Indicator */}
              <div className="flex items-center gap-6 my-2">
                <div className="relative flex items-center justify-center">
                  <svg className="w-20 h-20 transform -rotate-90">
                    <circle 
                      cx="40" 
                      cy="40" 
                      r={radius} 
                      className="stroke-slate-800/40 fill-none" 
                      strokeWidth="6" 
                    />
                    <circle 
                      cx="40" 
                      cy="40" 
                      r={radius} 
                      className={`fill-none transition-all duration-500 ease-out ${ringColor}`} 
                      strokeWidth="6" 
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-sm font-extrabold text-white leading-none">
                      {isOnline ? `${loadPercent}%` : '0%'}
                    </span>
                    <span className="text-4xs text-slate-500 font-bold uppercase tracking-widest mt-0.5">Load</span>
                  </div>
                </div>

                <div className="flex-1 flex flex-col gap-1.5 justify-center">
                  <div className="flex justify-between text-2xs font-semibold">
                    <span className="text-slate-400">Total Capacity</span>
                    <span className="text-slate-200">{res.capacity} units</span>
                  </div>
                  <div className="flex justify-between text-2xs font-semibold">
                    <span className="text-slate-400">Used Load</span>
                    <span className="text-slate-200">{isOnline ? res.utilization : 0} units</span>
                  </div>
                  <div className="flex justify-between text-2xs font-semibold">
                    <span className="text-slate-400">Free Space</span>
                    <span className="text-cyan-400 font-bold">
                      {isOnline ? Math.max(0, Number((res.capacity - res.utilization).toFixed(1))) : 0} units
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer: Interactive Maintenance Toggle */}
              <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between gap-4">
                <span className="text-2xs text-slate-400 font-medium">Node Availability</span>
                <button
                  onClick={() => {
                    const nextStatus = res.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE'
                    toggleResource(res.id, nextStatus)
                  }}
                  className={`flex items-center gap-1.5 text-2xs font-bold transition-colors ${
                    isOnline 
                      ? 'text-cyan-400 hover:text-cyan-300' 
                      : 'text-slate-500 hover:text-slate-400'
                  }`}
                >
                  {isOnline ? (
                    <>
                      <span>ONLINE</span>
                      <ToggleRight className="w-6 h-6 text-cyan-400" />
                    </>
                  ) : (
                    <>
                      <span>MAINTENANCE</span>
                      <ToggleLeft className="w-6 h-6 text-slate-600" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

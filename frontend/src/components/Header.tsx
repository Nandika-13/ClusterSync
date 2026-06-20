import { useSocketContext } from '../context/SocketContext'
import { Cpu, Users } from 'lucide-react'

export default function Header() {
  const { isConnected, activeClients } = useSocketContext()

  return (
    <header className="border-b border-white/5 bg-[#0b0c14]/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-cyan-500/10 rounded-xl border border-cyan-500/30 text-cyan-400">
            <Cpu className={`w-6 h-6 ${isConnected ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
              CLUSTERSYNC
            </h1>
            <p className="text-xs text-slate-500 font-medium">Real-Time Scheduling & Load Balance Cluster</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-white/5 text-xs text-slate-400 font-semibold">
            <Users className="w-3.5 h-3.5 text-slate-500" />
            <span>{activeClients} Active Client{activeClients !== 1 ? 's' : ''}</span>
          </div>

          <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all duration-300 ${
            isConnected 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-md shadow-emerald-950/20' 
              : 'bg-rose-500/10 border-rose-500/30 text-rose-400 animate-pulse'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-ping' : 'bg-rose-400'}`}></span>
            {isConnected ? 'LIVE CONNECTED' : 'OFFLINE'}
          </div>
        </div>
      </div>
    </header>
  )
}

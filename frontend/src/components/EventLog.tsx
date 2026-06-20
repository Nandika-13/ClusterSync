import { useState } from 'react'
import { useSocketContext } from '../context/SocketContext'
import { Terminal, ChevronUp, ChevronDown, Trash2, ArrowUpRight, ArrowDownLeft } from 'lucide-react'

export default function EventLog() {
  const { logs, clearLogs } = useSocketContext()
  const [isOpen, setIsOpen] = useState(false)
  const [filter, setFilter] = useState<'ALL' | 'INCOMING' | 'OUTGOING'>('ALL')

  const filteredLogs = logs.filter((l) => {
    if (filter === 'ALL') return true
    return l.direction === filter
  })

  return (
    <div className={`fixed bottom-0 left-0 right-0 z-50 transition-all duration-300 ${
      isOpen ? 'h-64' : 'h-11'
    } bg-[#0b0c15] border-t border-white/10 shadow-2xl flex flex-col font-mono`}>
      {/* Header bar */}
      <div 
        onClick={() => setIsOpen(!isOpen)} 
        className="px-6 py-2 bg-slate-950 border-b border-white/5 flex items-center justify-between cursor-pointer select-none"
      >
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold">
          <Terminal className="w-4 h-4 animate-pulse" />
          <span>REAL-TIME SOCKET INSPECTOR</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-white/10 text-slate-400 text-4xs font-semibold">
            {logs.length} Frames
          </span>
        </div>

        <div className="flex items-center gap-3">
          {isOpen ? (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </div>

      {/* Main console content */}
      {isOpen && (
        <div className="flex-1 flex flex-col min-h-0 bg-slate-950/70 backdrop-blur-md">
          {/* Subheader bar for actions */}
          <div className="px-6 py-1.5 bg-slate-950/90 border-b border-white/5 flex justify-between items-center text-3xs font-semibold text-slate-400">
            <div className="flex gap-2">
              <button 
                onClick={(e) => { e.stopPropagation(); setFilter('ALL'); }}
                className={`px-2 py-0.5 rounded transition ${filter === 'ALL' ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/35' : 'hover:text-slate-200'}`}
              >
                ALL
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); setFilter('INCOMING'); }}
                className={`px-2 py-0.5 rounded transition flex items-center gap-0.5 ${filter === 'INCOMING' ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/35' : 'hover:text-slate-200'}`}
              >
                <ArrowDownLeft className="w-2.5 h-2.5" />
                RX
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); setFilter('OUTGOING'); }}
                className={`px-2 py-0.5 rounded transition flex items-center gap-0.5 ${filter === 'OUTGOING' ? 'bg-purple-500/20 text-purple-300 font-bold border border-purple-500/35' : 'hover:text-slate-200'}`}
              >
                <ArrowUpRight className="w-2.5 h-2.5" />
                TX
              </button>
            </div>

            <button 
              onClick={(e) => { e.stopPropagation(); clearLogs(); }}
              className="flex items-center gap-1 text-slate-500 hover:text-rose-400 transition"
            >
              <Trash2 className="w-3 h-3" />
              Clear Console
            </button>
          </div>

          {/* Logs feed scrolling display */}
          <div className="flex-1 overflow-y-auto px-6 py-3 flex flex-col gap-1.5 text-2xs leading-normal">
            {filteredLogs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-600 italic">
                No WebSocket frame events logged yet.
              </div>
            ) : (
              filteredLogs.map((log, idx) => (
                <div key={idx} className="flex items-start gap-3 border-b border-white/2 pb-1 last:border-0">
                  <span className="text-slate-600 font-medium select-none">{log.timestamp}</span>
                  <span className={`flex items-center gap-0.5 select-none font-bold uppercase ${
                    log.direction === 'INCOMING' ? 'text-emerald-500' : 'text-purple-400'
                  }`}>
                    {log.direction === 'INCOMING' ? (
                      <>
                        <ArrowDownLeft className="w-3 h-3" />
                        [RX]
                      </>
                    ) : (
                      <>
                        <ArrowUpRight className="w-3 h-3" />
                        [TX]
                      </>
                    )}
                  </span>
                  <span className="text-slate-200 font-bold select-none">{log.event}</span>
                  <span className="text-slate-400 font-medium break-all flex-1 whitespace-pre-wrap">
                    {log.details}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

import { useSocketContext } from '../context/SocketContext'
import { Play, Pause, Compass, Wand2 } from 'lucide-react'

export default function ControlCenter() {
  const { 
    simulationStatus, 
    toggleSimulation, 
    triggerManualOptimization 
  } = useSocketContext()

  const handleSimToggle = () => {
    toggleSimulation(
      !simulationStatus.active,
      simulationStatus.taskSpawnRateSeconds,
      simulationStatus.autoOptimize,
      simulationStatus.algorithm
    )
  }

  const handleAutopilotToggle = () => {
    toggleSimulation(
      simulationStatus.active,
      simulationStatus.taskSpawnRateSeconds,
      !simulationStatus.autoOptimize,
      simulationStatus.algorithm
    )
  }

  const handleAlgorithmChange = (algo: 'ROUND_ROBIN' | 'GREEDY_BIN_PACKING') => {
    toggleSimulation(
      simulationStatus.active,
      simulationStatus.taskSpawnRateSeconds,
      simulationStatus.autoOptimize,
      algo
    )
  }

  const handleSpawnRateChange = (rate: number) => {
    toggleSimulation(
      simulationStatus.active,
      rate,
      simulationStatus.autoOptimize,
      simulationStatus.algorithm
    )
  }

  return (
    <div className="p-6 rounded-2xl glass-panel border border-white/5 flex flex-col gap-6">
      <div className="border-b border-white/5 pb-4">
        <h2 className="text-lg font-bold text-white tracking-wide">Simulation & Schedule Control</h2>
        <p className="text-xs text-slate-500 font-semibold mt-1">Configure cluster workload engine parameters</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Toggle 1: Simulation Mode */}
        <div className="flex flex-col justify-between p-4 rounded-xl bg-slate-900/40 border border-white/5">
          <div>
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">Simulation Loop</h3>
            <p className="text-3xs text-slate-500 font-semibold mt-1">Injects random workloads and fluctuations</p>
          </div>
          <button
            onClick={handleSimToggle}
            className={`w-full mt-4 py-2 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-300 ${
              simulationStatus.active
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500/30'
                : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/30'
            }`}
          >
            {simulationStatus.active ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Stop Simulation
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Start Simulation
              </>
            )}
          </button>
        </div>

        {/* Toggle 2: Autopilot (Auto matching) */}
        <div className="flex flex-col justify-between p-4 rounded-xl bg-slate-900/40 border border-white/5">
          <div>
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">Autopilot Scheduler</h3>
            <p className="text-3xs text-slate-500 font-semibold mt-1">Automatically resolves queue using algorithm</p>
          </div>
          <button
            onClick={handleAutopilotToggle}
            className={`w-full mt-4 py-2 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-300 ${
              simulationStatus.autoOptimize
                ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30 hover:bg-purple-500/30'
                : 'bg-slate-700/25 text-slate-400 border border-white/10 hover:bg-slate-700/40'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            {simulationStatus.autoOptimize ? 'Autopilot: ON' : 'Autopilot: OFF'}
          </button>
        </div>

        {/* Setting 3: Algorithm Config */}
        <div className="flex flex-col justify-between p-4 rounded-xl bg-slate-900/40 border border-white/5">
          <div>
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">Allocation Heuristic</h3>
            <p className="text-3xs text-slate-500 font-semibold mt-1">Select algorithm for queue distribution</p>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs">
            <select
              value={simulationStatus.algorithm}
              onChange={(e) => handleAlgorithmChange(e.target.value as any)}
              className="w-full py-1.5 px-2.5 rounded bg-slate-950 border border-white/10 text-slate-200 font-semibold focus:outline-none focus:border-cyan-500"
            >
              <option value="GREEDY_BIN_PACKING">Greedy Best-Fit</option>
              <option value="ROUND_ROBIN">Round Robin</option>
            </select>
          </div>
        </div>

        {/* Setting 4: Workload Generator Spawn Rate */}
        <div className="flex flex-col justify-between p-4 rounded-xl bg-slate-900/40 border border-white/5">
          <div>
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">Task Spawn Speed</h3>
            <p className="text-3xs text-slate-500 font-semibold mt-1">Adjust auto-spawner generator rate</p>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs">
            <select
              value={simulationStatus.taskSpawnRateSeconds}
              onChange={(e) => handleSpawnRateChange(Number(e.target.value))}
              className="w-full py-1.5 px-2.5 rounded bg-slate-950 border border-white/10 text-slate-200 font-semibold focus:outline-none focus:border-cyan-500"
            >
              <option value="1.5">Fast (1.5s)</option>
              <option value="3">Normal (3s)</option>
              <option value="6">Slow (6s)</option>
              <option value="12">Relaxed (12s)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Manual Trigger Overlay panel */}
      <div className="pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-cyan-400" />
          <span className="text-2xs font-semibold text-slate-400">
            Current Active Engine: <strong className="text-white">{simulationStatus.algorithm.replace('_', ' ')}</strong>
          </span>
        </div>
        <button
          onClick={() => triggerManualOptimization(simulationStatus.algorithm)}
          disabled={simulationStatus.autoOptimize}
          className={`py-2 px-5 rounded-lg text-xs font-bold transition-all duration-300 shadow-md ${
            simulationStatus.autoOptimize
              ? 'bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed'
              : 'bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow-cyan-950/40 hover:scale-[1.02]'
          }`}
        >
          Force Schedule Queue Now
        </button>
      </div>
    </div>
  )
}

import { SocketProvider } from './context/SocketContext'
import Header from './components/Header'
import MetricCards from './components/MetricCards'
import ControlCenter from './components/ControlCenter'
import ResourceGrid from './components/ResourceGrid'
import MetricCharts from './components/MetricCharts'
import TaskPanel from './components/TaskPanel'
import EventLog from './components/EventLog'

function DashboardContent() {
  return (
    <div className="min-h-screen bg-[#07080d] text-slate-100 flex flex-col font-sans pb-20">
      <Header />
      <main className="flex-grow max-w-7xl w-full mx-auto px-6 py-8 flex flex-col gap-8">
        <MetricCards />
        <ControlCenter />
        <ResourceGrid />
        <MetricCharts />
        <TaskPanel />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <SocketProvider>
      <DashboardContent />
      <EventLog />
    </SocketProvider>
  )
}

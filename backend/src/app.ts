import express from 'express'
import cors from 'cors'
import resourceRoutes from './routes/resource.routes'
import taskRoutes from './routes/task.routes'
import simulationRoutes from './routes/simulation.routes'

const app = express()

app.use(cors({
  origin: process.env.FRONTEND_URL || '*'
}))
app.use(express.json())

// API Endpoints
app.use('/api/resources', resourceRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/simulation', simulationRoutes)

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Real-Time Resource Optimizer API' })
})

export default app

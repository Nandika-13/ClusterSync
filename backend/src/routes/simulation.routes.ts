import { Router } from 'express'
import { getSimulationStatus, toggleSimulation } from '../controllers/simulation.controller'

const router = Router()

router.get('/status', getSimulationStatus)
router.post('/toggle', toggleSimulation)

export default router

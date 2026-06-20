import { Router } from 'express'
import { getTasks, createTask, manualAssignTask, triggerOptimization, getOptimizationLogs } from '../controllers/task.controller'

const router = Router()

router.get('/', getTasks)
router.post('/', createTask)
router.post('/assign', manualAssignTask)
router.post('/optimize', triggerOptimization)
router.get('/logs', getOptimizationLogs)

export default router

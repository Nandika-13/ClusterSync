import { Router } from 'express'
import { getResources, toggleResourceStatus } from '../controllers/resource.controller'

const router = Router()

router.get('/', getResources)
router.patch('/:id/status', toggleResourceStatus)

export default router

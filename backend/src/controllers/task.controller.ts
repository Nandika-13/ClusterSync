import { Request, Response } from 'express'
import { prisma } from '../config/db'
import { taskService } from '../services/task.service'
import { optimizerService } from '../services/optimizer.service'

export const getTasks = async (req: Request, res: Response) => {
  try {
    const tasks = await prisma.task.findMany({
      orderBy: { createdAt: 'desc' }
    })
    res.json(tasks)
  } catch (error: any) {
    res.status(500).json({ error: error.message })
  }
}

export const createTask = async (req: Request, res: Response) => {
  const { title, priority, resourceRequirement, duration } = req.body
  try {
    const task = await taskService.createTask(
      title,
      priority,
      Number(resourceRequirement),
      Number(duration)
    )
    res.status(201).json(task)
  } catch (error: any) {
    res.status(500).json({ error: error.message })
  }
}

export const manualAssignTask = async (req: Request, res: Response) => {
  const { taskId, resourceId } = req.body
  try {
    const result = await taskService.assignAndRunTask(taskId, resourceId)
    res.json(result)
  } catch (error: any) {
    res.status(400).json({ error: error.message })
  }
}

export const triggerOptimization = async (req: Request, res: Response) => {
  const { algorithm } = req.body // ROUND_ROBIN or GREEDY_BIN_PACKING
  try {
    if (algorithm !== 'ROUND_ROBIN' && algorithm !== 'GREEDY_BIN_PACKING') {
      return res.status(400).json({ error: 'Invalid algorithm. Choose ROUND_ROBIN or GREEDY_BIN_PACKING.' })
    }
    const result = await optimizerService.runOptimization(algorithm)
    res.json(result)
  } catch (error: any) {
    res.status(500).json({ error: error.message })
  }
}

export const getOptimizationLogs = async (req: Request, res: Response) => {
  try {
    const logs = await prisma.optimizationRun.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50 // Limit to last 50 runs
    })
    res.json(logs)
  } catch (error: any) {
    res.status(500).json({ error: error.message })
  }
}

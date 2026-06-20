import { Request, Response } from 'express'
import { simulationService } from '../services/simulation.service'

export const getSimulationStatus = async (req: Request, res: Response) => {
  res.json({
    active: simulationService.isSimulationActive(),
    autoOptimize: simulationService.isAutoOptimizeActive(),
    algorithm: simulationService.getAlgorithm(),
    taskSpawnRateSeconds: simulationService.getSpawnRate()
  })
}

export const toggleSimulation = async (req: Request, res: Response) => {
  const { enabled, taskSpawnRateSeconds, autoOptimize, algorithm } = req.body

  try {
    if (taskSpawnRateSeconds !== undefined) {
      simulationService.setSpawnRate(Number(taskSpawnRateSeconds))
    }

    if (autoOptimize !== undefined && algorithm !== undefined) {
      simulationService.setAutoOptimize(!!autoOptimize, algorithm)
    }

    if (enabled) {
      await simulationService.start()
    } else {
      simulationService.stop()
    }

    res.json({
      active: simulationService.isSimulationActive(),
      autoOptimize: simulationService.isAutoOptimizeActive(),
      algorithm: simulationService.getAlgorithm(),
      taskSpawnRateSeconds: simulationService.getSpawnRate()
    })
  } catch (error: any) {
    res.status(500).json({ error: error.message })
  }
}

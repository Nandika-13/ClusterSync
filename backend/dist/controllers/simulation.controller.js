"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toggleSimulation = exports.getSimulationStatus = void 0;
const simulation_service_1 = require("../services/simulation.service");
const getSimulationStatus = async (req, res) => {
    res.json({
        active: simulation_service_1.simulationService.isSimulationActive(),
        autoOptimize: simulation_service_1.simulationService.isAutoOptimizeActive(),
        algorithm: simulation_service_1.simulationService.getAlgorithm(),
        taskSpawnRateSeconds: simulation_service_1.simulationService.getSpawnRate()
    });
};
exports.getSimulationStatus = getSimulationStatus;
const toggleSimulation = async (req, res) => {
    const { enabled, taskSpawnRateSeconds, autoOptimize, algorithm } = req.body;
    try {
        if (taskSpawnRateSeconds !== undefined) {
            simulation_service_1.simulationService.setSpawnRate(Number(taskSpawnRateSeconds));
        }
        if (autoOptimize !== undefined && algorithm !== undefined) {
            simulation_service_1.simulationService.setAutoOptimize(!!autoOptimize, algorithm);
        }
        if (enabled) {
            await simulation_service_1.simulationService.start();
        }
        else {
            simulation_service_1.simulationService.stop();
        }
        res.json({
            active: simulation_service_1.simulationService.isSimulationActive(),
            autoOptimize: simulation_service_1.simulationService.isAutoOptimizeActive(),
            algorithm: simulation_service_1.simulationService.getAlgorithm(),
            taskSpawnRateSeconds: simulation_service_1.simulationService.getSpawnRate()
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.toggleSimulation = toggleSimulation;

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOptimizationLogs = exports.triggerOptimization = exports.manualAssignTask = exports.createTask = exports.getTasks = void 0;
const db_1 = require("../config/db");
const task_service_1 = require("../services/task.service");
const optimizer_service_1 = require("../services/optimizer.service");
const getTasks = async (req, res) => {
    try {
        const tasks = await db_1.prisma.task.findMany({
            orderBy: { createdAt: 'desc' }
        });
        res.json(tasks);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getTasks = getTasks;
const createTask = async (req, res) => {
    const { title, priority, resourceRequirement, duration } = req.body;
    try {
        const task = await task_service_1.taskService.createTask(title, priority, Number(resourceRequirement), Number(duration));
        res.status(201).json(task);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.createTask = createTask;
const manualAssignTask = async (req, res) => {
    const { taskId, resourceId } = req.body;
    try {
        const result = await task_service_1.taskService.assignAndRunTask(taskId, resourceId);
        res.json(result);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
};
exports.manualAssignTask = manualAssignTask;
const triggerOptimization = async (req, res) => {
    const { algorithm } = req.body; // ROUND_ROBIN or GREEDY_BIN_PACKING
    try {
        if (algorithm !== 'ROUND_ROBIN' && algorithm !== 'GREEDY_BIN_PACKING') {
            return res.status(400).json({ error: 'Invalid algorithm. Choose ROUND_ROBIN or GREEDY_BIN_PACKING.' });
        }
        const result = await optimizer_service_1.optimizerService.runOptimization(algorithm);
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.triggerOptimization = triggerOptimization;
const getOptimizationLogs = async (req, res) => {
    try {
        const logs = await db_1.prisma.optimizationRun.findMany({
            orderBy: { createdAt: 'desc' },
            take: 50 // Limit to last 50 runs
        });
        res.json(logs);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getOptimizationLogs = getOptimizationLogs;

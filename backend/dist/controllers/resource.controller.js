"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toggleResourceStatus = exports.getResources = void 0;
const db_1 = require("../config/db");
const socket_service_1 = require("../services/socket.service");
const task_service_1 = require("../services/task.service");
const getResources = async (req, res) => {
    try {
        const resources = await db_1.prisma.resource.findMany({
            include: {
                tasks: {
                    where: {
                        status: 'RUNNING'
                    }
                }
            }
        });
        res.json(resources);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getResources = getResources;
const toggleResourceStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body; // AVAILABLE, MAINTENANCE, OFFLINE
    try {
        const resource = await db_1.prisma.resource.findUnique({ where: { id } });
        if (!resource) {
            return res.status(404).json({ error: 'Resource not found' });
        }
        // If resource is placed under maintenance/offline, fail any active running tasks on it
        if (status === 'MAINTENANCE' || status === 'OFFLINE' || status === 'BUSY') {
            const runningTasks = await db_1.prisma.task.findMany({
                where: { resourceId: id, status: 'RUNNING' }
            });
            for (const t of runningTasks) {
                await task_service_1.taskService.failTask(t.id);
            }
        }
        const updated = await db_1.prisma.resource.update({
            where: { id },
            data: {
                status,
                utilization: (status === 'MAINTENANCE' || status === 'OFFLINE') ? 0.0 : resource.utilization
            }
        });
        const all = await db_1.prisma.resource.findMany();
        socket_service_1.socketService.emit('resource_update', all);
        res.json(updated);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.toggleResourceStatus = toggleResourceStatus;

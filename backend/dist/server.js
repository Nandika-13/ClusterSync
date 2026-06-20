"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const socket_service_1 = require("./services/socket.service");
const task_service_1 = require("./services/task.service");
const optimizer_service_1 = require("./services/optimizer.service");
const simulation_service_1 = require("./services/simulation.service");
const db_1 = require("./config/db");
const server = http_1.default.createServer(app_1.default);
const io = socket_service_1.socketService.init(server);
// WebSocket Event Subscriptions
io.on('connection', (socket) => {
    // Trigger optimizer via socket command
    socket.on('trigger_optimization', async (payload) => {
        try {
            await optimizer_service_1.optimizerService.runOptimization(payload.algorithm);
        }
        catch (err) {
            socket.emit('optimization_event', {
                status: 'completed',
                log: `Optimization failed: ${err.message}`
            });
        }
    });
    // Manually map task to resource via socket command
    socket.on('manual_assign', async (payload) => {
        try {
            await task_service_1.taskService.assignAndRunTask(payload.taskId, payload.resourceId);
        }
        catch (err) {
            socket.emit('system_alert', {
                type: 'ERROR',
                message: `Manual assignment failed: ${err.message}`
            });
        }
    });
    // Change resource node online/offline status via socket command
    socket.on('toggle_resource', async (payload) => {
        try {
            const { resourceId, status } = payload;
            const resource = await db_1.prisma.resource.findUnique({ where: { id: resourceId } });
            if (!resource)
                return;
            if (status === 'MAINTENANCE' || status === 'OFFLINE') {
                const runningTasks = await db_1.prisma.task.findMany({
                    where: { resourceId, status: 'RUNNING' }
                });
                for (const t of runningTasks) {
                    await task_service_1.taskService.failTask(t.id);
                }
            }
            await db_1.prisma.resource.update({
                where: { id: resourceId },
                data: {
                    status,
                    utilization: (status === 'MAINTENANCE' || status === 'OFFLINE') ? 0.0 : resource.utilization
                }
            });
            const all = await db_1.prisma.resource.findMany();
            socket_service_1.socketService.emit('resource_update', all);
        }
        catch (err) {
            console.error('Error toggling resource state:', err);
        }
    });
    // Toggle live simulation loop via socket command
    socket.on('toggle_simulation', async (payload) => {
        try {
            const { enabled, taskSpawnRateSeconds, autoOptimize, algorithm } = payload;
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
            // Broadcast current status to all clients
            socket_service_1.socketService.emit('simulation_status_update', {
                active: simulation_service_1.simulationService.isSimulationActive(),
                autoOptimize: simulation_service_1.simulationService.isAutoOptimizeActive(),
                algorithm: simulation_service_1.simulationService.getAlgorithm(),
                taskSpawnRateSeconds: simulation_service_1.simulationService.getSpawnRate()
            });
        }
        catch (err) {
            console.error('Error toggling simulation via WebSocket:', err);
        }
    });
});
const PORT = process.env.PORT || 4000;
async function bootstrap() {
    // Clean up any stale state before accepting connections
    await task_service_1.taskService.startupCleanup();
    server.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}
bootstrap().catch((err) => {
    console.error('Bootstrap failed to start HTTP server:', err);
});

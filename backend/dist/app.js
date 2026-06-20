"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const resource_routes_1 = __importDefault(require("./routes/resource.routes"));
const task_routes_1 = __importDefault(require("./routes/task.routes"));
const simulation_routes_1 = __importDefault(require("./routes/simulation.routes"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// API Endpoints
app.use('/api/resources', resource_routes_1.default);
app.use('/api/tasks', task_routes_1.default);
app.use('/api/simulation', simulation_routes_1.default);
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Real-Time Resource Optimizer API' });
});
exports.default = app;

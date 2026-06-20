"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const simulation_controller_1 = require("../controllers/simulation.controller");
const router = (0, express_1.Router)();
router.get('/status', simulation_controller_1.getSimulationStatus);
router.post('/toggle', simulation_controller_1.toggleSimulation);
exports.default = router;

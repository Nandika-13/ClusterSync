"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const resource_controller_1 = require("../controllers/resource.controller");
const router = (0, express_1.Router)();
router.get('/', resource_controller_1.getResources);
router.patch('/:id/status', resource_controller_1.toggleResourceStatus);
exports.default = router;

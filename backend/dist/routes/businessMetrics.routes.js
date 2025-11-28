"use strict";
/**
 * Business Metrics Routes
 * Маршруты для получения бизнес-метрик
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const BusinessMetricsController_1 = require("../controllers/BusinessMetricsController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Получить все бизнес-метрики
router.get('/', auth_1.authenticate, BusinessMetricsController_1.BusinessMetricsController.getAll);
exports.default = router;
//# sourceMappingURL=businessMetrics.routes.js.map
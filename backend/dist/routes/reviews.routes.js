"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const ReviewController_1 = require("../controllers/ReviewController");
const router = (0, express_1.Router)();
// Все маршруты требуют аутентификации
router.get('/', auth_1.authenticate, ReviewController_1.ReviewController.getAll);
router.get('/published', ReviewController_1.ReviewController.getPublished); // Публичный маршрут для сайта
router.get('/:id', auth_1.authenticate, ReviewController_1.ReviewController.getById);
router.post('/', auth_1.authenticate, ReviewController_1.ReviewController.create);
router.put('/:id', auth_1.authenticate, ReviewController_1.ReviewController.update);
router.delete('/:id', auth_1.authenticate, ReviewController_1.ReviewController.delete);
exports.default = router;
//# sourceMappingURL=reviews.routes.js.map
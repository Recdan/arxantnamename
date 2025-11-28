"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const SelfServiceCarWashController_1 = require("../controllers/SelfServiceCarWashController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, SelfServiceCarWashController_1.SelfServiceCarWashController.getAll);
router.get('/:id', auth_1.authenticate, SelfServiceCarWashController_1.SelfServiceCarWashController.getById);
router.post('/', auth_1.authenticate, SelfServiceCarWashController_1.SelfServiceCarWashController.create);
router.put('/:id', auth_1.authenticate, SelfServiceCarWashController_1.SelfServiceCarWashController.update);
router.delete('/:id', auth_1.authenticate, SelfServiceCarWashController_1.SelfServiceCarWashController.delete);
exports.default = router;
//# sourceMappingURL=selfServiceCarWash.routes.js.map
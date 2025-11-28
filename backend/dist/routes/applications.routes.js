"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ApplicationController_1 = require("../controllers/ApplicationController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Публичный endpoint для создания заявок с сайта
router.post('/', ApplicationController_1.ApplicationController.create);
// Защищенные endpoints для управления заявками
router.get('/', auth_1.authenticate, ApplicationController_1.ApplicationController.getAll);
router.get('/:id', auth_1.authenticate, ApplicationController_1.ApplicationController.getById);
router.put('/:id', auth_1.authenticate, ApplicationController_1.ApplicationController.update);
router.delete('/:id', auth_1.authenticate, ApplicationController_1.ApplicationController.delete);
exports.default = router;
//# sourceMappingURL=applications.routes.js.map
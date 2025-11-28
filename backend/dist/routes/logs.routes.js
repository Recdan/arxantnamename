"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const LogsController_1 = require("../controllers/LogsController");
const router = (0, express_1.Router)();
router.post('/', LogsController_1.LogsController.create);
exports.default = router;
//# sourceMappingURL=logs.routes.js.map
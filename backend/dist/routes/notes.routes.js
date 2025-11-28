"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const NoteController_1 = require("../controllers/NoteController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, NoteController_1.NoteController.getAll);
router.get('/:id', auth_1.authenticate, NoteController_1.NoteController.getById);
router.post('/', auth_1.authenticate, NoteController_1.NoteController.create);
router.put('/:id', auth_1.authenticate, NoteController_1.NoteController.update);
router.delete('/:id', auth_1.authenticate, NoteController_1.NoteController.delete);
exports.default = router;
//# sourceMappingURL=notes.routes.js.map
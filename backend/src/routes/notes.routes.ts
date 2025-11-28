import { Router } from 'express';
import { NoteController } from '../controllers/NoteController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, NoteController.getAll);
router.get('/:id', authenticate, NoteController.getById);
router.post('/', authenticate, NoteController.create);
router.put('/:id', authenticate, NoteController.update);
router.delete('/:id', authenticate, NoteController.delete);

export default router;


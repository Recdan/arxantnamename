import { Router } from 'express';
import { LogsController } from '../controllers/LogsController';

const router = Router();

router.post('/', LogsController.create);

export default router;


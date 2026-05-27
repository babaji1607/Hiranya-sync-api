import { Router } from 'express';
import * as AuthController from '../controllers/auth.controller.js';
import { validateResource } from '../../../utils/validation.js';
import { loginSchema } from '../schemas/auth.schema.js';

const router = Router();

router.post('/login', validateResource(loginSchema), AuthController.login);

export default router;

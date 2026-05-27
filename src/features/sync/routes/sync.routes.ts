import { Router } from 'express';
import { uploadSync, downloadSync } from '../controllers/sync.controller.js';
import { validateResource } from '../../../utils/validation.js';
import { syncPayloadSchema, syncDownloadSchema } from '../schemas/sync.schema.js';

const router = Router();

router.post('/upload', validateResource(syncPayloadSchema), uploadSync);
router.get('/download', validateResource(syncDownloadSchema), downloadSync);

export default router;

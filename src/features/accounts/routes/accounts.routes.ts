import { Router } from 'express';
import * as AccountsController from '../controllers/accounts.controller.js';
import { validateResource } from '../../../utils/validation.js';
import { getLedgerParamsSchema, getAccountLedgerQuerySchema, createAccountSchema } from '../schemas/accounts.schema.js';

const router = Router();

// RESTful pattern aligned with Swagger
router.get('/', AccountsController.getAllLedgers);
router.get('/groups', AccountsController.getAllGroups);
router.post('/', validateResource(createAccountSchema), AccountsController.createAccount);
router.get('/:id', validateResource(getLedgerParamsSchema), AccountsController.getLedgerById);
router.put('/:id', validateResource(getLedgerParamsSchema), validateResource(createAccountSchema), AccountsController.updateAccount);
router.delete('/:id', validateResource(getLedgerParamsSchema), AccountsController.deleteAccount);
router.get('/:id/history', validateResource(getAccountLedgerQuerySchema), AccountsController.getAccountLedger);

export default router;


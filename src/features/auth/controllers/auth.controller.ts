import type { Request, Response } from 'express';
import { asyncHandler } from '../../../middleware/asyncHandler.js';
import { authService } from '../services/auth.service.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { password } = req.body;
  const result = await authService.login(password);
  res.status(HTTP_STATUS.OK).json({ success: true, data: result });
});

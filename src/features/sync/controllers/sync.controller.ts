import type { Request, Response, NextFunction } from 'express';
import { SyncService } from '../services/sync.service.js';

const syncService = new SyncService();

/**
 * Handle Desktop Client Push (Upload)
 * Method: POST /api/sync/upload
 */
export const uploadSync = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const changes = req.body.changes;
    
    if (!changes || !Array.isArray(changes)) {
      return res.status(400).json({ success: false, message: 'Invalid payload: expected an array of changes.' });
    }

    await syncService.applyBatch(changes);

    res.status(200).json({ success: true, message: 'Batch applied successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * Handle Desktop Client Pull (Download)
 * Method: GET /api/sync/download?since=ISO_TIMESTAMP
 */
export const downloadSync = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // If not provided, fetch everything
    const since = req.query.since as string || '1970-01-01T00:00:00.000Z';

    const result = await syncService.getChangesSince(since);

    res.status(200).json({
      success: true,
      lastSyncTime: result.serverTimestamp,
      data: result.changes
    });
  } catch (error) {
    next(error);
  }
};

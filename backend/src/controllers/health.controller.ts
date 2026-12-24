import { Request, Response } from 'express';
import { getDatabaseStatus } from '../config/database';

export const getHealth = (_req: Request, res: Response): void => {
  const database = getDatabaseStatus();
  const isConnected = database === 'connected';

  res.status(isConnected ? 200 : 503).json({
    success: isConnected,
    message: isConnected
      ? 'Madrasa Management API is running'
      : 'Madrasa Management API is running, but database is not connected',
    database,
  });
};

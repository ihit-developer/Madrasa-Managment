import type { Request, Response } from 'express';
import app from './app';
import { connectDatabase } from './config/database';

let dbPromise: Promise<void> | null = null;

export default async function handler(req: Request, res: Response) {
  if (!dbPromise) {
    dbPromise = connectDatabase().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  await dbPromise;
  return app(req, res);
}

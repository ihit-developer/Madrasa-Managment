import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { connectDatabase } from './config/database';
import { runAutoMonthlyFeeGeneration } from './controllers/feeManagement.controller';

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
  await connectDatabase();

  // Check on startup and once daily to auto-generate tuition invoices on the 1st of every month
  void runAutoMonthlyFeeGeneration();
  setInterval(() => {
    void runAutoMonthlyFeeGeneration();
  }, 24 * 60 * 60 * 1000);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Madrasa Management API listening on http://localhost:${PORT}`);
    console.log(`[Server] Health check available at http://localhost:${PORT}/api/health`);
  });
};

void startServer();

import cors from 'cors';
import express, { Application } from 'express';
import helmet from 'helmet';
import { errorHandler } from './middlewares/errorHandler';
import { notFoundHandler } from './middlewares/notFound';
import authRoutes from './routes/auth.routes';
import healthRoutes from './routes/health.routes';
import studentRoutes from './routes/student.routes';
import superAdminRoutes from './routes/superAdmin.routes';
import teacherRoutes from './routes/teacher.routes';

const app: Application = express();

// Security & Core Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : '*',
    credentials: true,
  }),
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Root route
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Madrasa Management API is running',
    health: '/api/health',
  });
});

// Ignore browser favicon requests
app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/student', studentRoutes);

// 404 & Centralized Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

import { Router } from 'express';
import {
  createTeacher,
  deleteTeacher,
  getTeacherById,
  initiateTeacherPasswordReset,
  listTeachers,
  revokeTeacherSessions,
  sendTeacherInvite,
  updateTeacher,
  updateTeacherStatus,
} from '../controllers/superAdmin.controller';
import {
  getAcademicSummary,
  getAttendanceSummary,
  getDashboardOverview,
  getFeesOverview,
  getFinancialSummary,
  getReportsCatalog,
  getStudentReadOnlyById,
  getStudentSummary,
  listActivities,
  listStudentsReadOnly,
  listTeacherActivities,
} from '../controllers/superAdminDashboard.controller';
import {
  createSubscriptionPlan,
  getSubscriptionsDashboard,
} from '../controllers/subscription.controller';
import {
  authenticateUser,
  authorizeRoles,
  verifyActiveAccount,
} from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validateRequest';
import {
  createTeacherSchema,
  updateStatusSchema,
  updateTeacherSchema,
} from '../validators/auth.validators';

const router = Router();

router.use(authenticateUser, verifyActiveAccount, authorizeRoles('super_admin'));

// Dashboard Summaries (READ-ONLY)
router.get('/dashboard/overview', getDashboardOverview);
router.get('/dashboard/financial-summary', getFinancialSummary);
router.get('/dashboard/student-summary', getStudentSummary);
router.get('/dashboard/attendance-summary', getAttendanceSummary);
router.get('/dashboard/academic-summary', getAcademicSummary);

// Teacher Management (CRUD)
router.post('/teachers', validateRequest(createTeacherSchema), createTeacher);
router.get('/teachers', listTeachers);
router.get('/teachers/:id', getTeacherById);
router.patch('/teachers/:id', validateRequest(updateTeacherSchema), updateTeacher);
router.delete('/teachers/:id', deleteTeacher);
router.patch('/teachers/:id/status', validateRequest(updateStatusSchema), updateTeacherStatus);
router.post('/teachers/:id/invite', sendTeacherInvite);
router.post('/teachers/:id/reset-password', initiateTeacherPasswordReset);
router.post('/teachers/:id/password-reset', initiateTeacherPasswordReset);
router.post('/teachers/:id/revoke-sessions', revokeTeacherSessions);

// Activity Monitoring (READ-ONLY)
router.get('/activities', listActivities);
router.get('/teachers/:id/activities', listTeacherActivities);
router.get('/teachers/:id/activity', listTeacherActivities);

// Student Overview (READ-ONLY)
router.get('/students', listStudentsReadOnly);
router.get('/students/:id', getStudentReadOnlyById);

// Fee, Attendance, Academic Overviews & Reports (READ-ONLY)
router.get('/fees/summary', getFeesOverview);
router.get('/fees/collections', getFeesOverview);
router.get('/fees/defaulters', getFeesOverview);
router.get('/attendance/summary', getAttendanceSummary);
router.get('/attendance/reports', getAttendanceSummary);
router.get('/academic/summary', getAcademicSummary);
router.get('/academic/reports', getAcademicSummary);
router.get('/reports', getReportsCatalog);

// SaaS Subscription & Billing Management
router.get('/subscriptions/dashboard', getSubscriptionsDashboard);
router.post('/subscription-plans', createSubscriptionPlan);

export default router;

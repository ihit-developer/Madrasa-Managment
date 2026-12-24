import { Router } from 'express';
import {
  getStudentAcademicProgress,
  getStudentAnnouncements,
  getStudentAttendance,
  getStudentFees,
  getStudentNotifications,
  getStudentOverview,
  getStudentPayments,
  getStudentProfile,
  getStudentTeacher,
  getStudentTimetable,
} from '../controllers/studentDashboard.controller';
import {
  markNotificationRead,
  markAllNotificationsRead,
} from '../controllers/announcement.controller';
import {
  authenticateUser,
  authorizeRoles,
  verifyActiveAccount,
  verifyMadrasaAccess,
} from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateUser, verifyActiveAccount, authorizeRoles('student'), verifyMadrasaAccess);

// Dashboard (READ-ONLY)
router.get('/dashboard/overview', getStudentOverview);
router.get('/dashboard/fee-summary', getStudentFees);
router.get('/dashboard/attendance-summary', getStudentAttendance);
router.get('/dashboard/academic-summary', getStudentAcademicProgress);

// Profile & Teacher (READ-ONLY)
router.get('/profile', getStudentProfile);
router.get('/teacher', getStudentTeacher);

// Fees & Payments (READ-ONLY)
router.get('/fees', getStudentFees);
router.get('/payments', getStudentPayments);

// Attendance & Academic Progress (READ-ONLY)
router.get('/attendance', getStudentAttendance);
router.get('/attendance/summary', getStudentAttendance);
router.get('/academic-progress', getStudentAcademicProgress);
router.get('/academic-progress/history', getStudentAcademicProgress);

// Timetable, Announcements & Notifications (READ-ONLY + mark read)
router.get('/timetable', getStudentTimetable);
router.get('/announcements', getStudentAnnouncements);
router.get('/notifications', getStudentNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

export default router;

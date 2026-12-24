import { Router } from 'express';
import {
  createStudentAccount,
  listStudentAccounts,
  updateStudentAccountStatus,
} from '../controllers/teacher.controller';
import {
  bulkCreateStudents,
  bulkDeleteStudents,
  createStudent,
  deleteStudent,
  getStudentById,
  grantStudentLogin,
  listStudents,
  updateStudent,
  updateStudentStatus,
} from '../controllers/studentManagement.controller';
import {
  assignStudentClass,
  createClass,
  createProgram,
  createSection,
  getEnrollmentHistory,
  listClasses,
  listPrograms,
  listSections,
  updateClassStatus,
} from '../controllers/classManagement.controller';
import {
  cancelInvoice,
  createFeeCategory,
  createFeeStructure,
  deleteInvoice,
  generateMonthlyInvoices,
  getCategoryTuitionFees,
  listFeeCategories,
  listFeeStructures,
  listInvoices,
  updateCategoryTuitionFees,
  updateInvoice,
} from '../controllers/feeManagement.controller';
import {
  getPaymentReceipt,
  listPayments,
  recordPayment,
  reversePayment,
} from '../controllers/payment.controller';
import {
  correctAttendance,
  getDailyAttendance,
  submitBulkAttendance,
} from '../controllers/attendance.controller';
import {
  createAcademicProgress,
  listAcademicProgress,
} from '../controllers/academicProgress.controller';
import {
  addTimetableEntry,
  createTimetable,
  listTimetables,
  publishTimetable,
} from '../controllers/timetable.controller';
import {
  createAnnouncement,
  listAnnouncements,
} from '../controllers/announcement.controller';
import {
  createDonation,
  createExpense,
  getFinancialOverview,
  listDonations,
  listExpenses,
} from '../controllers/finance.controller';
import {
  exportReportCsv,
  getTeacherReportsOverview,
} from '../controllers/reports.controller';
import {
  getFeeReminderDashboard,
  sendFeeReminder,
} from '../controllers/feeReminder.controller';
import {
  getMadrasaSettings,
  updateMadrasaSettings,
} from '../controllers/settings.controller';
import { getTeacherSubscription } from '../controllers/subscription.controller';
import {
  getTeacherAcademicSummary,
  getTeacherAttendanceSummary,
  getTeacherFeeSummary,
  getTeacherOverview,
  getTeacherPendingTasks,
  getTeacherProfile,
  getTeacherRecentActivities,
  getTeacherStudentSummary,
  updateTeacherProfile,
} from '../controllers/teacherDashboard.controller';
import {
  authenticateUser,
  authorizeRoles,
  verifyActiveAccount,
} from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validateRequest';
import {
  createStudentAccountSchema,
  updateStatusSchema,
} from '../validators/auth.validators';

const router = Router();

router.use(authenticateUser, verifyActiveAccount, authorizeRoles('teacher'));

// Dashboard Endpoints
router.get('/dashboard/overview', getTeacherOverview);
router.get('/dashboard/student-summary', getTeacherStudentSummary);
router.get('/dashboard/fee-summary', getTeacherFeeSummary);
router.get('/dashboard/attendance-summary', getTeacherAttendanceSummary);
router.get('/dashboard/academic-summary', getTeacherAcademicSummary);
router.get('/dashboard/recent-activities', getTeacherRecentActivities);
router.get('/dashboard/pending-tasks', getTeacherPendingTasks);

// Teacher Profile
router.get('/profile', getTeacherProfile);
router.patch('/profile', updateTeacherProfile);

// Student Management (CRUD)
router.get('/students', listStudents);
router.post('/students', createStudent);
router.post('/students/bulk', bulkCreateStudents);
router.post('/students/bulk-delete', bulkDeleteStudents);
router.get('/students/:id', getStudentById);
router.post('/students/:id/grant-login', grantStudentLogin);
router.patch('/students/:id', updateStudent);
router.delete('/students/:id', deleteStudent);
router.patch('/students/:id/status', validateRequest(updateStatusSchema), updateStudentStatus);

// Classes, Sections & Academic Programs
router.get('/classes', listClasses);
router.post('/classes', createClass);
router.patch('/classes/:id/status', updateClassStatus);
router.get('/sections', listSections);
router.post('/sections', createSection);
router.get('/academic-programs', listPrograms);
router.post('/academic-programs', createProgram);
router.post('/students/:id/assign-class', assignStudentClass);
router.get('/students/:id/enrollment-history', getEnrollmentHistory);

// Fee Management & Monthly Fee Generation
router.get('/fees/category-rates', getCategoryTuitionFees);
router.put('/fees/category-rates', updateCategoryTuitionFees);
router.get('/fee-categories', listFeeCategories);
router.post('/fee-categories', createFeeCategory);
router.get('/fee-structures', listFeeStructures);
router.post('/fee-structures', createFeeStructure);
router.post('/fees/generate-monthly', generateMonthlyInvoices);
router.get('/fees/invoices', listInvoices);
router.patch('/fees/invoices/:id', updateInvoice);
router.delete('/fees/invoices/:id', deleteInvoice);
router.post('/fees/invoices/:id/cancel', cancelInvoice);

// Fee Collection, Payments & Receipts
router.post('/payments', recordPayment);
router.get('/payments', listPayments);
router.get('/payments/:id/receipt', getPaymentReceipt);
router.post('/payments/:id/reverse', reversePayment);

// Attendance Management
router.get('/attendance/daily', getDailyAttendance);
router.post('/attendance/bulk', submitBulkAttendance);
router.patch('/attendance/:id/correction', correctAttendance);

// Hifz, Nazra & Qaida Academic Progress
router.get('/academic-progress', listAcademicProgress);
router.post('/academic-progress', createAcademicProgress);

// Timetable & Class Schedule Management
router.get('/timetable', listTimetables);
router.post('/timetable', createTimetable);
router.post('/timetable/:id/entries', addTimetableEntry);
router.post('/timetable/:id/publish', publishTimetable);

// Announcements & Notifications
router.get('/announcements', listAnnouncements);
router.post('/announcements', createAnnouncement);

// Expense & Donation Management
router.get('/financial-reports/overview', getFinancialOverview);
router.get('/expenses', listExpenses);
router.post('/expenses', createExpense);
router.get('/donations', listDonations);
router.post('/donations', createDonation);

// Reports & Analytics
router.get('/reports/overview', getTeacherReportsOverview);
router.get('/reports/export/:type', exportReportCsv);

// Fee Reminders & Automated Alerts
router.get('/fee-reminders/dashboard', getFeeReminderDashboard);
router.post('/fee-reminders/send', sendFeeReminder);

// Madrasa Settings & Configuration
router.get('/settings', getMadrasaSettings);
router.put('/settings', updateMadrasaSettings);

// Teacher SaaS Subscription View (READ-ONLY)
router.get('/subscription', getTeacherSubscription);

// Student Account Management

router.post(
  '/students/:studentId/account',
  validateRequest(createStudentAccountSchema),
  createStudentAccount,
);
router.get('/student-accounts', listStudentAccounts);
router.patch(
  '/student-accounts/:id/status',
  validateRequest(updateStatusSchema),
  updateStudentAccountStatus,
);

export default router;

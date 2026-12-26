import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { FeeInvoice } from '../models/FeeInvoice';
import { RefreshSession } from '../models/RefreshSession';
import { Student } from '../models/Student';
import { User } from '../models/User';
import { recordAuditLog } from '../utils/audit.utils';
import { hashPassword } from '../utils/auth.utils';

const DEFAULT_STUDENT_PASSWORD = '123456789';

const generateUniqueStudentLogin = async (
  fullName: string,
): Promise<{ username: string; email: string }> => {
  const firstWord = fullName
    .trim()
    .toLowerCase()
    .split(/\s+/)[0]
    .replace(/[^a-z0-9]/g, '') || 'student';

  let counter = 0;
  while (counter < 1000) {
    const candidate = counter === 0 ? firstWord : `${firstWord}${counter}`;
    const email = `${candidate}@gmail.com`;
    const exists = await User.exists({
      $or: [{ username: candidate }, { email }],
    });
    if (!exists) {
      return { username: candidate, email };
    }
    counter += 1;
  }

  const fallback = `${firstWord}${Date.now()}`;
  return { username: fallback, email: `${fallback}@gmail.com` };
};

const generateAdmissionNumber = (): string => {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `ADM-${year}-${suffix}`;
};

const getTeacherStudentScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.role === 'teacher' && req.user?._id) {
    scope.createdBy = req.user._id;
  } else if (req.user?.madrasaId) {
    scope.madrasaId = req.user.madrasaId;
  } else if (req.user?._id) {
    scope.createdBy = req.user._id;
  }
  return scope;
};

export const createStudent = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);

    const {
      fullName,
      fatherName,
      dateOfBirth,
      gender,
      phone,
      address,
      guardianName,
      guardianRelationship,
      guardianPhone,
      guardianAlternatePhone,
      guardianAddress,
      classSection,
      academicProgram,
      previousInstitution,
      loginUsername,
      loginEmail,
      loginPassword,
    } = req.body;

    if (!fullName || !fatherName || !gender || !guardianName || !guardianPhone) {
      throw new AppError('Full name, father name, gender, guardian name, and guardian phone are required.', 400);
    }

    const hasCustomLogin = Boolean(loginUsername?.trim() || loginEmail?.trim() || loginPassword);
    let normalizedUsername = '';
    let normalizedEmail = '';
    let rawPassword = DEFAULT_STUDENT_PASSWORD;

    if (hasCustomLogin) {
      if (loginPassword && String(loginPassword).length < 8) {
        throw new AppError('Student login password must be at least 8 characters.', 400);
      }
      rawPassword = loginPassword ? String(loginPassword) : DEFAULT_STUDENT_PASSWORD;
      normalizedEmail = loginEmail?.trim()
        ? String(loginEmail).trim().toLowerCase()
        : '';
      normalizedUsername = loginUsername?.trim()
        ? String(loginUsername).trim().toLowerCase()
        : '';

      if (!normalizedEmail || !normalizedUsername) {
        const auto = await generateUniqueStudentLogin(String(fullName));
        if (!normalizedEmail) normalizedEmail = auto.email;
        if (!normalizedUsername) normalizedUsername = auto.username;
      }

      const dup = await User.findOne({
        $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
      });
      if (dup) {
        throw new AppError('A user with this login username or email already exists.', 409);
      }
    } else {
      const auto = await generateUniqueStudentLogin(String(fullName));
      normalizedUsername = auto.username;
      normalizedEmail = auto.email;
      rawPassword = DEFAULT_STUDENT_PASSWORD;
    }

    const student = await Student.create({
      madrasaId: req.user.madrasaId,
      admissionNumber: generateAdmissionNumber(),
      fullName: String(fullName).trim(),
      fatherName: String(fatherName).trim(),
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      gender,
      phone: phone?.trim() || undefined,
      address: address?.trim() || undefined,
      guardianDetails: {
        name: String(guardianName).trim(),
        relationship: guardianRelationship?.trim() || 'Father',
        phone: String(guardianPhone).trim(),
        alternatePhone: guardianAlternatePhone?.trim() || undefined,
        address: guardianAddress?.trim() || undefined,
      },
      classSection: classSection?.trim() || undefined,
      academicProgram: academicProgram || 'qaida',
      previousInstitution: previousInstitution?.trim() || undefined,
      status: 'active',
      createdBy: req.user._id,
    });

    const passwordHash = await hashPassword(rawPassword);
    const userAccount = await User.create({
      name: student.fullName,
      username: normalizedUsername,
      email: normalizedEmail,
      phone: student.phone || student.guardianDetails.phone,
      password: passwordHash,
      role: 'student',
      madrasaId: req.user.madrasaId,
      studentId: student._id,
      status: 'active',
      mustChangePassword: false,
      createdBy: req.user._id,
    });
    student.userId = userAccount._id;
    await student.save();

    await recordAuditLog({
      req,
      action: 'STUDENT_CREATED',
      description: `Registered student ${student.fullName} (${student.admissionNumber}) with login ${normalizedEmail}`,
      entityType: 'student',
      entityId: student._id.toString(),
      madrasaId: student.madrasaId?.toString(),
    });

    res.status(201).json({
      success: true,
      message: `Student registered. Login: ${normalizedEmail}`,
      data: {
        student,
        login: {
          email: normalizedEmail,
          username: normalizedUsername,
          password: rawPassword,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const listStudents = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const scope = getTeacherStudentScope(req);
    const filter: Record<string, unknown> = { ...scope };

    if (typeof req.query.status === 'string' && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    if (typeof req.query.program === 'string' && req.query.program !== 'all') {
      filter.academicProgram = req.query.program;
    }
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [
        { fullName: regex },
        { fatherName: regex },
        { admissionNumber: regex },
        { 'guardianDetails.phone': regex },
      ];
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [students, total] = await Promise.all([
      Student.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Student.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        students,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const scope = getTeacherStudentScope(req);
    const student = await Student.findOne({ _id: req.params.id, ...scope });
    if (!student) {
      throw new AppError('Student not found in your authorized scope.', 404);
    }

    let loginEmail: string | undefined;
    if (student.userId) {
      const linked = await User.findById(student.userId).select('email username');
      loginEmail = linked?.email || linked?.username;
    }

    res.status(200).json({
      success: true,
      data: { student, loginEmail },
    });
  } catch (error) {
    next(error);
  }
};

export const grantStudentLogin = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const scope = getTeacherStudentScope(req);
    const student = await Student.findOne({ _id: req.params.id, ...scope });
    if (!student) {
      throw new AppError('Student not found in your authorized scope.', 404);
    }

    if (student.userId) {
      const existingUser = await User.findById(student.userId).select('email username');
      if (existingUser) {
        res.status(200).json({
          success: true,
          message: `Login already exists: ${existingUser.email || existingUser.username}`,
          data: {
            student,
            login: {
              email: existingUser.email,
              username: existingUser.username,
            },
          },
        });
        return;
      }
    }

    const { loginEmail, loginPassword } = req.body as {
      loginEmail?: string;
      loginPassword?: string;
    };

    const rawPassword =
      loginPassword && String(loginPassword).length >= 8
        ? String(loginPassword)
        : DEFAULT_STUDENT_PASSWORD;

    let normalizedEmail: string;
    let normalizedUsername: string;

    if (loginEmail?.trim()) {
      normalizedEmail = String(loginEmail).trim().toLowerCase();
      normalizedUsername = normalizedEmail.split('@')[0];
      const dup = await User.findOne({
        $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
      });
      if (dup) {
        throw new AppError('A user with this login email or username already exists.', 409);
      }
    } else {
      const auto = await generateUniqueStudentLogin(student.fullName);
      normalizedEmail = auto.email;
      normalizedUsername = auto.username;
    }

    const passwordHash = await hashPassword(rawPassword);
    const userAccount = await User.create({
      name: student.fullName,
      username: normalizedUsername,
      email: normalizedEmail,
      phone: student.phone || student.guardianDetails.phone,
      password: passwordHash,
      role: 'student',
      madrasaId: req.user.madrasaId,
      studentId: student._id,
      status: student.status === 'active' ? 'active' : 'inactive',
      mustChangePassword: false,
      createdBy: req.user._id,
    });

    student.userId = userAccount._id;
    await student.save();

    await recordAuditLog({
      req,
      action: 'STUDENT_LOGIN_GRANTED',
      description: `Granted login access (${normalizedEmail}) to ${student.fullName}`,
      entityType: 'student',
      entityId: student._id.toString(),
      madrasaId: student.madrasaId?.toString(),
    });

    res.status(201).json({
      success: true,
      message: `Login granted: ${normalizedEmail} (Password: ${rawPassword})`,
      data: {
        student,
        login: {
          email: normalizedEmail,
          username: normalizedUsername,
          password: rawPassword,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateStudent = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const scope = getTeacherStudentScope(req);
    const student = await Student.findOne({ _id: req.params.id, ...scope });
    if (!student) {
      throw new AppError('Student not found in your authorized scope.', 404);
    }

    const {
      fullName,
      fatherName,
      phone,
      address,
      classSection,
      academicProgram,
      guardianName,
      guardianRelationship,
      guardianPhone,
    } = req.body;

    if (fullName !== undefined) student.fullName = String(fullName).trim();
    if (fatherName !== undefined) student.fatherName = String(fatherName).trim();
    if (phone !== undefined) student.phone = phone?.trim() || undefined;
    if (address !== undefined) student.address = address?.trim() || undefined;
    if (classSection !== undefined) student.classSection = classSection?.trim() || undefined;
    if (academicProgram !== undefined) student.academicProgram = academicProgram;
    if (guardianName !== undefined) student.guardianDetails.name = String(guardianName).trim();
    if (guardianRelationship !== undefined) {
      student.guardianDetails.relationship = String(guardianRelationship).trim();
    }
    if (guardianPhone !== undefined) student.guardianDetails.phone = String(guardianPhone).trim();
    student.updatedBy = req.user?._id;

    await student.save();
    await FeeInvoice.updateMany(
      {
        studentId: student._id,
        balanceAmount: { $gt: 0 },
        status: { $in: ['unpaid', 'partial', 'overdue'] },
      },
      {
        $set: {
          studentName: student.fullName,
          admissionNumber: student.admissionNumber,
        },
      },
    );

    await recordAuditLog({
      req,
      action: 'STUDENT_UPDATED',
      description: `Updated student profile for ${student.fullName} (${student.admissionNumber})`,
      entityType: 'student',
      entityId: student._id.toString(),
      madrasaId: student.madrasaId?.toString(),
    });

    res.status(200).json({
      success: true,
      message: 'Student profile updated.',
      data: { student },
    });
  } catch (error) {
    next(error);
  }
};

export const updateStudentStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { status } = req.body;
    const scope = getTeacherStudentScope(req);
    const student = await Student.findOne({ _id: req.params.id, ...scope });
    if (!student) {
      throw new AppError('Student not found in your authorized scope.', 404);
    }

    student.status = status;
    student.updatedBy = req.user?._id;
    await student.save();

    if (student.userId) {
      await User.updateOne({ _id: student.userId }, { $set: { status } });
      if (status !== 'active') {
        await RefreshSession.updateMany(
          { userId: student.userId, revokedAt: { $exists: false } },
          { $set: { revokedAt: new Date() } },
        );
      }
    }

    await recordAuditLog({
      req,
      action: status === 'active' ? 'STUDENT_ACTIVATED' : 'STUDENT_STATUS_CHANGED',
      description: `Set student ${student.fullName} (${student.admissionNumber}) status to ${status}`,
      entityType: 'student',
      entityId: student._id.toString(),
      madrasaId: student.madrasaId?.toString(),
    });

    res.status(200).json({
      success: true,
      message: `Student status updated to ${status}.`,
      data: { student },
    });
  } catch (error) {
    next(error);
  }
};

export const bulkCreateStudents = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { students } = req.body as {
      students?: Array<{
        fullName?: string;
        fatherName?: string;
        gender?: string;
        academicProgram?: string;
        classSection?: string;
        guardianName?: string;
        guardianPhone?: string;
        phone?: string;
        address?: string;
      }>;
    };

    if (!Array.isArray(students) || students.length === 0) {
      throw new AppError('Provide at least one student to register.', 400);
    }

    let createdCount = 0;
    let skippedCount = 0;
    const createdStudents = [];

    for (const item of students.slice(0, 200)) {
      const fullName = item.fullName?.trim();
      const fatherName = item.fatherName?.trim();
      const guardianName = (item.guardianName?.trim() || fatherName || '').trim();
      const guardianPhone = item.guardianPhone?.trim();

      if (!fullName || !fatherName || !guardianPhone) {
        skippedCount += 1;
        continue;
      }

      const gender = item.gender?.toLowerCase() === 'female' ? 'female' : 'male';
      const rawProg = item.academicProgram?.toLowerCase() ?? 'qaida';
      const academicProgram =
        rawProg === 'hifz' || rawProg === 'nazra' || rawProg === 'qaida' ? rawProg : 'other';

      const created = await Student.create({
        madrasaId: req.user.madrasaId,
        admissionNumber: generateAdmissionNumber(),
        fullName,
        fatherName,
        gender,
        phone: item.phone?.trim() || undefined,
        address: item.address?.trim() || undefined,
        guardianDetails: {
          name: guardianName,
          relationship: 'Father',
          phone: guardianPhone,
        },
        classSection: item.classSection?.trim() || undefined,
        academicProgram,
        status: 'active',
        createdBy: req.user._id,
      });

      createdStudents.push(created);
      createdCount += 1;
    }

    await recordAuditLog({
      req,
      action: 'STUDENTS_BULK_CREATED',
      description: `Bulk registered ${createdCount} student(s) (${skippedCount} skipped)`,
      entityType: 'student',
    });

    res.status(201).json({
      success: true,
      message: `Registered ${createdCount} student(s) successfully${skippedCount > 0 ? ` (${skippedCount} skipped)` : ''}.`,
      data: { createdCount, skippedCount, students: createdStudents },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteStudent = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const scope = getTeacherStudentScope(req);
    const student = await Student.findOne({ _id: req.params.id, ...scope });
    if (!student) {
      throw new AppError('Student not found in your authorized scope.', 404);
    }

    if (student.userId) {
      await RefreshSession.updateMany(
        { userId: student.userId, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      );
      await User.updateOne({ _id: student.userId }, { $set: { status: 'inactive' } });
    }

    await FeeInvoice.deleteMany({ studentId: student._id });
    await Student.deleteOne({ _id: student._id });

    await recordAuditLog({
      req,
      action: 'STUDENT_DELETED',
      description: `Deleted student ${student.fullName} (${student.admissionNumber})`,
      entityType: 'student',
      entityId: student._id.toString(),
      madrasaId: student.madrasaId?.toString(),
    });

    res.status(200).json({
      success: true,
      message: `Student ${student.fullName} deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
};

export const bulkDeleteStudents = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { ids } = req.body as { ids?: string[] };

    if (!Array.isArray(ids) || ids.length === 0) {
      throw new AppError('Provide at least one student ID to delete.', 400);
    }

    const scope = getTeacherStudentScope(req);
    const students = await Student.find({ _id: { $in: ids }, ...scope });

    if (students.length === 0) {
      throw new AppError('No matching students found in your authorized scope.', 404);
    }

    const userIds = students.map((s) => s.userId).filter(Boolean);
    if (userIds.length > 0) {
      await RefreshSession.updateMany(
        { userId: { $in: userIds }, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      );
      await User.updateMany({ _id: { $in: userIds } }, { $set: { status: 'inactive' } });
    }

    const studentIds = students.map((s) => s._id);
    await FeeInvoice.deleteMany({ studentId: { $in: studentIds } });
    const result = await Student.deleteMany({ _id: { $in: studentIds } });

    await recordAuditLog({
      req,
      action: 'STUDENTS_BULK_DELETED',
      description: `Bulk deleted ${result.deletedCount} student(s)`,
      entityType: 'student',
    });

    res.status(200).json({
      success: true,
      message: `Deleted ${result.deletedCount} student(s) successfully.`,
      data: { deletedCount: result.deletedCount },
    });
  } catch (error) {
    next(error);
  }
};

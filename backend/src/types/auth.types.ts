export type UserRole = 'super_admin' | 'teacher' | 'student';
export type AccountStatus = 'active' | 'inactive' | 'suspended' | 'pending';

export interface SafeUser {
  id: string;
  name: string;
  username: string;
  email?: string;
  phone?: string;
  role: UserRole;
  madrasaId?: string;
  studentId?: string;
  teacherId?: string;
  address?: string;
  qualification?: string;
  specialization?: string;
  joiningDate?: Date;
  status: AccountStatus;
  mustChangePassword: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  madrasaId?: string;
  type: 'access';
}

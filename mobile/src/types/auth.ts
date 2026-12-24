export type UserRole = 'super_admin' | 'teacher' | 'student';
export type AccountStatus = 'active' | 'inactive' | 'suspended' | 'pending';

export interface AuthUser {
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
  joiningDate?: string;
  status: AccountStatus;
  mustChangePassword: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
  };
}

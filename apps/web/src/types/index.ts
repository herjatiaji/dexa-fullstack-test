export type Role = 'EMPLOYEE' | 'HR_ADMIN';
export type EmploymentStatus = 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE';
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'CHECKED_OUT';

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

export interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  departmentId: string;
  department?: Department;
  position: string;
  employmentStatus: EmploymentStatus;
  joinDate: string;
  workLocation: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  employeeId: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  employee?: Employee | null;
}

export interface WorkScheduleSetting {
  id: number;
  workStartTime: string;
  workEndTime: string;
  lateToleranceMinutes: number;
  timezone: string;
  updatedBy: string | null;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  attendanceDate: string;
  checkInTime: string;
  checkInPhotoUrl: string;
  checkInNotes: string | null;
  checkOutTime: string | null;
  checkOutPhotoUrl: string | null;
  checkOutNotes: string | null;
  isLate: boolean;
  status: AttendanceStatus;
  workDurationMinutes: number | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  summary?: {
    totalDays: number;
    onTimeDays: number;
    lateDays: number;
    avgWorkMinutes: number;
  };
  timestamp: string;
}

export interface HrdDashboardData {
  date: string;
  schedule: WorkScheduleSetting;
  summary: {
    activeEmployeeCount: number;
    checkedInToday: number;
    onTimeToday: number;
    lateToday: number;
    checkedOutToday: number;
    notCheckedInToday: number;
  };
  recentAttendances: AttendanceRecord[];
  employeeStats: {
    total: number;
    active: number;
    inactive: number;
    onLeave: number;
    byDepartment: Array<{
      departmentId: string;
      departmentName: string;
      departmentCode: string;
      count: number;
    }>;
  };
}

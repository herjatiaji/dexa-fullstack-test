import { Role } from './enums';

export interface AuthJwtPayload {
  sub: string;
  email: string;
  role: Role;
  employeeId: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface EmployeeSnapshotPayload {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
}

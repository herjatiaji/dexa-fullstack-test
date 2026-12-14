import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { EmploymentStatus, PaginatedResult, throwRpcError } from '@dexa/shared';
import { Department } from '../entities/department.entity';
import { Employee } from '../entities/employee.entity';

export interface FindEmployeesQuery {
  search?: string;
  departmentId?: string;
  status?: EmploymentStatus;
  page?: number;
  limit?: number;
}

export interface CreateEmployeePayload {
  employeeCode: string;
  fullName: string;
  email: string;
  phone?: string | null;
  departmentId: string;
  position: string;
  employmentStatus?: EmploymentStatus;
  joinDate: string;
  workLocation?: string;
}

export interface UpdateEmployeePayload {
  id: string;
  employeeCode?: string;
  fullName?: string;
  email?: string;
  phone?: string | null;
  departmentId?: string;
  position?: string;
  employmentStatus?: EmploymentStatus;
  joinDate?: string;
  workLocation?: string;
}

export interface CreateDepartmentPayload {
  code: string;
  name: string;
  description?: string | null;
}

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(Department)
    private readonly departmentRepo: Repository<Department>,
    private readonly dataSource: DataSource,
  ) {}

  async listDepartments() {
    return this.departmentRepo.find({
      order: { name: 'ASC' },
    });
  }

  async createDepartment(payload: CreateDepartmentPayload) {
    const code = payload.code.trim().toUpperCase();
    const existing = await this.departmentRepo.findOne({ where: { code } });
    if (existing) {
      throwRpcError(409, `Kode departemen ${code} sudah digunakan`, 'Conflict');
    }

    const department = this.departmentRepo.create({
      code,
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
    });

    return this.departmentRepo.save(department);
  }

  async findAll(query: FindEmployeesQuery): Promise<PaginatedResult<Employee>> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

    const qb = this.employeeRepo
      .createQueryBuilder('employee')
      .leftJoinAndSelect('employee.department', 'department');

    const trimmedSearch = query.search?.trim().toLowerCase();
    if (trimmedSearch) {
      const keyword = `%${trimmedSearch}%`;
      const prefix = `${trimmedSearch}%`;
      qb.andWhere(
        '(LOWER(employee.fullName) LIKE :keyword OR LOWER(employee.employeeCode) LIKE :keyword OR LOWER(employee.email) LIKE :keyword OR LOWER(employee.position) LIKE :keyword)',
        { keyword },
      );
      qb.addSelect(
        `CASE WHEN LOWER(employee.fullName) LIKE :prefix THEN 0 WHEN LOWER(employee.employeeCode) LIKE :prefix THEN 1 ELSE 2 END`,
        'search_rank',
      )
        .setParameter('prefix', prefix)
        .orderBy('search_rank', 'ASC')
        .addOrderBy('employee.fullName', 'ASC');
    } else {
      qb.orderBy('employee.createdAt', 'DESC');
    }

    if (query.departmentId) {
      qb.andWhere('employee.departmentId = :departmentId', {
        departmentId: query.departmentId,
      });
    }

    if (query.status) {
      qb.andWhere('employee.employmentStatus = :status', {
        status: query.status,
      });
    }

    qb.skip((page - 1) * limit).take(limit);

    const [items, total] = await qb.getManyAndCount();

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findById(id: string) {
    const employee = await this.employeeRepo.findOne({
      where: { id },
      relations: ['department'],
    });

    if (!employee) {
      throwRpcError(404, 'Data karyawan tidak ditemukan', 'Not Found');
    }

    return employee;
  }

  async create(payload: CreateEmployeePayload) {
    const employeeCode = payload.employeeCode.trim().toUpperCase();
    const email = payload.email.trim().toLowerCase();

    const department = await this.departmentRepo.findOne({
      where: { id: payload.departmentId },
    });
    if (!department) {
      throwRpcError(400, 'Departemen tidak ditemukan', 'Bad Request');
    }

    const codeExists = await this.employeeRepo.findOne({
      where: { employeeCode },
      withDeleted: true,
    });
    if (codeExists) {
      throwRpcError(409, `Kode karyawan ${employeeCode} sudah terdaftar`, 'Conflict');
    }

    const emailExists = await this.employeeRepo.findOne({
      where: { email },
      withDeleted: true,
    });
    if (emailExists) {
      throwRpcError(409, `Email ${email} sudah terdaftar`, 'Conflict');
    }

    const employee = this.employeeRepo.create({
      employeeCode,
      fullName: payload.fullName.trim(),
      email,
      phone: payload.phone?.trim() || null,
      departmentId: department.id,
      position: payload.position.trim(),
      employmentStatus: payload.employmentStatus ?? EmploymentStatus.ACTIVE,
      joinDate: payload.joinDate,
      workLocation: payload.workLocation?.trim() || 'WFH',
    });

    const saved = await this.employeeRepo.save(employee);
    return this.findById(saved.id);
  }

  async update(payload: UpdateEmployeePayload) {
    const employee = await this.findById(payload.id);

    if (payload.employeeCode) {
      const normalizedCode = payload.employeeCode.trim().toUpperCase();
      if (normalizedCode !== employee.employeeCode) {
        const duplicate = await this.employeeRepo.findOne({
          where: { employeeCode: normalizedCode },
          withDeleted: true,
        });
        if (duplicate && duplicate.id !== employee.id) {
          throwRpcError(409, `Kode karyawan ${normalizedCode} sudah terdaftar`, 'Conflict');
        }
        employee.employeeCode = normalizedCode;
      }
    }

    if (payload.email) {
      const normalizedEmail = payload.email.trim().toLowerCase();
      if (normalizedEmail !== employee.email) {
        const duplicate = await this.employeeRepo.findOne({
          where: { email: normalizedEmail },
          withDeleted: true,
        });
        if (duplicate && duplicate.id !== employee.id) {
          throwRpcError(409, `Email ${normalizedEmail} sudah terdaftar`, 'Conflict');
        }
        employee.email = normalizedEmail;
      }
    }

    if (payload.departmentId && payload.departmentId !== employee.departmentId) {
      const department = await this.departmentRepo.findOne({
        where: { id: payload.departmentId },
      });
      if (!department) {
        throwRpcError(400, 'Departemen tidak ditemukan', 'Bad Request');
      }
      employee.departmentId = department.id;
      employee.department = department;
    }

    if (payload.fullName !== undefined) employee.fullName = payload.fullName.trim();
    if (payload.phone !== undefined) employee.phone = payload.phone?.trim() || null;
    if (payload.position !== undefined) employee.position = payload.position.trim();
    if (payload.employmentStatus !== undefined) {
      employee.employmentStatus = payload.employmentStatus;
    }
    if (payload.joinDate !== undefined) employee.joinDate = payload.joinDate;
    if (payload.workLocation !== undefined) {
      employee.workLocation = payload.workLocation.trim() || 'WFH';
    }

    await this.employeeRepo.save(employee);
    return this.findById(employee.id);
  }

  async remove(id: string) {
    const employee = await this.findById(id);
    employee.employmentStatus = EmploymentStatus.INACTIVE;
    await this.employeeRepo.save(employee);
    await this.employeeRepo.softDelete(employee.id);
    return { deleted: true, id: employee.id };
  }

  // Used only for compensating rollback if auth provisioning fails during employee creation
  async hardDelete(id: string) {
    await this.employeeRepo.delete(id);
    return { deleted: true, id };
  }

  async getStats() {
    const [total, active, inactive, onLeave] = await Promise.all([
      this.employeeRepo.count(),
      this.employeeRepo.count({ where: { employmentStatus: EmploymentStatus.ACTIVE } }),
      this.employeeRepo.count({ where: { employmentStatus: EmploymentStatus.INACTIVE } }),
      this.employeeRepo.count({ where: { employmentStatus: EmploymentStatus.ON_LEAVE } }),
    ]);

    const rawByDept = await this.employeeRepo
      .createQueryBuilder('employee')
      .leftJoin('employee.department', 'department')
      .select('department.id', 'departmentId')
      .addSelect('department.name', 'departmentName')
      .addSelect('department.code', 'departmentCode')
      .addSelect('COUNT(employee.id)', 'count')
      .groupBy('department.id')
      .addGroupBy('department.name')
      .addGroupBy('department.code')
      .orderBy('count', 'DESC')
      .getRawMany<{
        departmentId: string;
        departmentName: string;
        departmentCode: string;
        count: string;
      }>();

    return {
      total,
      active,
      inactive,
      onLeave,
      byDepartment: rawByDept.map((row) => ({
        departmentId: row.departmentId,
        departmentName: row.departmentName,
        departmentCode: row.departmentCode,
        count: Number(row.count),
      })),
    };
  }

  async health() {
    await this.dataSource.query('SELECT 1');
    return {
      service: 'employee-service',
      status: 'ok',
      database: 'connected',
    };
  }
}

import { RpcException } from '@nestjs/microservices';
import { EmploymentStatus } from '@dexa/shared';
import { EmployeesService } from './employees.service';

describe('EmployeesService', () => {
  const employeeRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    softDelete: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  };

  const departmentRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const dataSource = {
    query: jest.fn().mockResolvedValue([{ 1: 1 }]),
  };

  let service: EmployeesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new EmployeesService(employeeRepo as any, departmentRepo as any, dataSource as any);
  });

  it('rejects employee creation when department does not exist', async () => {
    departmentRepo.findOne.mockResolvedValue(null);

    await expect(
      service.create({
        employeeCode: 'DX-2026-099',
        fullName: 'Test User',
        email: 'test@dexagroup.com',
        departmentId: 'missing-dept',
        position: 'Engineer',
        joinDate: '2026-01-10',
      }),
    ).rejects.toThrow(RpcException);
  });

  it('rejects employee creation on duplicate employeeCode', async () => {
    departmentRepo.findOne.mockResolvedValue({ id: 'dept-1', code: 'ENG', name: 'Engineering' });
    employeeRepo.findOne.mockResolvedValueOnce({ id: 'emp-existing', employeeCode: 'DX-2026-002' });

    await expect(
      service.create({
        employeeCode: 'dx-2026-002',
        fullName: 'Duplicate Code',
        email: 'unique@dexagroup.com',
        departmentId: 'dept-1',
        position: 'Engineer',
        joinDate: '2026-01-10',
      }),
    ).rejects.toThrow(RpcException);
  });

  it('marks employee as INACTIVE and performs softDelete on remove', async () => {
    const existing = {
      id: 'emp-1',
      employeeCode: 'DX-2026-002',
      employmentStatus: EmploymentStatus.ACTIVE,
    };
    employeeRepo.findOne.mockResolvedValue(existing);
    employeeRepo.save.mockResolvedValue({ ...existing, employmentStatus: EmploymentStatus.INACTIVE });
    employeeRepo.softDelete.mockResolvedValue({ affected: 1 });

    const res = await service.remove('emp-1');

    expect(res).toEqual({ deleted: true, id: 'emp-1' });
    expect(existing.employmentStatus).toBe(EmploymentStatus.INACTIVE);
    expect(employeeRepo.softDelete).toHaveBeenCalledWith('emp-1');
  });
});

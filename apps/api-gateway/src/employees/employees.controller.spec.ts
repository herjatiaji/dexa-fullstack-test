import { of, throwError } from 'rxjs';
import { EMPLOYEE_PATTERNS, Role } from '@dexa/shared';
import { EmployeesController } from './employees.controller';

describe('EmployeesController', () => {
  const employeeClient = {
    send: jest.fn(),
  };
  const authClient = {
    send: jest.fn(),
  };
  const attendanceClient = {
    emit: jest.fn(),
  };

  let controller: EmployeesController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new EmployeesController(
      employeeClient as any,
      authClient as any,
      attendanceClient as any,
    );
  });

  it('rolls back employee creation if auth account registration fails', async () => {
    employeeClient.send
      .mockReturnValueOnce(of({ id: 'emp-new', email: 'new@dexagroup.com' }))
      .mockReturnValueOnce(of({ deleted: true, id: 'emp-new' }));

    authClient.send.mockReturnValueOnce(
      throwError(() => ({ statusCode: 409, message: 'Email sudah terdaftar' })),
    );

    await expect(
      controller.create({
        employeeCode: 'DX-2026-099',
        fullName: 'New Employee',
        email: 'new@dexagroup.com',
        password: 'Password123!',
        role: Role.EMPLOYEE,
        departmentId: 'dept-1',
        position: 'Engineer',
        joinDate: '2026-12-14',
      }),
    ).rejects.toEqual({ statusCode: 409, message: 'Email sudah terdaftar' });

    expect(employeeClient.send).toHaveBeenCalledWith(EMPLOYEE_PATTERNS.HARD_DELETE, {
      id: 'emp-new',
    });
  });
});

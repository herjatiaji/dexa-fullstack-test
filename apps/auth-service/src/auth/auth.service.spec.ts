import { JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcryptjs';
import { Role } from '@dexa/shared';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const userRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    softDelete: jest.fn(),
  };

  const jwtService = {
    signAsync: jest.fn().mockResolvedValue('signed-jwt-token'),
    verifyAsync: jest.fn(),
  } as unknown as JwtService;

  const dataSource = {
    query: jest.fn().mockResolvedValue([{ 1: 1 }]),
  };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(userRepo as any, jwtService, dataSource as any);
  });

  it('returns accessToken and sanitized user on valid credentials', async () => {
    const hash = await bcrypt.hash('Password123!', 4);
    const mockUser = {
      id: 'user-1',
      email: 'employee1@dexagroup.com',
      passwordHash: hash,
      role: Role.EMPLOYEE,
      employeeId: 'emp-1',
      isActive: true,
      lastLoginAt: null,
      createdAt: new Date(),
    };

    userRepo.findOne.mockResolvedValue(mockUser);
    userRepo.save.mockResolvedValue(mockUser);

    const result = await service.login({
      email: 'EMPLOYEE1@dexagroup.com',
      password: 'Password123!',
    });

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.user.email).toBe('employee1@dexagroup.com');
    expect((result.user as any).passwordHash).toBeUndefined();
  });

  it('rejects inactive accounts with 403 RpcException', async () => {
    const hash = await bcrypt.hash('Password123!', 4);
    userRepo.findOne.mockResolvedValue({
      id: 'user-2',
      email: 'inactive@dexagroup.com',
      passwordHash: hash,
      role: Role.EMPLOYEE,
      employeeId: 'emp-2',
      isActive: false,
    });

    await expect(
      service.login({ email: 'inactive@dexagroup.com', password: 'Password123!' }),
    ).rejects.toThrow(RpcException);
  });

  it('rejects invalid password with 401 RpcException', async () => {
    const hash = await bcrypt.hash('Password123!', 4);
    userRepo.findOne.mockResolvedValue({
      id: 'user-1',
      email: 'employee1@dexagroup.com',
      passwordHash: hash,
      role: Role.EMPLOYEE,
      employeeId: 'emp-1',
      isActive: true,
    });

    await expect(
      service.login({ email: 'employee1@dexagroup.com', password: 'WrongPassword!' }),
    ).rejects.toThrow(RpcException);
  });

  it('prevents duplicate email registration with 409 RpcException', async () => {
    userRepo.findOne.mockResolvedValue({ id: 'existing-user', email: 'dup@dexagroup.com' });

    await expect(
      service.registerUser({
        email: 'dup@dexagroup.com',
        password: 'Password123!',
        role: Role.EMPLOYEE,
      }),
    ).rejects.toThrow(RpcException);
  });
});

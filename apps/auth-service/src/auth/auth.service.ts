import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DataSource, Repository } from 'typeorm';
import { AuthJwtPayload, Role, throwRpcError } from '@dexa/shared';
import { User } from '../entities/user.entity';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterUserPayload {
  email: string;
  password: string;
  role?: Role;
  employeeId?: string | null;
}

export interface ChangePasswordPayload {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

export interface UpdateUserStatusPayload {
  employeeId: string;
  isActive?: boolean;
  email?: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly dataSource: DataSource,
  ) {}

  private sanitizeUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      employeeId: user.employeeId,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    };
  }

  async login(payload: LoginPayload) {
    const email = payload.email.trim().toLowerCase();
    const user = await this.userRepo.findOne({ where: { email } });

    if (!user) {
      throwRpcError(401, 'Email atau password tidak valid', 'Unauthorized');
    }

    if (!user.isActive) {
      throwRpcError(403, 'Akun Anda tidak aktif. Silakan hubungi HRD.', 'Forbidden');
    }

    const passwordValid = await bcrypt.compare(payload.password, user.passwordHash);
    if (!passwordValid) {
      throwRpcError(401, 'Email atau password tidak valid', 'Unauthorized');
    }

    user.lastLoginAt = new Date();
    await this.userRepo.save(user);

    const jwtPayload: AuthJwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      employeeId: user.employeeId,
    };

    const accessToken = await this.jwtService.signAsync(jwtPayload);

    return {
      accessToken,
      user: this.sanitizeUser(user),
    };
  }

  async registerUser(payload: RegisterUserPayload) {
    const email = payload.email.trim().toLowerCase();
    const existing = await this.userRepo.findOne({
      where: { email },
      withDeleted: true,
    });

    if (existing) {
      throwRpcError(409, `Email ${email} sudah terdaftar`, 'Conflict');
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);
    const user = this.userRepo.create({
      email,
      passwordHash,
      role: payload.role ?? Role.EMPLOYEE,
      employeeId: payload.employeeId ?? null,
      isActive: true,
    });

    const saved = await this.userRepo.save(user);
    return this.sanitizeUser(saved);
  }

  async verifyToken(token: string) {
    try {
      const payload = await this.jwtService.verifyAsync<AuthJwtPayload>(token);
      const user = await this.userRepo.findOne({ where: { id: payload.sub } });

      if (!user || !user.isActive) {
        throwRpcError(401, 'Sesi tidak valid atau akun telah dinonaktifkan', 'Unauthorized');
      }

      return {
        sub: user.id,
        email: user.email,
        role: user.role,
        employeeId: user.employeeId,
      } satisfies AuthJwtPayload;
    } catch (err) {
      if (err && typeof err === 'object' && 'getError' in err) {
        throw err;
      }
      throwRpcError(401, 'Token tidak valid atau telah kedaluwarsa', 'Unauthorized');
    }
  }

  async getUser(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throwRpcError(404, 'Akun pengguna tidak ditemukan', 'Not Found');
    }
    return this.sanitizeUser(user);
  }

  async changePassword(payload: ChangePasswordPayload) {
    const user = await this.userRepo.findOne({ where: { id: payload.userId } });
    if (!user) {
      throwRpcError(404, 'Akun pengguna tidak ditemukan', 'Not Found');
    }

    const matches = await bcrypt.compare(payload.currentPassword, user.passwordHash);
    if (!matches) {
      throwRpcError(400, 'Password lama tidak sesuai', 'Bad Request');
    }

    user.passwordHash = await bcrypt.hash(payload.newPassword, 10);
    await this.userRepo.save(user);

    return { changed: true };
  }

  async updateUserStatus(payload: UpdateUserStatusPayload) {
    const user = await this.userRepo.findOne({
      where: { employeeId: payload.employeeId },
    });

    if (!user) {
      return { updated: false };
    }

    if (typeof payload.isActive === 'boolean') {
      user.isActive = payload.isActive;
    }

    if (payload.email) {
      const normalized = payload.email.trim().toLowerCase();
      if (normalized !== user.email) {
        const duplicate = await this.userRepo.findOne({
          where: { email: normalized },
          withDeleted: true,
        });
        if (duplicate && duplicate.id !== user.id) {
          throwRpcError(409, `Email ${normalized} sudah digunakan akun lain`, 'Conflict');
        }
        user.email = normalized;
      }
    }

    await this.userRepo.save(user);
    return { updated: true, user: this.sanitizeUser(user) };
  }

  async deleteUserByEmployee(employeeId: string) {
    const user = await this.userRepo.findOne({ where: { employeeId } });
    if (!user) {
      return { deleted: false };
    }

    user.isActive = false;
    await this.userRepo.save(user);
    await this.userRepo.softDelete(user.id);
    return { deleted: true };
  }

  async health() {
    await this.dataSource.query('SELECT 1');
    return {
      service: 'auth-service',
      status: 'ok',
      database: 'connected',
    };
  }
}

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { SERVICE_TOKENS } from '@dexa/shared';
import { AttendancesController } from './attendances/attendances.controller';
import { AttendanceExportService } from './attendances/export.service';
import { AuthController } from './auth/auth.controller';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { DepartmentsController } from './employees/departments.controller';
import { EmployeesController } from './employees/employees.controller';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    ClientsModule.registerAsync([
      {
        name: SERVICE_TOKENS.AUTH_SERVICE,
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get<string>('AUTH_SERVICE_HOST', 'localhost'),
            port: Number(config.get<string>('AUTH_SERVICE_PORT', '3001')),
          },
        }),
      },
      {
        name: SERVICE_TOKENS.EMPLOYEE_SERVICE,
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get<string>('EMPLOYEE_SERVICE_HOST', 'localhost'),
            port: Number(config.get<string>('EMPLOYEE_SERVICE_PORT', '3002')),
          },
        }),
      },
      {
        name: SERVICE_TOKENS.ATTENDANCE_SERVICE,
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get<string>('ATTENDANCE_SERVICE_HOST', 'localhost'),
            port: Number(config.get<string>('ATTENDANCE_SERVICE_PORT', '3003')),
          },
        }),
      },
    ]),
  ],
  controllers: [
    HealthController,
    AuthController,
    DepartmentsController,
    EmployeesController,
    AttendancesController,
  ],
  providers: [JwtAuthGuard, RolesGuard, AttendanceExportService],
})
export class AppModule {}

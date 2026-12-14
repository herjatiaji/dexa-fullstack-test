import { Controller, Get, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ATTENDANCE_PATTERNS,
  AUTH_PATTERNS,
  EMPLOYEE_PATTERNS,
  SERVICE_TOKENS,
} from '@dexa/shared';
import { sendRpc } from '../common/rpc-client.util';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    @Inject(SERVICE_TOKENS.AUTH_SERVICE)
    private readonly authClient: ClientProxy,
    @Inject(SERVICE_TOKENS.EMPLOYEE_SERVICE)
    private readonly employeeClient: ClientProxy,
    @Inject(SERVICE_TOKENS.ATTENDANCE_SERVICE)
    private readonly attendanceClient: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Cek status API Gateway dan koneksi seluruh microservice + database' })
  async check() {
    const [auth, employee, attendance] = await Promise.all([
      sendRpc(this.authClient, AUTH_PATTERNS.HEALTH, {}, 3000).catch((err) => ({
        service: 'auth-service',
        status: 'error',
        detail: err?.message || 'unreachable',
      })),
      sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.HEALTH, {}, 3000).catch((err) => ({
        service: 'employee-service',
        status: 'error',
        detail: err?.message || 'unreachable',
      })),
      sendRpc(this.attendanceClient, ATTENDANCE_PATTERNS.HEALTH, {}, 3000).catch((err) => ({
        service: 'attendance-service',
        status: 'error',
        detail: err?.message || 'unreachable',
      })),
    ]);

    const services = [auth, employee, attendance];
    const allHealthy = services.every((s) => s.status === 'ok');

    return {
      gateway: 'ok',
      status: allHealthy ? 'ok' : 'degraded',
      services,
    };
  }
}

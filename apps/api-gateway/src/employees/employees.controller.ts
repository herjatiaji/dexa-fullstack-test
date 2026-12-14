import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ATTENDANCE_PATTERNS,
  AUTH_PATTERNS,
  EMPLOYEE_PATTERNS,
  EmploymentStatus,
  Role,
  SERVICE_TOKENS,
} from '@dexa/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { sendRpc } from '../common/rpc-client.util';
import { CreateEmployeeDto, EmployeeQueryDto, UpdateEmployeeDto } from './dto/employee.dto';

@ApiTags('Employees (HRD)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.HR_ADMIN)
@Controller('employees')
export class EmployeesController {
  constructor(
    @Inject(SERVICE_TOKENS.EMPLOYEE_SERVICE)
    private readonly employeeClient: ClientProxy,
    @Inject(SERVICE_TOKENS.AUTH_SERVICE)
    private readonly authClient: ClientProxy,
    @Inject(SERVICE_TOKENS.ATTENDANCE_SERVICE)
    private readonly attendanceClient: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Daftar master data karyawan dengan filter dan pagination' })
  findAll(@Query() query: EmployeeQueryDto) {
    return sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.FIND_ALL, query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Statistik jumlah karyawan aktif dan sebaran departemen' })
  stats() {
    return sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.STATS, {});
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail data karyawan berdasarkan ID' })
  findOne(@Param('id') id: string) {
    return sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.FIND_BY_ID, { id });
  }

  @Post()
  @ApiOperation({ summary: 'Tambah karyawan baru beserta akun login (HRD)' })
  async create(@Body() dto: CreateEmployeeDto) {
    const { password, role, ...employeePayload } = dto;

    const employee = await sendRpc(
      this.employeeClient,
      EMPLOYEE_PATTERNS.CREATE,
      employeePayload,
    );

    try {
      const account = await sendRpc(this.authClient, AUTH_PATTERNS.REGISTER_USER, {
        email: employee.email,
        password,
        role: role ?? Role.EMPLOYEE,
        employeeId: employee.id,
      });

      return {
        ...employee,
        account,
      };
    } catch (err) {
      // Compensating rollback so we don't leave an employee record without login credentials
      await sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.HARD_DELETE, {
        id: employee.id,
      }).catch(() => undefined);
      throw err;
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Perbarui data master karyawan (HRD)' })
  async update(@Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    const updated = await sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.UPDATE, {
      id,
      ...dto,
    });

    if (dto.email !== undefined || dto.employmentStatus !== undefined) {
      await sendRpc(this.authClient, AUTH_PATTERNS.UPDATE_USER_STATUS, {
        employeeId: updated.id,
        email: dto.email,
        isActive:
          dto.employmentStatus !== undefined
            ? dto.employmentStatus !== EmploymentStatus.INACTIVE
            : undefined,
      }).catch(() => undefined);
    }

    // Keep attendance snapshot labels in sync when name, code, or department changes
    this.attendanceClient.emit(ATTENDANCE_PATTERNS.SYNC_EMPLOYEE, {
      employeeId: updated.id,
      employeeCode: updated.employeeCode,
      employeeName: updated.fullName,
      departmentName: updated.department?.name || '-',
    });

    return updated;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Nonaktifkan dan hapus (soft delete) data karyawan (HRD)' })
  async remove(@Param('id') id: string) {
    const result = await sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.DELETE, { id });
    await sendRpc(this.authClient, AUTH_PATTERNS.DELETE_USER_BY_EMPLOYEE, {
      employeeId: id,
    }).catch(() => undefined);
    return result;
  }
}

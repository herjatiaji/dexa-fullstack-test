import { Body, Controller, Get, Inject, Post, UseGuards } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EMPLOYEE_PATTERNS, Role, SERVICE_TOKENS } from '@dexa/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { sendRpc } from '../common/rpc-client.util';
import { CreateDepartmentDto } from './dto/employee.dto';

@ApiTags('Departments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('departments')
export class DepartmentsController {
  constructor(
    @Inject(SERVICE_TOKENS.EMPLOYEE_SERVICE)
    private readonly employeeClient: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Daftar seluruh departemen' })
  findAll() {
    return sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.LIST_DEPARTMENTS, {});
  }

  @Post()
  @Roles(Role.HR_ADMIN)
  @ApiOperation({ summary: 'Tambah departemen baru (HRD)' })
  create(@Body() dto: CreateDepartmentDto) {
    return sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.CREATE_DEPARTMENT, dto);
  }
}

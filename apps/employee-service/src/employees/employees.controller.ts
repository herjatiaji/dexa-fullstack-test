import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EMPLOYEE_PATTERNS } from '@dexa/shared';
import {
  CreateDepartmentPayload,
  CreateEmployeePayload,
  EmployeesService,
  FindEmployeesQuery,
  UpdateEmployeePayload,
} from './employees.service';

@Controller()
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @MessagePattern(EMPLOYEE_PATTERNS.LIST_DEPARTMENTS)
  listDepartments() {
    return this.employeesService.listDepartments();
  }

  @MessagePattern(EMPLOYEE_PATTERNS.CREATE_DEPARTMENT)
  createDepartment(@Payload() payload: CreateDepartmentPayload) {
    return this.employeesService.createDepartment(payload);
  }

  @MessagePattern(EMPLOYEE_PATTERNS.FIND_ALL)
  findAll(@Payload() query: FindEmployeesQuery) {
    return this.employeesService.findAll(query || {});
  }

  @MessagePattern(EMPLOYEE_PATTERNS.FIND_BY_ID)
  findById(@Payload() payload: { id: string }) {
    return this.employeesService.findById(payload.id);
  }

  @MessagePattern(EMPLOYEE_PATTERNS.CREATE)
  create(@Payload() payload: CreateEmployeePayload) {
    return this.employeesService.create(payload);
  }

  @MessagePattern(EMPLOYEE_PATTERNS.UPDATE)
  update(@Payload() payload: UpdateEmployeePayload) {
    return this.employeesService.update(payload);
  }

  @MessagePattern(EMPLOYEE_PATTERNS.DELETE)
  remove(@Payload() payload: { id: string }) {
    return this.employeesService.remove(payload.id);
  }

  @MessagePattern(EMPLOYEE_PATTERNS.HARD_DELETE)
  hardDelete(@Payload() payload: { id: string }) {
    return this.employeesService.hardDelete(payload.id);
  }

  @MessagePattern(EMPLOYEE_PATTERNS.STATS)
  stats() {
    return this.employeesService.getStats();
  }

  @MessagePattern(EMPLOYEE_PATTERNS.HEALTH)
  health() {
    return this.employeesService.health();
  }
}

import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { ATTENDANCE_PATTERNS, EmployeeSnapshotPayload } from '@dexa/shared';
import {
  AttendanceService,
  CheckInPayload,
  CheckOutPayload,
  FindAttendancesQuery,
  MyHistoryQuery,
  UpdateSettingsPayload,
} from './attendance.service';

@Controller()
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @MessagePattern(ATTENDANCE_PATTERNS.CHECK_IN)
  checkIn(@Payload() payload: CheckInPayload) {
    return this.attendanceService.checkIn(payload);
  }

  @MessagePattern(ATTENDANCE_PATTERNS.CHECK_OUT)
  checkOut(@Payload() payload: CheckOutPayload) {
    return this.attendanceService.checkOut(payload);
  }

  @MessagePattern(ATTENDANCE_PATTERNS.GET_TODAY)
  getToday(@Payload() payload: { employeeId: string }) {
    return this.attendanceService.getToday(payload.employeeId);
  }

  @MessagePattern(ATTENDANCE_PATTERNS.MY_HISTORY)
  getMyHistory(@Payload() query: MyHistoryQuery) {
    return this.attendanceService.getMyHistory(query);
  }

  @MessagePattern(ATTENDANCE_PATTERNS.FIND_ALL)
  findAll(@Payload() query: FindAttendancesQuery) {
    return this.attendanceService.findAll(query || {});
  }

  @MessagePattern(ATTENDANCE_PATTERNS.EXPORT)
  getExportData(@Payload() query: FindAttendancesQuery) {
    return this.attendanceService.getExportData(query || {});
  }

  @MessagePattern(ATTENDANCE_PATTERNS.FIND_BY_ID)
  findById(@Payload() payload: { id: string }) {
    return this.attendanceService.findById(payload.id);
  }

  @MessagePattern(ATTENDANCE_PATTERNS.DASHBOARD)
  getDashboardSummary(@Payload() payload: { activeEmployeeCount: number }) {
    return this.attendanceService.getDashboardSummary(payload.activeEmployeeCount || 0);
  }

  @MessagePattern(ATTENDANCE_PATTERNS.GET_SETTINGS)
  getSettings() {
    return this.attendanceService.getSettings();
  }

  @MessagePattern(ATTENDANCE_PATTERNS.UPDATE_SETTINGS)
  updateSettings(@Payload() payload: UpdateSettingsPayload) {
    return this.attendanceService.updateSettings(payload);
  }

  @EventPattern(ATTENDANCE_PATTERNS.SYNC_EMPLOYEE)
  syncEmployeeSnapshot(@Payload() payload: EmployeeSnapshotPayload) {
    return this.attendanceService.syncEmployeeSnapshot(payload);
  }

  @MessagePattern(ATTENDANCE_PATTERNS.HEALTH)
  health() {
    return this.attendanceService.health();
  }
}

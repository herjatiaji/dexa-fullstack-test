import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import {
  AttendanceStatus,
  EmployeeSnapshotPayload,
  PaginatedResult,
  throwRpcError,
} from '@dexa/shared';
import { Attendance } from '../entities/attendance.entity';
import { WorkScheduleSetting } from '../entities/work-schedule-setting.entity';

export interface CheckInPayload {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  photoUrl: string;
  notes?: string | null;
}

export interface CheckOutPayload {
  employeeId: string;
  photoUrl?: string | null;
  notes?: string | null;
}

export interface MyHistoryQuery {
  employeeId: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface FindAttendancesQuery {
  startDate?: string;
  endDate?: string;
  employeeId?: string;
  department?: string;
  status?: AttendanceStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface UpdateSettingsPayload {
  workStartTime?: string;
  workEndTime?: string;
  lateToleranceMinutes?: number;
  timezone?: string;
  updatedBy?: string;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepo: Repository<Attendance>,
    @InjectRepository(WorkScheduleSetting)
    private readonly settingRepo: Repository<WorkScheduleSetting>,
    private readonly dataSource: DataSource,
  ) {}

  private getZonedDateParts(date: Date, timeZone: string) {
    let validTz = timeZone;
    try {
      new Intl.DateTimeFormat('en-CA', { timeZone: validTz });
    } catch {
      validTz = 'Asia/Jakarta';
    }

    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: validTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const parts = Object.fromEntries(
      formatter.formatToParts(date).map((part) => [part.type, part.value]),
    );
    const hour = Number(parts.hour === '24' ? '0' : parts.hour);
    const minute = Number(parts.minute);

    return {
      dateString: `${parts.year}-${parts.month}-${parts.day}`,
      minutesOfDay: hour * 60 + minute,
    };
  }

  private parseTimeToMinutes(timeStr: string): number {
    const [hourStr, minuteStr] = timeStr.split(':');
    return Number(hourStr) * 60 + Number(minuteStr);
  }

  async getSettings(): Promise<WorkScheduleSetting> {
    let setting = await this.settingRepo.findOne({ where: { id: 1 } });
    if (!setting) {
      setting = this.settingRepo.create({
        id: 1,
        workStartTime: process.env.WORK_START_TIME || '09:00',
        workEndTime: process.env.WORK_END_TIME || '17:00',
        lateToleranceMinutes: Number(process.env.LATE_TOLERANCE_MINUTES) || 0,
        timezone: process.env.ATTENDANCE_TIMEZONE || 'Asia/Jakarta',
        updatedBy: null,
      });
      setting = await this.settingRepo.save(setting);
    }
    return setting;
  }

  async updateSettings(payload: UpdateSettingsPayload): Promise<WorkScheduleSetting> {
    const setting = await this.getSettings();

    if (payload.workStartTime !== undefined) {
      if (!TIME_PATTERN.test(payload.workStartTime)) {
        throwRpcError(400, 'Format jam masuk harus HH:mm (contoh: 09:00)', 'Bad Request');
      }
      setting.workStartTime = payload.workStartTime;
    }

    if (payload.workEndTime !== undefined) {
      if (!TIME_PATTERN.test(payload.workEndTime)) {
        throwRpcError(400, 'Format jam pulang harus HH:mm (contoh: 17:00)', 'Bad Request');
      }
      setting.workEndTime = payload.workEndTime;
    }

    if (payload.lateToleranceMinutes !== undefined) {
      const tolerance = Number(payload.lateToleranceMinutes);
      if (Number.isNaN(tolerance) || tolerance < 0 || tolerance > 180) {
        throwRpcError(400, 'Toleransi keterlambatan harus antara 0 hingga 180 menit', 'Bad Request');
      }
      setting.lateToleranceMinutes = tolerance;
    }

    if (payload.timezone !== undefined && payload.timezone.trim()) {
      try {
        new Intl.DateTimeFormat('en-CA', { timeZone: payload.timezone.trim() });
      } catch {
        throwRpcError(400, 'Zona waktu tidak valid', 'Bad Request');
      }
      setting.timezone = payload.timezone.trim();
    }

    if (this.parseTimeToMinutes(setting.workEndTime) <= this.parseTimeToMinutes(setting.workStartTime)) {
      throwRpcError(400, 'Jam pulang harus lebih akhir dari jam masuk', 'Bad Request');
    }

    if (payload.updatedBy) {
      setting.updatedBy = payload.updatedBy;
    }

    return this.settingRepo.save(setting);
  }

  async checkIn(payload: CheckInPayload) {
    const settings = await this.getSettings();
    const now = new Date();
    const { dateString, minutesOfDay } = this.getZonedDateParts(now, settings.timezone);

    const existing = await this.attendanceRepo.findOne({
      where: {
        employeeId: payload.employeeId,
        attendanceDate: dateString,
      },
    });

    if (existing) {
      throwRpcError(409, 'Anda sudah melakukan check-in hari ini', 'Conflict');
    }

    const deadlineMinutes =
      this.parseTimeToMinutes(settings.workStartTime) + settings.lateToleranceMinutes;
    const isLate = minutesOfDay > deadlineMinutes;

    const record = this.attendanceRepo.create({
      employeeId: payload.employeeId,
      employeeCode: payload.employeeCode,
      employeeName: payload.employeeName,
      departmentName: payload.departmentName,
      attendanceDate: dateString,
      checkInTime: now,
      checkInPhotoUrl: payload.photoUrl,
      checkInNotes: payload.notes?.trim() || null,
      isLate,
      status: isLate ? AttendanceStatus.LATE : AttendanceStatus.PRESENT,
    });

    return this.attendanceRepo.save(record);
  }

  async checkOut(payload: CheckOutPayload) {
    const settings = await this.getSettings();
    const now = new Date();
    const { dateString } = this.getZonedDateParts(now, settings.timezone);

    const record = await this.attendanceRepo.findOne({
      where: {
        employeeId: payload.employeeId,
        attendanceDate: dateString,
      },
    });

    if (!record) {
      throwRpcError(400, 'Anda belum melakukan check-in hari ini', 'Bad Request');
    }

    if (record.checkOutTime) {
      throwRpcError(409, 'Anda sudah melakukan check-out hari ini', 'Conflict');
    }

    const diffMs = Math.max(0, now.getTime() - new Date(record.checkInTime).getTime());
    record.checkOutTime = now;
    record.checkOutPhotoUrl = payload.photoUrl || null;
    record.checkOutNotes = payload.notes?.trim() || null;
    record.workDurationMinutes = Math.round(diffMs / 60000);
    record.status = AttendanceStatus.CHECKED_OUT;

    return this.attendanceRepo.save(record);
  }

  async getToday(employeeId: string) {
    const settings = await this.getSettings();
    const { dateString } = this.getZonedDateParts(new Date(), settings.timezone);

    const attendance = await this.attendanceRepo.findOne({
      where: { employeeId, attendanceDate: dateString },
    });

    return {
      date: dateString,
      attendance: attendance || null,
      schedule: settings,
    };
  }

  async getMyHistory(query: MyHistoryQuery) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

    const baseQb = this.attendanceRepo
      .createQueryBuilder('attendance')
      .where('attendance.employeeId = :employeeId', { employeeId: query.employeeId });

    if (query.startDate) {
      baseQb.andWhere('attendance.attendanceDate >= :startDate', { startDate: query.startDate });
    }
    if (query.endDate) {
      baseQb.andWhere('attendance.attendanceDate <= :endDate', { endDate: query.endDate });
    }

    const allMatched = await baseQb.clone().getMany();
    const totalDays = allMatched.length;
    const lateDays = allMatched.filter((item) => item.isLate).length;
    const onTimeDays = totalDays - lateDays;
    const completed = allMatched.filter((item) => item.workDurationMinutes !== null);
    const avgWorkMinutes = completed.length
      ? Math.round(
          completed.reduce((sum, item) => sum + (item.workDurationMinutes || 0), 0) /
            completed.length,
        )
      : 0;

    const [items, total] = await baseQb
      .orderBy('attendance.attendanceDate', 'DESC')
      .addOrderBy('attendance.checkInTime', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      items,
      summary: {
        totalDays,
        onTimeDays,
        lateDays,
        avgWorkMinutes,
      },
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  private applyMonitoringFilters(
    qb: SelectQueryBuilder<Attendance>,
    query: FindAttendancesQuery,
  ) {
    if (query.startDate) {
      qb.andWhere('attendance.attendanceDate >= :startDate', { startDate: query.startDate });
    }
    if (query.endDate) {
      qb.andWhere('attendance.attendanceDate <= :endDate', { endDate: query.endDate });
    }
    if (query.employeeId) {
      qb.andWhere('attendance.employeeId = :employeeId', { employeeId: query.employeeId });
    }
    if (query.department?.trim()) {
      qb.andWhere('LOWER(attendance.departmentName) = :department', {
        department: query.department.trim().toLowerCase(),
      });
    }
    if (query.status) {
      qb.andWhere('attendance.status = :status', { status: query.status });
    }
    if (query.search?.trim()) {
      const keyword = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(attendance.employeeName) LIKE :keyword OR LOWER(attendance.employeeCode) LIKE :keyword OR LOWER(attendance.departmentName) LIKE :keyword)',
        { keyword },
      );
    }
    return qb;
  }

  async findAll(query: FindAttendancesQuery): Promise<PaginatedResult<Attendance>> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

    const qb = this.applyMonitoringFilters(
      this.attendanceRepo.createQueryBuilder('attendance'),
      query,
    );

    const [items, total] = await qb
      .orderBy('attendance.attendanceDate', 'DESC')
      .addOrderBy('attendance.checkInTime', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getExportData(query: FindAttendancesQuery): Promise<Attendance[]> {
    const qb = this.applyMonitoringFilters(
      this.attendanceRepo.createQueryBuilder('attendance'),
      query,
    );

    return qb
      .orderBy('attendance.attendanceDate', 'DESC')
      .addOrderBy('attendance.checkInTime', 'DESC')
      .getMany();
  }

  async findById(id: string) {
    const record = await this.attendanceRepo.findOne({ where: { id } });
    if (!record) {
      throwRpcError(404, 'Data absensi tidak ditemukan', 'Not Found');
    }
    return record;
  }

  async getDashboardSummary(activeEmployeeCount: number) {
    const settings = await this.getSettings();
    const { dateString } = this.getZonedDateParts(new Date(), settings.timezone);

    const todayRecords = await this.attendanceRepo.find({
      where: { attendanceDate: dateString },
      order: { checkInTime: 'DESC' },
    });

    const checkedInToday = todayRecords.length;
    const lateToday = todayRecords.filter((item) => item.isLate).length;
    const onTimeToday = checkedInToday - lateToday;
    const checkedOutToday = todayRecords.filter(
      (item) => item.status === AttendanceStatus.CHECKED_OUT,
    ).length;
    const notCheckedInToday = Math.max(0, activeEmployeeCount - checkedInToday);

    const recentAttendances = await this.attendanceRepo.find({
      order: { checkInTime: 'DESC' },
      take: 8,
    });

    return {
      date: dateString,
      schedule: settings,
      summary: {
        activeEmployeeCount,
        checkedInToday,
        onTimeToday,
        lateToday,
        checkedOutToday,
        notCheckedInToday,
      },
      recentAttendances,
    };
  }

  async syncEmployeeSnapshot(payload: EmployeeSnapshotPayload) {
    await this.attendanceRepo.update(
      { employeeId: payload.employeeId },
      {
        employeeCode: payload.employeeCode,
        employeeName: payload.employeeName,
        departmentName: payload.departmentName,
      },
    );
    return { synced: true };
  }

  async health() {
    await this.dataSource.query('SELECT 1');
    return {
      service: 'attendance-service',
      status: 'ok',
      database: 'connected',
    };
  }
}

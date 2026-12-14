import { RpcException } from '@nestjs/microservices';
import { AttendanceStatus } from '@dexa/shared';
import { AttendanceService } from './attendance.service';

describe('AttendanceService', () => {
  const attendanceRepo = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn((v) => Promise.resolve({ id: 'att-1', ...v })),
    update: jest.fn(),
  };

  const settingRepo = {
    findOne: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn((v) => Promise.resolve(v)),
  };

  const dataSource = {
    query: jest.fn().mockResolvedValue([{ 1: 1 }]),
  };

  let service: AttendanceService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AttendanceService(attendanceRepo as any, settingRepo as any, dataSource as any);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('marks check-in as PRESENT when within workStartTime + lateToleranceMinutes', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-14T09:10:00+07:00'));

    settingRepo.findOne.mockResolvedValue({
      id: 1,
      workStartTime: '09:00',
      workEndTime: '17:00',
      lateToleranceMinutes: 15,
      timezone: 'Asia/Jakarta',
    });
    attendanceRepo.findOne.mockResolvedValue(null);

    const record = await service.checkIn({
      employeeId: 'emp-1',
      employeeCode: 'DX-2026-002',
      employeeName: 'Budi Santoso',
      departmentName: 'Engineering',
      photoUrl: '/uploads/attendance/test.jpg',
    });

    expect(record.isLate).toBe(false);
    expect(record.status).toBe(AttendanceStatus.PRESENT);
    expect(record.attendanceDate).toBe('2026-12-14');
  });

  it('marks check-in as LATE when past workStartTime + lateToleranceMinutes', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-14T09:20:00+07:00'));

    settingRepo.findOne.mockResolvedValue({
      id: 1,
      workStartTime: '09:00',
      workEndTime: '17:00',
      lateToleranceMinutes: 15,
      timezone: 'Asia/Jakarta',
    });
    attendanceRepo.findOne.mockResolvedValue(null);

    const record = await service.checkIn({
      employeeId: 'emp-1',
      employeeCode: 'DX-2026-002',
      employeeName: 'Budi Santoso',
      departmentName: 'Engineering',
      photoUrl: '/uploads/attendance/test.jpg',
    });

    expect(record.isLate).toBe(true);
    expect(record.status).toBe(AttendanceStatus.LATE);
  });

  it('prevents duplicate check-in on the same date', async () => {
    settingRepo.findOne.mockResolvedValue({
      id: 1,
      workStartTime: '09:00',
      workEndTime: '17:00',
      lateToleranceMinutes: 0,
      timezone: 'Asia/Jakarta',
    });
    attendanceRepo.findOne.mockResolvedValue({ id: 'already-checked-in' });

    await expect(
      service.checkIn({
        employeeId: 'emp-1',
        employeeCode: 'DX-2026-002',
        employeeName: 'Budi Santoso',
        departmentName: 'Engineering',
        photoUrl: '/uploads/attendance/test.jpg',
      }),
    ).rejects.toThrow(RpcException);
  });

  it('calculates work duration and marks status CHECKED_OUT on check-out', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-14T17:30:00+07:00'));

    settingRepo.findOne.mockResolvedValue({
      id: 1,
      workStartTime: '09:00',
      workEndTime: '17:00',
      lateToleranceMinutes: 0,
      timezone: 'Asia/Jakarta',
    });
    attendanceRepo.findOne.mockResolvedValue({
      id: 'att-1',
      employeeId: 'emp-1',
      attendanceDate: '2026-12-14',
      checkInTime: new Date('2026-12-14T08:30:00+07:00'),
      checkOutTime: null,
      status: AttendanceStatus.PRESENT,
    });

    const record = await service.checkOut({
      employeeId: 'emp-1',
      notes: 'Selesai',
    });

    expect(record.status).toBe(AttendanceStatus.CHECKED_OUT);
    expect(record.workDurationMinutes).toBe(540);
  });

  it('rejects work schedule update when end time is not after start time', async () => {
    settingRepo.findOne.mockResolvedValue({
      id: 1,
      workStartTime: '09:00',
      workEndTime: '17:00',
      lateToleranceMinutes: 0,
      timezone: 'Asia/Jakarta',
    });

    await expect(
      service.updateSettings({
        workStartTime: '17:00',
        workEndTime: '09:00',
      }),
    ).rejects.toThrow(RpcException);
  });
});

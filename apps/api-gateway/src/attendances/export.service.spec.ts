import { AttendanceExportService } from './export.service';

describe('AttendanceExportService', () => {
  const service = new AttendanceExportService();

  const sampleRows = [
    {
      attendanceDate: '2026-12-14',
      employeeCode: 'DX-2026-002',
      employeeName: 'Employee1',
      departmentName: 'Engineering',
      checkInTime: '2026-12-14T01:45:00.000Z',
      checkOutTime: '2026-12-14T10:15:00.000Z',
      status: 'CHECKED_OUT',
      isLate: false,
      workDurationMinutes: 510,
      checkInNotes: 'Sprint task, review PR',
      checkOutNotes: 'Selesai',
      checkInPhotoUrl: '/uploads/samples/wfh-employee-1.jpg',
    },
  ];

  it('generates properly escaped CSV with UTF-8 BOM', () => {
    const csv = service.toCsv(sampleRows);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('DX-2026-002');
    expect(csv).toContain('"Sprint task, review PR"');
  });

  it('generates a valid Excel workbook buffer', async () => {
    const buffer = await service.toExcelBuffer(sampleRows);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    // XLSX files are ZIP archives starting with PK
    expect(buffer.subarray(0, 2).toString()).toBe('PK');
  });
});

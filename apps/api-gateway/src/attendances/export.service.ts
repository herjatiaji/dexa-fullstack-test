import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';

export interface AttendanceExportRow {
  attendanceDate: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  checkInTime: string | Date;
  checkOutTime: string | Date | null;
  status: string;
  isLate: boolean;
  workDurationMinutes: number | null;
  checkInNotes: string | null;
  checkOutNotes: string | null;
  checkInPhotoUrl: string;
}

@Injectable()
export class AttendanceExportService {
  private formatTimeWib(value: string | Date | null): string {
    if (!value) return '-';
    const date = new Date(value);
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  }

  private formatDuration(minutes: number | null): string {
    if (minutes === null || minutes === undefined) return '-';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}j ${mins}m`;
  }

  private formatStatus(status: string, isLate: boolean): string {
    if (status === 'CHECKED_OUT') {
      return isLate ? 'Selesai (Terlambat)' : 'Selesai (Tepat Waktu)';
    }
    if (status === 'LATE') return 'Terlambat';
    return 'Hadir (Tepat Waktu)';
  }

  toCsv(rows: AttendanceExportRow[]): string {
    const headers = [
      'Tanggal',
      'Kode Karyawan',
      'Nama Karyawan',
      'Departemen',
      'Check-In (WIB)',
      'Check-Out (WIB)',
      'Durasi Kerja',
      'Status',
      'Catatan Check-In',
      'Catatan Check-Out',
      'URL Foto Bukti',
    ];

    const escapeCell = (val: string) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [
      headers.map(escapeCell).join(','),
      ...rows.map((row) =>
        [
          row.attendanceDate,
          row.employeeCode,
          row.employeeName,
          row.departmentName,
          this.formatTimeWib(row.checkInTime),
          this.formatTimeWib(row.checkOutTime),
          this.formatDuration(row.workDurationMinutes),
          this.formatStatus(row.status, row.isLate),
          row.checkInNotes || '-',
          row.checkOutNotes || '-',
          row.checkInPhotoUrl,
        ]
          .map(escapeCell)
          .join(','),
      ),
    ];

    return `\uFEFF${lines.join('\r\n')}`;
  }

  async toExcelBuffer(rows: AttendanceExportRow[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Dexa Group WFH Attendance System';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Laporan Absensi WFH');
    sheet.columns = [
      { header: 'Tanggal', key: 'attendanceDate', width: 14 },
      { header: 'Kode Karyawan', key: 'employeeCode', width: 16 },
      { header: 'Nama Karyawan', key: 'employeeName', width: 24 },
      { header: 'Departemen', key: 'departmentName', width: 18 },
      { header: 'Check-In (WIB)', key: 'checkIn', width: 15 },
      { header: 'Check-Out (WIB)', key: 'checkOut', width: 15 },
      { header: 'Durasi Kerja', key: 'duration', width: 14 },
      { header: 'Status', key: 'status', width: 22 },
      { header: 'Catatan Check-In', key: 'checkInNotes', width: 28 },
      { header: 'Catatan Check-Out', key: 'checkOutNotes', width: 28 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F4C81' },
    };

    for (const row of rows) {
      sheet.addRow({
        attendanceDate: row.attendanceDate,
        employeeCode: row.employeeCode,
        employeeName: row.employeeName,
        departmentName: row.departmentName,
        checkIn: this.formatTimeWib(row.checkInTime),
        checkOut: this.formatTimeWib(row.checkOutTime),
        duration: this.formatDuration(row.workDurationMinutes),
        status: this.formatStatus(row.status, row.isLate),
        checkInNotes: row.checkInNotes || '-',
        checkOutNotes: row.checkOutNotes || '-',
      });
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }
}

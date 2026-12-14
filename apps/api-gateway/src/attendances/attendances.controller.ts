import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Response } from 'express';
import {
  ATTENDANCE_PATTERNS,
  AuthJwtPayload,
  EMPLOYEE_PATTERNS,
  Role,
  SERVICE_TOKENS,
} from '@dexa/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { sendRpc } from '../common/rpc-client.util';
import { createAttendanceUploadOptions, safeUnlinkFile } from '../common/upload.config';
import {
  AttendanceNoteDto,
  ExportAttendanceQueryDto,
  MonitoringQueryDto,
  MyHistoryQueryDto,
  UpdateWorkScheduleDto,
} from './dto/attendance.dto';
import { AttendanceExportService } from './export.service';

@ApiTags('Attendances')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendances')
export class AttendancesController {
  constructor(
    @Inject(SERVICE_TOKENS.ATTENDANCE_SERVICE)
    private readonly attendanceClient: ClientProxy,
    @Inject(SERVICE_TOKENS.EMPLOYEE_SERVICE)
    private readonly employeeClient: ClientProxy,
    private readonly exportService: AttendanceExportService,
  ) {}

  @Get('settings')
  @ApiOperation({ summary: 'Ambil pengaturan jam kerja WFH aktif' })
  getSettings() {
    return sendRpc(this.attendanceClient, ATTENDANCE_PATTERNS.GET_SETTINGS, {});
  }

  @Patch('settings')
  @Roles(Role.HR_ADMIN)
  @ApiOperation({ summary: 'Perbarui pengaturan jam kerja WFH (HRD)' })
  updateSettings(
    @CurrentUser() user: AuthJwtPayload,
    @Body() dto: UpdateWorkScheduleDto,
  ) {
    return sendRpc(this.attendanceClient, ATTENDANCE_PATTERNS.UPDATE_SETTINGS, {
      ...dto,
      updatedBy: user.email,
    });
  }

  @Get('today')
  @Roles(Role.EMPLOYEE)
  @ApiOperation({ summary: 'Status absensi WFH karyawan hari ini' })
  getToday(@CurrentUser() user: AuthJwtPayload) {
    if (!user.employeeId) {
      throw new BadRequestException('Akun ini tidak terhubung dengan data karyawan');
    }
    return sendRpc(this.attendanceClient, ATTENDANCE_PATTERNS.GET_TODAY, {
      employeeId: user.employeeId,
    });
  }

  @Post('check-in')
  @Roles(Role.EMPLOYEE)
  @UseInterceptors(FileInterceptor('photo', createAttendanceUploadOptions()))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['photo'],
      properties: {
        photo: { type: 'string', format: 'binary', description: 'Foto bukti WFH (JPG/PNG/WebP, maks 5MB)' },
        notes: { type: 'string', description: 'Catatan aktivitas WFH (opsional)' },
      },
    },
  })
  @ApiOperation({ summary: 'Check-In absensi WFH karyawan beserta upload foto bukti' })
  async checkIn(
    @CurrentUser() user: AuthJwtPayload,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: AttendanceNoteDto,
  ) {
    if (!file) {
      throw new BadRequestException('Foto bukti WFH wajib dilampirkan saat check-in');
    }

    if (!user.employeeId) {
      safeUnlinkFile(file.path);
      throw new BadRequestException('Akun ini tidak terhubung dengan data karyawan');
    }

    try {
      const employee = await sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.FIND_BY_ID, {
        id: user.employeeId,
      });

      const photoUrl = `/uploads/attendance/${file.filename}`;

      return await sendRpc(this.attendanceClient, ATTENDANCE_PATTERNS.CHECK_IN, {
        employeeId: employee.id,
        employeeCode: employee.employeeCode,
        employeeName: employee.fullName,
        departmentName: employee.department?.name || '-',
        photoUrl,
        notes: dto.notes,
      });
    } catch (err) {
      safeUnlinkFile(file.path);
      throw err;
    }
  }

  @Post('check-out')
  @Roles(Role.EMPLOYEE)
  @UseInterceptors(FileInterceptor('photo', createAttendanceUploadOptions()))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        photo: { type: 'string', format: 'binary', description: 'Foto bukti check-out (opsional)' },
        notes: { type: 'string', description: 'Ringkasan pekerjaan hari ini (opsional)' },
      },
    },
  })
  @ApiOperation({ summary: 'Check-Out absensi WFH karyawan' })
  async checkOut(
    @CurrentUser() user: AuthJwtPayload,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: AttendanceNoteDto,
  ) {
    if (!user.employeeId) {
      safeUnlinkFile(file?.path);
      throw new BadRequestException('Akun ini tidak terhubung dengan data karyawan');
    }

    try {
      const photoUrl = file ? `/uploads/attendance/${file.filename}` : null;
      return await sendRpc(this.attendanceClient, ATTENDANCE_PATTERNS.CHECK_OUT, {
        employeeId: user.employeeId,
        photoUrl,
        notes: dto.notes,
      });
    } catch (err) {
      safeUnlinkFile(file?.path);
      throw err;
    }
  }

  @Get('my-history')
  @Roles(Role.EMPLOYEE)
  @ApiOperation({ summary: 'Riwayat absensi WFH pribadi karyawan' })
  myHistory(
    @CurrentUser() user: AuthJwtPayload,
    @Query() query: MyHistoryQueryDto,
  ) {
    if (!user.employeeId) {
      throw new BadRequestException('Akun ini tidak terhubung dengan data karyawan');
    }
    return sendRpc(this.attendanceClient, ATTENDANCE_PATTERNS.MY_HISTORY, {
      ...query,
      employeeId: user.employeeId,
    });
  }

  @Get('dashboard')
  @Roles(Role.HR_ADMIN)
  @ApiOperation({ summary: 'Ringkasan KPI absensi hari ini dan statistik karyawan (HRD)' })
  async dashboard() {
    const employeeStats = await sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.STATS, {});
    const attendanceDashboard = await sendRpc(
      this.attendanceClient,
      ATTENDANCE_PATTERNS.DASHBOARD,
      { activeEmployeeCount: employeeStats.active || 0 },
    );

    return {
      ...attendanceDashboard,
      employeeStats,
    };
  }

  @Get('export')
  @Roles(Role.HR_ADMIN)
  @ApiOperation({ summary: 'Export laporan absensi karyawan ke CSV atau Excel (HRD)' })
  async export(
    @Query() query: ExportAttendanceQueryDto,
    @Res() res: Response,
  ) {
    const { format = 'xlsx', ...filters } = query;
    const rows = await sendRpc(
      this.attendanceClient,
      ATTENDANCE_PATTERNS.EXPORT,
      filters,
    );

    const dateTag = new Date().toISOString().slice(0, 10);

    if (format === 'csv') {
      const csv = this.exportService.toCsv(rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="laporan-absensi-wfh-${dateTag}.csv"`,
      );
      res.send(csv);
      return;
    }

    const buffer = await this.exportService.toExcelBuffer(rows);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="laporan-absensi-wfh-${dateTag}.xlsx"`,
    );
    res.send(buffer);
  }

  // Strictly view-only monitoring endpoints for HRD (no edit/delete routes exist)
  @Get()
  @Roles(Role.HR_ADMIN)
  @ApiOperation({ summary: 'Monitoring absensi seluruh karyawan - View Only (HRD)' })
  findAll(@Query() query: MonitoringQueryDto) {
    return sendRpc(this.attendanceClient, ATTENDANCE_PATTERNS.FIND_ALL, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail satu catatan absensi beserta bukti foto (View Only)' })
  async findOne(@Param('id') id: string, @CurrentUser() user: AuthJwtPayload) {
    const record = await sendRpc(this.attendanceClient, ATTENDANCE_PATTERNS.FIND_BY_ID, {
      id,
    });

    if (user.role !== Role.HR_ADMIN && record.employeeId !== user.employeeId) {
      throw new ForbiddenException('Anda tidak memiliki izin melihat catatan absensi ini');
    }

    return record;
  }
}

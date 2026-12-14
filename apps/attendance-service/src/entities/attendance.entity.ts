import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AttendanceStatus } from '@dexa/shared';

@Entity('attendances')
@Index(['employeeId', 'attendanceDate'], { unique: true })
export class Attendance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'employee_id', type: 'char', length: 36 })
  employeeId: string;

  @Column({ name: 'employee_code', type: 'varchar', length: 30 })
  employeeCode: string;

  @Column({ name: 'employee_name', type: 'varchar', length: 150 })
  employeeName: string;

  @Column({ name: 'department_name', type: 'varchar', length: 100 })
  departmentName: string;

  @Index()
  @Column({ name: 'attendance_date', type: 'date' })
  attendanceDate: string;

  @Column({ name: 'check_in_time', type: 'datetime' })
  checkInTime: Date;

  @Column({ name: 'check_in_photo_url', type: 'varchar', length: 255 })
  checkInPhotoUrl: string;

  @Column({ name: 'check_in_notes', type: 'text', nullable: true })
  checkInNotes: string | null;

  @Column({ name: 'check_out_time', type: 'datetime', nullable: true })
  checkOutTime: Date | null;

  @Column({ name: 'check_out_photo_url', type: 'varchar', length: 255, nullable: true })
  checkOutPhotoUrl: string | null;

  @Column({ name: 'check_out_notes', type: 'text', nullable: true })
  checkOutNotes: string | null;

  @Column({ name: 'is_late', type: 'boolean', default: false })
  isLate: boolean;

  @Index()
  @Column({
    type: 'enum',
    enum: AttendanceStatus,
    default: AttendanceStatus.PRESENT,
  })
  status: AttendanceStatus;

  @Column({ name: 'work_duration_minutes', type: 'int', nullable: true })
  workDurationMinutes: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

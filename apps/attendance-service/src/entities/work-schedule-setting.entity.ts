import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('work_schedule_settings')
export class WorkScheduleSetting {
  @PrimaryColumn({ type: 'int', default: 1 })
  id: number;

  @Column({ name: 'work_start_time', type: 'varchar', length: 5, default: '09:00' })
  workStartTime: string;

  @Column({ name: 'work_end_time', type: 'varchar', length: 5, default: '17:00' })
  workEndTime: string;

  @Column({ name: 'late_tolerance_minutes', type: 'int', default: 0 })
  lateToleranceMinutes: number;

  @Column({ type: 'varchar', length: 50, default: 'Asia/Jakarta' })
  timezone: string;

  @Column({ name: 'updated_by', type: 'varchar', length: 150, nullable: true })
  updatedBy: string | null;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmConfig } from '@dexa/shared';
import { AttendanceController } from './attendance/attendance.controller';
import { AttendanceService } from './attendance/attendance.service';
import { Attendance } from './entities/attendance.entity';
import { WorkScheduleSetting } from './entities/work-schedule-setting.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () =>
        createTypeOrmConfig({
          databaseName: process.env.ATTENDANCE_DB_NAME || 'dexa_attendance',
          entities: [Attendance, WorkScheduleSetting],
        }),
    }),
    TypeOrmModule.forFeature([Attendance, WorkScheduleSetting]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
})
export class AppModule {}

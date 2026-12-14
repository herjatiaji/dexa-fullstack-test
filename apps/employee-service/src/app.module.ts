import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmConfig } from '@dexa/shared';
import { EmployeesController } from './employees/employees.controller';
import { EmployeesService } from './employees/employees.service';
import { Department } from './entities/department.entity';
import { Employee } from './entities/employee.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () =>
        createTypeOrmConfig({
          databaseName: process.env.EMPLOYEE_DB_NAME || 'dexa_employee',
          entities: [Department, Employee],
        }),
    }),
    TypeOrmModule.forFeature([Department, Employee]),
  ],
  controllers: [EmployeesController],
  providers: [EmployeesService],
})
export class AppModule {}

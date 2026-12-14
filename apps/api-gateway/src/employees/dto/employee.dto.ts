import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { EmploymentStatus, Role } from '@dexa/shared';

export class CreateDepartmentDto {
  @ApiProperty({ example: 'IT' })
  @IsString()
  @MaxLength(20)
  code: string;

  @ApiProperty({ example: 'Information Technology' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Pengembangan sistem dan infrastruktur IT' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}

export class CreateEmployeeDto {
  @ApiProperty({ example: 'DX-2026-007' })
  @IsString()
  @MaxLength(30)
  employeeCode: string;

  @ApiProperty({ example: 'Siti Rahmawati' })
  @IsString()
  @MaxLength(150)
  fullName: string;

  @ApiProperty({ example: 'siti.rahmawati@dexagroup.com' })
  @IsEmail({}, { message: 'Format email tidak valid' })
  email: string;

  @ApiProperty({ example: 'Password123!' })
  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  password: string;

  @ApiPropertyOptional({ enum: Role, default: Role.EMPLOYEE })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({ example: '081234567890' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiProperty({ example: 'uuid-departemen' })
  @IsUUID('4', { message: 'Departemen wajib dipilih' })
  departmentId: string;

  @ApiProperty({ example: 'Software Engineer' })
  @IsString()
  @MaxLength(100)
  position: string;

  @ApiPropertyOptional({ enum: EmploymentStatus, default: EmploymentStatus.ACTIVE })
  @IsOptional()
  @IsEnum(EmploymentStatus)
  employmentStatus?: EmploymentStatus;

  @ApiProperty({ example: '2026-01-15' })
  @IsDateString({}, { message: 'Format tanggal bergabung harus YYYY-MM-DD' })
  joinDate: string;

  @ApiPropertyOptional({ example: 'WFH', default: 'WFH' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  workLocation?: string;
}

export class UpdateEmployeeDto {
  @ApiPropertyOptional({ example: 'DX-2026-007' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  employeeCode?: string;

  @ApiPropertyOptional({ example: 'Siti Rahmawati' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  fullName?: string;

  @ApiPropertyOptional({ example: 'siti.rahmawati@dexagroup.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '081234567890' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  departmentId?: string;

  @ApiPropertyOptional({ example: 'Senior Software Engineer' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  position?: string;

  @ApiPropertyOptional({ enum: EmploymentStatus })
  @IsOptional()
  @IsEnum(EmploymentStatus)
  employmentStatus?: EmploymentStatus;

  @ApiPropertyOptional({ example: '2026-01-15' })
  @IsOptional()
  @IsDateString()
  joinDate?: string;

  @ApiPropertyOptional({ example: 'WFH' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  workLocation?: string;
}

export class EmployeeQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  departmentId?: string;

  @ApiPropertyOptional({ enum: EmploymentStatus })
  @IsOptional()
  @IsEnum(EmploymentStatus)
  status?: EmploymentStatus;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}

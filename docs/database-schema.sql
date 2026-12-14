-- Reference DDL for Dexa WFH Attendance & HRD Monitoring System
-- Database-per-Service layout on MySQL 8 (managed by TypeORM in runtime)

USE `dexa_auth`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` CHAR(36) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('EMPLOYEE', 'HR_ADMIN') NOT NULL DEFAULT 'EMPLOYEE',
  `employee_id` CHAR(36) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` DATETIME NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deleted_at` DATETIME(6) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_users_email` (`email`),
  KEY `IDX_users_employee_id` (`employee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

USE `dexa_employee`;

CREATE TABLE IF NOT EXISTS `departments` (
  `id` CHAR(36) NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_departments_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `employees` (
  `id` CHAR(36) NOT NULL,
  `employee_code` VARCHAR(30) NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) NULL,
  `department_id` CHAR(36) NOT NULL,
  `position` VARCHAR(100) NOT NULL,
  `employment_status` ENUM('ACTIVE', 'INACTIVE', 'ON_LEAVE') NOT NULL DEFAULT 'ACTIVE',
  `join_date` DATE NOT NULL,
  `work_location` VARCHAR(100) NOT NULL DEFAULT 'WFH',
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deleted_at` DATETIME(6) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_employees_code` (`employee_code`),
  UNIQUE KEY `IDX_employees_email` (`email`),
  KEY `IDX_employees_department_id` (`department_id`),
  KEY `IDX_employees_status` (`employment_status`),
  CONSTRAINT `FK_employees_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

USE `dexa_attendance`;

CREATE TABLE IF NOT EXISTS `work_schedule_settings` (
  `id` INT NOT NULL DEFAULT 1,
  `work_start_time` VARCHAR(5) NOT NULL DEFAULT '09:00',
  `work_end_time` VARCHAR(5) NOT NULL DEFAULT '17:00',
  `late_tolerance_minutes` INT NOT NULL DEFAULT 0,
  `timezone` VARCHAR(50) NOT NULL DEFAULT 'Asia/Jakarta',
  `updated_by` VARCHAR(150) NULL,
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `attendances` (
  `id` CHAR(36) NOT NULL,
  `employee_id` CHAR(36) NOT NULL,
  `employee_code` VARCHAR(30) NOT NULL,
  `employee_name` VARCHAR(150) NOT NULL,
  `department_name` VARCHAR(100) NOT NULL,
  `attendance_date` DATE NOT NULL,
  `check_in_time` DATETIME NOT NULL,
  `check_in_photo_url` VARCHAR(255) NOT NULL,
  `check_in_notes` TEXT NULL,
  `check_out_time` DATETIME NULL,
  `check_out_photo_url` VARCHAR(255) NULL,
  `check_out_notes` TEXT NULL,
  `is_late` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('PRESENT', 'LATE', 'CHECKED_OUT') NOT NULL DEFAULT 'PRESENT',
  `work_duration_minutes` INT NULL,
  `created_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_attendances_employee_date` (`employee_id`, `attendance_date`),
  KEY `IDX_attendances_employee_id` (`employee_id`),
  KEY `IDX_attendances_date` (`attendance_date`),
  KEY `IDX_attendances_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

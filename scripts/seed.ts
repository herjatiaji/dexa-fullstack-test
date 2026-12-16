import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as mysql from 'mysql2/promise';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const DB_CONFIG: mysql.ConnectionOptions & { allowPublicKeyRetrieval?: boolean } = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USERNAME || 'dexa_user',
  password: process.env.DB_PASSWORD || 'dexa_password',
  allowPublicKeyRetrieval: true,
};

const AUTH_DB = process.env.AUTH_DB_NAME || 'dexa_auth';
const EMPLOYEE_DB = process.env.EMPLOYEE_DB_NAME || 'dexa_employee';
const ATTENDANCE_DB = process.env.ATTENDANCE_DB_NAME || 'dexa_attendance';
const DEFAULT_PASSWORD = 'Password123!';

async function waitForGatewayHealth() {
  const healthUrl = process.env.GATEWAY_HEALTH_URL;
  if (!healthUrl) return;

  for (let attempt = 1; attempt <= 35; attempt++) {
    try {
      const res = await fetch(healthUrl);
      if (res.ok) {
        const body = (await res.json()) as { data?: { status?: string } };
        if (body?.data?.status === 'ok') {
          console.log('All microservices healthy, starting seed...');
          return;
        }
      }
    } catch {
      // retry until services finish booting
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error('Timed out waiting for microservices to become ready');
}

function getSamplePhotoByEmail(): Map<string, string> {
  const uploadRoot = process.env.UPLOAD_DIR
    ? path.isAbsolute(process.env.UPLOAD_DIR)
      ? process.env.UPLOAD_DIR
      : path.resolve(__dirname, '..', process.env.UPLOAD_DIR)
    : path.resolve(__dirname, '../uploads');

  const sampleDir = path.join(uploadRoot, 'samples');
  fs.mkdirSync(sampleDir, { recursive: true });

  const entries: Array<[string, string]> = [
    ['employee1@dexagroup.com', '/uploads/samples/wfh-employee-1.jpg'],
    ['employee2@dexagroup.com', '/uploads/samples/wfh-employee-2.jpg'],
    ['employee3@dexagroup.com', '/uploads/samples/wfh-employee-3.jpg'],
    ['employee4@dexagroup.com', '/uploads/samples/wfh-employee-4.jpg'],
    ['employee5@dexagroup.com', '/uploads/samples/wfh-employee-5.jpg'],
    ['employee6@dexagroup.com', '/uploads/samples/wfh-employee-6.jpg'],
  ];

  return new Map(entries);
}

function getJakartaDateOffset(daysAgo: number): string {
  const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

function makeJakartaTimestamp(dateStr: string, hour: number, minute: number): Date {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return new Date(`${dateStr}T${hh}:${mm}:00+07:00`);
}

async function seed() {
  await waitForGatewayHealth();
  const samplePhotoByEmail = getSamplePhotoByEmail();

  const authConn = await mysql.createConnection({ ...DB_CONFIG, database: AUTH_DB });
  const empConn = await mysql.createConnection({ ...DB_CONFIG, database: EMPLOYEE_DB });
  const attConn = await mysql.createConnection({ ...DB_CONFIG, database: ATTENDANCE_DB });

  try {
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

    // 1. Seed departments
    const departments = [
      { code: 'ENG', name: 'Engineering', description: 'Software engineering dan pengembangan aplikasi' },
      { code: 'HRD', name: 'Human Resources', description: 'Manajemen SDM, rekrutmen, dan operasional HR' },
      { code: 'FIN', name: 'Finance', description: 'Keuangan, akuntansi, dan pelaporan' },
      { code: 'OPS', name: 'Operations', description: 'Operasional bisnis dan supply chain' },
      { code: 'MKT', name: 'Marketing', description: 'Pemasaran digital dan komunikasi produk' },
    ];

    const deptIdByCode = new Map<string, string>();
    for (const dept of departments) {
      const [rows] = await empConn.query<mysql.RowDataPacket[]>(
        'SELECT id FROM departments WHERE code = ?',
        [dept.code],
      );
      if (rows.length > 0) {
        deptIdByCode.set(dept.code, rows[0].id);
      } else {
        const id = crypto.randomUUID();
        await empConn.execute(
          'INSERT INTO departments (id, code, name, description) VALUES (?, ?, ?, ?)',
          [id, dept.code, dept.name, dept.description],
        );
        deptIdByCode.set(dept.code, id);
      }
    }

    // 2. Seed employees & users
    const people = [
      {
        code: 'DX-2026-001',
        fullName: 'HR1',
        email: 'hr1@dexagroup.com',
        phone: '081190001001',
        deptCode: 'HRD',
        position: 'HR Operations Manager',
        joinDate: '2022-03-01',
        role: 'HR_ADMIN',
      },
      {
        code: 'DX-2026-002',
        fullName: 'Employee1',
        email: 'employee1@dexagroup.com',
        phone: '081280001002',
        deptCode: 'ENG',
        position: 'Senior Software Engineer',
        joinDate: '2023-06-12',
        role: 'EMPLOYEE',
      },
      {
        code: 'DX-2026-003',
        fullName: 'Employee2',
        email: 'employee2@dexagroup.com',
        phone: '081280001003',
        deptCode: 'ENG',
        position: 'Product Designer',
        joinDate: '2024-01-08',
        role: 'EMPLOYEE',
      },
      {
        code: 'DX-2026-004',
        fullName: 'Employee3',
        email: 'employee3@dexagroup.com',
        phone: '081280001004',
        deptCode: 'FIN',
        position: 'Financial Analyst',
        joinDate: '2023-09-18',
        role: 'EMPLOYEE',
      },
      {
        code: 'DX-2026-005',
        fullName: 'Employee4',
        email: 'employee4@dexagroup.com',
        phone: '081280001005',
        deptCode: 'OPS',
        position: 'Supply Chain Specialist',
        joinDate: '2024-04-01',
        role: 'EMPLOYEE',
      },
      {
        code: 'DX-2026-006',
        fullName: 'Employee5',
        email: 'employee5@dexagroup.com',
        phone: '081280001006',
        deptCode: 'MKT',
        position: 'Digital Marketing Lead',
        joinDate: '2023-11-20',
        role: 'EMPLOYEE',
      },
      {
        code: 'DX-2026-007',
        fullName: 'Employee6',
        email: 'employee6@dexagroup.com',
        phone: '081280001007',
        deptCode: 'ENG',
        position: 'QA Engineer',
        joinDate: '2025-02-10',
        role: 'EMPLOYEE',
      },
    ];

    const seededEmployees: Array<{
      id: string;
      code: string;
      fullName: string;
      email: string;
      deptName: string;
      role: string;
    }> = [];

    for (const person of people) {
      const deptId = deptIdByCode.get(person.deptCode)!;
      const deptName = departments.find((d) => d.code === person.deptCode)!.name;

      const [empRows] = await empConn.query<mysql.RowDataPacket[]>(
        'SELECT id FROM employees WHERE email = ?',
        [person.email],
      );

      let employeeId: string;
      if (empRows.length > 0) {
        employeeId = empRows[0].id;
      } else {
        employeeId = crypto.randomUUID();
        await empConn.execute(
          `INSERT INTO employees
            (id, employee_code, full_name, email, phone, department_id, position, employment_status, join_date, work_location)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, 'WFH')`,
          [
            employeeId,
            person.code,
            person.fullName,
            person.email,
            person.phone,
            deptId,
            person.position,
            person.joinDate,
          ],
        );
      }

      const [userRows] = await authConn.query<mysql.RowDataPacket[]>(
        'SELECT id FROM users WHERE email = ?',
        [person.email],
      );
      if (userRows.length === 0) {
        await authConn.execute(
          `INSERT INTO users (id, email, password_hash, role, employee_id, is_active)
           VALUES (?, ?, ?, ?, ?, 1)`,
          [crypto.randomUUID(), person.email, passwordHash, person.role, employeeId],
        );
      }

      seededEmployees.push({
        id: employeeId,
        code: person.code,
        fullName: person.fullName,
        email: person.email,
        deptName,
        role: person.role,
      });
    }

    // 3. Seed default work schedule settings
    await attConn.execute(
      `INSERT IGNORE INTO work_schedule_settings
        (id, work_start_time, work_end_time, late_tolerance_minutes, timezone, updated_by)
       VALUES (1, '09:00', '17:00', 0, 'Asia/Jakarta', 'hr1@dexagroup.com')`,
    );

    // 4. Seed realistic past 5 days + partial today records
    // Leave Employee1 & Employee6 unchecked-in today so reviewers can test live check-in right away.
    const employeesOnly = seededEmployees.filter((e) => e.role === 'EMPLOYEE');

    const notesPool = [
      'Menyelesaikan task sprint dan review PR tim',
      'Koordinasi harian dan update dokumentasi modul',
      'Penyusunan laporan bulanan dan sinkronisasi data',
      'Monitoring operasional distribusi dan evaluasi vendor',
      'Review kampanye digital Q4 dan analitik performa',
    ];

    for (let idx = 0; idx < employeesOnly.length; idx++) {
      const emp = employeesOnly[idx];
      const photo = samplePhotoByEmail.get(emp.email) ?? '/uploads/samples/wfh-employee-1.jpg';

      for (let daysAgo = 1; daysAgo <= 5; daysAgo++) {
        const dateStr = getJakartaDateOffset(daysAgo);
        const [exists] = await attConn.query<mysql.RowDataPacket[]>(
          'SELECT id FROM attendances WHERE employee_id = ? AND attendance_date = ?',
          [emp.id, dateStr],
        );
        if (exists.length > 0) continue;

        const isLate = (idx + daysAgo) % 4 === 0;
        const checkInHour = isLate ? 9 : 8;
        const checkInMinute = isLate ? 12 + ((idx * 7 + daysAgo * 3) % 25) : 32 + ((idx * 5 + daysAgo * 4) % 24);
        const checkOutHour = 17;
        const checkOutMinute = 5 + ((idx * 6 + daysAgo * 5) % 40);

        const checkInTime = makeJakartaTimestamp(dateStr, checkInHour, checkInMinute);
        const checkOutTime = makeJakartaTimestamp(dateStr, checkOutHour, checkOutMinute);
        const durationMinutes = Math.round(
          (checkOutTime.getTime() - checkInTime.getTime()) / 60000,
        );

        await attConn.execute(
          `INSERT INTO attendances
            (id, employee_id, employee_code, employee_name, department_name, attendance_date,
             check_in_time, check_in_photo_url, check_in_notes, check_out_time, check_out_photo_url,
             check_out_notes, is_late, status, work_duration_minutes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CHECKED_OUT', ?)`,
          [
            crypto.randomUUID(),
            emp.id,
            emp.code,
            emp.fullName,
            emp.deptName,
            dateStr,
            checkInTime,
            photo,
            notesPool[(idx + daysAgo) % notesPool.length],
            checkOutTime,
            photo,
            'Target pekerjaan harian selesai',
            isLate ? 1 : 0,
            durationMinutes,
          ],
        );
      }
    }

    // Seed today's records for 4 employees (Employee2, Employee3, Employee4, Employee5)
    const todayStr = getJakartaDateOffset(0);
    const todaySeeds = [
      { email: 'employee2@dexagroup.com', hour: 8, minute: 41, isLate: false, note: 'Desain komponen antarmuka portal karyawan' },
      { email: 'employee3@dexagroup.com', hour: 8, minute: 53, isLate: false, note: 'Rekonsiliasi laporan biaya operasional' },
      { email: 'employee4@dexagroup.com', hour: 9, minute: 18, isLate: true, note: 'Update jadwal pengiriman distribusi regional' },
      { email: 'employee5@dexagroup.com', hour: 8, minute: 36, isLate: false, note: 'Evaluasi performa iklan mingguan' },
    ];

    for (let i = 0; i < todaySeeds.length; i++) {
      const cfg = todaySeeds[i];
      const emp = employeesOnly.find((e) => e.email === cfg.email);
      if (!emp) continue;

      const [exists] = await attConn.query<mysql.RowDataPacket[]>(
        'SELECT id FROM attendances WHERE employee_id = ? AND attendance_date = ?',
        [emp.id, todayStr],
      );
      if (exists.length > 0) continue;

      const checkInTime = makeJakartaTimestamp(todayStr, cfg.hour, cfg.minute);
      await attConn.execute(
        `INSERT INTO attendances
          (id, employee_id, employee_code, employee_name, department_name, attendance_date,
           check_in_time, check_in_photo_url, check_in_notes, is_late, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(),
          emp.id,
          emp.code,
          emp.fullName,
          emp.deptName,
          todayStr,
          checkInTime,
          samplePhotoByEmail.get(emp.email) ?? '/uploads/samples/wfh-employee-1.jpg',
          cfg.note,
          cfg.isLate ? 1 : 0,
          cfg.isLate ? 'LATE' : 'PRESENT',
        ],
      );
    }

    console.log('Seed completed.');
    console.log('Demo HR Admin : hr1@dexagroup.com / Password123!');
    console.log('Demo Employee : employee1@dexagroup.com / Password123!');
  } finally {
    await authConn.end();
    await empConn.end();
    await attConn.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

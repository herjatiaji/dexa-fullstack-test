# Product Requirements Document (PRD)
# Sistem Absensi WFH Karyawan & Monitoring HRD — Dexa Group

| Atribut | Detail |
| :--- | :--- |
| **Nama Proyek** | Dexa WFH Attendance & HRD Monitoring System |
| **Konteks** | Technical Test Pre-Recruitment Fullstack Developer — Dexa Group |
| **Versi Dokumen** | 1.1 |
| **Tanggal** | 14 Desember 2026 |
| **Target Pengumpulan** | Maksimal Sabtu, 19 Desember 2026 pukul 17.00 WIB (Link Repository GitHub) |
| **Tech Stack Utama** | TypeScript, NestJS Microservices (TCP), MySQL 8 + TypeORM, React.js (Vite + Tailwind CSS), Docker Compose |

---

## 1. Ringkasan Eksekutif & Tujuan Produk

### 1.1 Latar Belakang
Untuk mendukung pola kerja *Work From Home* (WFH), perusahaan membutuhkan sistem terintegrasi yang memungkinkan karyawan melaporkan kehadiran secara akurat beserta bukti visual, sekaligus memberi tim HRD visibilitas penuh atas data master karyawan dan pemantauan kehadiran harian tanpa mengganggu integritas catatan absensi.

### 1.2 Pemetaan Requirement Technical Test ke Solusi

| Kategori | Requirement Brief Dexa Group | Implementasi pada Sistem |
| :--- | :--- | :--- |
| **Backend Stack** | JS/TS, NestJS, MySQL/Oracle/dll (prefer Oracle, MySQL) | **TypeScript + NestJS + MySQL 8** dengan **TypeORM** |
| **Obj. Backend (i)** | *Able to create proper database structure* | Skema ternormalisasi **Database-per-Service** (`dexa_auth`, `dexa_employee`, `dexa_attendance`), relasi FK, indexing, unique constraint, dan soft-delete |
| **Obj. Backend (ii)** | *Able to connect to any database* | `DatabaseConfigFactory` terpusat berbasis environment variable (`DB_TYPE`) yang mendukung `mysql`, `postgres`, `oracle`, dan `mssql` melalui abstraksi TypeORM |
| **Obj. Backend (iii)** | *Able to create API with microservices concept* | **API Gateway** (HTTP REST + Swagger) berkomunikasi via **NestJS Microservices (TCP)** ke 3 service independen: `auth-service`, `employee-service`, dan `attendance-service` |
| **Obj. Backend (iv)** | *Able to manipulate data (CRUD) with API* | CRUD lengkap pada Master Karyawan & Departemen, autentikasi/profil, serta pencatatan Check-In/Check-Out absensi |
| **Frontend Stack** | Web — React.js | **React.js 18 + TypeScript + Vite + Tailwind CSS** dalam 1 aplikasi terpadu berbasis Role (`EMPLOYEE` & `HR_ADMIN`) |
| **Obj. Frontend (i-ii)** | Membuat halaman/screen & memanggil API Backend | Halaman Login, Absensi WFH, Riwayat Pribadi, Profil, Dashboard HRD, Master Karyawan (CRUD), dan Monitoring Absensi (View-Only) dengan Axios client + JWT interceptor |
| **Obj. Frontend (iii)** | *Able to create custom component* | Pustaka komponen reusable buatan sendiri di `components/ui/` (`DataTable`, `ImageUploadCapture`, `LiveClock`, `Modal`, `ConfirmDialog`, `PhotoLightboxModal`, `StatusBadge`, `Pagination`, `StatCard`, `Toast`, dll.) |
| **Use Case 1** | Aplikasi Absensi WFH Karyawan (login, capture tanggal & waktu, upload foto bukti WFH) | Portal Karyawan dengan server-authoritative timestamp (WIB), real-time clock, Check-In & Check-Out, dual-mode foto (**Upload File** & **Live Webcam Capture**), dan riwayat pribadi |
| **Use Case 2** | Aplikasi Monitoring Karyawan (HRD CRUD master karyawan & kontrol **view-only** absensi) | Portal Admin HRD dengan CRUD Master Karyawan + halaman Monitoring Absensi ketat **View-Only** + filter multi-kriteria + inspeksi foto + **Export CSV/Excel (.xlsx)** |

---

## 2. Persona Pengguna & Matriks Hak Akses (RBAC)

### 2.1 Persona
1. **Karyawan (`EMPLOYEE`)**
   - Melakukan login ke sistem menggunakan email perusahaan dan password.
   - Mengisi absensi WFH harian (Check-In & Check-Out) dengan menyertakan foto bukti kerja dari rumah.
   - Melihat status absensi hari ini, riwayat absensi pribadi, serta memperbarui password sendiri.
2. **Admin HRD (`HR_ADMIN`)**
   - Mengelola data master karyawan (tambah karyawan baru sekaligus akun login, perbarui profil/jabatan/status, nonaktifkan/hapus karyawan).
   - Memantau seluruh data absensi karyawan secara **View-Only** (tidak dapat memodifikasi atau menghapus log absensi karyawan demi integritas audit).
   - Mengunduh laporan absensi dalam format CSV atau Excel (`.xlsx`).

### 2.2 Matriks Izin Akses (Permission Matrix)

| Modul / Fitur | `EMPLOYEE` | `HR_ADMIN` | Catatan Keamanan |
| :--- | :---: | :---: | :--- |
| Login & Lihat Profil Sendiri | Ya | Ya | JWT Bearer Token |
| Ubah Password Sendiri | Ya | Ya | Verifikasi password lama |
| Submit Absensi WFH (Check-In / Check-Out + Foto) | Ya | Tidak* | *HRD fokus pada kontrol & administrasi; karyawan melakukan absensi di portal Karyawan |
| Lihat Riwayat Absensi Pribadi | Ya | - | Terfilter ketat berdasarkan `employeeId` dari JWT |
| CRUD Master Data Karyawan | Tidak | Ya | Diproteksi `@Roles(Role.HR_ADMIN)` |
| Kelola Master Departemen | Lihat saja | Ya (Create/Read) | Diproteksi `@Roles(Role.HR_ADMIN)` |
| Pengaturan Jam Kerja WFH | Lihat saja | Ya (Read/Update) | Diproteksi `@Roles(Role.HR_ADMIN)` untuk update |
| Monitoring Absensi Seluruh Karyawan | Tidak | **View Only** | **Tidak ada endpoint PUT/PATCH/DELETE absensi untuk HRD** |
| Export Laporan Absensi (CSV / Excel) | Tidak | Ya | Diproteksi `@Roles(Role.HR_ADMIN)` |

---

## 3. Kebutuhan Fungsional (Functional Requirements)

### 3.1 FR-01: Autentikasi & Manajemen Sesi
- **FR-01.1 Login**: Pengguna masuk dengan `email` dan `password`. Sistem memvalidasi kredensial di `auth-service`, memastikan status akun aktif (`is_active = true`), lalu menerbitkan JWT Access Token berisi `sub` (userId), `email`, `role`, dan `employeeId`.
- **FR-01.2 Role-Based Redirect**: Setelah login berhasil:
  - Role `EMPLOYEE` otomatis diarahkan ke `/attendance` (Halaman Absensi WFH).
  - Role `HR_ADMIN` otomatis diarahkan ke `/hrd/dashboard` (Dashboard Monitoring HRD).
- **FR-01.3 Proteksi Route & Auto-Logout**: Setiap halaman terproteksi memverifikasi sesi dan role. Jika token kedaluwarsa (`401 Unauthorized`), pengguna diarahkan kembali ke `/login` dengan notifikasi yang jelas.
- **FR-01.4 Demo Quick-Fill (Kemudahan Pengujian)**: Halaman login menyediakan tombol bantu *Quick Fill* akun demo Admin HRD dan Karyawan untuk mempermudah evaluator menguji kedua peran.

### 3.2 FR-02: Modul Absensi WFH Karyawan (Use Case 1)
- **FR-02.1 Penangkapan Tanggal & Waktu Akurat**:
  - Frontend menampilkan jam dan tanggal real-time (`LiveClock`, zona waktu WIB / `Asia/Jakarta`).
  - Timestamp absensi (`attendance_date`, `check_in_time`, `check_out_time`) **wajib dicatat dari waktu server** agar tidak dapat dimanipulasi dari jam perangkat klien.
- **FR-02.2 Check-In WFH**:
  - Karyawan dapat melakukan Check-In **1 kali per hari**.
  - **Wajib** melampirkan foto bukti WFH melalui dua metode pada komponen custom `ImageUploadCapture`:
    1. **Upload Foto**: Drag-and-drop atau file picker dari perangkat.
    2. **Ambil Foto Langsung (Webcam)**: Menggunakan `MediaDevices.getUserMedia` dengan pratinjau langsung, tombol ambil foto, dan opsi ulangi (*retake*).
  - Validasi file: hanya menerima `image/jpeg`, `image/png`, `image/webp` dengan ukuran maksimal **5 MB**.
  - Mendukung input opsional **Catatan WFH** (mis. rencana kerja hari ini).
  - Penentuan status otomatis berdasarkan **Pengaturan Jam Kerja aktif** yang dikelola Admin HRD di database (`work_schedule_settings`, nilai awal default `09:00 – 17:00 WIB` dengan toleransi `0 menit` dari `.env`):
    - Check-In sebelum/tepat `jam masuk + toleransi` -> status `PRESENT` (Tepat Waktu).
    - Check-In melewati `jam masuk + toleransi` -> status `LATE` (Terlambat).
  - Halaman absensi karyawan juga menampilkan informasi jam kerja aktif (mis. *Jam Kerja WFH: 09:00 – 17:00 WIB*).
- **FR-02.3 Check-Out WFH**:
  - Tersedia setelah karyawan berhasil Check-In pada hari yang sama dan belum Check-Out.
  - Mendukung lampiran foto bukti Check-Out (opsional) dan catatan ringkasan pekerjaan (opsional).
  - Sistem otomatis menghitung `work_duration_minutes` (selisih waktu Check-Out dan Check-In) dan menandai status menjadi `CHECKED_OUT` (dengan tetap menyimpan indikator apakah awalnya terlambat melalui flag `is_late`).
- **FR-02.4 Riwayat Absensi Pribadi**:
  - Menampilkan ringkasan statistik pribadi (Total Hari Hadir, Tepat Waktu, Terlambat, Rata-rata Durasi Kerja).
  - Tabel riwayat absensi dengan filter rentang tanggal, pagination, serta pratinjau foto bukti dalam modal lightbox.

### 3.3 FR-03: Modul Master Data Karyawan — Admin HRD (Use Case 2A)
- **FR-03.1 Daftar Karyawan (Read + Search + Filter)**:
  - Menampilkan seluruh karyawan dengan pencarian (`nama`, `kode karyawan`, `email`, `jabatan`), filter `departemen`, filter `status kerja` (`ACTIVE`, `INACTIVE`, `ON_LEAVE`), serta pagination.
- **FR-03.2 Tambah Karyawan (Create + Provisioning Akun)**:
  - Admin HRD mengisi data karyawan: Kode Karyawan (unik, mis. `DX-2026-007`), Nama Lengkap, Email (unik), Password Awal, Role (`EMPLOYEE` / `HR_ADMIN`), Departemen, Jabatan, No. Telepon, Tanggal Bergabung, Status Kerja.
  - **Orchestration & Saga Compensation**: API Gateway membuat record di `employee-service` terlebih dahulu lalu membuat akun kredensial di `auth-service`. Jika pembuatan akun di `auth-service` gagal (mis. email sudah dipakai), API Gateway otomatis melakukan kompensasi (*rollback*) menghapus record karyawan yang baru dibuat agar tidak terjadi data yatim (*orphan data*).
- **FR-03.3 Perbarui Data Karyawan (Update + Event Sync)**:
  - Admin HRD dapat mengubah nama, departemen, jabatan, nomor telepon, tanggal bergabung, lokasi kerja, dan status kerja.
  - Jika status karyawan diubah menjadi `INACTIVE`, status akun login di `auth-service` otomatis ikut dinonaktifkan.
  - Perubahan nama/departemen memancarkan event microservice (`employee.updated`) ke `attendance-service` agar tampilan snapshot pada tabel monitoring tetap konsisten.
- **FR-03.4 Hapus Karyawan (Soft Delete)**:
  - Menggunakan **soft delete** (`deleted_at`) dan menonaktifkan akun login di `auth-service` sehingga histori absensi karyawan tersebut tetap terjaga untuk kebutuhan audit HRD.
- **FR-03.5 Manajemen Departemen**:
  - Admin HRD dapat melihat daftar departemen dan menambahkan departemen baru.

### 3.4 FR-04: Modul Monitoring Absensi — Admin HRD (Use Case 2B — View Only)
- **FR-04.1 Strict View-Only Enforcement**:
  - Seluruh halaman monitoring menampilkan indikator jelas **"Mode Kontrol — View Only"**.
  - Tidak disediakan aksi tambah, ubah, maupun hapus catatan absensi pada portal HRD maupun endpoint API HRD.
- **FR-04.2 Dashboard Ringkasan Harian**:
  - KPI Cards: Total Karyawan Aktif, Sudah Absen Hari Ini, Tepat Waktu, Terlambat, Belum Absen Hari Ini.
  - Daftar aktivitas absensi terbaru hari ini dengan tombol cepat lihat foto bukti.
  - Distribusi jumlah karyawan per departemen.
- **FR-04.3 Tabel Monitoring & Filter Lanjutan**:
  - Filter berdasarkan: Rentang Tanggal (`startDate` – `endDate`), Pencarian (Nama/Kode Karyawan), Departemen, Karyawan tertentu, dan Status (`PRESENT`, `LATE`, `CHECKED_OUT`).
  - Menampilkan thumbnail foto bukti Check-In & Check-Out yang dapat diklik untuk membuka `PhotoLightboxModal` resolusi penuh.
  - Modal Detail Absensi (View-Only) menampilkan metadata lengkap: profil karyawan, tanggal, waktu Check-In/Out, status ketepatan waktu, durasi kerja, catatan WFH, dan foto bukti.
- **FR-04.4 Export Laporan Absensi (CSV & Excel)**:
  - Tombol **Export CSV** dan **Export Excel (.xlsx)** yang mengekspor data sesuai filter yang sedang aktif langsung dari API Gateway menggunakan `exceljs`.
- **FR-04.5 Pengaturan Jam Kerja WFH (Dynamic Work Schedule Settings)**:
  - Admin HRD dapat mengatur jam masuk (`work_start_time`, default `09:00`), jam pulang (`work_end_time`, default `17:00`), toleransi keterlambatan dalam menit (`late_tolerance_minutes`, default `0`), dan zona waktu (`Asia/Jakarta`) langsung dari Dashboard Admin HRD.
  - Perubahan langsung tersimpan di database `dexa_attendance` dan otomatis berlaku untuk absensi Check-In berikutnya (tanpa mengubah catatan historis yang sudah tercatat) serta mempermudah evaluator menguji skenario *Tepat Waktu* dan *Terlambat* secara langsung.

---

## 4. Arsitektur Sistem & Desain Teknis

### 4.1 Diagram Arsitektur Microservices

```mermaid
flowchart LR
    User["Browser User (Employee / HRD)"] --> Web["React Web App (Vite + Tailwind)"]
    Web -->|"HTTP REST /api/v1 + Multipart Upload"| GW["API Gateway (NestJS :3000 + Swagger)"]
    Web -->|"GET /uploads/*"| Uploads["Uploaded Proof Photos Volume"]
    GW -->|"Save/Serve Photos"| Uploads

    GW -->|"TCP :3001 (@nestjs/microservices)"| AuthSvc["Auth Service (NestJS)"]
    GW -->|"TCP :3002 (@nestjs/microservices)"| EmpSvc["Employee Service (NestJS)"]
    GW -->|"TCP :3003 (@nestjs/microservices)"| AttSvc["Attendance Service (NestJS)"]

    AuthSvc -->|"TypeORM"| DBAuth[("MySQL: dexa_auth")]
    EmpSvc -->|"TypeORM"| DBEmp[("MySQL: dexa_employee")]
    AttSvc -->|"TypeORM"| DBAtt[("MySQL: dexa_attendance")]
```

### 4.2 Alur Kunci (Sequence Diagrams)

#### A. Alur Absensi WFH Karyawan (Check-In + Upload Foto)

```mermaid
sequenceDiagram
    actor Emp as Karyawan (React Web)
    participant GW as API Gateway (:3000)
    participant FS as Local/Volume Storage
    participant EmpSvc as Employee Service (:3002)
    participant AttSvc as Attendance Service (:3003)

    Emp->>GW: POST /api/v1/attendances/check-in (JWT + multipart photo + notes)
    GW->>GW: Validasi JWT & Role (EMPLOYEE) + Validasi File (MIME & <= 5MB)
    GW->>FS: Simpan foto dengan UUID filename
    GW->>EmpSvc: TCP employee.find_by_id (employeeId)
    EmpSvc-->>GW: Data karyawan & departemen aktif
    GW->>AttSvc: TCP attendance.check_in (employee snapshot, photoUrl, notes)
    AttSvc->>AttSvc: Cek duplikasi hari ini + catat server timestamp WIB + hitung status PRESENT/LATE
    AttSvc-->>GW: Record absensi baru
    GW-->>Emp: 201 Created (Attendance Detail + Photo URL)
```

#### B. Alur Tambah Karyawan oleh HRD (Orchestration + Saga Compensation)

```mermaid
sequenceDiagram
    actor HRD as Admin HRD (React Web)
    participant GW as API Gateway (:3000)
    participant EmpSvc as Employee Service (:3002)
    participant AuthSvc as Auth Service (:3001)

    HRD->>GW: POST /api/v1/employees (JWT HR_ADMIN + payload karyawan + password)
    GW->>EmpSvc: TCP employee.create (data master karyawan)
    EmpSvc-->>GW: Employee created (id)
    GW->>AuthSvc: TCP auth.register_user (email, password, role, employeeId)
    alt Auth Service Sukses
        AuthSvc-->>GW: User account created
        GW-->>HRD: 201 Created (Employee + Account info)
    else Auth Service Gagal (mis. email duplikat)
        AuthSvc-->>GW: RpcException (409 Conflict)
        GW->>EmpSvc: TCP employee.hard_delete (compensating rollback)
        GW-->>HRD: 409 Conflict (Error message)
    end
```

### 4.3 Strategi Multi-Database Readiness
Untuk memenuhi objektif **"Able to connect to any database"**, dibuat modul konfigurasi `createDatabaseConfig()` di paket `@dexa/shared` yang mengonfigurasi TypeORM berdasarkan environment variable:
- `DB_TYPE`: mendukung `mysql` (default), `postgres`, `oracle`, `mssql`.
- Driver koneksi dan port default otomatis menyesuaikan tipe database yang dipilih, sehingga migrasi antar DBMS tidak memerlukan perubahan logika bisnis di layer service maupun repository.

---

## 5. Desain Struktur Database (ERD)

Sistem menerapkan pola **Database-per-Service** pada satu instance MySQL 8 (tiga skema terpisah yang diinisialisasi otomatis oleh `docker/mysql/init.sql`):

```mermaid
erDiagram
    USERS {
        char_36 id PK
        varchar_150 email UK
        varchar_255 password_hash
        enum role "EMPLOYEE | HR_ADMIN"
        char_36 employee_id "Nullable ref to employees.id"
        boolean is_active
        datetime last_login_at
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    DEPARTMENTS {
        char_36 id PK
        varchar_20 code UK
        varchar_100 name
        varchar_255 description
        datetime created_at
        datetime updated_at
    }

    EMPLOYEES {
        char_36 id PK
        varchar_30 employee_code UK
        varchar_150 full_name
        varchar_150 email UK
        varchar_30 phone
        char_36 department_id FK
        varchar_100 position
        enum employment_status "ACTIVE | INACTIVE | ON_LEAVE"
        date join_date
        varchar_100 work_location
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    ATTENDANCES {
        char_36 id PK
        char_36 employee_id "Indexed ref to employees.id"
        varchar_30 employee_code "Snapshot"
        varchar_150 employee_name "Snapshot"
        varchar_100 department_name "Snapshot"
        date attendance_date "Unique w/ employee_id"
        datetime check_in_time
        varchar_255 check_in_photo_url
        text check_in_notes
        datetime check_out_time "Nullable"
        varchar_255 check_out_photo_url "Nullable"
        text check_out_notes "Nullable"
        boolean is_late
        enum status "PRESENT | LATE | CHECKED_OUT"
        int work_duration_minutes "Nullable"
        datetime created_at
        datetime updated_at
    }

    WORK_SCHEDULE_SETTINGS {
        int id PK "Singleton row (id=1)"
        varchar_5 work_start_time "HH:mm default 09:00"
        varchar_5 work_end_time "HH:mm default 17:00"
        int late_tolerance_minutes "Default 0"
        varchar_50 timezone "Default Asia/Jakarta"
        varchar_150 updated_by "Nullable HRD email"
        datetime updated_at
    }

    DEPARTMENTS ||--o{ EMPLOYEES : "has many"
    EMPLOYEES |o--o| USERS : "linked by employee_id (cross-service)"
    EMPLOYEES ||--o{ ATTENDANCES : "submits (cross-service)"
```

**Indexing & Integritas Data:**
- `users`: Unique index pada `email`, index pada `employee_id`.
- `employees`: Unique index pada `employee_code` dan `email`, Foreign Key `department_id -> departments.id`, index pada `employment_status`.
- `attendances`: **Composite Unique Index `(employee_id, attendance_date)`** untuk mencegah double check-in pada tanggal yang sama, serta index pada `attendance_date` dan `status` untuk performa query monitoring & export HRD.

---

## 6. Spesifikasi API & Kontrak Microservices

### 6.1 REST API Gateway (`/api/v1`)
Dokumentasi interaktif tersedia melalui **Swagger UI** di `/api/docs`.

| Method | Endpoint | Role | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Health check API Gateway + seluruh microservice & DB |
| `POST` | `/api/v1/auth/login` | Public | Autentikasi user & terbitkan JWT |
| `GET` | `/api/v1/auth/me` | Authenticated | Ambil profil user + detail karyawan terkait |
| `PATCH` | `/api/v1/auth/change-password` | Authenticated | Ubah password akun pribadi |
| `GET` | `/api/v1/departments` | Authenticated | Daftar departemen |
| `POST` | `/api/v1/departments` | `HR_ADMIN` | Tambah departemen baru |
| `GET` | `/api/v1/employees` | `HR_ADMIN` | List karyawan (search, filter departemen/status, pagination) |
| `GET` | `/api/v1/employees/stats` | `HR_ADMIN` | Ringkasan statistik master karyawan |
| `GET` | `/api/v1/employees/:id` | `HR_ADMIN` | Detail karyawan |
| `POST` | `/api/v1/employees` | `HR_ADMIN` | Tambah karyawan + provisioning akun login |
| `PATCH` | `/api/v1/employees/:id` | `HR_ADMIN` | Update data master karyawan + sync snapshot |
| `DELETE` | `/api/v1/employees/:id` | `HR_ADMIN` | Soft-delete karyawan + nonaktifkan akun login |
| `GET` | `/api/v1/attendances/today` | `EMPLOYEE` | Status absensi WFH hari ini milik karyawan |
| `GET` | `/api/v1/attendances/settings` | Authenticated | Ambil pengaturan jam kerja WFH aktif |
| `PATCH` | `/api/v1/attendances/settings` | `HR_ADMIN` | Perbarui jam masuk, jam pulang, dan toleransi keterlambatan |
| `POST` | `/api/v1/attendances/check-in` | `EMPLOYEE` | Check-In WFH (`multipart/form-data`: `photo` wajib + `notes` opsional) |
| `POST` | `/api/v1/attendances/check-out` | `EMPLOYEE` | Check-Out WFH (`multipart/form-data`: `photo` opsional + `notes` opsional) |
| `GET` | `/api/v1/attendances/my-history` | `EMPLOYEE` | Riwayat absensi pribadi + statistik bulanan |
| `GET` | `/api/v1/attendances` | `HR_ADMIN` | **View-Only** monitoring seluruh absensi (multi-filter + pagination) |
| `GET` | `/api/v1/attendances/dashboard` | `HR_ADMIN` | KPI harian absensi untuk Dashboard HRD |
| `GET` | `/api/v1/attendances/export` | `HR_ADMIN` | Export laporan absensi (`?format=csv` atau `?format=xlsx`) |
| `GET` | `/api/v1/attendances/:id` | `HR_ADMIN` / Owner | **View-Only** detail 1 record absensi & bukti foto |

### 6.2 Format Standar Response JSON
- **Sukses**:
  ```json
  {
    "success": true,
    "message": "OK",
    "data": {},
    "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 },
    "timestamp": "2026-12-14T08:45:00.000Z"
  }
  ```
- **Error** (termasuk error dari microservice RPC yang dipetakan oleh `RpcExceptionToHttpFilter`):
  ```json
  {
    "success": false,
    "statusCode": 409,
    "error": "Conflict",
    "message": "Anda sudah melakukan check-in hari ini",
    "timestamp": "2026-12-14T08:45:00.000Z"
  }
  ```

---

## 7. Desain Frontend & Katalog Custom Components

### 7.1 Peta Halaman (Routes)
- `/login` — Halaman Login + Quick-Fill Akun Demo.
- **Portal Karyawan (`EMPLOYEE`)**:
  - `/attendance` — Halaman Utama Absensi WFH (LiveClock, Status Hari Ini, Form Check-In/Check-Out + Webcam/Upload Foto).
  - `/attendance/history` — Riwayat Absensi Pribadi + Ringkasan Bulanan + Photo Lightbox.
  - `/profile` — Informasi Karyawan & Ubah Password.
- **Portal Admin HRD (`HR_ADMIN`)**:
  - `/hrd/dashboard` — Ringkasan KPI Harian, Absensi Terbaru, Sebaran Departemen, & Pengaturan Jam Kerja WFH.
  - `/hrd/monitoring` — Monitoring Absensi Karyawan (**View-Only**), Filter Lanjutan, Detail & Lightbox Foto, Export CSV/Excel.
  - `/hrd/employees` — Master Data Karyawan (Full CRUD: List, Create Modal, Edit Modal, Detail Modal, Soft-Delete Confirm).

### 7.2 Katalog Custom Components (`apps/web/src/components/ui/`)
Dibangun secara modular dan strongly-typed menggunakan TypeScript untuk menunjukkan kapabilitas pembuatan komponen custom:
1. `Button` — Varian (`primary`, `secondary`, `outline`, `ghost`, `danger`), ukuran, state `isLoading` + ikon.
2. `Input`, `Select`, `Textarea` — Label terintegrasi, pesan validasi error, helper text, dan prefix/suffix icon.
3. `Card` (`Card`, `CardHeader`, `CardBody`, `CardFooter`) — Kontainer modular dengan elevasi konsisten.
4. `Badge` & `StatusBadge` — Label warna semantik untuk status absensi (`PRESENT`, `LATE`, `CHECKED_OUT`), status karyawan, dan role.
5. `DataTable<T>` — Tabel generik dengan custom column renderer, loading skeleton, empty state, dan responsive scroll.
6. `Pagination` — Navigasi halaman, informasi jumlah item, dan pilihan page size.
7. `Modal` & `ConfirmDialog` — Dialog aksesibel (ESC key & backdrop close) untuk form CRUD dan konfirmasi hapus.
8. `ImageUploadCapture` — Komponen dual-mode khusus absensi WFH: **Drag & Drop / File Upload** + **Live Webcam Capture** dengan pratinjau instan dan validasi ukuran/format.
9. `PhotoLightboxModal` — Penampil foto bukti WFH ukuran penuh beserta metadata tanggal, jam, dan catatan.
10. `LiveClock` — Jam & tanggal real-time WIB (`Asia/Jakarta`) untuk antarmuka absensi.
11. `StatCard` — Kartu metrik KPI dengan ikon, angka utama, dan sub-label.
12. `ToastProvider` — Sistem notifikasi mengambang (`success`, `error`, `warning`, `info`).

---

## 8. Kebutuhan Non-Fungsional (NFR) & Kualitas Pengiriman

1. **Keamanan**:
   - Password di-hash menggunakan `bcryptjs` (salt rounds 10).
   - Validasi seluruh payload menggunakan `class-validator` (`whitelist: true`, `forbidNonWhitelisted: true`).
   - File upload divalidasi tipe MIME & batas ukuran 5 MB dengan nama file acak (UUID) untuk mencegah *path traversal*.
2. **Kemudahan Menjalankan untuk Reviewer**:
   - **Satu perintah Docker**: `docker compose up --build` menjalankan MySQL 8, 3 Microservices, API Gateway, Seeder otomatis (atau via `npm run seed`), dan Frontend React (Nginx).
   - **Data Demo Siap Pakai (Idempotent Seed)**:
     - 5 Departemen (`Engineering`, `Human Resources`, `Finance`, `Operations`, `Marketing`).
     - 1 Akun Admin HRD (`hr1@dexagroup.com` / `Password123!`).
     - 6 Akun Karyawan aktif (`employee1@dexagroup.com` – `employee6@dexagroup.com` / `Password123!`) beserta riwayat absensi beberapa hari terakhir lengkap dengan gambar contoh bukti WFH agar dashboard HRD langsung terisi saat dibuka pertama kali.
3. **Testing & Dokumentasi**:
   - Automated unit tests (Jest) untuk logika inti di `auth-service`, `employee-service`, `attendance-service`, dan `api-gateway`.
   - `README.md` lengkap berisi arsitektur, ERD, langkah instalasi (Docker & lokal), akun demo, daftar custom component, serta koleksi Postman (`docs/postman_collection.json`).

---

## 9. Rencana Milestone & Jadwal (14–19 Desember 2026)

| Fase | Target | Deliverable Utama |
| :--- | :--- | :--- |
| **Fase 1** | Hari 1 (14 Des) | Finalisasi PRD, setup monorepo & `@dexa/shared`, implementasi 3 NestJS Microservices + API Gateway + Swagger |
| **Fase 2** | Hari 1–2 (14–15 Des) | Docker Compose + MySQL multi-database + idempotent seed data + Export CSV/Excel |
| **Fase 3** | Hari 2 (15 Des) | Frontend React.js + Custom UI Component Library + Portal Karyawan & Portal HRD |
| **Fase 4** | Hari 3 (16 Des) | Unit tests, verifikasi E2E menyeluruh (API + UI + Docker full-stack), Postman collection & `README.md` |
| **Buffer** | Hari 4–5 (17–19 Des) | Polish UI/UX, review kode akhir, push ke GitHub, dan pengiriman link sebelum **Sabtu, 19 Des 2026 pukul 17.00 WIB** |

---

## 10. Kriteria Penerimaan (Acceptance Criteria)

- [ ] Seluruh service berjalan dalam arsitektur **NestJS Microservices (TCP)** dengan 3 database terpisah di MySQL 8.
- [ ] Karyawan dapat login, melihat waktu real-time, melakukan Check-In dengan foto (upload/webcam) & Check-Out, serta melihat riwayat absensi pribadinya.
- [ ] Duplikasi Check-In pada hari yang sama ditolak secara aman oleh backend dengan pesan error yang jelas.
- [ ] Admin HRD dapat melakukan CRUD penuh pada Master Data Karyawan (termasuk otomatis membuat/menonaktifkan akun login karyawan).
- [ ] Admin HRD dapat memantau seluruh absensi karyawan secara **View-Only** (filter tanggal/departemen/status/karyawan, lihat detail & foto bukti) dan mengekspor laporan ke CSV & Excel (`.xlsx`).
- [ ] Komponen custom frontend terstruktur rapi, reusable, dan digunakan secara konsisten di seluruh layar.
- [ ] Swagger UI (`/api/docs`), unit tests (`npm test`), dan full-stack Docker Compose berjalan tanpa error.

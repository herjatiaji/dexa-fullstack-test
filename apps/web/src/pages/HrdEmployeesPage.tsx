import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building,
  ClipboardList,
  Edit3,
  Eye,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Column,
  ConfirmDialog,
  DataTable,
  Input,
  Modal,
  Pagination,
  SearchAutocomplete,
  SearchSuggestion,
  Select,
  StatusBadge,
  useToast,
} from '../components/ui';
import { api, extractErrorMessage } from '../lib/api';
import { formatDateId } from '../lib/format';
import {
  ApiResponse,
  Department,
  Employee,
  EmploymentStatus,
  PaginationMeta,
  Role,
} from '../types';

interface EmployeeFormState {
  employeeCode: string;
  fullName: string;
  email: string;
  password: string;
  role: Role;
  phone: string;
  departmentId: string;
  position: string;
  employmentStatus: EmploymentStatus;
  joinDate: string;
  workLocation: string;
}

const emptyForm = (defaultDeptId = ''): EmployeeFormState => ({
  employeeCode: '',
  fullName: '',
  email: '',
  password: 'Password123!',
  role: 'EMPLOYEE',
  phone: '',
  departmentId: defaultDeptId,
  position: '',
  employmentStatus: 'ACTIVE',
  joinDate: new Date().toISOString().slice(0, 10),
  workLocation: 'WFH',
});

export const HrdEmployeesPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchEmployeeSuggestions = useCallback(async (q: string): Promise<SearchSuggestion[]> => {
    const res = await api.get<ApiResponse<Employee[]>>('/employees', {
      params: { search: q, page: 1, limit: 8 },
    });
    return res.data.data.map((emp) => ({
      id: emp.id,
      title: emp.fullName,
      subtitle: `${emp.department?.name || '-'} · ${emp.position}`,
      meta: emp.employeeCode,
      value: emp.fullName,
    }));
  }, []);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formState, setFormState] = useState<EmployeeFormState>(emptyForm());
  const [saving, setSaving] = useState(false);

  const [detailEmployee, setDetailEmployee] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Quick add department modal
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [savingDept, setSavingDept] = useState(false);

  const loadDepartments = useCallback(async () => {
    try {
      const res = await api.get<ApiResponse<Department[]>>('/departments');
      setDepartments(res.data.data);
    } catch {
      // ignore
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiResponse<Employee[]>>('/employees', {
        params: {
          search: debouncedSearch || undefined,
          departmentId: departmentId || undefined,
          status: status || undefined,
          page,
          limit: 10,
        },
      });
      setEmployees(res.data.data);
      if (res.data.meta) setMeta(res.data.meta);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal memuat data karyawan'), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, departmentId, status, page, showToast]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const openCreateModal = () => {
    setEditingEmployee(null);
    setFormState(emptyForm(departments[0]?.id || ''));
    setFormOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setFormState({
      employeeCode: emp.employeeCode,
      fullName: emp.fullName,
      email: emp.email,
      password: '',
      role: 'EMPLOYEE',
      phone: emp.phone || '',
      departmentId: emp.departmentId,
      position: emp.position,
      employmentStatus: emp.employmentStatus,
      joinDate: emp.joinDate.slice(0, 10),
      workLocation: emp.workLocation || 'WFH',
    });
    setFormOpen(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingEmployee) {
        await api.patch(`/employees/${editingEmployee.id}`, {
          employeeCode: formState.employeeCode,
          fullName: formState.fullName,
          email: formState.email,
          phone: formState.phone || undefined,
          departmentId: formState.departmentId,
          position: formState.position,
          employmentStatus: formState.employmentStatus,
          joinDate: formState.joinDate,
          workLocation: formState.workLocation,
        });
        showToast('Data karyawan berhasil diperbarui.', 'success');
      } else {
        await api.post('/employees', {
          employeeCode: formState.employeeCode,
          fullName: formState.fullName,
          email: formState.email,
          password: formState.password,
          role: formState.role,
          phone: formState.phone || undefined,
          departmentId: formState.departmentId,
          position: formState.position,
          employmentStatus: formState.employmentStatus,
          joinDate: formState.joinDate,
          workLocation: formState.workLocation,
        });
        showToast('Karyawan baru dan akun login berhasil ditambahkan.', 'success');
      }

      setFormOpen(false);
      await loadEmployees();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal menyimpan data karyawan'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEmployee = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/employees/${deleteTarget.id}`);
      showToast(`Karyawan ${deleteTarget.fullName} berhasil dinonaktifkan.`, 'success');
      setDeleteTarget(null);
      await loadEmployees();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal menghapus karyawan'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDept(true);
    try {
      await api.post('/departments', {
        code: deptCode,
        name: deptName,
        description: deptDesc || undefined,
      });
      showToast('Departemen baru berhasil ditambahkan.', 'success');
      setDeptCode('');
      setDeptName('');
      setDeptDesc('');
      setDeptModalOpen(false);
      await loadDepartments();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal menambahkan departemen'), 'error');
    } finally {
      setSavingDept(false);
    }
  };

  const columns: Column<Employee>[] = [
    {
      key: 'code',
      header: 'Kode',
      render: (row) => <span className="font-mono text-xs font-semibold text-slate-800">{row.employeeCode}</span>,
    },
    {
      key: 'name',
      header: 'Nama & Email',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.fullName}</p>
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Departemen',
      render: (row) => row.department?.name || '-',
    },
    {
      key: 'position',
      header: 'Jabatan',
      render: (row) => row.position,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.employmentStatus} />,
    },
    {
      key: 'joinDate',
      header: 'Bergabung',
      render: (row) => formatDateId(row.joinDate),
    },
    {
      key: 'actions',
      header: 'Aksi',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            title="Lihat detail"
            onClick={() => setDetailEmployee(row)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Ubah data"
            onClick={() => openEditModal(row)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-700"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Hapus karyawan"
            onClick={() => setDeleteTarget(row)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900 sm:text-xl">Master Data Karyawan</h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Kelola data karyawan, jabatan, departemen, dan status akun akses sistem.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Button
            variant="outline"
            onClick={() => setDeptModalOpen(true)}
            className="w-full sm:w-auto"
            leftIcon={<Building className="h-4 w-4" />}
          >
            Departemen
          </Button>
          <Button
            onClick={openCreateModal}
            className="w-full sm:w-auto"
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Tambah Karyawan
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Daftar Karyawan"
          action={
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 md:hidden phone-land:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter
              {[departmentId, status].filter(Boolean).length > 0 && (
                <span className="rounded-full bg-brand-700 px-1.5 text-[10px] font-semibold text-white">
                  {[departmentId, status].filter(Boolean).length}
                </span>
              )}
            </button>
          }
        />
        <CardBody className="border-b border-slate-200 bg-slate-50/50">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 phone-land:grid-cols-4">
            <div className="sm:col-span-2 md:col-span-2 phone-land:col-span-2">
              <SearchAutocomplete
                label="Cari Karyawan"
                placeholder="Ketik nama, kode karyawan, email, atau jabatan..."
                value={search}
                onChange={(val) => {
                  setSearch(val);
                  setPage(1);
                }}
                onSelect={(item) => {
                  setSearch(item.value);
                  setDebouncedSearch(item.value);
                  setPage(1);
                }}
                fetchSuggestions={fetchEmployeeSuggestions}
              />
            </div>

            <div className={filtersOpen ? 'block' : 'hidden md:block phone-land:block'}>
              <Select
                label="Departemen"
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  setPage(1);
                }}
                placeholder="Semua Departemen"
                options={departments.map((d) => ({ value: d.id, label: d.name }))}
              />
            </div>

            <div className={filtersOpen ? 'block' : 'hidden md:block phone-land:block'}>
              <Select
                label="Status Kerja"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                placeholder="Semua Status"
                options={[
                  { value: 'ACTIVE', label: 'Aktif' },
                  { value: 'ON_LEAVE', label: 'Cuti' },
                  { value: 'INACTIVE', label: 'Nonaktif' },
                ]}
              />
            </div>
          </div>
        </CardBody>

        <DataTable
          columns={columns}
          data={employees}
          rowKey={(row) => row.id}
          loading={loading}
          emptyTitle="Data karyawan tidak ditemukan"
          emptyDescription="Tambahkan karyawan baru atau sesuaikan filter pencarian."
          mobileCard={(row) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{row.fullName}</p>
                  <p className="truncate text-xs text-slate-500">{row.email}</p>
                </div>
                <StatusBadge status={row.employmentStatus} />
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                <div>
                  <span className="text-slate-400">Kode:</span>{' '}
                  <strong className="font-mono text-slate-800">{row.employeeCode}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Dept:</span>{' '}
                  <strong className="text-slate-800">{row.department?.name || '-'}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Jabatan:</span>{' '}
                  <strong className="text-slate-800">{row.position}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Masuk:</span>{' '}
                  <strong className="text-slate-800">{formatDateId(row.joinDate)}</strong>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDetailEmployee(row)}
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                >
                  Detail
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(row)}
                  leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => setDeleteTarget(row)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Hapus
                </Button>
              </div>
            </div>
          )}
        />
        <Pagination meta={meta} onPageChange={setPage} />
      </Card>

      <Modal
        open={formOpen}
        title={editingEmployee ? 'Ubah Data Karyawan' : 'Tambah Karyawan Baru'}
        subtitle={
          editingEmployee
            ? 'Perubahan data karyawan akan tersinkronisasi dengan sistem absensi.'
            : 'Akun login akan dibuat otomatis untuk karyawan baru.'
        }
        onClose={() => setFormOpen(false)}
        size="lg"
      >
        <form onSubmit={handleSaveEmployee} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Kode Karyawan"
              required
              placeholder="DX-2026-008"
              value={formState.employeeCode}
              onChange={(e) => setFormState({ ...formState, employeeCode: e.target.value })}
            />
            <Input
              label="Nama Lengkap"
              required
              placeholder="Nama lengkap karyawan"
              value={formState.fullName}
              onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
            />
            <Input
              label="Email Perusahaan"
              type="email"
              required
              placeholder="nama@dexagroup.com"
              value={formState.email}
              onChange={(e) => setFormState({ ...formState, email: e.target.value })}
            />
            <Input
              label="No. Telepon"
              placeholder="0812xxxxxxxx"
              value={formState.phone}
              onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
            />
            <Select
              label="Departemen"
              required
              placeholder="Pilih departemen"
              value={formState.departmentId}
              onChange={(e) => setFormState({ ...formState, departmentId: e.target.value })}
              options={departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` }))}
            />
            <Input
              label="Jabatan"
              required
              placeholder="Software Engineer"
              value={formState.position}
              onChange={(e) => setFormState({ ...formState, position: e.target.value })}
            />
            <Input
              label="Tanggal Bergabung"
              type="date"
              required
              value={formState.joinDate}
              onChange={(e) => setFormState({ ...formState, joinDate: e.target.value })}
            />
            <Select
              label="Status Kerja"
              required
              value={formState.employmentStatus}
              onChange={(e) =>
                setFormState({
                  ...formState,
                  employmentStatus: e.target.value as EmploymentStatus,
                })
              }
              options={[
                { value: 'ACTIVE', label: 'Aktif' },
                { value: 'ON_LEAVE', label: 'Cuti' },
                { value: 'INACTIVE', label: 'Nonaktif' },
              ]}
            />
            <Input
              label="Lokasi Kerja"
              value={formState.workLocation}
              onChange={(e) => setFormState({ ...formState, workLocation: e.target.value })}
            />

            {!editingEmployee && (
              <>
                <Select
                  label="Role Akses"
                  value={formState.role}
                  onChange={(e) => setFormState({ ...formState, role: e.target.value as Role })}
                  options={[
                    { value: 'EMPLOYEE', label: 'Karyawan (Absensi WFH)' },
                    { value: 'HR_ADMIN', label: 'Admin HRD' },
                  ]}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Password Awal Akun"
                    type="text"
                    required
                    minLength={6}
                    value={formState.password}
                    onChange={(e) => setFormState({ ...formState, password: e.target.value })}
                    helperText="Karyawan dapat mengubah password ini setelah login di halaman Profil."
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              {editingEmployee ? 'Simpan Perubahan' : 'Tambah Karyawan'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailEmployee)}
        title="Detail Karyawan"
        onClose={() => setDetailEmployee(null)}
        size="md"
      >
        {detailEmployee && (
          <div className="space-y-4">
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Kode Karyawan</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {detailEmployee.employeeCode}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Nama Lengkap</dt>
                <dd className="font-medium text-slate-900">{detailEmployee.fullName}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="text-slate-900">{detailEmployee.email}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">No. Telepon</dt>
                <dd className="text-slate-900">{detailEmployee.phone || '-'}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Departemen</dt>
                <dd className="text-slate-900">{detailEmployee.department?.name || '-'}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Jabatan</dt>
                <dd className="text-slate-900">{detailEmployee.position}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <StatusBadge status={detailEmployee.employmentStatus} />
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Lokasi Kerja</dt>
                <dd className="text-slate-900">{detailEmployee.workLocation}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Tanggal Bergabung</dt>
                <dd className="text-slate-900">{formatDateId(detailEmployee.joinDate)}</dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
              <Button
                variant="outline"
                leftIcon={<ClipboardList className="h-4 w-4" />}
                onClick={() => {
                  const code = detailEmployee.employeeCode;
                  setDetailEmployee(null);
                  navigate(`/hrd/monitoring?search=${encodeURIComponent(code)}`);
                }}
              >
                Lihat Absensi
              </Button>
              <Button
                onClick={() => {
                  const target = detailEmployee;
                  setDetailEmployee(null);
                  openEditModal(target);
                }}
              >
                Ubah Data
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={deptModalOpen}
        title="Tambah Departemen"
        onClose={() => setDeptModalOpen(false)}
        size="sm"
      >
        <form onSubmit={handleCreateDepartment} className="space-y-4">
          <Input
            label="Kode Departemen"
            required
            maxLength={20}
            placeholder="Contoh: QA"
            value={deptCode}
            onChange={(e) => setDeptCode(e.target.value)}
          />
          <Input
            label="Nama Departemen"
            required
            maxLength={100}
            placeholder="Quality Assurance"
            value={deptName}
            onChange={(e) => setDeptName(e.target.value)}
          />
          <Input
            label="Deskripsi (Opsional)"
            maxLength={255}
            value={deptDesc}
            onChange={(e) => setDeptDesc(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDeptModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={savingDept}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Nonaktifkan Karyawan"
        message={`Anda yakin ingin menghapus dan menonaktifkan akun ${deleteTarget?.fullName}? Riwayat absensi sebelumnya tetap tersimpan untuk arsip HRD.`}
        confirmLabel="Ya, Nonaktifkan"
        loading={deleting}
        onConfirm={handleDeleteEmployee}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

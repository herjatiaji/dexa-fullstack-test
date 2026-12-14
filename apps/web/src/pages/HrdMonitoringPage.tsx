import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download,
  Eye,
  FileSpreadsheet,
  Image as ImageIcon,
  Lock,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Column,
  DataTable,
  Input,
  Modal,
  Pagination,
  PhotoLightboxModal,
  SearchAutocomplete,
  SearchSuggestion,
  Select,
  StatusBadge,
  useToast,
} from '../components/ui';
import { api, extractErrorMessage } from '../lib/api';
import { formatDateId, formatDuration, formatTimeWib } from '../lib/format';
import { ApiResponse, AttendanceRecord, Department, Employee, PaginationMeta } from '../types';

export const HrdMonitoringPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState<AttendanceRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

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

  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [exporting, setExporting] = useState<'csv' | 'xlsx' | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; title: string; caption?: string } | null>(
    null,
  );

  useEffect(() => {
    api
      .get<ApiResponse<Department[]>>('/departments')
      .then((res) => setDepartments(res.data.data))
      .catch(() => undefined);
  }, []);

  const buildFilterParams = useCallback(
    () => ({
      employeeId: selectedEmployeeId || undefined,
      search: selectedEmployeeId ? undefined : debouncedSearch || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      department: department || undefined,
      status: status || undefined,
    }),
    [selectedEmployeeId, debouncedSearch, startDate, endDate, department, status],
  );

  const loadAttendances = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiResponse<AttendanceRecord[]>>('/attendances', {
        params: {
          ...buildFilterParams(),
          page,
          limit: 10,
        },
      });
      setItems(res.data.data);
      if (res.data.meta) setMeta(res.data.meta);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal memuat data monitoring absensi'), 'error');
    } finally {
      setLoading(false);
    }
  }, [buildFilterParams, page, showToast]);

  useEffect(() => {
    loadAttendances();
  }, [loadAttendances]);

  const handleExport = async (format: 'csv' | 'xlsx') => {
    setExporting(format);
    try {
      const res = await api.get('/attendances/export', {
        params: { ...buildFilterParams(), format },
        responseType: 'blob',
      });

      const blobUrl = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `laporan-absensi-wfh-${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);

      showToast(`Laporan ${format.toUpperCase()} berhasil diunduh.`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal mengekspor laporan absensi'), 'error');
    } finally {
      setExporting(null);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setSelectedEmployeeId('');
    setStartDate('');
    setEndDate('');
    setDepartment('');
    setStatus('');
    setPage(1);
    if (searchParams.toString()) setSearchParams({});
  };

  const columns: Column<AttendanceRecord>[] = [
    {
      key: 'employee',
      header: 'Karyawan',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.employeeName}</p>
          <p className="text-xs text-slate-500">{row.employeeCode}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Departemen',
      render: (row) => row.departmentName,
    },
    {
      key: 'date',
      header: 'Tanggal',
      render: (row) => formatDateId(row.attendanceDate),
    },
    {
      key: 'checkIn',
      header: 'Check-In',
      render: (row) => formatTimeWib(row.checkInTime),
    },
    {
      key: 'checkOut',
      header: 'Check-Out',
      render: (row) => formatTimeWib(row.checkOutTime),
    },
    {
      key: 'duration',
      header: 'Durasi',
      render: (row) => formatDuration(row.workDurationMinutes),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} isLate={row.isLate} />,
    },
    {
      key: 'photo',
      header: 'Foto WFH',
      render: (row) => (
        <button
          type="button"
          onClick={() =>
            setLightbox({
              url: row.checkInPhotoUrl,
              title: `${row.employeeName} (${row.employeeCode})`,
              caption: `Check-in ${formatDateId(row.attendanceDate)} pukul ${formatTimeWib(row.checkInTime)}`,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Foto
        </button>
      ),
    },
    {
      key: 'detail',
      header: 'Aksi',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setSelectedRecord(row)}
          leftIcon={<Eye className="h-3.5 w-3.5" />}
        >
          Detail
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
              Monitoring Absensi Karyawan
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              <Lock className="h-3 w-3" />
              View Only
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Pantau kehadiran WFH seluruh karyawan dan verifikasi foto bukti secara read-only.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Button
            variant="outline"
            loading={exporting === 'csv'}
            onClick={() => handleExport('csv')}
            className="w-full sm:w-auto"
            leftIcon={<Download className="h-4 w-4" />}
          >
            Export CSV
          </Button>
          <Button
            loading={exporting === 'xlsx'}
            onClick={() => handleExport('xlsx')}
            className="w-full sm:w-auto"
            leftIcon={<FileSpreadsheet className="h-4 w-4" />}
          >
            Export Excel
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Filter Monitoring"
          action={
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 md:hidden phone-land:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter
              {[startDate, endDate, department, status].filter(Boolean).length > 0 && (
                <span className="rounded-full bg-brand-700 px-1.5 py-0.2 text-[10px] font-semibold text-white">
                  {[startDate, endDate, department, status].filter(Boolean).length}
                </span>
              )}
            </button>
          }
        />
        <CardBody className="border-b border-slate-200 bg-slate-50/50">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 phone-land:grid-cols-3">
            <div className="sm:col-span-2 md:col-span-3 xl:col-span-2 phone-land:col-span-3">
              <SearchAutocomplete
                label="Cari Karyawan"
                placeholder="Ketik nama depan atau kode karyawan..."
                value={search}
                onChange={(val) => {
                  setSearch(val);
                  setSelectedEmployeeId('');
                  setPage(1);
                }}
                onSelect={(item) => {
                  setSearch(item.value);
                  setSelectedEmployeeId(item.id);
                  setPage(1);
                }}
                fetchSuggestions={fetchEmployeeSuggestions}
              />
            </div>

            <div className={filtersOpen ? 'block' : 'hidden md:block phone-land:block'}>
              <Input
                label="Dari Tanggal"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className={filtersOpen ? 'block' : 'hidden md:block phone-land:block'}>
              <Input
                label="Sampai Tanggal"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className={filtersOpen ? 'block' : 'hidden md:block phone-land:block'}>
              <Select
                label="Departemen"
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  setPage(1);
                }}
                placeholder="Semua Departemen"
                options={departments.map((d) => ({ value: d.name, label: d.name }))}
              />
            </div>

            <div className={filtersOpen ? 'block' : 'hidden md:block phone-land:block'}>
              <Select
                label="Status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                placeholder="Semua Status"
                options={[
                  { value: 'PRESENT', label: 'Hadir (Tepat Waktu)' },
                  { value: 'LATE', label: 'Terlambat' },
                  { value: 'CHECKED_OUT', label: 'Selesai Check-Out' },
                ]}
              />
            </div>
          </div>

          {(search || startDate || endDate || department || status) && (
            <div className="mt-3 flex justify-end">
              <Button size="sm" variant="ghost" onClick={resetFilters}>
                Reset Semua Filter
              </Button>
            </div>
          )}
        </CardBody>

        <DataTable
          columns={columns}
          data={items}
          rowKey={(row) => row.id}
          loading={loading}
          emptyTitle="Tidak ada data absensi"
          emptyDescription="Coba ubah rentang tanggal atau kriteria filter lainnya."
          mobileCard={(row) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{row.employeeName}</p>
                  <p className="text-xs text-slate-500">
                    {row.employeeCode} · {row.departmentName}
                  </p>
                </div>
                <StatusBadge status={row.status} isLate={row.isLate} />
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                <div>
                  <span className="text-slate-400">Tanggal:</span>{' '}
                  <strong className="text-slate-800">{formatDateId(row.attendanceDate)}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Durasi:</span>{' '}
                  <strong className="text-slate-800">{formatDuration(row.workDurationMinutes)}</strong>
                </div>
                <div>
                  <span className="text-slate-400">In:</span>{' '}
                  <strong className="text-slate-800">{formatTimeWib(row.checkInTime)}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Out:</span>{' '}
                  <strong className="text-slate-800">{formatTimeWib(row.checkOutTime)}</strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setLightbox({
                      url: row.checkInPhotoUrl,
                      title: `${row.employeeName} (${row.employeeCode})`,
                      caption: `Check-in ${formatDateId(row.attendanceDate)} pukul ${formatTimeWib(row.checkInTime)}`,
                    })
                  }
                  leftIcon={<ImageIcon className="h-3.5 w-3.5" />}
                >
                  Foto WFH
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedRecord(row)}
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                >
                  Detail
                </Button>
              </div>
            </div>
          )}
        />
        <Pagination meta={meta} onPageChange={setPage} />
      </Card>

      <Modal
        open={Boolean(selectedRecord)}
        title="Detail Absensi Karyawan (View Only)"
        subtitle={
          selectedRecord
            ? `${selectedRecord.employeeName} (${selectedRecord.employeeCode}) · ${selectedRecord.departmentName}`
            : undefined
        }
        onClose={() => setSelectedRecord(null)}
        size="lg"
      >
        {selectedRecord && (
          <div className="space-y-5">
            <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Tanggal</p>
                <p className="font-medium text-slate-900">
                  {formatDateId(selectedRecord.attendanceDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <div className="mt-0.5">
                  <StatusBadge status={selectedRecord.status} isLate={selectedRecord.isLate} />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Waktu Check-In</p>
                <p className="font-medium text-slate-900">
                  {formatTimeWib(selectedRecord.checkInTime)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Waktu Check-Out</p>
                <p className="font-medium text-slate-900">
                  {formatTimeWib(selectedRecord.checkOutTime)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Durasi Kerja</p>
                <p className="font-medium text-slate-900">
                  {formatDuration(selectedRecord.workDurationMinutes)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Catatan Check-In</p>
                <p className="text-sm text-slate-800">{selectedRecord.checkInNotes || '-'}</p>
              </div>
              {selectedRecord.checkOutNotes && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500">Catatan Check-Out</p>
                  <p className="text-sm text-slate-800">{selectedRecord.checkOutNotes}</p>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-600">Foto Bukti Check-In</p>
                <img
                  src={selectedRecord.checkInPhotoUrl}
                  alt="Foto check-in"
                  onClick={() =>
                    setLightbox({
                      url: selectedRecord.checkInPhotoUrl,
                      title: `Foto Check-In — ${selectedRecord.employeeName}`,
                    })
                  }
                  className="h-52 w-full cursor-pointer rounded-lg border border-slate-200 object-cover"
                />
              </div>

              {selectedRecord.checkOutPhotoUrl && (
                <div>
                  <p className="mb-1.5 text-xs font-medium text-slate-600">Foto Bukti Check-Out</p>
                  <img
                    src={selectedRecord.checkOutPhotoUrl}
                    alt="Foto check-out"
                    onClick={() =>
                      setLightbox({
                        url: selectedRecord.checkOutPhotoUrl!,
                        title: `Foto Check-Out — ${selectedRecord.employeeName}`,
                      })
                    }
                    className="h-52 w-full cursor-pointer rounded-lg border border-slate-200 object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <PhotoLightboxModal
        open={Boolean(lightbox)}
        photoUrl={lightbox?.url || null}
        title={lightbox?.title}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
};

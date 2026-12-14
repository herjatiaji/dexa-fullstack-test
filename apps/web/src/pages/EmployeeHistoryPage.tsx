import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Column,
  DataTable,
  Input,
  Pagination,
  PhotoLightboxModal,
  StatCard,
  StatusBadge,
  useToast,
} from '../components/ui';
import { api, extractErrorMessage } from '../lib/api';
import { formatDateId, formatDuration, formatTimeWib } from '../lib/format';
import { ApiResponse, AttendanceRecord, PaginationMeta } from '../types';

export const EmployeeHistoryPage: React.FC = () => {
  const { showToast } = useToast();

  const [items, setItems] = useState<AttendanceRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [summary, setSummary] = useState({
    totalDays: 0,
    onTimeDays: 0,
    lateDays: 0,
    avgWorkMinutes: 0,
  });
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<{ url: string; title: string; caption?: string } | null>(
    null,
  );

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiResponse<AttendanceRecord[]>>('/attendances/my-history', {
        params: {
          page,
          limit: 10,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      });
      setItems(res.data.data);
      if (res.data.meta) setMeta(res.data.meta);
      if (res.data.summary) setSummary(res.data.summary);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal memuat riwayat absensi'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, startDate, endDate, showToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const columns: Column<AttendanceRecord>[] = [
    {
      key: 'date',
      header: 'Tanggal',
      render: (row) => <span className="font-medium text-slate-900">{formatDateId(row.attendanceDate)}</span>,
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
      header: 'Bukti Foto',
      render: (row) => (
        <button
          type="button"
          onClick={() =>
            setLightbox({
              url: row.checkInPhotoUrl,
              title: `Bukti WFH — ${formatDateId(row.attendanceDate)}`,
              caption: row.checkInNotes || undefined,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Lihat Foto
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Riwayat Absensi WFH</h1>
        <p className="mt-1 text-sm text-slate-600">
          Catatan kehadiran WFH pribadi Anda beserta bukti foto yang telah diunggah.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 phone-land:grid-cols-4">
        <StatCard
          label="Total Hari Hadir"
          value={summary.totalDays}
          icon={<CalendarDays className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Tepat Waktu"
          value={summary.onTimeDays}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Terlambat"
          value={summary.lateDays}
          icon={<AlertTriangle className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Rata-rata Durasi"
          value={formatDuration(summary.avgWorkMinutes)}
          icon={<Clock className="h-5 w-5" />}
          accent="slate"
        />
      </div>

      <Card>
        <CardHeader title="Daftar Riwayat Absensi" />
        <CardBody className="border-b border-slate-200 bg-slate-50/50 py-3">
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
            <div className="w-full sm:w-44">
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
            <div className="w-full sm:w-44">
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
            {(startDate || endDate) && (
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setPage(1);
                }}
              >
                Reset Filter
              </Button>
            )}
          </div>
        </CardBody>

        <DataTable
          columns={columns}
          data={items}
          rowKey={(row) => row.id}
          loading={loading}
          emptyTitle="Belum ada riwayat absensi"
          emptyDescription="Absensi WFH yang telah Anda submit akan tampil di sini."
          mobileCard={(row) => (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-slate-900">{formatDateId(row.attendanceDate)}</p>
                <StatusBadge status={row.status} isLate={row.isLate} />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                <div>
                  <span className="text-slate-400">Check-In:</span>{' '}
                  <strong className="text-slate-800">{formatTimeWib(row.checkInTime)}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Check-Out:</span>{' '}
                  <strong className="text-slate-800">{formatTimeWib(row.checkOutTime)}</strong>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400">Durasi:</span>{' '}
                  <strong className="text-slate-800">{formatDuration(row.workDurationMinutes)}</strong>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() =>
                  setLightbox({
                    url: row.checkInPhotoUrl,
                    title: `Bukti WFH — ${formatDateId(row.attendanceDate)}`,
                    caption: row.checkInNotes || undefined,
                  })
                }
                leftIcon={<ImageIcon className="h-3.5 w-3.5" />}
              >
                Lihat Foto Bukti
              </Button>
            </div>
          )}
        />
        <Pagination meta={meta} onPageChange={setPage} />
      </Card>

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

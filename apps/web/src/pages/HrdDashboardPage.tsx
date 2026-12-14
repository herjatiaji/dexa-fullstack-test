import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Save,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  PhotoLightboxModal,
  StatCard,
  StatusBadge,
  useToast,
} from '../components/ui';
import { api, extractErrorMessage } from '../lib/api';
import { formatDateId, formatTimeWib } from '../lib/format';
import { ApiResponse, HrdDashboardData } from '../types';

export const HrdDashboardPage: React.FC = () => {
  const { showToast } = useToast();

  const [data, setData] = useState<HrdDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);

  // Work schedule settings form state
  const [workStartTime, setWorkStartTime] = useState('09:00');
  const [workEndTime, setWorkEndTime] = useState('17:00');
  const [lateToleranceMinutes, setLateToleranceMinutes] = useState('0');
  const [savingSchedule, setSavingSchedule] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get<ApiResponse<HrdDashboardData>>('/attendances/dashboard');
      const payload = res.data.data;
      setData(payload);
      if (payload.schedule) {
        setWorkStartTime(payload.schedule.workStartTime);
        setWorkEndTime(payload.schedule.workEndTime);
        setLateToleranceMinutes(String(payload.schedule.lateToleranceMinutes));
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal memuat dashboard HRD'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSchedule(true);
    try {
      await api.patch('/attendances/settings', {
        workStartTime,
        workEndTime,
        lateToleranceMinutes: Number(lateToleranceMinutes) || 0,
      });
      showToast('Pengaturan jam kerja WFH berhasil disimpan.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal menyimpan jam kerja'), 'error');
    } finally {
      setSavingSchedule(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">Memuat dashboard HRD...</div>
    );
  }

  const summary = data?.summary;
  const stats = data?.employeeStats;
  const maxDeptCount = Math.max(1, ...(stats?.byDepartment.map((d) => d.count) || [1]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900 sm:text-xl">Dashboard HRD</h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Ringkasan kehadiran WFH per {data?.date ? formatDateId(data.date) : 'hari ini'}.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Link to="/hrd/employees" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full">
              Kelola Karyawan
            </Button>
          </Link>
          <Link to="/hrd/monitoring" className="w-full sm:w-auto">
            <Button className="w-full" leftIcon={<ArrowRight className="h-4 w-4" />}>
              Monitoring
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5 phone-land:grid-cols-5 phone-land:gap-2.5">
        <StatCard
          label="Karyawan Aktif"
          value={summary?.activeEmployeeCount ?? 0}
          helper={`Total terdaftar: ${stats?.total ?? 0}`}
          icon={<Users className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Absen Hari Ini"
          value={summary?.checkedInToday ?? 0}
          helper={`Selesai check-out: ${summary?.checkedOutToday ?? 0}`}
          icon={<UserCheck className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Tepat Waktu"
          value={summary?.onTimeToday ?? 0}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Terlambat"
          value={summary?.lateToday ?? 0}
          icon={<AlertTriangle className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Belum Absen"
          value={summary?.notCheckedInToday ?? 0}
          icon={<UserX className="h-5 w-5" />}
          accent="slate"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3 phone-land:grid-cols-12">
        <Card className="lg:col-span-2 phone-land:col-span-7">
          <CardHeader
            title="Absensi WFH Terbaru"
            subtitle="Kontrol view-only terhadap absensi yang baru disubmit karyawan."
            action={
              <Link
                to="/hrd/monitoring"
                className="text-xs font-medium text-brand-700 hover:underline"
              >
                Lihat Semua
              </Link>
            }
          />
          <div className="divide-y divide-slate-200 md:hidden">
            {(data?.recentAttendances || []).map((item) => (
              <div key={item.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{item.employeeName}</p>
                    <p className="text-xs text-slate-500">
                      {item.employeeCode} · {item.departmentName}
                    </p>
                  </div>
                  <StatusBadge status={item.status} isLate={item.isLate} />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>
                    {formatDateId(item.attendanceDate)} · {formatTimeWib(item.checkInTime)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox({
                        url: item.checkInPhotoUrl,
                        title: `${item.employeeName} — ${formatDateId(item.attendanceDate)}`,
                      })
                    }
                    className="inline-flex items-center gap-1 font-medium text-brand-700"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Bukti
                  </button>
                </div>
              </div>
            ))}
            {(data?.recentAttendances || []).length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada data absensi masuk.
              </p>
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Karyawan</th>
                  <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                  <th className="px-4 py-3 text-left font-semibold">Check-In</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-left font-semibold">Foto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentAttendances || []).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{item.employeeName}</p>
                      <p className="text-xs text-slate-500">
                        {item.employeeCode} · {item.departmentName}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatDateId(item.attendanceDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {formatTimeWib(item.checkInTime)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={item.status} isLate={item.isLate} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({
                            url: item.checkInPhotoUrl,
                            title: `${item.employeeName} — ${formatDateId(item.attendanceDate)}`,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        Bukti
                      </button>
                    </td>
                  </tr>
                ))}
                {(data?.recentAttendances || []).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      Belum ada data absensi masuk.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-5 phone-land:col-span-5">
          <Card>
            <CardHeader
              title="Pengaturan Jam Kerja WFH"
              subtitle="Berlaku untuk penentuan status absensi check-in berikutnya."
            />
            <CardBody>
              <form onSubmit={handleSaveSchedule} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Jam Masuk"
                    type="time"
                    required
                    value={workStartTime}
                    onChange={(e) => setWorkStartTime(e.target.value)}
                  />
                  <Input
                    label="Jam Pulang"
                    type="time"
                    required
                    value={workEndTime}
                    onChange={(e) => setWorkEndTime(e.target.value)}
                  />
                </div>

                <Input
                  label="Toleransi Terlambat (menit)"
                  type="number"
                  min={0}
                  max={180}
                  value={lateToleranceMinutes}
                  onChange={(e) => setLateToleranceMinutes(e.target.value)}
                  helperText="Contoh: 15 menit berarti lewat 09:15 dianggap terlambat."
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    Zona WIB
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    loading={savingSchedule}
                    leftIcon={<Save className="h-3.5 w-3.5" />}
                  >
                    Simpan Jadwal
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Sebaran Departemen" />
            <CardBody className="space-y-3">
              {(stats?.byDepartment || []).map((dept) => (
                <div key={dept.departmentId} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{dept.departmentName}</span>
                    <span className="text-slate-500">{dept.count} orang</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-700"
                      style={{ width: `${Math.round((dept.count / maxDeptCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>

      <PhotoLightboxModal
        open={Boolean(lightbox)}
        photoUrl={lightbox?.url || null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
};

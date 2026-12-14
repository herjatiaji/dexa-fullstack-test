import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  LogIn,
  LogOut as LogOutIcon,
  MapPin,
} from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ImageUploadCapture,
  LiveClock,
  PhotoLightboxModal,
  StatusBadge,
  Textarea,
  useToast,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { api, extractErrorMessage } from '../lib/api';
import { formatDateId, formatDuration, formatTimeWib } from '../lib/format';
import { ApiResponse, AttendanceRecord, WorkScheduleSetting } from '../types';

interface TodayResponse {
  date: string;
  attendance: AttendanceRecord | null;
  schedule: WorkScheduleSetting;
}

function getGreetingWib(): string {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    hour12: false,
  }).format(new Date());
  const hour = Number(hourStr);
  if (hour < 11) return 'Selamat Pagi';
  if (hour < 15) return 'Selamat Siang';
  if (hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

export const EmployeeAttendancePage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [todayData, setTodayData] = useState<TodayResponse | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);

  const loadToday = useCallback(async () => {
    try {
      const res = await api.get<ApiResponse<TodayResponse>>('/attendances/today');
      setTodayData(res.data.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal memuat status absensi hari ini'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadToday();
  }, [loadToday]);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo) {
      showToast('Foto bukti WFH wajib dilampirkan saat check-in.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('photo', photo);
      if (notes.trim()) formData.append('notes', notes.trim());

      await api.post('/attendances/check-in', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setPhoto(null);
      setNotes('');
      showToast('Check-in WFH berhasil dicatat.', 'success');
      await loadToday();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal melakukan check-in'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const formData = new FormData();
      if (photo) formData.append('photo', photo);
      if (notes.trim()) formData.append('notes', notes.trim());

      await api.post('/attendances/check-out', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setPhoto(null);
      setNotes('');
      showToast('Check-out WFH berhasil dicatat.', 'success');
      await loadToday();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal melakukan check-out'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const attendance = todayData?.attendance;
  const schedule = todayData?.schedule;
  const firstName = (user?.employee?.fullName || user?.email || '').split(' ')[0];

  return (
    <div className="space-y-4 sm:space-y-5 phone-land:space-y-3">
      {/* HR+ Mobile/Tablet Greeting & Shift Banner */}
      <section className="rounded-2xl bg-brand-700 p-4 text-white shadow-sm sm:p-5 phone-land:p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between phone-land:flex-row phone-land:items-center phone-land:justify-between">
          <div className="space-y-2">
            <div>
              <p className="text-xs font-medium text-sky-100">
                {getGreetingWib()}, {firstName}
              </p>
              <p className="text-xs text-sky-200/90">
                {user?.employee?.employeeCode || '-'} · {user?.employee?.department?.name || 'WFH'}
              </p>
            </div>
            <LiveClock variant="inverted" timezone={schedule?.timezone || 'Asia/Jakarta'} />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center phone-land:flex phone-land:items-center">
            {schedule && (
              <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                <p className="text-[11px] text-sky-100">Shift WFH</p>
                <p className="mt-0.5 text-xs font-semibold text-white sm:text-sm">
                  {schedule.workStartTime} - {schedule.workEndTime} WIB
                </p>
                {schedule.lateToleranceMinutes > 0 && (
                  <p className="text-[10px] text-sky-200">
                    Toleransi {schedule.lateToleranceMinutes} menit
                  </p>
                )}
              </div>
            )}

            <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
              <p className="text-[11px] text-sky-100">Status Hari Ini</p>
              <div className="mt-1">
                {attendance ? (
                  <StatusBadge status={attendance.status} isLate={attendance.isLate} />
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium text-white">
                    <MapPin className="h-3 w-3" />
                    Belum Check-In
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <Card>
          <CardBody className="py-12 text-center text-sm text-slate-500">
            Memuat data absensi hari ini...
          </CardBody>
        </Card>
      ) : !attendance ? (
        <Card>
          <CardHeader
            title="Check-In Absensi WFH"
            subtitle="Lampirkan foto bukti kerja dari rumah atau gunakan kamera Face Tracking."
          />
          <CardBody className="phone-land:p-4">
            <form
              onSubmit={handleCheckIn}
              className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-start phone-land:grid-cols-12 phone-land:gap-4"
            >
              <div className="md:col-span-7 phone-land:col-span-7">
                <ImageUploadCapture
                  file={photo}
                  onChange={setPhoto}
                  required
                  label="Foto Bukti WFH (Wajib)"
                />
              </div>

              <div className="flex flex-col justify-between space-y-4 md:col-span-5 phone-land:col-span-5 phone-land:space-y-3">
                <Textarea
                  label="Catatan Aktivitas / Rencana Kerja (Opsional)"
                  name="notes"
                  rows={4}
                  maxLength={500}
                  placeholder="Contoh: Menyelesaikan implementasi modul API dan meeting sprint..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  <p className="font-medium text-slate-800">Info Pencatatan</p>
                  <p className="mt-1 leading-relaxed">
                    Tanggal dan waktu check-in direkam otomatis dari server (WIB) untuk menjamin akurasi kehadiran WFH.
                  </p>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  loading={submitting}
                  className="w-full py-3"
                  leftIcon={<LogIn className="h-4 w-4" />}
                >
                  Submit Check-In WFH
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : !attendance.checkOutTime ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 phone-land:grid-cols-12">
          <Card className="md:col-span-5 phone-land:col-span-5">
            <CardHeader title="Ringkasan Check-In" />
            <CardBody className="space-y-3.5 phone-land:p-4">
              <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <p className="text-slate-500">Tanggal</p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatDateId(attendance.attendanceDate)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Waktu Check-In</p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatTimeWib(attendance.checkInTime)}
                  </p>
                </div>
              </div>

              {attendance.checkInNotes && (
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-slate-700">
                  <p className="font-medium text-slate-500">Catatan Check-In:</p>
                  <p className="mt-1">{attendance.checkInNotes}</p>
                </div>
              )}

              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-500">Foto Bukti Check-In</p>
                <button
                  type="button"
                  onClick={() =>
                    setLightbox({
                      url: attendance.checkInPhotoUrl,
                      title: 'Foto Bukti Check-In WFH',
                    })
                  }
                  className="group relative block w-full overflow-hidden rounded-lg border border-slate-200"
                >
                  <img
                    src={attendance.checkInPhotoUrl}
                    alt="Foto check-in"
                    className="h-40 w-full object-cover transition-transform group-hover:scale-[1.02] phone-land:h-28"
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-slate-900/75 px-2 py-1 text-[11px] font-medium text-white">
                    <ImageIcon className="h-3 w-3" />
                    Perbesar
                  </span>
                </button>
              </div>
            </CardBody>
          </Card>

          <Card className="md:col-span-7 phone-land:col-span-7">
            <CardHeader
              title="Form Check-Out WFH"
              subtitle="Submit saat jam kerja WFH hari ini selesai."
            />
            <CardBody className="phone-land:p-4">
              <form onSubmit={handleCheckOut} className="space-y-4">
                <ImageUploadCapture
                  file={photo}
                  onChange={setPhoto}
                  label="Foto Bukti Check-Out (Opsional)"
                />

                <Textarea
                  label="Ringkasan Pekerjaan Hari Ini (Opsional)"
                  name="notes"
                  rows={3}
                  maxLength={500}
                  placeholder="Contoh: Seluruh target task hari ini sudah diselesaikan."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />

                <Button
                  type="submit"
                  size="lg"
                  variant="secondary"
                  loading={submitting}
                  className="w-full py-3 sm:w-auto"
                  leftIcon={<LogOutIcon className="h-4 w-4" />}
                >
                  Submit Check-Out WFH
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      ) : (
        <Card>
          <CardHeader
            title="Absensi WFH Hari Ini Selesai"
            subtitle={`Tanggal ${formatDateId(attendance.attendanceDate)}`}
            action={<StatusBadge status={attendance.status} isLate={attendance.isLate} />}
          />
          <CardBody className="space-y-5">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>
                Absensi WFH hari ini lengkap tercatat dengan durasi kerja{' '}
                <strong>{formatDuration(attendance.workDurationMinutes)}</strong>.
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 phone-land:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Waktu Check-In</p>
                <p className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
                  {formatTimeWib(attendance.checkInTime)}
                </p>
                {attendance.checkInNotes && (
                  <p className="mt-1.5 text-xs text-slate-600">{attendance.checkInNotes}</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Waktu Check-Out</p>
                <p className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
                  {formatTimeWib(attendance.checkOutTime)}
                </p>
                {attendance.checkOutNotes && (
                  <p className="mt-1.5 text-xs text-slate-600">{attendance.checkOutNotes}</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Total Durasi Kerja</p>
                <p className="mt-1 flex items-center gap-1.5 text-base font-bold text-slate-900 sm:text-lg">
                  <Clock className="h-4 w-4 text-brand-700" />
                  {formatDuration(attendance.workDurationMinutes)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 phone-land:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-medium text-slate-500">Foto Bukti Check-In</p>
                <img
                  src={attendance.checkInPhotoUrl}
                  alt="Bukti check-in"
                  onClick={() =>
                    setLightbox({
                      url: attendance.checkInPhotoUrl,
                      title: 'Foto Bukti Check-In WFH',
                    })
                  }
                  className="h-44 w-full cursor-pointer rounded-xl border border-slate-200 object-cover sm:h-48"
                />
              </div>

              {attendance.checkOutPhotoUrl && (
                <div>
                  <p className="mb-2 text-xs font-medium text-slate-500">Foto Bukti Check-Out</p>
                  <img
                    src={attendance.checkOutPhotoUrl}
                    alt="Bukti check-out"
                    onClick={() =>
                      setLightbox({
                        url: attendance.checkOutPhotoUrl!,
                        title: 'Foto Bukti Check-Out WFH',
                      })
                    }
                    className="h-44 w-full cursor-pointer rounded-xl border border-slate-200 object-cover sm:h-48"
                  />
                </div>
              )}
            </div>
          </CardBody>
        </Card>
      )}

      <PhotoLightboxModal
        open={Boolean(lightbox)}
        photoUrl={lightbox?.url || null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
};

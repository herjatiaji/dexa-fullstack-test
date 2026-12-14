import React, { useState } from 'react';
import { Button, Card, CardBody, CardHeader, Input, StatusBadge, useToast } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { api, extractErrorMessage } from '../lib/api';
import { formatDateId } from '../lib/format';

export const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('Konfirmasi password baru tidak sama.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.patch('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password berhasil diperbarui.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal memperbarui password'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const emp = user?.employee;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Profil Saya</h1>
        <p className="mt-1 text-sm text-slate-600">
          Informasi akun dan keamanan login Anda.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 phone-land:grid-cols-2">
        <Card>
          <CardHeader title="Informasi Karyawan" />
          <CardBody>
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Nama Lengkap</dt>
                <dd className="font-medium text-slate-900">{emp?.fullName || '-'}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Kode Karyawan</dt>
                <dd className="font-medium text-slate-900">{emp?.employeeCode || '-'}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900">{user?.email}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Role</dt>
                <dd>
                  <StatusBadge status={user?.role || 'EMPLOYEE'} />
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Departemen</dt>
                <dd className="font-medium text-slate-900">{emp?.department?.name || '-'}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Jabatan</dt>
                <dd className="font-medium text-slate-900">{emp?.position || '-'}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">No. Telepon</dt>
                <dd className="font-medium text-slate-900">{emp?.phone || '-'}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Tanggal Bergabung</dt>
                <dd className="font-medium text-slate-900">
                  {emp?.joinDate ? formatDateId(emp.joinDate) : '-'}
                </dd>
              </div>
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Ubah Password" subtitle="Minimal 6 karakter." />
          <CardBody>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <Input
                label="Password Lama"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                label="Password Baru"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Input
                label="Konfirmasi Password Baru"
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <div className="pt-2">
                <Button type="submit" loading={saving}>
                  Simpan Password Baru
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

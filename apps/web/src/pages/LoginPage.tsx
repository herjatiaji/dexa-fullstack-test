import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Building2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../lib/api';

export const LoginPage: React.FC = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'HR_ADMIN' ? '/hrd/dashboard' : '/attendance'} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const loggedIn = await login(email, password);
      navigate(loggedIn.role === 'HR_ADMIN' ? '/hrd/dashboard' : '/attendance', {
        replace: true,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Email atau password tidak valid'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123!');
    setError(null);
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-100 px-4 py-6 sm:py-10 phone-land:py-3">
      <div className="w-full max-w-md phone-land:grid phone-land:max-w-3xl phone-land:grid-cols-12 phone-land:items-center phone-land:gap-6">
        <div className="mb-5 flex flex-col items-center text-center phone-land:col-span-5 phone-land:mb-0 phone-land:items-start phone-land:text-left">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="mt-3.5 text-xl font-bold text-slate-900">Dexa WFH Portal</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sistem Absensi WFH & Monitoring Karyawan
          </p>

          <div className="mt-4 hidden w-full space-y-2 phone-land:block">
            <p className="text-xs font-medium text-slate-500">Akun Demo (Quick Fill):</p>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('employee1@dexagroup.com')}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-brand-500 hover:bg-brand-50/40"
              >
                <p className="text-xs font-semibold text-slate-800">Employee1</p>
                <p className="truncate text-[11px] text-slate-500">employee1@dexagroup.com</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('hr1@dexagroup.com')}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-brand-500 hover:bg-brand-50/40"
              >
                <p className="text-xs font-semibold text-slate-800">HR1 (Admin HRD)</p>
                <p className="truncate text-[11px] text-slate-500">hr1@dexagroup.com</p>
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 phone-land:col-span-7 phone-land:p-4">
          <h2 className="text-base font-semibold text-slate-900">Masuk ke Akun Anda</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Gunakan email perusahaan yang terdaftar pada sistem HRD.
          </p>

          {error && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700 sm:text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <Input
              label="Email Perusahaan"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="nama@dexagroup.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />

            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <Button type="submit" loading={submitting} className="w-full" size="lg">
              Masuk
            </Button>
          </form>

          <div className="mt-5 border-t border-slate-200 pt-4 phone-land:hidden">
            <p className="text-xs font-medium text-slate-500">Akun Demo (Quick Fill):</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('employee1@dexagroup.com')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left transition-colors hover:border-brand-500 hover:bg-brand-50/40"
              >
                <p className="text-xs font-semibold text-slate-800">Employee1</p>
                <p className="truncate text-[11px] text-slate-500">employee1@dexagroup.com</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('hr1@dexagroup.com')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left transition-colors hover:border-brand-500 hover:bg-brand-50/40"
              >
                <p className="text-xs font-semibold text-slate-800">HR1 (Admin HRD)</p>
                <p className="truncate text-[11px] text-slate-500">hr1@dexagroup.com</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

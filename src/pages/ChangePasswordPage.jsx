import { useState } from 'react';
import { Check, Mail, Save, ShieldCheck } from 'lucide-react';
import { changePasswordApi } from '../api/users'; 
import { useAuth } from '../hooks/useAuth';
import PasswordField from '../components/PasswordField';

const PASSWORD_INPUT_CLASS = 'w-full min-w-0 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-3 pl-10 pr-10 text-sm text-gray-800 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100 dark:focus:ring-sky-950/40';

const SECURITY_TIPS = [
  { title: 'Minimal 8 karakter', description: 'Lebih panjang lebih aman.' },
  { title: 'Campur huruf & angka', description: 'Hindari nama atau tanggal lahir.' },
  { title: 'Jangan pakai ulang', description: 'Beda dari password layanan lain.' },
];

export default function ChangePasswordPage() {
  const { user } = useAuth();
  const currentUserEmail = user?.email || "";

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (newPassword.length < 8) {
      setError('Password baru harus minimal 8 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password tidak cocok dengan password baru.');
      return;
    }

    try {
      await changePasswordApi({ oldPassword, newPassword, confirmPassword });
      
      setSuccess(true);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mengubah password');
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm lg:grid lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
      <aside aria-labelledby="password-security-heading" className="relative min-w-0 overflow-hidden bg-linear-to-br from-sky-900 to-sky-950 px-6 py-8 text-sky-100 sm:px-8 sm:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(rgba(125, 211, 252, 0.25) 1.5px, transparent 1.5px)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="relative flex h-full flex-col">
          <div className="mb-6 flex size-14 items-center justify-center rounded-2xl border border-sky-300/30 bg-sky-400/10 text-sky-300">
            <ShieldCheck size={28} strokeWidth={1.7} aria-hidden="true" />
          </div>
          <h2 id="password-security-heading" className="text-xl font-extrabold tracking-tight text-white">Keamanan Akun</h2>
          <p className="mt-3 text-sm leading-relaxed text-sky-200">
            Password yang kuat melindungi data perusahaan dan seluruh aktivitas Anda di INOTAL Partner.
          </p>
          <ul className="mt-7 space-y-5">
            {SECURITY_TIPS.map((tip) => (
              <li key={tip.title} className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-400/10 text-sky-300">
                  <Check size={16} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{tip.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-sky-200">{tip.description}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex items-center gap-3 border-t border-sky-300/20 pt-6 lg:mt-auto lg:pt-6">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-500 text-sm font-bold text-white">
              {user?.full_name?.slice(0, 2).toUpperCase() || '?'}
            </span>
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-white">{user?.full_name || 'Pengguna'}</p>
              <p className="mt-0.5 break-all text-xs text-sky-200">{currentUserEmail}</p>
            </div>
          </div>
        </div>
      </aside>

      <section aria-labelledby="password-form-heading" className="min-w-0 px-6 py-8 sm:px-9 sm:py-9">
        <div className="mb-7">
          <h2 id="password-form-heading" className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">Ubah Password</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-gray-500 dark:text-slate-400">Masukkan password saat ini untuk melanjutkan.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="password-account-email" className="text-sm font-medium text-gray-700 dark:text-slate-300">Email (Saat ini)</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400 dark:text-slate-500" aria-hidden="true" />
              <input
                id="password-account-email"
                type="email"
                value={currentUserEmail}
                disabled
                className="w-full min-w-0 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/80 py-3 pl-10 pr-3 text-sm text-gray-500 dark:text-slate-400 cursor-not-allowed"
              />
            </div>
          </div>

          <PasswordField
            inputClassName={PASSWORD_INPUT_CLASS}
            label="Password Saat Ini"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            placeholder="Masukkan password saat ini"
            visible={showOldPassword}
            onToggle={() => setShowOldPassword(!showOldPassword)}
          />
          <PasswordField
            inputClassName={PASSWORD_INPUT_CLASS}
            label="Password Baru"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Masukkan password baru"
            visible={showNewPassword}
            onToggle={() => setShowNewPassword(!showNewPassword)}
          />
          <PasswordField
            inputClassName={PASSWORD_INPUT_CLASS}
            label="Konfirmasi Password Baru"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi password baru"
            visible={showConfirmPassword}
            onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
          />

          {error && <p role="alert" className="rounded-xl border border-red-100 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 px-3.5 py-3 text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
          {success && <p role="status" className="rounded-xl border border-sky-100 dark:border-sky-900/50 bg-sky-50 dark:bg-sky-950/40 px-3.5 py-3 text-sm font-medium text-sky-800 dark:text-sky-300">Password berhasil diperbarui!</p>}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-900 hover:bg-sky-950 dark:bg-sky-600 dark:hover:bg-sky-700 px-4 py-3 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 cursor-pointer"
          >
            <Save size={16} aria-hidden="true" />
            Simpan Password Baru
          </button>
        </form>
      </section>
    </div>
  );
};

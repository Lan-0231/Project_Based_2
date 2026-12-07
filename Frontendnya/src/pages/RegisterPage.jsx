import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', username: '', password: '' });
  const [createdUser, setCreatedUser] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setCreatedUser(null);
    try {
      const res = await apiFetch('/register', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setCreatedUser(res.user || res);
      setForm({ fullName: '', username: '', password: '' });
    } catch (err) {
      setError(err.message || 'Gagal mendaftar. Username mungkin sudah terdaftar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 max-w-md w-full p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Registrasi Mahasiswa</h1>
          <p className="text-sm text-slate-500">Buat akun mahasiswa baru untuk mencatat nutrisi harian</p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-sm">
            {error}
          </div>
        )}

        {createdUser && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-1">
            <p className="font-semibold text-emerald-800">Akun mahasiswa berhasil dibuat!</p>
            <p><span className="text-slate-600">ID:</span> {createdUser.id}</p>
            <p><span className="text-slate-600">Nama Lengkap:</span> {createdUser.fullName}</p>
            <p><span className="text-slate-600">Username:</span> @{createdUser.username}</p>
            <p><span className="text-slate-600">Role:</span> {createdUser.role || 'mahasiswa'}</p>
            <p><span className="text-slate-600">Dibuat pada:</span> {createdUser.createdAt}</p>
            <div className="pt-2">
              <Link to="/login" className="inline-block bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium">
                Lanjut ke Halaman Login →
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="Contoh: Andi Pratama"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="Contoh: andi_untad"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="Minimal 8 karakter"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 rounded-lg text-sm transition disabled:opacity-50"
          >
            {loading ? 'Mendaftarkan...' : 'Daftar Akun Mahasiswa'}
          </button>
        </form>

        <p className="text-sm text-center text-slate-600">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-emerald-600 font-medium hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
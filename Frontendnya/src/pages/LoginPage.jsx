import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [form, setForm] = useState({ username: '', password: '' });
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login, session } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await apiFetch('/login', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      login({
        token: res.token,
        expiresIn: res.expiresIn,
        user: res.user,
      });
      setStatus({
        type: 'success',
        message: 'Login berhasil! Mengalihkan ke dashboard...',
        sessionData: res,
      });
      setTimeout(() => navigate('/dashboard'), 1200);
    } catch (err) {
      setStatus({
        type: 'error',
        message:
          err.status === 401
            ? 'Error 401: Username atau password salah.'
            : err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 max-w-md w-full p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Masuk Akun</h1>
          <p className="text-sm text-slate-500">Sistem Nutrisi & Kuliner Kampus UNTAD</p>
        </div>

        {status && (
          <div
            className={`p-3 rounded-lg text-sm ${
              status.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            <p className="font-medium">{status.message}</p>
            {status.sessionData && (
              <div className="mt-2 text-xs font-mono bg-white/80 p-2 rounded border border-emerald-200 overflow-x-auto">
                <div>User: {status.sessionData.user?.fullName} (@{status.sessionData.user?.username})</div>
                <div>Role: {status.sessionData.user?.role} | ID: {status.sessionData.user?.id}</div>
                <div>ExpiresIn: {status.sessionData.expiresIn}</div>
                <div className="truncate">Bearer: {status.sessionData.token}</div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="contoh: mahasiswa01"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 rounded-lg text-sm transition disabled:opacity-50"
          >
            {loading ? 'Memproses...' : 'Login'}
          </button>
        </form>

        {session && (
          <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border">
            Sesi aktif tersimpan sebagai <strong>{session.user?.username}</strong> ({session.user?.role}).{' '}
            <Link to="/dashboard" className="text-emerald-600 underline">Buka Dashboard</Link>
          </div>
        )}

        <p className="text-sm text-center text-slate-600">
          Belum punya akun mahasiswa?{' '}
          <Link to="/register" className="text-emerald-600 font-medium hover:underline">
            Daftar di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
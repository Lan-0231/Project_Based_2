import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, Shield, Clock } from 'lucide-react';

export default function ProfilePage() {
  const { session, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profil & Info Akun</h1>
        <p className="text-sm text-slate-500">Detail sesi autentikasi aktif saat ini</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="font-bold text-lg text-slate-900">{user?.fullName}</h2>
            <p className="text-sm text-slate-500">@{user?.username}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-3 rounded-xl bg-slate-50">
            <p className="text-xs text-slate-500">User ID</p>
            <p className="font-mono font-medium text-slate-900 mt-0.5">{user?.id}</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50">
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" /> Role Akses
            </p>
            <p className="font-semibold uppercase text-emerald-700 mt-0.5">{user?.role}</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 sm:col-span-2">
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Masa Berlaku Token (expiresIn)
            </p>
            <p className="font-mono text-slate-900 mt-0.5">{session?.expiresIn || 'Tidak tersedia'}</p>
            {session?.loginAt && (
              <p className="text-xs text-slate-400 mt-1">
                Login pada: {new Date(session.loginAt).toLocaleString('id-ID')}
              </p>
            )}
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout dari Sesi</span>
          </button>
        </div>
      </div>
    </div>
  );
}
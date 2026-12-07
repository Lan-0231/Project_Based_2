// src/components/Layout.jsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, MapPin, Utensils, ClipboardList,
  ShieldCheck, User, Terminal, LogOut
} from 'lucide-react';

export function ProtectedRoute({ adminOnly = false }) {
  const { session, user } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  if (adminOnly && user?.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

export default function Layout({ onNavigate }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navItems = [
    { to: '/dashboard', label: 'Dashboard Nutrisi', icon: LayoutDashboard },
    { to: '/locations', label: 'Lokasi Kantin & Kuliner', icon: MapPin },
    { to: '/foods', label: 'Katalog Makanan', icon: Utensils },
    { to: '/food-logs', label: 'Riwayat Konsumsi', icon: ClipboardList },
    ...(user?.role === 'admin'
      ? [
          { to: '/admin/locations', label: 'Admin: Lokasi', icon: ShieldCheck },
          { to: '/admin/foods', label: 'Admin: Katalog', icon: ShieldCheck },
        ]
      : []),
    { to: '/graphql-playground', label: 'GraphQL Explorer', icon: Terminal },
    { to: '/profile', label: 'Profil & Akun', icon: User },
  ];

  const handleLogout = () => {
    logout();
    onNavigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800">
          <h1 className="font-bold text-lg text-emerald-400">UNTAD NutriTrack</h1>
          <p className="text-xs text-slate-400 mt-1">
            {user?.fullName} ({user?.role})
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.to);
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => onNavigate(item.to)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-left transition ${
                  active
                    ? 'bg-emerald-600 text-white font-medium'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm text-rose-400 hover:bg-slate-800 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
}
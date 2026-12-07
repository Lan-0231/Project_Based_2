import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CloudSun, Droplets, Wind, Flame, Beef, Wheat, Droplet } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [date, setDate] = useState(() => new Date().toLocaleDateString('en-CA'));
  const [summary, setSummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [sumRes, logsRes] = await Promise.all([
          apiFetch(`/v2/nutrition-summary?date=${date}`),
          apiFetch(`/v2/food-logs?date=${date}`),
        ]);
        if (!active) return;
        setSummary(sumRes?.data || sumRes);
        setLogs(Array.isArray(logsRes) ? logsRes : logsRes.items || logsRes.data || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => { active = false; };
  }, [date]);

  const totals = summary?.totals || { calories: 0, protein: 0, fat: 0, carbs: 0 };
  const env = summary?.untadEnvironment;
  const weather = env?.weather;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard & Ringkasan Nutrisi</h1>
          <p className="text-sm text-slate-500">
            Pengguna aktif: <span className="font-semibold text-slate-700">@{user?.username}</span>{' '}
            <span className="px-2 py-0.5 text-xs rounded-full bg-emerald-100 text-emerald-700 uppercase">
              {user?.role}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600 font-medium">Tanggal:</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500">Memuat ringkasan nutrisi...</div>
      ) : (
        <>
          {/* Kartu Makro Nutrisi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500">Item Konsumsi</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{summary?.itemCount ?? logs.length} item</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-orange-600">
                <span className="text-xs font-medium">Kalori</span>
                <Flame className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{totals.calories} <span className="text-sm font-normal">kkal</span></p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-blue-600">
                <span className="text-xs font-medium">Protein</span>
                <Beef className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{totals.protein} <span className="text-sm font-normal">g</span></p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-amber-600">
                <span className="text-xs font-medium">Lemak (Fat)</span>
                <Droplet className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{totals.fat} <span className="text-sm font-normal">g</span></p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-emerald-600">
                <span className="text-xs font-medium">Karbohidrat</span>
                <Wheat className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{totals.carbs} <span className="text-sm font-normal">g</span></p>
            </div>
          </div>

          {/* Lingkungan & Cuaca Kampus UNTAD */}
          {env && (
            <div className="bg-gradient-to-r from-sky-600 to-cyan-700 text-white rounded-2xl p-6 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-xs uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full">
                    Lingkungan & Cuaca Kampus
                  </span>
                  <h2 className="text-xl font-bold mt-2">
                    {env.location || 'Kampus UNTAD Tondo, Kota Palu'}
                  </h2>
                  {weather && (
                    <div className="flex flex-wrap gap-4 mt-3 text-sm text-sky-100">
                      <span className="flex items-center gap-1.5">
                        <CloudSun className="w-4 h-4" /> {weather.temperatureC}°C ({weather.condition})
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Droplets className="w-4 h-4" /> Kelembapan {weather.humidityPercent}%
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Wind className="w-4 h-4" /> Angin {weather.windSpeedKmh} km/j
                      </span>
                    </div>
                  )}
                </div>

                {weather?.hydrationTip && (
                  <div className="bg-white/15 backdrop-blur-sm rounded-xl p-4 max-w-md border border-white/20">
                    <p className="text-xs font-semibold uppercase tracking-wide text-sky-100">Tips Hidrasi</p>
                    <p className="text-sm mt-1">{weather.hydrationTip}</p>
                    <p className="text-[11px] text-sky-200 mt-2">
                      Sumber: {weather.source} • Observasi: {weather.observedAt}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Daftar Ringkas Makanan Hari Ini */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Daftar Konsumsi Tanggal {date}</h3>
              <span className="text-xs text-slate-500">{logs.length} catatan</span>
            </div>
            {logs.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">Belum ada catatan konsumsi pada tanggal ini.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {logs.map((item) => (
                  <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        Porsi: {item.portionGram}g • Waktu: {item.mealTime || '-'}
                        {item.location?.name ? ` • Lokasi: ${item.location.name}` : ''}
                      </p>
                    </div>
                    <div className="flex gap-3 text-xs font-medium">
                      <span className="px-2 py-1 rounded bg-orange-50 text-orange-700">{item.nutrition?.calories} kkal</span>
                      <span className="px-2 py-1 rounded bg-blue-50 text-blue-700">P: {item.nutrition?.protein}g</span>
                      <span className="px-2 py-1 rounded bg-amber-50 text-amber-700">L: {item.nutrition?.fat}g</span>
                      <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-700">K: {item.nutrition?.carbs}g</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
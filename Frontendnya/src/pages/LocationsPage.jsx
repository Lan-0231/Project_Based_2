import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { MapPin, CloudSun, Droplets, Wind, ArrowRight } from 'lucide-react';

export default function LocationsPage() {
  const [category, setCategory] = useState('');
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadLocations() {
      setLoading(true);
      setError('');
      try {
        const query = category ? `?category=${encodeURIComponent(category)}` : '';
        const res = await apiFetch(`/v2/locations${query}`);
        if (active) setLocations(Array.isArray(res) ? res : res.locations || res.data || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadLocations();
    return () => { active = false; };
  }, [category]);

  const categories = ['', 'kantin_kampus', 'kuliner_kota', 'kafe_belajar'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lokasi Kantin & Kuliner Palu</h1>
          <p className="text-sm text-slate-500">Daftar lokasi makan di area Kampus UNTAD & Kota Palu beserta cuaca real-time</p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-slate-700">Kategori:</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === '' ? 'Semua Kategori' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500">Memuat daftar lokasi...</div>
      ) : locations.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border text-center text-slate-500">
          Tidak ada lokasi ditemukan untuk kategori ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {locations.map((loc) => (
            <div key={loc.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {loc.category}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">#{loc.id}</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{loc.name}</h2>
                <p className="text-sm text-slate-600 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{loc.area}</span>
                </p>
                <p className="text-xs font-mono text-slate-400">
                  Lat: {loc.latitude}, Lng: {loc.longitude}
                </p>

                {loc.weather && (
                  <div className="mt-3 p-3 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-900 space-y-1.5">
                    <div className="flex items-center justify-between font-medium">
                      <span className="flex items-center gap-1">
                        <CloudSun className="w-4 h-4 text-sky-600" />
                        {loc.weather.temperatureC}°C • {loc.weather.condition}
                      </span>
                      <span className="flex items-center gap-2 text-sky-700">
                        <span className="flex items-center gap-0.5"><Droplets className="w-3.5 h-3.5" />{loc.weather.humidityPercent}%</span>
                        <span className="flex items-center gap-0.5"><Wind className="w-3.5 h-3.5" />{loc.weather.windSpeedKmh} km/j</span>
                      </span>
                    </div>
                    {loc.weather.hydrationTip && (
                      <p className="text-sky-700 italic">"{loc.weather.hydrationTip}"</p>
                    )}
                  </div>
                )}
              </div>

              <Link
                to={`/locations/${loc.id}`}
                className="inline-flex items-center justify-center gap-2 w-full py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition"
              >
                <span>Lihat Detail & Menu</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
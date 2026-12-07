import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { ArrowLeft, PlusCircle, CloudSun } from 'lucide-react';

export default function LocationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      setLoading(true);
      try {
        const res = await apiFetch(`/v2/locations/${id}?includeFoods=true`);
        if (active) setLocation(res.data || res.location || res);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetail();
    return () => { active = false; };
  }, [id]);

  const handleQuickLog = (food) => {
    navigate('/food-logs', {
      state: {
        prefill: {
          name: food.name,
          locationId: location.id,
          foodId: food.id,
          portionGram: food.portionGram || 100,
          nutrition: {
            calories: food.nutrition?.calories || 0,
            protein: food.nutrition?.protein || 0,
            fat: food.nutrition?.fat || 0,
            carbs: food.nutrition?.carbs || 0,
          },
        },
      },
    });
  };

  if (loading) return <div className="py-12 text-center text-slate-500">Memuat detail lokasi...</div>;
  if (error) return <div className="p-4 bg-rose-50 text-rose-700 rounded-xl">{error}</div>;
  if (!location) return null;

  const foods = location.foods || [];

  return (
    <div className="space-y-6">
      <Link to="/locations" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Lokasi
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-emerald-100 text-emerald-800">
              {location.category}
            </span>
            <span className="text-xs font-mono text-slate-400">ID: {location.id}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{location.name}</h1>
          <p className="text-slate-600">{location.area}</p>
          <div className="text-xs text-slate-500 font-mono pt-2 space-y-1">
            <p>Koordinat: {location.latitude}, {location.longitude}</p>
            <p>Created: {location.createdAt} | Updated: {location.updatedAt}</p>
          </div>
        </div>

        {location.weather && (
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-2 text-sm text-sky-950">
            <div className="flex items-center gap-2 font-semibold text-sky-800">
              <CloudSun className="w-5 h-5" />
              <span>Cuaca Lokasi Saat Ini</span>
            </div>
            <p className="text-2xl font-bold">
              {location.weather.temperatureC}°C{' '}
              <span className="text-sm font-normal text-sky-700">({location.weather.condition})</span>
            </p>
            <p className="text-xs text-sky-800">
              Kelembapan: {location.weather.humidityPercent}% • Angin: {location.weather.windSpeedKmh} km/j
            </p>
            <p className="text-xs bg-white/70 p-2 rounded border border-sky-100">
              {location.weather.hydrationTip}
            </p>
            <p className="text-[11px] text-sky-600">
              Sumber: {location.weather.source} • {location.weather.observedAt}
            </p>
          </div>
        )}
      </div>

      {/* Daftar Menu Makanan di Lokasi */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="font-bold text-slate-900">Menu Tersedia ({foods.length})</h2>
        </div>
        {foods.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 text-center">Belum ada data menu makanan untuk lokasi ini.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {foods.map((food) => (
              <div key={food.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{food.name}</h3>
                    {food.brand && <span className="text-xs text-slate-500">({food.brand})</span>}
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">{food.source}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Kategori: {food.category} • Porsi: {food.portionGram}g
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-700">{food.nutrition?.calories} kkal</span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700">Protein: {food.nutrition?.protein}g</span>
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700">Fat: {food.nutrition?.fat}g</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">Carbs: {food.nutrition?.carbs}g</span>
                  </div>
                </div>

                <button
                  onClick={() => handleQuickLog(food)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shrink-0"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Catat ke Log</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
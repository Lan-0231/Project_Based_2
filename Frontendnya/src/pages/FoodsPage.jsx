import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { Search, PlusCircle } from 'lucide-react';

export default function FoodsPage() {
  const navigate = useNavigate();
  const [foods, setFoods] = useState([]);
  const [locations, setLocations] = useState([]);
  const [filters, setFilters] = useState({ locationId: '', category: '', search: '' });
  const [hybridQuery, setHybridQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/v2/locations')
      .then((res) => setLocations(Array.isArray(res) ? res : res.locations || res.data || []))
      .catch(() => {});
  }, []);

  const fetchCatalog = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.locationId) params.set('locationId', filters.locationId);
      if (filters.category) params.set('category', filters.category);
      if (filters.search) params.set('search', filters.search);
      const res = await apiFetch(`/v2/foods?${params.toString()}`);
      setFoods(Array.isArray(res) ? res : res.foods || res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hybridQuery.trim().length >= 2) {
      const timer = setTimeout(async () => {
        setLoading(true);
        setError('');
        try {
          const res = await apiFetch(`/v2/foods/search?q=${encodeURIComponent(hybridQuery.trim())}`);
          setFoods(Array.isArray(res) ? res : res.results || res.foods || res.data || []);
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      }, 400);
      return () => clearTimeout(timer);
    } else {
      fetchCatalog();
    }
  }, [hybridQuery, filters]);

  const handleSelectToLog = (food) => {
    navigate('/food-logs', {
      state: {
        prefill: {
          name: food.name,
          locationId: food.locationId || food.location?.id || '',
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Katalog & Pencarian Makanan</h1>
        <p className="text-sm text-slate-500">Cari makanan dari katalog lokal MongoDB maupun Open Food Facts</p>
      </div>

      {/* Pencarian Hybrid & Filter */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={hybridQuery}
            onChange={(e) => setHybridQuery(e.target.value)}
            placeholder="Pencarian gabungan Open Food Facts + Lokal (ketik min. 2 karakter)..."
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={filters.locationId}
            onChange={(e) => { setHybridQuery(''); setFilters({ ...filters, locationId: e.target.value }); }}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">Semua Lokasi</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>{loc.name}</option>
            ))}
          </select>

          <input
            type="text"
            value={filters.category}
            onChange={(e) => { setHybridQuery(''); setFilters({ ...filters, category: e.target.value }); }}
            placeholder="Filter kategori (mis. makanan_berat)"
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />

          <input
            type="text"
            value={filters.search}
            onChange={(e) => { setHybridQuery(''); setFilters({ ...filters, search: e.target.value }); }}
            placeholder="Filter nama di katalog lokal..."
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Hasil Makanan */}
      {loading ? (
        <div className="text-center py-12 text-slate-500">Mencari makanan...</div>
      ) : foods.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
          Tidak ada makanan ditemukan.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {foods.map((food) => (
            <div key={food.id || food.barcode} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                    {food.source}
                  </span>
                  {food.barcode && <span className="text-[11px] font-mono text-slate-400">#{food.barcode}</span>}
                </div>
                <h2 className="font-bold text-slate-900">{food.name}</h2>
                <p className="text-xs text-slate-500">
                  Brand: {food.brand || '-'} • Kategori: {food.category || '-'} • Porsi: {food.portionGram}g
                </p>
                {food.location && (
                  <p className="text-xs text-emerald-700 font-medium">
                    Lokasi: {food.location.name} ({food.location.area})
                  </p>
                )}

                <div className="grid grid-cols-4 gap-1.5 pt-2 text-center text-xs">
                  <div className="bg-orange-50 text-orange-800 p-1.5 rounded">
                    <div className="font-bold">{food.nutrition?.calories ?? 0}</div>
                    <div className="text-[10px]">kkal</div>
                  </div>
                  <div className="bg-blue-50 text-blue-800 p-1.5 rounded">
                    <div className="font-bold">{food.nutrition?.protein ?? 0}g</div>
                    <div className="text-[10px]">Protein</div>
                  </div>
                  <div className="bg-amber-50 text-amber-800 p-1.5 rounded">
                    <div className="font-bold">{food.nutrition?.fat ?? 0}g</div>
                    <div className="text-[10px]">Fat</div>
                  </div>
                  <div className="bg-emerald-50 text-emerald-800 p-1.5 rounded">
                    <div className="font-bold">{food.nutrition?.carbs ?? 0}g</div>
                    <div className="text-[10px]">Carbs</div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleSelectToLog(food)}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Catat ke Food Log</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
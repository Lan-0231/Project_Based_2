import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Plus, Pencil, Trash2 } from 'lucide-react';

const MEAL_TIME_MAP = {
  pagi: 'sarapan',
  siang: 'makan_siang',
  malam: 'makan_malam',
};

const normalizeMealTime = (value) => MEAL_TIME_MAP[value] || value || 'makan_siang';

const emptyForm = {
  name: '',
  locationId: '',
  foodId: '',
  portionGram: 100,
  nutrition: { calories: 0, protein: 0, fat: 0, carbs: 0 },
  mealTime: 'makan_siang',
  notes: '',
};

export default function FoodLogsPage() {
  const { user } = useAuth();
  const routeLocation = useLocation();
  const [logs, setLogs] = useState([]);
  const [locations, setLocations] = useState([]);
  const [filters, setFilters] = useState({ date: '', locationId: '', allUsers: false });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    apiFetch('/v2/locations')
      .then((res) => setLocations(Array.isArray(res) ? res : res.locations || res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (routeLocation.state?.prefill) {
      setEditingId(null);
      setForm({ ...emptyForm, ...routeLocation.state.prefill });
      setModalOpen(true);
    }
  }, [routeLocation.state]);

  const loadLogs = async () => {
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.date) params.set('date', filters.date);
      if (filters.locationId) params.set('locationId', filters.locationId);
      if (user?.role === 'admin' && filters.allUsers) params.set('allUsers', 'true');
      const res = await apiFetch(`/v2/food-logs?${params.toString()}`);
      setLogs(Array.isArray(res) ? res : res.logs || res.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [filters]);

  const openCreate = () => {
    setEditingId(null);
    setFormError('');
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (log) => {
    setEditingId(log.id);
    setFormError('');
    setForm({
      name: log.name || '',
      locationId: log.locationId || log.location?.id || '',
      foodId: log.foodId || log.food?.id || '',
      portionGram: log.portionGram || 100,
      nutrition: {
        calories: log.nutrition?.calories || 0,
        protein: log.nutrition?.protein || 0,
        fat: log.nutrition?.fat || 0,
        carbs: log.nutrition?.carbs || 0,
      },
      mealTime: normalizeMealTime(log.mealTime),
      notes: log.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    const payload = {
      ...form,
      locationId: Number(form.locationId),
      foodId: form.foodId || undefined,
      portionGram: Number(form.portionGram),
      nutrition: {
        calories: Number(form.nutrition.calories),
        protein: Number(form.nutrition.protein),
        fat: Number(form.nutrition.fat),
        carbs: Number(form.nutrition.carbs),
      },
    };
    try {
      if (editingId) {
        await apiFetch(`/v2/food-logs/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch('/v2/food-logs', { method: 'POST', body: JSON.stringify(payload) });
      }
      setModalOpen(false);
      loadLogs();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleDeleteOne = async (id) => {
    if (!confirm('Hapus catatan makan ini?')) return;
    setError('');
    try {
      await apiFetch(`/v2/food-logs/${id}`, { method: 'DELETE' });
      loadLogs();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteAllPersonal = async () => {
    if (!confirm('Hapus SEMUA log konsumsi pribadi kamu?')) return;
    setError('');
    try {
      await apiFetch('/v2/food-logs', { method: 'DELETE' });
      loadLogs();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Riwayat & Catatan Konsumsi</h1>
          <p className="text-sm text-slate-500">Kelola catatan asupan harian kamu</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> Tambah Catatan
          </button>
          <button
            onClick={handleDeleteAllPersonal}
            className="inline-flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-2 rounded-xl text-sm font-medium"
          >
            <Trash2 className="w-4 h-4" /> Hapus Semua Log Pribadi
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center gap-4">
        <input
          type="date"
          value={filters.date}
          onChange={(e) => setFilters({ ...filters, date: e.target.value })}
          className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
        />
        <select
          value={filters.locationId}
          onChange={(e) => setFilters({ ...filters, locationId: e.target.value })}
          className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="">Semua Lokasi</option>
          {locations.map((loc) => (
            <option key={loc.id} value={loc.id}>{loc.name}</option>
          ))}
        </select>
        {user?.role === 'admin' && (
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={filters.allUsers}
              onChange={(e) => setFilters({ ...filters, allUsers: e.target.checked })}
            />
            <span>Tampilkan semua pengguna (allUsers=true)</span>
          </label>
        )}
      </div>

      {/* Daftar Riwayat */}
      <div className="space-y-3">
        {logs.map((log) => (
          <div key={log.id} className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-slate-900">{log.name}</h3>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">{log.mealTime}</span>
                {log.username && <span className="text-xs text-indigo-600 font-medium">@{log.username}</span>}
              </div>
              <p className="text-xs text-slate-500">
                Porsi: {log.portionGram}g
                {log.location && ` • Lokasi: ${log.location.name} (${log.location.area})`}
                {log.food && ` • Katalog: ${log.food.name} (${log.food.brand || '-'})`}
              </p>
              {log.notes && <p className="text-xs text-slate-600 italic">Catatan: "{log.notes}"</p>}
              <p className="text-[11px] text-slate-400">
                ID: {log.id} • Dibuat: {log.createdAt} • Diubah: {log.updatedAt}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex gap-2 text-xs font-medium">
                <span className="px-2 py-1 rounded bg-orange-50 text-orange-700">{log.nutrition?.calories} kkal</span>
                <span className="px-2 py-1 rounded bg-blue-50 text-blue-700">P: {log.nutrition?.protein}g</span>
                <span className="px-2 py-1 rounded bg-amber-50 text-amber-700">L: {log.nutrition?.fat}g</span>
                <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-700">K: {log.nutrition?.carbs}g</span>
              </div>
              <button onClick={() => openEdit(log)} className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => handleDeleteOne(log.id)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Tambah / Edit */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? 'Edit Catatan Makanan' : 'Tambah Catatan Makanan'}
            </h2>

            {formError && (
              <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Nama Makanan</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Lokasi</label>
                <select
                  required
                  value={form.locationId}
                  onChange={(e) => setForm({ ...form, locationId: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Pilih Lokasi</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>{loc.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Food ID (Opsional)</label>
                <input
                  value={form.foodId}
                  onChange={(e) => setForm({ ...form, foodId: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  placeholder="ID dari katalog"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Porsi (gram)</label>
                <input
                  type="number"
                  required
                  value={form.portionGram}
                  onChange={(e) => setForm({ ...form, portionGram: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Waktu Makan (mealTime)</label>
                <select
                  value={form.mealTime}
                  onChange={(e) => setForm({ ...form, mealTime: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="sarapan">Sarapan</option>
                  <option value="makan_siang">Makan Siang</option>
                  <option value="makan_malam">Makan Malam</option>
                  <option value="camilan">Camilan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Kalori (kkal)</label>
                <input
                  type="number"
                  step="any"
                  value={form.nutrition.calories}
                  onChange={(e) => setForm({ ...form, nutrition: { ...form.nutrition, calories: e.target.value } })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Protein (g)</label>
                <input
                  type="number"
                  step="any"
                  value={form.nutrition.protein}
                  onChange={(e) => setForm({ ...form, nutrition: { ...form.nutrition, protein: e.target.value } })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Fat (g)</label>
                <input
                  type="number"
                  step="any"
                  value={form.nutrition.fat}
                  onChange={(e) => setForm({ ...form, nutrition: { ...form.nutrition, fat: e.target.value } })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Carbs (g)</label>
                <input
                  type="number"
                  step="any"
                  value={form.nutrition.carbs}
                  onChange={(e) => setForm({ ...form, nutrition: { ...form.nutrition, carbs: e.target.value } })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Catatan (notes)</label>
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border rounded-lg">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 text-sm bg-emerald-600 text-white rounded-lg font-medium">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
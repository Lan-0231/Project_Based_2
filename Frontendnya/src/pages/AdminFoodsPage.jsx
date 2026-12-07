import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

const emptyFood = {
  name: '',
  brand: '',
  category: '',
  locationId: '',
  portionGram: 100,
  calories: 0,
  protein: 0,
  fat: 0,
  carbs: 0,
  source: 'manual_admin',
  barcode: '',
};

export default function AdminFoodsPage() {
  const [foods, setFoods] = useState([]);
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState(emptyFood);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const loadData = async () => {
    setError('');
    try {
      const [fRes, lRes] = await Promise.all([apiFetch('/v2/foods'), apiFetch('/v2/locations')]);
      setFoods(Array.isArray(fRes) ? fRes : fRes.foods || fRes.data || []);
      setLocations(Array.isArray(lRes) ? lRes : lRes.locations || lRes.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      name: form.name,
      brand: form.brand,
      category: form.category,
      locationId: Number(form.locationId),
      portionGram: Number(form.portionGram),
      source: form.source,
      barcode: form.barcode || undefined,
      nutrition: {
        calories: Number(form.calories),
        protein: Number(form.protein),
        fat: Number(form.fat),
        carbs: Number(form.carbs),
      },
    };
    try {
      if (editingId) {
        await apiFetch(`/v2/foods/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch('/v2/foods', { method: 'POST', body: JSON.stringify(payload) });
      }
      setEditingId(null);
      setForm(emptyFood);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (f) => {
    setEditingId(f.id);
    setForm({
      name: f.name || '',
      brand: f.brand || '',
      category: f.category || '',
      locationId: f.locationId || f.location?.id || '',
      portionGram: f.portionGram || 100,
      calories: f.nutrition?.calories || 0,
      protein: f.nutrition?.protein || 0,
      fat: f.nutrition?.fat || 0,
      carbs: f.nutrition?.carbs || 0,
      source: f.source || 'manual_admin',
      barcode: f.barcode || '',
    });
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus menu ini dari katalog?')) return;
    setError('');
    try {
      await apiFetch(`/v2/foods/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Kelola Katalog Makanan (Admin)</h1>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input required placeholder="Nama Menu" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
        <input placeholder="Brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
        <input required placeholder="Kategori" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
        <select required value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">Pilih Lokasi</option>
          {locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
        </select>

        <input required type="number" placeholder="Porsi (g)" value={form.portionGram} onChange={(e) => setForm({ ...form, portionGram: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
        <input placeholder="Barcode (opsional)" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
        <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
          <option value="manual_admin">manual_admin</option>
          <option value="local_palu">local_palu</option>
          <option value="open_food_facts">open_food_facts</option>
        </select>
        <input type="number" step="any" placeholder="Kalori (kkal)" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />

        <input type="number" step="any" placeholder="Protein (g)" value={form.protein} onChange={(e) => setForm({ ...form, protein: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
        <input type="number" step="any" placeholder="Fat (g)" value={form.fat} onChange={(e) => setForm({ ...form, fat: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
        <input type="number" step="any" placeholder="Carbs (g)" value={form.carbs} onChange={(e) => setForm({ ...form, carbs: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />

        <div className="flex gap-2">
          <button type="submit" className="flex-1 bg-emerald-600 text-white rounded-lg text-sm font-medium px-3 py-2">
            {editingId ? 'Update Menu' : 'Tambah Menu'}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setForm(emptyFood); }} className="border rounded-lg px-3 py-2 text-sm">
              Batal
            </button>
          )}
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b text-slate-600">
            <tr>
              <th className="p-3">ID / Barcode</th>
              <th className="p-3">Menu & Brand</th>
              <th className="p-3">Kategori</th>
              <th className="p-3">Lokasi</th>
              <th className="p-3">Porsi</th>
              <th className="p-3">Nutrisi (Kkal/P/L/K)</th>
              <th className="p-3">Source</th>
              <th className="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {foods.map((f) => (
              <tr key={f.id}>
                <td className="p-3 font-mono text-xs">
                  <div>{f.id}</div>
                  {f.barcode && <div className="text-slate-400">{f.barcode}</div>}
                </td>
                <td className="p-3">
                  <div className="font-medium">{f.name}</div>
                  <div className="text-xs text-slate-500">{f.brand || '-'}</div>
                </td>
                <td className="p-3">{f.category}</td>
                <td className="p-3 text-xs">
                  {f.location?.name || f.locationId}
                </td>
                <td className="p-3">{f.portionGram}g</td>
                <td className="p-3 text-xs">
                  {f.nutrition?.calories} / {f.nutrition?.protein}g / {f.nutrition?.fat}g / {f.nutrition?.carbs}g
                </td>
                <td className="p-3 text-xs">{f.source}</td>
                <td className="p-3 text-right space-x-2">
                  <button onClick={() => handleEdit(f)} className="text-indigo-600 hover:underline text-xs font-medium">Edit</button>
                  <button onClick={() => handleDelete(f.id)} className="text-rose-600 hover:underline text-xs font-medium">Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
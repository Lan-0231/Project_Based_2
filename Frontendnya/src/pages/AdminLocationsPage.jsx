import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

const emptyLoc = { name: '', area: '', category: 'kantin_kampus', latitude: '', longitude: '' };
const LOCATION_CATEGORIES = ['kantin_kampus', 'kuliner_kota', 'kafe_belajar'];

export default function AdminLocationsPage() {
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState(emptyLoc);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      const res = await apiFetch('/v2/locations');
      setLocations(Array.isArray(res) ? res : res.locations || res.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      ...form,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
    };
    try {
      if (editingId) {
        await apiFetch(`/v2/locations/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch('/v2/locations', { method: 'POST', body: JSON.stringify(payload) });
      }
      setEditingId(null);
      setForm(emptyLoc);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (loc) => {
    setEditingId(loc.id);
    setForm({
      name: loc.name,
      area: loc.area,
      category: loc.category,
      latitude: loc.latitude,
      longitude: loc.longitude,
    });
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus lokasi ini?')) return;
    setError('');
    try {
      await apiFetch(`/v2/locations/${id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Kelola Lokasi Kantin & Kuliner (Admin)</h1>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-6 gap-3">
        <input
          required
          placeholder="Nama Lokasi"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="Area (mis. Fakultas Teknik)"
          value={form.area}
          onChange={(e) => setForm({ ...form, area: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        />
        <select
          required
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm bg-white"
        >
          {LOCATION_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <input
          required
          type="number"
          step="any"
          placeholder="Latitude"
          value={form.latitude}
          onChange={(e) => setForm({ ...form, latitude: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        />
        <input
          required
          type="number"
          step="any"
          placeholder="Longitude"
          value={form.longitude}
          onChange={(e) => setForm({ ...form, longitude: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <button type="submit" className="flex-1 bg-emerald-600 text-white rounded-lg text-sm font-medium px-3 py-2">
            {editingId ? 'Update' : 'Tambah'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => { setEditingId(null); setForm(emptyLoc); }}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              Batal
            </button>
          )}
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b text-slate-600">
            <tr>
              <th className="p-3">ID</th>
              <th className="p-3">Nama</th>
              <th className="p-3">Area</th>
              <th className="p-3">Kategori</th>
              <th className="p-3">Koordinat</th>
              <th className="p-3">Created / Updated</th>
              <th className="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {locations.map((loc) => (
              <tr key={loc.id}>
                <td className="p-3 font-mono text-xs">{loc.id}</td>
                <td className="p-3 font-medium">{loc.name}</td>
                <td className="p-3">{loc.area}</td>
                <td className="p-3">{loc.category}</td>
                <td className="p-3 font-mono text-xs">{loc.latitude}, {loc.longitude}</td>
                <td className="p-3 text-xs text-slate-500">
                  <div>{loc.createdAt}</div>
                  <div>{loc.updatedAt}</div>
                </td>
                <td className="p-3 text-right space-x-2">
                  <button onClick={() => handleEdit(loc)} className="text-indigo-600 hover:underline text-xs font-medium">Edit</button>
                  <button onClick={() => handleDelete(loc.id)} className="text-rose-600 hover:underline text-xs font-medium">Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
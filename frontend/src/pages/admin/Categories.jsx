import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
  });
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/admin/categories');
      setCategories(res.data);
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.patch(`/admin/categories/${editId}`, formData);
        Swal.fire('Sukses', 'Kategori diperbarui', 'success');
        setEditId(null);
      } else {
        await api.post('/admin/categories', formData);
        Swal.fire('Sukses', 'Kategori ditambahkan', 'success');
      }
      setFormData({ name: '', slug: '' });
      fetchCategories();
    } catch (error) {
      Swal.fire('Gagal', error.response?.data?.message || 'Terjadi kesalahan', 'error');
    }
  };

  const handleDelete = async (id) => {
    const confirm = await Swal.fire({ title: 'Hapus Kategori?', icon: 'warning', showCancelButton: true });
    if (confirm.isConfirmed) {
      try {
        await api.delete(`/admin/categories/${id}`);
        Swal.fire('Terhapus', 'Kategori berhasil dihapus', 'success');
        fetchCategories();
      } catch (error) {
        Swal.fire('Gagal', 'Terjadi kesalahan', 'error');
      }
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-950 p-8 animate-pulse">
      <div className="h-9 w-60 bg-slate-800 rounded mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="h-96 bg-slate-900 border border-slate-800 rounded-2xl" />
        <div className="h-96 bg-slate-900 border border-slate-800 rounded-2xl" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-slate-100">Kelola Kategori Menu</h1>
        <Link to="/admin" className="bg-gray-600 text-white px-4 py-2 rounded font-semibold">Kembali</Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-900 p-6 rounded shadow">
          <h2 className="text-xl font-bold mb-4">{editId ? 'Edit' : 'Tambah'} Kategori</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input 
              type="text" 
              placeholder="Nama Kategori" 
              className="w-full border rounded px-3 py-2" 
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
            />
            <input 
              type="text" 
              placeholder="Slug (lowercase, no spaces)" 
              className="w-full border rounded px-3 py-2" 
              value={formData.slug}
              onChange={(e) => setFormData({...formData, slug: e.target.value})}
              required
            />
            <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded font-semibold hover:bg-blue-700">
              {editId ? 'Perbarui' : 'Tambah'}
            </button>
            {editId && (
              <button 
                type="button" 
                onClick={() => { setEditId(null); setFormData({ name: '', slug: '' }); }}
                className="w-full bg-slate-700 text-white py-2 rounded font-semibold"
              >
                Batal
              </button>
            )}
          </form>
        </div>

        <div className="bg-slate-900 p-6 rounded shadow">
          <h2 className="text-xl font-bold mb-4">Daftar Kategori</h2>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {categories.map(category => (
              <div key={category.id} className="border rounded p-3 flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-100">{category.name}</p>
                  <p className="text-sm text-slate-400">Slug: {category.slug}</p>
                </div>
                <div className="space-x-2">
                  <button 
                    onClick={() => { setEditId(category.id); setFormData(category); }}
                    className="bg-yellow-500 text-white px-2 py-1 rounded text-xs"
                  >
                    Edit
                  </button>
                  <button 
                    onClick={() => handleDelete(category.id)}
                    className="bg-red-600 text-white px-2 py-1 rounded text-xs"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


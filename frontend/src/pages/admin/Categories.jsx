import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Swal from 'sweetalert2';

const toSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/admin/categories');
      setCategories(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditId(null);
    setName('');
    setSlug('');
    setSlugEdited(false);
  };

  const handleNameChange = (value) => {
    setName(value);
    if (!slugEdited) {
      setSlug(toSlug(value));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: name.trim(),
        slug: (slug || toSlug(name)).trim(),
      };

      if (editId) {
        await api.put(`/admin/categories/${editId}`, payload);
        Swal.fire('Sukses', 'Kategori diperbarui', 'success');
      } else {
        await api.post('/admin/categories', payload);
        Swal.fire('Sukses', 'Kategori ditambahkan', 'success');
      }

      resetForm();
      fetchCategories();
    } catch (error) {
      const validationErrors = error.response?.data?.errors;
      const detail = validationErrors
        ? Object.values(validationErrors).flat().join('\n')
        : error.response?.data?.message || error.message || 'Terjadi kesalahan saat menyimpan kategori.';
      Swal.fire('Gagal', detail, 'error');
    }
  };

  const handleEdit = (category) => {
    setEditId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setSlugEdited(true);
  };

  const handleDelete = async (category) => {
    const confirm = await Swal.fire({
      title: `Hapus kategori "${category.name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Hapus',
      cancelButtonText: 'Batal',
    });
    if (!confirm.isConfirmed) return;

    try {
      await api.delete(`/admin/categories/${category.id}`);
      Swal.fire('Terhapus', 'Kategori berhasil dihapus', 'success');
      if (editId === category.id) {
        resetForm();
      }
      fetchCategories();
    } catch (error) {
      const detail = error.response?.data?.message || 'Terjadi kesalahan saat menghapus kategori.';
      Swal.fire('Gagal', detail, 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 p-8 animate-pulse">
        <div className="h-9 w-60 bg-slate-800 rounded mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-72 bg-slate-900 border border-slate-800 rounded-2xl" />
          <div className="h-72 bg-slate-900 border border-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-slate-100">Kelola Kategori</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg h-fit">
          <h2 className="text-xl font-bold mb-6 text-slate-100">
            {editId ? 'Edit Kategori' : 'Tambah Kategori Baru'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Nama Kategori</label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Contoh: Snack & Dessert"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Slug (URL)</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(e.target.value);
                }}
                placeholder="otomatis-dari-nama"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <p className="text-xs text-slate-400 mt-1">
                Otomatis dibuat dari nama kategori jika tidak diubah.
              </p>
            </div>

            <button
              type="submit"
              className="w-full bg-primary-600 text-white py-3 rounded-xl font-bold hover:bg-primary-500 transition shadow-lg shadow-primary-900/20"
            >
              {editId ? 'Update Kategori' : 'Simpan Kategori'}
            </button>

            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="w-full bg-slate-700 text-white py-3 rounded-xl font-semibold hover:bg-slate-600 transition"
              >
                Batal
              </button>
            )}
          </form>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
          <h2 className="text-xl font-bold mb-6 text-slate-100">
            Daftar Kategori ({categories.length})
          </h2>
          {categories.length === 0 ? (
            <p className="text-slate-400 text-sm">Belum ada kategori.</p>
          ) : (
            <div className="space-y-3">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex justify-between items-center p-4 bg-slate-800/50 border border-slate-700/50 rounded-xl hover:bg-slate-800 transition"
                >
                  <div>
                    <h4 className="font-bold text-slate-100">{cat.name}</h4>
                    <p className="text-sm text-slate-400">
                      /{cat.slug} • {cat.menus_count ?? 0} menu
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(cat)}
                      className="px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg text-sm font-semibold hover:bg-amber-500/30 transition"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="px-3 py-1 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg text-sm font-semibold hover:bg-red-500/30 transition"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

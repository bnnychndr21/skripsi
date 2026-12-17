import React, { useEffect, useRef, useState } from 'react';
import api from '../../api/axios';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';

const compressImageIfNeeded = (file, maxBytes = 1_500_000) =>
  new Promise((resolve) => {
    if (!file || file.size <= maxBytes) {
      resolve(file);
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(objectUrl);
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.85,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    category_id: '',
    name: '',
    description: '',
    price: '',
    image: null,
    is_available: true,
  });
  const [editId, setEditId] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productRes, catRes] = await Promise.all([
        api.get('/admin/products'),
        api.get('/admin/categories')
      ]);
      setProducts(productRes.data);
      setCategories(catRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = new FormData();
      data.append('category_id', formData.category_id);
      data.append('name', formData.name);
      data.append('description', formData.description);
      data.append('price', formData.price);
      data.append('is_available', formData.is_available ? 1 : 0);
      if (formData.image instanceof File) {
        const uploadFile = await compressImageIfNeeded(formData.image);
        data.append('image', uploadFile);
      }

      if (editId) {
        await api.post(`/admin/products/${editId}?_method=PUT`, data);
        Swal.fire('Sukses', 'Produk diperbarui', 'success');
        setEditId(null);
      } else {
        await api.post('/admin/products', data);
        Swal.fire('Sukses', 'Produk ditambahkan', 'success');
      }
      setFormData({ category_id: '', name: '', description: '', price: '', image: null, is_available: true });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      fetchData();
    } catch (error) {
      const validationErrors = error.response?.data?.errors;
      const detail = validationErrors
        ? Object.values(validationErrors).flat().join('\n')
        : error.response?.data?.message || error.message || 'Terjadi kesalahan saat menyimpan produk.';
      Swal.fire('Gagal', detail, 'error');
    }
  };

  const handleDelete = async (id) => {
    const confirm = await Swal.fire({ title: 'Hapus Produk?', icon: 'warning', showCancelButton: true });
    if (confirm.isConfirmed) {
      try {
        await api.delete(`/admin/products/${id}`);
        Swal.fire('Terhapus', 'Produk berhasil dihapus', 'success');
        fetchData();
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
        <h1 className="text-3xl font-bold text-slate-100">Kelola Produk</h1>
        <Link to="/admin" className="bg-slate-700 text-white px-4 py-2 rounded-xl font-semibold hover:bg-slate-600 transition">Kembali</Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-900 p-6 rounded-2xl shadow border border-slate-800">
          <h2 className="text-xl font-bold mb-4 text-slate-100">{editId ? 'Edit' : 'Tambah'} Produk</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <select value={formData.category_id} onChange={(e) => setFormData({...formData, category_id: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent" required>
              <option value="">-- Pilih Kategori --</option>
              {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </select>
            <input type="text" placeholder="Nama Produk" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent" required />
            <textarea placeholder="Deskripsi" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent" rows="3" />
            <input
              type="text"
              inputMode="numeric"
              placeholder="Harga (contoh: 25.000)"
              value={formData.price ? Number(formData.price).toLocaleString('id-ID') : ''}
              onChange={(e) => setFormData({ ...formData, price: e.target.value.replace(/\D/g, '') })}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFormData({...formData, image: e.target.files?.[0] || null})} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100" />
            <label className="flex items-center bg-slate-800 p-3 rounded-xl cursor-pointer">
              <input type="checkbox" checked={formData.is_available} onChange={(e) => setFormData({...formData, is_available: e.target.checked})} className="mr-3 w-5 h-5 text-primary-600 rounded focus:ring-primary-500" />
              <span className="text-slate-200">Tersedia</span>
            </label>
            <button type="submit" className="w-full bg-primary-600 text-white py-3 rounded-xl font-semibold hover:bg-primary-500 transition">{editId ? 'Perbarui' : 'Tambah'}</button>
            {editId && <button type="button" onClick={() => { setEditId(null); setFormData({category_id: '', name: '', description: '', price: '', image: null, is_available: true}); }} className="w-full bg-slate-700 text-white py-3 rounded-xl font-semibold hover:bg-slate-600 transition">Batal</button>}
          </form>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl shadow border border-slate-800">
          <h2 className="text-xl font-bold mb-4 text-slate-100">Daftar Produk</h2>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
            {products.map(product => (
              <div key={product.id} className="bg-slate-800 border border-slate-700 rounded-xl p-3 flex justify-between items-start">
                <div className="flex-1">
                  <p className="font-bold text-slate-100">{product.name}</p>
                  <p className="text-sm text-slate-400">{product.category?.name}</p>
                  <p className="text-sm font-semibold text-primary-400">Rp {Number(product.price).toLocaleString('id-ID')}</p>
                </div>
                <div className="space-x-2">
                  <button
                    onClick={() => {
                      setEditId(product.id);
                      setFormData({
                        ...product,
                        price: product.price ? String(Math.round(Number(product.price))) : '',
                        image: null,
                      });
                    }}
                    className="bg-yellow-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-yellow-500 transition"
                  >
                    Edit
                  </button>
                  <button onClick={() => handleDelete(product.id)} className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-red-500 transition">Hapus</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

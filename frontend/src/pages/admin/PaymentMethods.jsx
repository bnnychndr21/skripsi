import React, { useEffect, useState } from 'react';
import api, { assetUrl } from '../../api/axios';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';

export default function AdminPaymentMethods() {
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    account_number: '',
    account_name: '',
    is_active: true,
  });
  const [editId, setEditId] = useState(null);
  const [qrImage, setQrImage] = useState(null);

  useEffect(() => {
    fetchMethods();
  }, []);

  const fetchMethods = async () => {
    try {
      const res = await api.get('/admin/payment-methods');
      setMethods(res.data);
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = new FormData();
      data.append('name', formData.name);
      data.append('code', formData.code);
      data.append('account_number', formData.account_number || '');
      data.append('account_name', formData.account_name || '');
      data.append('is_active', formData.is_active ? '1' : '0');
      if (qrImage) data.append('qr_image', qrImage);

      if (editId) {
        data.append('_method', 'PATCH');
        await api.post(`/admin/payment-methods/${editId}`, data);
        Swal.fire('Sukses', 'Metode pembayaran diperbarui', 'success');
        setEditId(null);
      } else {
        await api.post('/admin/payment-methods', data);
        Swal.fire('Sukses', 'Metode pembayaran ditambahkan', 'success');
      }
      setFormData({ name: '', code: '', account_number: '', account_name: '', is_active: true });
      setQrImage(null);
      fetchMethods();
    } catch (error) {
      Swal.fire('Gagal', error.response?.data?.message || 'Terjadi kesalahan', 'error');
    }
  };

  const handleDelete = async (id) => {
    const confirm = await Swal.fire({ title: 'Hapus?', icon: 'warning', showCancelButton: true });
    if (confirm.isConfirmed) {
      try {
        await api.delete(`/admin/payment-methods/${id}`);
        Swal.fire('Terhapus', 'Metode pembayaran dihapus', 'success');
        fetchMethods();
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

  const editingMethod = methods.find((method) => method.id === editId);

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-slate-100">Kelola Metode Pembayaran</h1>
        <Link to="/admin" className="bg-gray-600 text-white px-4 py-2 rounded font-semibold">Kembali</Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-900 p-6 rounded shadow">
          <h2 className="text-xl font-bold mb-4">{editId ? 'Edit' : 'Tambah'} Metode Pembayaran</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input 
              type="text" 
              placeholder="Nama Metode" 
              className="w-full border rounded px-3 py-2" 
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
            />
            <input 
              type="text" 
              placeholder="Kode (cash, qris, transfer)" 
              className="w-full border rounded px-3 py-2" 
              value={formData.code}
              onChange={(e) => setFormData({...formData, code: e.target.value})}
              required
            />
            <input 
              type="text" 
              placeholder="No. Rekening" 
              className="w-full border rounded px-3 py-2" 
              value={formData.account_number}
              onChange={(e) => setFormData({...formData, account_number: e.target.value})}
            />
            <input 
              type="text" 
              placeholder="Nama Rekening" 
              className="w-full border rounded px-3 py-2" 
              value={formData.account_name}
              onChange={(e) => setFormData({...formData, account_name: e.target.value})}
            />
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Gambar QRIS (opsional, maks. 2 MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setQrImage(e.target.files?.[0] || null)}
                className="w-full border rounded px-3 py-2"
              />
            </label>
            {editingMethod?.qr_image && (
              <img
                src={assetUrl(editingMethod.qr_image)}
                alt="QRIS yang tersimpan"
                className="h-40 w-40 rounded-xl bg-white object-contain p-2"
              />
            )}
            <label className="flex items-center">
              <input 
                type="checkbox" 
                checked={formData.is_active}
                onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
              />
              <span className="ml-2">Aktif</span>
            </label>
            <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded font-semibold hover:bg-blue-700">
              {editId ? 'Perbarui' : 'Tambah'}
            </button>
            {editId && (
              <button 
                type="button" 
                onClick={() => { setEditId(null); setQrImage(null); setFormData({name: '', code: '', account_number: '', account_name: '', is_active: true}); }}
                className="w-full bg-slate-700 text-white py-2 rounded font-semibold"
              >
                Batal
              </button>
            )}
          </form>
        </div>

        <div className="bg-slate-900 p-6 rounded shadow">
          <h2 className="text-xl font-bold mb-4">Daftar Metode Pembayaran</h2>
          <div className="space-y-3">
            {methods.map(method => (
              <div key={method.id} className="border rounded p-4 flex justify-between items-start">
                <div>
                  <p className="font-bold text-slate-100">{method.name}</p>
                  <p className="text-sm text-slate-400">Kode: {method.code}</p>
                  {method.account_number && <p className="text-sm text-slate-400">Rekening: {method.account_number}</p>}
                  {method.qr_image && <p className="text-sm text-slate-400">QRIS: gambar tersimpan</p>}
                  <p className="text-sm font-semibold text-blue-600">{method.is_active ? 'Aktif' : 'Nonaktif'}</p>
                </div>
                <div className="space-x-2">
                  <button 
                    onClick={() => { setEditId(method.id); setFormData(method); setQrImage(null); }}
                    className="bg-yellow-500 text-white px-3 py-1 rounded text-sm"
                  >
                    Edit
                  </button>
                  <button 
                    onClick={() => handleDelete(method.id)}
                    className="bg-red-600 text-white px-3 py-1 rounded text-sm"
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


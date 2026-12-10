import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useNavigate } from 'react-router-dom';

const tableNumbers = Array.from({ length: 10 }, (_, index) => index + 1);

export default function QrCodes() {
  const navigate = useNavigate();
  const menuUrl = (tableNumber) => `${window.location.origin}/menu?table=${tableNumber}`;

  const printCodes = () => window.print();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8 print:hidden">
          <div>
            <p className="text-primary-400 font-semibold">CAFE DEJAVU</p>
            <h1 className="text-3xl font-bold">QR Code Meja</h1>
            <p className="text-slate-400 mt-2">Pelanggan scan QR untuk membuka menu sesuai nomor meja.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => navigate('/admin')} className="bg-slate-700 hover:bg-slate-600 px-5 py-3 rounded-xl font-semibold">Kembali</button>
            <button onClick={printCodes} className="bg-primary-600 hover:bg-primary-500 px-5 py-3 rounded-xl font-semibold">Cetak Semua</button>
          </div>
        </div>

        <div className="qr-grid grid grid-cols-2 gap-4 md:grid-cols-5 md:gap-6">
          {tableNumbers.map((tableNumber) => (
            <div key={tableNumber} className="qr-card rounded-2xl bg-white p-4 text-center text-slate-950 shadow-xl sm:p-5">
              <QRCodeSVG value={menuUrl(tableNumber)} size={160} level="H" includeMargin className="mx-auto h-auto max-w-full" />
              <h2 className="mt-3 text-xl font-bold">Meja {tableNumber}</h2>
              <p className="qr-url mt-1 break-all text-xs text-slate-500">{menuUrl(tableNumber)}</p>
            </div>
          ))}
        </div>
      </div>
      <style>{'@page { size: A4; margin: 12mm; } @media print { body { background: white; } .print\\:hidden { display: none; } .qr-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; } .qr-card { break-inside: avoid; border: 1px solid #e2e8f0; box-shadow: none; padding: 10px; } .qr-card svg { width: 100%; max-width: 128px; } .qr-url { display: none; } }'}</style>
    </div>
  );
}

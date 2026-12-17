import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Coffee, QrCode, Sparkles } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';

const currentYear = new Date().getFullYear();

export default function Home() {
  return (
    <div className="min-h-screen overflow-hidden bg-[#f7f4ec] text-[#3d2718]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" className="flex items-center gap-3" aria-label="Cafe Dejavu beranda">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#3d2718] text-[#f5bd68]">
            <Coffee size={23} />
          </span>
          <span>
            <span className="block text-lg font-black tracking-tight">DEJAVU</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.3em] text-[#827973]">coffee & kitchen</span>
          </span>
        </Link>
        <Link to="/login" className="rounded-full border border-[#ded8d3] px-4 py-2.5 text-sm font-bold text-[#5b4c42] transition hover:border-[#3d2718] hover:bg-white">
          Login staf
        </Link>
      </header>

      <main className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-12 pt-6 sm:px-8 lg:min-h-[calc(100vh-88px)] lg:grid-cols-[1fr_0.95fr] lg:gap-16 lg:pb-20 lg:pt-0">
        <ScrollReveal as="section" className="relative z-10 py-5 lg:py-12">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#eee9e5] px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#635245]">
            <Sparkles size={14} /> Hangatnya selalu terasa
          </span>
          <h1 className="max-w-2xl text-5xl font-black leading-[1.05] tracking-[-0.05em] sm:text-6xl lg:text-7xl">
            Momen baik,
            <span className="mt-1 block font-serif font-medium italic text-[#bd7446]">dimulai di sini.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-[#76706b] sm:text-lg">
            Temukan kopi favorit dan hidangan rumahan yang dibuat dengan sepenuh hati. Duduk nyaman, scan QR di meja, lalu pesan tanpa antre.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/menu" className="inline-flex items-center justify-center gap-3 rounded-full bg-[#3d2718] px-7 py-4 font-bold text-white shadow-xl shadow-[#3d2718]/15 transition hover:-translate-y-0.5 hover:bg-[#533824]">
              Jelajahi menu <ArrowRight size={18} />
            </Link>
            <div className="flex items-center justify-center gap-2 rounded-full px-5 py-4 text-sm font-semibold text-[#736b65] sm:justify-start">
              <QrCode size={18} className="text-[#bd7446]" />
              Scan QR untuk pesan di meja
            </div>
          </div>
          <div className="mt-12 flex items-center gap-4 border-t border-[#e3ddd9] pt-6">
            <div className="flex -space-x-2">
              {['☕', '🥐', '🍰'].map((icon) => <span key={icon} className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#f7f4ec] bg-[#eee5d7] text-lg">{icon}</span>)}
            </div>
            <p className="text-sm text-[#807a75]"><strong className="text-[#3d2718]">Dibuat segar setiap hari</strong><br />untuk cerita yang ingin diulang.</p>
          </div>
        </ScrollReveal>

        <ScrollReveal as="section" delay={120} variant="scale" className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div className="absolute -right-6 -top-8 h-40 w-40 rounded-full bg-[#efd19e]/50 blur-3xl sm:-right-12 sm:h-56 sm:w-56" />
          <div className="absolute -bottom-8 -left-8 h-40 w-40 rounded-full bg-[#d2c6bd]/70 blur-3xl" />
          <div className="relative overflow-hidden rounded-[2rem] bg-[#e4dbd5] shadow-2xl shadow-[#4c3f35]/15">
            <div className="relative flex h-[360px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_42%,#f1e4ce_0,#dce4d5_58%,#c9d6c6_100%)] sm:h-[480px] lg:h-[590px]">
              <span className="absolute h-[78%] w-[78%] rounded-full border border-white/50" />
              <span className="absolute h-[60%] w-[60%] rounded-full border border-white/50" />
              <svg viewBox="0 0 500 500" role="img" aria-label="Ilustrasi secangkir kopi Cafe Dejavu" className="relative z-10 h-[82%] w-[82%] drop-shadow-[0_28px_28px_rgba(61, 39, 24,0.18)]">
                <ellipse cx="250" cy="382" rx="178" ry="38" fill="#897d75" opacity=".22" />
                <ellipse cx="250" cy="343" rx="178" ry="66" fill="#f9f4e9" />
                <ellipse cx="250" cy="338" rx="135" ry="45" fill="#e6d9c2" />
                <path d="M153 190h190v82c0 65-42 105-95 105s-95-40-95-105z" fill="#f7f1e6" />
                <path d="M343 215h29a41 41 0 0 1 0 82h-32" fill="none" stroke="#f7f1e6" strokeWidth="22" />
                <path d="M168 205h160v65c0 49-34 83-80 83s-80-34-80-83z" fill="#9b6244" />
                <ellipse cx="248" cy="205" rx="80" ry="22" fill="#6c3e2d" />
                <ellipse cx="248" cy="205" rx="63" ry="13" fill="#e7c89b" />
                <path d="M224 209c16-16 31-16 47 0s31 16 47 0" fill="none" stroke="#fff4dd" strokeWidth="8" strokeLinecap="round" />
                <path d="M214 160c-18-20 9-30-2-53m50 53c-18-20 9-30-2-53m51 53c-18-20 9-30-2-53" fill="none" stroke="#fffaf0" strokeWidth="7" strokeLinecap="round" opacity=".85" />
                <ellipse cx="112" cy="342" rx="17" ry="9" transform="rotate(-35 112 342)" fill="#9b6244" />
                <path d="M106 334l12 16" stroke="#d7ae83" strokeWidth="3" />
                <ellipse cx="386" cy="354" rx="17" ry="9" transform="rotate(35 386 354)" fill="#9b6244" />
                <path d="M379 348l14 13" stroke="#d7ae83" strokeWidth="3" />
                <path d="M100 217c-25-38-25-67 1-88m-1 88c29-25 46-54 50-88m250 88c25-38 25-67-1-88m1 88c-29-25-46-54-50-88" fill="none" stroke="#94877e" strokeWidth="5" strokeLinecap="round" />
                <path d="M94 175c-21-3-31-13-34-31 20 1 32 10 34 31zm18-27c-1-21 7-33 24-39 3 19-4 32-24 39zm279 27c21-3 31-13 34-31-20 1-32 10-34 31zm-18-27c1-21-7-33-24-39-3 19 4 32 24 39z" fill="#a5958a" />
              </svg>
              <div className="absolute bottom-0 left-0 right-0 h-36 bg-gradient-to-t from-[#362417]/85 to-transparent" />
            </div>
            <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between p-6 text-white sm:p-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#f5bd68]">A little pause</p>
                <p className="mt-2 text-2xl font-bold sm:text-3xl">Rasa yang bikin kembali.</p>
              </div>
              <span className="hidden rounded-full border border-white/40 bg-white/15 px-4 py-2 text-sm backdrop-blur-md sm:block">Since day one</span>
            </div>
          </div>
          <div className="absolute -left-3 top-8 hidden rounded-2xl border border-white/70 bg-white/90 p-4 shadow-xl backdrop-blur sm:block lg:-left-10 lg:top-16">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5ead8] text-[#bd7446]"><Coffee size={20} /></span>
              <div><p className="text-xs font-semibold text-[#827973]">Your daily ritual</p><p className="text-sm font-bold text-[#3d2718]">Coffee, made with care</p></div>
            </div>
          </div>
        </ScrollReveal>
      </main>
      <footer className="mx-auto max-w-7xl px-5 pb-6 text-center text-xs text-[#938d88] sm:px-8 lg:text-left">
        © {currentYear} Cafe Dejavu · Dibuat untuk momen sederhana yang istimewa.
      </footer>
    </div>
  );
}

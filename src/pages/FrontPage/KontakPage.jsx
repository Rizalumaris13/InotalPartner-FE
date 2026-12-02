import { useState } from 'react'
import Reveal from '../../components/Reveal'
import PublicNavbar from '../../components/PublicNavbar'
import PublicPageBanner from '../../components/PublicPageBanner'
import { submitContactApi } from '../../api/contacts'
import {
  MapPin, Clock, Mail,
  Send, CheckCircle2, AlertCircle, Loader2, MessageSquare,
} from 'lucide-react'
import PublicFooter from '../../components/PublicFooter'

// Data kontak — samakan dengan footer halaman lain.
// Ganti dengan data resmi INOTAL kalau sudah ada.
const contactInfo = [
  {
    icon: MapPin,
    title: 'Alamat',
    lines: ['Bandung, Jawa Barat', 'Indonesia'],
  },
  {
    icon: Clock,
    title: 'Jam Operasional',
    lines: ['Senin – Jumat, 08.30 – 17.00 WIB'],
  },
  {
    icon: Mail,
    title: 'Email',
    lines: ['halo@inotalpartner.id', 'Dibalas dalam 1×24 jam kerja'],
  },
]

const topics = [
  'Kemitraan & Partnership',
  'Program & Kolaborasi',
  'Event & Komunitas',
  'Media & Publikasi',
  'Lainnya',
]

// Peta Bandung (OpenStreetMap, tanpa API key)
const MAP_EMBED_URL =
  'https://www.openstreetmap.org/export/embed.html' +
  '?bbox=107.5691%2C-6.9575%2C107.6691%2C-6.8775' +
  '&layer=mapnik&marker=-6.9175%2C107.6191'

// Angka sementara — ganti dengan data resmi INOTAL kalau sudah ada
const stats = [
  { value: '120+', label: 'Mitra terdaftar' },
  { value: '24', label: 'Program kolaborasi' },
  { value: '15+', label: 'Kota di Indonesia' },
]

const initialForm = { fullName: '', email: '', profession: '', topic: '', message: '' }

// Validasi sisi klien — satu field "Nama Lengkap" dikirim sebagai `name`,
// aturan panjang mengikuti SubmitContactRequest di BE (name 2..150).
function validate(form) {
  const errors = {}
  const fullName = form.fullName.trim()
  const profession = form.profession.trim()
  if (fullName.length < 2) errors.fullName = 'Nama lengkap minimal 2 karakter'
  else if (fullName.length > 150) errors.fullName = 'Nama lengkap maksimal 150 karakter'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Format email tidak valid'
  if (!profession) errors.profession = 'Profesi wajib diisi'
  else if (profession.length > 100) errors.profession = 'Profesi maksimal 100 karakter'
  if (!form.topic) errors.topic = 'Pilih topik pesan'
  if (form.message.trim().length < 10) errors.message = 'Pesan minimal 10 karakter'
  return errors
}

const inputClass =
  'w-full rounded-xl border bg-white dark:bg-slate-950 px-4 py-3 text-[14.5px] text-[#0c4a6e] dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-none transition-colors focus:border-sky-400 focus:ring-2 focus:ring-sky-100 dark:focus:ring-sky-900/40'

export default function KontakPage({ onNavigate }) {
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | submitting | success | error
  const [serverError, setServerError] = useState('')

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    // hapus error field ini begitu user ngetik ulang
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const clientErrors = validate(form)
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      return
    }

    setStatus('submitting')
    setServerError('')
    try {
      // Kontrak API: name = nama lengkap, profession = profesi pengirim,
      // subject = topik pesan. Nomor telepon tidak lagi dikirim.
      await submitContactApi({
        name: form.fullName.trim(),
        email: form.email.trim(),
        profession: form.profession.trim(),
        subject: form.topic,
        message: form.message.trim(),
      })
      setStatus('success')
      setForm(initialForm)
    } catch (err) {
      setStatus('error')
      const msg = err.response?.data?.message
      setServerError(msg || 'Gagal mengirim pesan. Coba lagi sebentar lagi.')
    }
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-[#0c4a6e] dark:text-slate-100" style={{ fontFamily: "'Mona Sans', system-ui, sans-serif" }}>

      <div className="h-[68px]">
        <PublicNavbar onNavigate={onNavigate} activePage="kontak" />
      </div>

      <PublicPageBanner pageKey="kontak" breadcrumb="Hubungi Kami" onNavigate={onNavigate} />

      <section className="relative z-10 max-w-7xl mx-auto px-6 mt-6">
        <div className="rounded-2xl overflow-hidden shadow-xl shadow-[#0c4a6e]/10 border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 grid md:grid-cols-2">
          <div className="min-h-[280px] md:min-h-[360px]">
            <iframe
              title="Peta lokasi INOTAL Partner — Bandung"
              src={MAP_EMBED_URL}
              className="w-full h-full block"
              loading="lazy"
            />
          </div>
          <div className="p-6 md:p-8 lg:p-10 flex flex-col justify-center gap-6">
            {contactInfo.map(({ icon: Icon, title, lines }) => (
              <div key={title} className="flex items-start gap-4">
                <span className="inline-flex w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-500 items-center justify-center shrink-0">
                  <Icon size={21} />
                </span>
                <div>
                  <h3 className="font-bold text-[15.5px] mb-1">{title}</h3>
                  {lines.map((line) => (
                    <p key={line} className="text-[14px] text-gray-500 dark:text-slate-400 leading-relaxed">{line}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-12 md:py-16">
        <div className="max-w-3xl mx-auto">
          <Reveal>
            <h2 className="text-3xl md:text-[42px] font-extrabold tracking-tight text-center mb-3">
              Tinggalkan Pesan
            </h2>
            <p className="text-[15px] text-gray-500 dark:text-slate-400 text-center mb-8">
              Isi formulir di bawah dan tim kami akan segera menghubungi kamu kembali.
            </p>
          </Reveal>

          <Reveal delay={120}>
            {status === 'success' ? (
              <div className="rounded-2xl border border-green-100 dark:border-green-900/50 bg-green-50/50 dark:bg-green-950/30 p-8 md:p-10 text-center">
                <span className="inline-flex w-16 h-16 rounded-full bg-green-50 dark:bg-green-950/60 text-green-500 items-center justify-center mb-5">
                  <CheckCircle2 size={32} />
                </span>
                <h3 className="text-2xl font-extrabold mb-2">Pesan terkirim!</h3>
                <p className="text-[14.5px] text-gray-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto mb-7">
                  Terima kasih sudah menghubungi kami. Tim INOTAL Partner
                  akan membalas dalam 1×24 jam kerja.
                </p>
                <button
                  onClick={() => setStatus('idle')}
                  className="inline-flex items-center gap-2 rounded-full bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold px-6 py-3 transition-colors"
                >
                  <MessageSquare size={16} />
                  Kirim pesan lain
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-sky-100 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 md:p-8 shadow-sm">
                {status === 'error' && (
                  <div className="flex items-start gap-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-100 px-4 py-3.5 mb-6 text-[13.5px] text-red-600">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <p>{serverError}</p>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="fullName" className="block text-[13px] font-semibold mb-1.5">
                        Nama Lengkap <span className="text-red-400">*</span>
                      </label>
                      <input
                        id="fullName"
                        type="text"
                        value={form.fullName}
                        onChange={update('fullName')}
                        placeholder="Nama lengkap kamu"
                        className={`${inputClass} ${errors.fullName ? 'border-red-300' : 'border-sky-100 dark:border-slate-800'}`}
                      />
                      {errors.fullName && <p className="text-[12.5px] text-red-500 mt-1.5">{errors.fullName}</p>}
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-[13px] font-semibold mb-1.5">
                        Email <span className="text-red-400">*</span>
                      </label>
                      <input
                        id="email"
                        type="email"
                        value={form.email}
                        onChange={update('email')}
                        placeholder="nama@email.com"
                        className={`${inputClass} ${errors.email ? 'border-red-300' : 'border-sky-100 dark:border-slate-800'}`}
                      />
                      {errors.email && <p className="text-[12.5px] text-red-500 mt-1.5">{errors.email}</p>}
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="profession" className="block text-[13px] font-semibold mb-1.5">
                        Profesi <span className="text-red-400">*</span>
                      </label>
                      <input
                        id="profession"
                        type="text"
                        value={form.profession}
                        onChange={update('profession')}
                        placeholder="Contoh: Manajer Produk"
                        className={`${inputClass} ${errors.profession ? 'border-red-300' : 'border-sky-100 dark:border-slate-800'}`}
                      />
                      {errors.profession && <p className="text-[12.5px] text-red-500 mt-1.5">{errors.profession}</p>}
                    </div>
                    <div>
                      <label htmlFor="topic" className="block text-[13px] font-semibold mb-1.5">
                        Topik <span className="text-red-400">*</span>
                      </label>
                      <select
                        id="topic"
                        value={form.topic}
                        onChange={update('topic')}
                        className={`${inputClass} appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%236b7280%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22%2F%3E%3C%2Fsvg%3E')] bg-[length:18px] bg-[right_0.9rem_center] bg-no-repeat pr-10 ${errors.topic ? 'border-red-300' : 'border-sky-100 dark:border-slate-800'}`}
                      >
                        <option value="">Pilih topik pesan</option>
                        {topics.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                      {errors.topic && <p className="text-[12.5px] text-red-500 mt-1.5">{errors.topic}</p>}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="message" className="block text-[13px] font-semibold mb-1.5">
                      Pesan <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      id="message"
                      rows={5}
                      value={form.message}
                      onChange={update('message')}
                      placeholder="Ceritakan kebutuhan atau pertanyaan kamu..."
                      className={`${inputClass} resize-y ${errors.message ? 'border-red-300' : 'border-sky-100 dark:border-slate-800'}`}
                    />
                    {errors.message && <p className="text-[12.5px] text-red-500 mt-1.5">{errors.message}</p>}
                  </div>

                  <div className="text-center pt-2">
                    <button
                      type="submit"
                      disabled={status === 'submitting'}
                      className="inline-flex items-center justify-center gap-2.5 rounded-full bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white text-[15px] font-semibold px-9 py-3.5 transition-colors"
                    >
                      {status === 'submitting' ? (
                        <>
                          <Loader2 size={17} className="animate-spin" />
                          Mengirim...
                        </>
                      ) : (
                        <>
                          <Send size={16} />
                          Kirim Pesan
                        </>
                      )}
                    </button>
                    <p className="text-[12.5px] text-gray-400 dark:text-slate-400 mt-4">
                      <span className="text-red-400">*</span> kolom wajib diisi. Data kamu hanya dipakai untuk membalas pesan ini.
                    </p>
                  </div>
                </form>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      <section className="border-y border-sky-100 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-6 py-12 md:py-16 text-center">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-10">
            Sudah dipercaya 120+ mitra.{' '}
            <span className="text-[#0284c7]">Bergabunglah dan kembangkan bisnismu.</span>
          </h2>
          <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto">
            {stats.map(({ value, label }) => (
              <div key={label}>
                <p className="text-4xl md:text-5xl font-extrabold tracking-tight text-[#0284c7] tabular-nums mb-1.5">{value}</p>
                <p className="text-[13px] text-gray-500 dark:text-slate-400">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PublicFooter onNavigate={onNavigate} />

    </div>
  )
}

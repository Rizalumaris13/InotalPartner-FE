import { useState, useEffect, useMemo } from 'react'
import {
  Search, Trash2, RefreshCw, Inbox, AlertCircle, X,
  Briefcase, Calendar, MessageSquare, CheckCheck,
} from 'lucide-react'
import { listContactsApi, markContactReadApi, deleteContactApi } from '../api/contacts'
import { SkeletonTable } from '../components/SkeletonLoaders'

const PAGE_SIZE = 10

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'unread', label: 'Belum Dibaca' },
  { key: 'read', label: 'Sudah Dibaca' },
]

// "Pesan baru wajib paling atas" — urutkan created_at terbaru dulu.
// Backend juga mengembalikan DESC; ini jaring pengaman di sisi klien.
const sortNewestFirst = (list) =>
  [...list].sort((a, b) => {
    const diff = new Date(b.created_at) - new Date(a.created_at)
    return diff !== 0 ? diff : (b.id || 0) - (a.id || 0)
  })

const formatDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    : '-'

// Waktu relatif buat daftar pesan: "5 menit lalu" lebih enak dibaca daripada tanggal penuh
const timeAgo = (iso) => {
  if (!iso) return '-'
  const diffMs = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diffMs / 60000)
  if (min < 1) return 'baru saja'
  if (min < 60) return `${min} menit lalu`
  const hours = Math.floor(min / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} hari lalu`
  return formatDateTime(iso)
}

const initialsOf = (name) =>
  (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?'

const isUnread = (c) => c.status === 'unread'

export default function KontakInboxPage() {
  const [contacts, setContacts] = useState([])
  const [counts, setCounts] = useState({ total: 0, unread: 0, read: 0 })
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)

  const [selected, setSelected] = useState(null) // pesan yang dibuka di modal
  const [deleteConfirm, setDeleteConfirm] = useState(null) // id yang mau dihapus → popup konfirmasi
  const [busyId, setBusyId] = useState(null) // id yang lagi diproses (read)

  // Debounce search input (400ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let isMounted = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const response = await listContactsApi({
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch,
          status: filter,
        })
        if (isMounted) {
          setContacts(response.data || [])
          if (response.stats) {
            setCounts(response.stats)
          }
          setTotalCount(response.meta?.total || 0)
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
            'Gagal memuat pesan. Pastikan endpoint GET /api/contacts sudah tersedia di backend.'
          )
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    load()
    return () => { isMounted = false }
  }, [page, debouncedSearch, filter, refreshKey])

  function changeFilter(value) {
    if (value === filter) return
    setFilter(value)
    setPage(1)
  }

  function changeSearch(value) {
    setSearch(value)
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  // ── Actions ────────────────────────────────────────────────────────
  const setRead = async (id) => {
    const target = contacts.find((c) => c.id === id)
    if (!target || !isUnread(target) || busyId === id) return

    setBusyId(id)
    try {
      await markContactReadApi(id, true)
      setContacts((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'read', read_at: new Date().toISOString() } : c))
      )
      setSelected((prev) => (prev?.id === id ? { ...prev, status: 'read', read_at: new Date().toISOString() } : prev))
      setCounts((prev) => ({
        ...prev,
        unread: Math.max(0, prev.unread - 1),
        read: prev.read + 1,
      }))
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menandai pesan sudah dibaca')
    } finally {
      setBusyId(null)
    }
  }

  // Buka detail: klik satu kali langsung buka modal + tandai read jika belum
  const openDetail = (contact) => {
    const { id } = contact
    if (isUnread(contact)) {
      setRead(id)
    }
    setSelected(contact)
  }

  const handleDelete = (contact) => {
    // jangan panggil API langsung — buka popup konfirmasi dulu
    setDeleteConfirm(contact)
  }

  const deleteNow = async () => {
    if (!deleteConfirm) return
    const id = deleteConfirm.id
    const targetIsUnread = isUnread(deleteConfirm)
    setBusyId(id)
    try {
      await deleteContactApi(id)
      setContacts((prev) => prev.filter((c) => c.id !== id))
      setSelected((prev) => (prev?.id === id ? null : prev))
      setCounts((prev) => ({
        total: Math.max(0, prev.total - 1),
        unread: targetIsUnread ? Math.max(0, prev.unread - 1) : prev.unread,
        read: !targetIsUnread ? Math.max(0, prev.read - 1) : prev.read,
      }))
      setTotalCount((prev) => Math.max(0, prev - 1))
      setDeleteConfirm(null)

      // Jika data di halaman aktif sekarang habis dan masih ada halaman sebelumnya, mundur ke halaman sebelumnya
      if (contacts.length <= 1 && page > 1) {
        setPage((p) => p - 1)
      } else {
        setRefreshKey((k) => k + 1)
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus pesan')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col h-full relative">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900 dark:text-white tracking-tight">Kontak</h1>
          <p className="text-sm text-gray-400 dark:text-slate-500 mt-0.5">
            Pesan masuk dari formulir “Tinggalkan Pesan” di halaman Hubungi Kami. Pesan terbaru selalu di paling atas.
          </p>
        </div>
        <button
          onClick={() => setRefreshKey((k) => k + 1)}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-slate-800 hover:bg-sky-100 dark:hover:bg-slate-700 rounded-lg transition-colors shrink-0"
          title="Muat ulang pesan"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Muat Ulang
        </button>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {[
          { label: 'Total Pesan', value: counts.total, icon: MessageSquare, cls: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-slate-800' },
          { label: 'Belum Dibaca', value: counts.unread, icon: AlertCircle, cls: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40' },
          { label: 'Sudah Dibaca', value: counts.read, icon: CheckCheck, cls: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40' },
        ].map(({ label, value, icon: Icon, cls }) => (
          <div key={label} className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm px-4 py-3.5 flex items-center gap-3">
            <span className={`inline-flex w-9 h-9 rounded-lg items-center justify-center ${cls}`}>
              <Icon size={17} />
            </span>
            <div>
              <p className="text-lg font-extrabold text-gray-900 dark:text-white leading-none">{value}</p>
              <p className="text-[11px] text-gray-400 dark:text-slate-500 mt-1">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Kartu daftar pesan */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
              placeholder="Cari nama, email, profesi, subjek, atau isi pesan..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white dark:bg-slate-900 transition-colors"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => changeFilter(f.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                  filter === f.key
                    ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800'
                    : 'bg-white dark:bg-slate-900 text-gray-500 dark:text-slate-400 border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800'
                }`}
              >
                {f.label}
                {f.key === 'unread' && counts.unread > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">
                    {counts.unread}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Daftar */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <SkeletonTable rows={5} cols={5} />
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-40 text-red-500 gap-2 px-6 text-center">
              <AlertCircle size={32} />
              <p className="text-sm font-medium">{error}</p>
            </div>
          ) : contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-gray-400 dark:text-slate-500 gap-2 px-6 text-center">
              <Inbox size={32} />
              <p className="text-sm">
                {counts.total === 0
                  ? 'Belum ada pesan masuk. Pesan dari formulir Hubungi Kami akan muncul di sini.'
                  : 'Tidak ada pesan yang cocok dengan filter atau pencarian.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {contacts.map((c) => (
                <li
                  key={c.id}
                  onClick={() => openDetail(c)}
                  className={`flex items-start gap-3.5 px-4 sm:px-5 py-4 cursor-pointer transition-colors ${
                    isUnread(c) ? 'bg-sky-500/10 hover:bg-sky-500/20' : 'bg-gray-100 dark:bg-slate-800 hover:bg-gray-200'
                  }`}
                >
                  {/* Avatar */}
                  <span
                    className={`inline-flex w-10 h-10 rounded-full items-center justify-center text-xs font-bold shrink-0 ${
                      isUnread(c) ? 'bg-sky-500 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'
                    }`}
                  >
                    {initialsOf(c.name || c.full_name)}
                  </span>

                  {/* Isi */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {isUnread(c) && <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" title="Belum dibaca" />}
                      <p className={`text-sm truncate ${isUnread(c) ? 'font-bold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-slate-200'}`}>
                        {c.name || c.full_name}
                      </p>
                      <span className="text-xs text-gray-400 dark:text-slate-500 truncate hidden sm:inline">{c.email}</span>
                    </div>
                    <p className={`text-[13px] mt-0.5 truncate ${isUnread(c) ? 'font-semibold text-gray-800 dark:text-slate-100' : 'text-gray-600 dark:text-slate-300'}`}>
                      {c.subject || c.topic}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-slate-500 mt-0.5 truncate">{c.message}</p>
                  </div>

                  {/* Waktu + aksi */}
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-[11px] text-gray-400 dark:text-slate-500 whitespace-nowrap" title={formatDateTime(c.created_at)}>
                      {timeAgo(c.created_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pagination */}
        {!loading && !error && totalCount > PAGE_SIZE && (
          <div className="px-4 py-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
            <p className="text-xs text-gray-400 dark:text-slate-500">
              Menampilkan {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalCount)} dari {totalCount} pesan
            </p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-2.5 py-1 text-xs font-medium rounded-lg border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Sebelumnya
              </button>
              <span className="text-xs text-gray-500 dark:text-slate-400 px-1">{page} / {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-2.5 py-1 text-xs font-medium rounded-lg border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal detail pesan */}
      {selected && (
        <div
          className="fixed inset-0 z-40 bg-black/30 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header modal */}
            <div className="px-6 py-5 border-b border-gray-100 dark:border-slate-800 flex items-start gap-3.5">
              <span className="inline-flex w-11 h-11 rounded-full items-center justify-center text-sm font-bold bg-sky-500 text-white shrink-0">
                {initialsOf(selected.name || selected.full_name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{selected.name || selected.full_name}</p>
                <p className="text-xs text-gray-400 dark:text-slate-500 truncate">{selected.email}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-gray-400 dark:text-slate-500 hover:text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:bg-slate-800 transition-colors"
                title="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body modal */}
            <div className="px-6 py-5 overflow-y-auto">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500 dark:text-slate-400 mb-4">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={13} className="text-gray-400 dark:text-slate-500" />
                  {formatDateTime(selected.created_at)}
                </span>
                {selected.profession && (
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase size={13} className="text-gray-400 dark:text-slate-500" />
                    {selected.profession}
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isUnread(selected) ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {isUnread(selected) ? 'Belum Dibaca' : 'Sudah Dibaca'}
                </span>
              </div>

              <p className="text-[13px] font-semibold text-gray-900 dark:text-white mb-1">{selected.subject || selected.topic}</p>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-800 px-4 py-3.5">
                <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{selected.message}</p>
              </div>
            </div>

            {/* Footer modal detail */}
            <div className="px-6 py-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setSelected(null)}
                disabled={busyId === selected.id}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-gray-600 dark:text-slate-300 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:bg-slate-800 rounded-lg transition-colors disabled:opacity-40"
              >
                Tutup
              </button>
              <button
                onClick={() => handleDelete(selected)}
                disabled={busyId === selected.id}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-40"
              >
                <Trash2 size={14} />
                Hapus Pesan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup konfirmasi hapus */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-gray-100 dark:border-slate-800">
              <p className="text-sm font-bold text-gray-900 dark:text-white">Hapus Pesan?</p>
            </div>

            <div className="px-6 py-4">
              <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                Kamu akan menghapus pesan dari
                <span className="font-semibold text-gray-900 dark:text-white"> "{deleteConfirm.name}"</span>
                dengan subjek "{deleteConfirm.subject}".
                <br />
                <span className="text-red-600 font-semibold">Tindakan ini tidak bisa dibatalkan.</span>
              </p>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setDeleteConfirm(null)}
                disabled={busyId !== null}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-600 dark:text-slate-300 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:bg-slate-800 rounded-lg transition-colors disabled:opacity-40"
              >
                Batal
              </button>
              <button
                onClick={deleteNow}
                disabled={busyId === deleteConfirm.id}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {busyId === deleteConfirm.id ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white/60 border-t-white animate-spin" />
                    Menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    Hapus
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

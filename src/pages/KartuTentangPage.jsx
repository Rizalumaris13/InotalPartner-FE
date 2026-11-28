import { useEffect, useState } from 'react'
import {
  LayoutList,
  Edit,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react'
import AboutCardIcon from '../components/AboutCardIcon'
import {
  listAboutCardsApi,
  deleteAboutCardApi,
} from '../api/aboutCards'
import {
  formatAboutCardPosition,
  getAboutCardErrorMessage,
  sortAboutCards,
} from '../utils/aboutCards'

const PAGE_SIZE = 10

export default function KartuTentangPage({
  role,
  onAddNew,
  onEdit,
}) {
  const currentRole = typeof role === 'object' ? role?.name : role
  const isAdmin = ['admin', 'super_admin'].includes(currentRole)

  const [cardResult, setCardResult] = useState({
    status: 'loading',
    cards: [],
    message: '',
  })
  const [refreshCardKey, setRefreshCardKey] = useState(0)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  // Load Kartu dari Backend
  useEffect(() => {
    let isCancelled = false
    const controller = new AbortController()

    const fetchCards = async () => {
      setCardResult((prev) => ({ ...prev, status: 'loading' }))
      try {
        const cards = await listAboutCardsApi({ signal: controller.signal })
        if (!isCancelled) {
          setCardResult({
            status: 'ready',
            cards: sortAboutCards(cards),
            message: '',
          })
        }
      } catch (err) {
        if (!isCancelled) {
          setCardResult({
            status: 'error',
            cards: [],
            message: getAboutCardErrorMessage(
              err,
              err.response?.status === 404
                ? 'Endpoint GET /api/about/cards belum tersedia di backend.'
                : 'Daftar kartu belum dapat dimuat. Pastikan koneksi backend tersedia.',
            ),
          })
        }
      }
    }

    fetchCards()
    return () => {
      isCancelled = true
      controller.abort()
    }
  }, [refreshCardKey])

  // Aksi Hapus Kartu
  const handleDeleteCard = async (card) => {
    if (!isAdmin || deletingId) return
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus kartu "${card.title}"?`,
    )
    if (!confirmed) return

    setDeletingId(card.id)
    try {
      await deleteAboutCardApi(card.id)
      const freshCards = await listAboutCardsApi()
      setCardResult({
        status: 'ready',
        cards: sortAboutCards(freshCards),
        message: '',
      })
      setFeedbackMessage(`Kartu "${card.title}" berhasil dihapus.`)
      setTimeout(() => setFeedbackMessage(''), 4000)
    } catch (err) {
      alert(
        getAboutCardErrorMessage(
          err,
          'Gagal menghapus kartu. Silakan coba kembali.',
        ),
      )
    } finally {
      setDeletingId(null)
    }
  }

  // Filter Kartu berdasarkan pencarian
  const filtered = cardResult.cards.filter((card) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      card.title?.toLowerCase().includes(q) ||
      card.description?.toLowerCase().includes(q) ||
      card.url?.toLowerCase().includes(q)
    )
  })

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pages)
  const pageCards = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  const iconBtn =
    'p-1.5 text-gray-400 dark:text-slate-500 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center'

  return (
    <div className="space-y-6 w-full max-w-none pb-12">
      {/* ── Header Halaman Utama ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            List Memberdayakan Bisnis
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            Kelola daftar kartu “Pilih yang Terbaik” yang tampil pada halaman Tentang.
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <Plus size={16} />
              + Tambah Data
            </button>
          </div>
        )}
      </div>

      {/* ── Banner Hak Akses ────────────────────────────────────────────── */}
      {!isAdmin && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-2xl text-amber-800 dark:text-amber-300 text-xs">
          <ShieldAlert size={18} className="shrink-0 text-amber-600" />
          <span>
            Anda masuk dengan hak akses terbatas (hanya baca). Pengelolaan kartu memerlukan hak akses <strong>Admin</strong> atau <strong>Super Admin</strong>.
          </span>
        </div>
      )}

      {/* ── Feedback Message ────────────────────────────────────────────── */}
      {feedbackMessage && (
        <div className="flex items-center justify-between p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl text-emerald-800 dark:text-emerald-300 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
        </div>
      )}

      {/* ── Tabel & Filter Panel ────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-sky-100 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        {/* Toolbar Pencarian & Muat Ulang */}
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50 dark:bg-slate-800/50">
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />
            <input
              type="search"
              aria-label="Cari kartu Memberdayakan Bisnis"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Cari judul, deskripsi, atau URL..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-gray-800 dark:text-slate-100 placeholder:text-gray-400 dark:text-slate-500 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition"
            />
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <span className="text-xs text-gray-400 dark:text-slate-500">
              {cardResult.status === 'ready'
                ? `Total: ${cardResult.cards.length} kartu`
                : ''}
            </span>
            <button
              type="button"
              onClick={() => setRefreshCardKey((k) => k + 1)}
              disabled={cardResult.status === 'loading'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 disabled:opacity-50 transition shadow-2xs cursor-pointer"
            >
              <RefreshCw size={13} className={cardResult.status === 'loading' ? 'animate-spin' : ''} />
              Muat Ulang
            </button>
          </div>
        </div>

        {/* Tabel Konten */}
        {cardResult.status === 'loading' ? (
          <div className="py-16 text-center text-xs text-gray-400 dark:text-slate-500">
            Memuat daftar data kartu...
          </div>
        ) : cardResult.status === 'error' ? (
          <div className="py-12 px-6 text-center text-xs text-red-600 space-y-2">
            <AlertCircle size={28} className="mx-auto text-red-500" />
            <p>{cardResult.message}</p>
            <button
              type="button"
              onClick={() => setRefreshCardKey((k) => k + 1)}
              className="text-sky-600 font-semibold hover:underline cursor-pointer"
            >
              Coba lagi
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400 dark:text-slate-500 space-y-2">
            <LayoutList size={32} className="mx-auto text-gray-300" />
            <p className="text-xs text-gray-600 dark:text-slate-300">
              {search
                ? 'Tidak ada kartu yang cocok dengan pencarian.'
                : 'Belum ada kartu Memberdayakan Bisnis yang tersimpan.'}
            </p>
            {isAdmin && !search && (
              <button
                type="button"
                onClick={onAddNew}
                className="inline-flex items-center gap-1.5 text-xs text-sky-600 hover:underline font-semibold cursor-pointer pt-2"
              >
                <Plus size={14} />
                + Tambah Data Sekarang
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="border-b border-gray-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/75 text-gray-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-5 py-3.5 w-16 text-center">
                    Posisi
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Kartu
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    URL Tujuan
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right w-24">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pageCards.map((card) => (
                  <tr key={card.id} className="hover:bg-sky-50/30 transition-colors">
                    <td className="px-5 py-3.5 text-center font-bold text-sky-700">
                      {formatAboutCardPosition(card.sort_order)}
                    </td>
                    <td className="px-5 py-3.5 max-w-sm">
                      <div className="flex items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600 mt-0.5">
                          <AboutCardIcon name={card.icon} size={18} />
                        </span>
                        <div>
                          <p className="font-bold text-gray-900 dark:text-white text-sm">{card.title}</p>
                          <p className="text-gray-500 dark:text-slate-400 text-[11px] line-clamp-2 mt-0.5 leading-relaxed">
                            {card.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-slate-400 max-w-xs truncate">
                      <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md text-slate-700">
                        {card.url}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {isAdmin ? (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${card.title}`}
                            onClick={() => onEdit?.(card)}
                            className={`${iconBtn} hover:text-sky-600 hover:bg-sky-50`}
                            title="Edit Kartu"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${card.title}`}
                            onClick={() => handleDeleteCard(card)}
                            disabled={deletingId === card.id}
                            className={`${iconBtn} hover:text-red-600 hover:bg-red-50 dark:bg-red-950/40`}
                            title="Hapus Kartu"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 dark:text-slate-500 italic">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 dark:border-slate-800 px-5 py-3.5 text-xs text-gray-500 dark:text-slate-400">
            <span>
              Halaman {currentPage} dari {pages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-gray-200 dark:border-slate-700 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={currentPage === pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="rounded-lg border border-gray-200 dark:border-slate-700 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

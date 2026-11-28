import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import PartnerDialog from './PartnerDialog'
import { deleteAboutCardApi, listAboutCardsApi } from '../api/aboutCards'
import { getAboutCardErrorMessage } from '../utils/aboutCards'

export default function AboutCardDeleteModal({ card, onClose, onDeleted }) {
  const cancelRef = useRef(null)
  const operationRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [accepted, setAccepted] = useState(false)

  useEffect(() => () => {
    operationRef.current?.abort()
  }, [])

  const close = () => {
    if (!operationRef.current) onClose(accepted)
  }

  const remove = async () => {
    if (operationRef.current) return
    const controller = new AbortController()
    operationRef.current = controller
    setBusy(true)
    setError('')
    let deleted = accepted
    try {
      if (!deleted) {
        await deleteAboutCardApi(card.id)
        if (controller.signal.aborted) return
        deleted = true
        setAccepted(true)
      }
      const cards = await listAboutCardsApi({ signal: controller.signal })
      if (controller.signal.aborted) return
      if (cards.some((item) => item.id === card.id))
        throw new Error('Kartu masih ada pada daftar backend.')
      onDeleted(cards)
    } catch (err) {
      if (controller.signal.aborted) return
      const message = getAboutCardErrorMessage(
        err,
        'Gagal menghapus kartu. Periksa koneksi backend.',
      )
      setError(
        deleted
          ? `Penghapusan diterima, tetapi belum terverifikasi: ${message} Coba verifikasi ulang tanpa menghapus lagi.`
          : message,
      )
    } finally {
      if (operationRef.current === controller) operationRef.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <PartnerDialog
      role="alertdialog"
      labelledBy="about-delete-title"
      describedBy="about-delete-description"
      busy={busy}
      initialFocusRef={cancelRef}
      onClose={close}
      maxWidth="max-w-md"
    >
      <div className="p-6">
        <span className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400">
          <Trash2 size={22} aria-hidden="true" />
        </span>
        <h2
          id="about-delete-title"
          className="text-lg font-extrabold text-gray-900 dark:text-white"
        >
          Hapus Kartu?
        </h2>
        <p
          id="about-delete-description"
          className="mt-2 break-words text-sm leading-relaxed text-gray-600 dark:text-slate-400"
        >
          Kartu “{card.title}” akan dihapus dari halaman Tentang. Posisi kartu
          lain dirapikan otomatis.
        </p>
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-50 dark:bg-red-950/40 p-3 text-sm leading-relaxed text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={close}
            disabled={busy}
            className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            {accepted ? 'Tutup dan Muat Ulang' : 'Batal'}
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy
              ? 'Memverifikasi...'
              : accepted
                ? 'Coba Verifikasi'
                : 'Ya, Hapus Kartu'}
          </button>
        </div>
      </div>
    </PartnerDialog>
  )
}

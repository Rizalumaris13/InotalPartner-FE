import { expect, test, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CompanyOpportunityList from '../src/components/CompanyOpportunityList'
import { COMPANY_MENUS } from '../src/data/companyInputs'

const projectMenu = COMPANY_MENUS.find((menu) => menu.key === 'companyProjects')

const draftEntry = {
  id: 11,
  status: 'draft',
  draft: {
    title: 'Aplikasi Kasir',
    company: 'PT Sumber Makmur',
    location: 'Bandung',
    contact_email: 'kontak@sumber.test',
    category: 'Pengembangan perangkat lunak',
    budget: '15000000',
    payment: 'Per termin',
    work_mode: 'Remote',
    start_date: '2026-02-01',
    end_date: '2026-05-01',
    description: 'Membangun aplikasi kasir untuk 5 gerai.',
    requirements: 'Laravel, React',
  },
}

const pendingEntry = {
  id: 12,
  status: 'pending',
  draft: { ...draftEntry.draft, title: 'Migrasi Server', company: 'PT Data Aman' },
}

const renderList = (entries) => {
  const handlers = {
    onAdd: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onSubmit: vi.fn(),
  }
  render(<CompanyOpportunityList menu={projectMenu} entries={entries} {...handlers} />)
  return handlers
}

test('submenu Proyek memakai kartu grid, bukan tabel', () => {
  renderList([draftEntry])

  const grid = document.querySelector('.grid.sm\\:grid-cols-2')
  expect(grid).not.toBeNull()
  expect(grid.className).toContain('sm:grid-cols-2')
  expect(screen.queryByRole('table')).toBeNull()
})

test('kartu hanya menampilkan nama proyek, perusahaan, dan tombol Kirim', () => {
  renderList([draftEntry])

  const card = screen.getByRole('button', { name: 'Lihat detail Aplikasi Kasir' })
  expect(within(card).getByText('Aplikasi Kasir')).not.toBeNull()
  expect(within(card).getByText('PT Sumber Makmur')).not.toBeNull()
  expect(within(card).getByRole('button', { name: /Kirim pengajuan/ })).not.toBeNull()
  // Rincian panjang tidak boleh muncul di kartu.
  expect(within(card).queryByText(/Membangun aplikasi kasir/)).toBeNull()
  expect(within(card).queryByText(/Rp/)).toBeNull()
})

test('klik kartu membuka detail lengkap dengan tombol Edit dan Hapus', async () => {
  const user = userEvent.setup()
  renderList([draftEntry])

  await user.click(screen.getByRole('button', { name: 'Lihat detail Aplikasi Kasir' }))

  const dialog = screen.getByRole('dialog')
  expect(within(dialog).getByText('Aplikasi Kasir')).not.toBeNull()
  expect(within(dialog).getByText('PT Sumber Makmur')).not.toBeNull()
  expect(within(dialog).getByText('Membangun aplikasi kasir untuk 5 gerai.')).not.toBeNull()
  expect(within(dialog).getByText('Laravel, React')).not.toBeNull()
  expect(within(dialog).getByText('Bandung')).not.toBeNull()
  expect(within(dialog).getByRole('button', { name: 'Edit' })).not.toBeNull()
  expect(within(dialog).getByRole('button', { name: 'Hapus' })).not.toBeNull()
})

test('tombol Edit memanggil onEdit dengan id draf dan menutup detail', async () => {
  const user = userEvent.setup()
  const handlers = renderList([draftEntry])

  await user.click(screen.getByRole('button', { name: 'Lihat detail Aplikasi Kasir' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Edit' }))

  expect(handlers.onEdit).toHaveBeenCalledWith(11)
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('tombol Hapus membuka konfirmasi hapus', async () => {
  const user = userEvent.setup()
  renderList([draftEntry])

  await user.click(screen.getByRole('button', { name: 'Lihat detail Aplikasi Kasir' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hapus' }))

  expect(screen.getByRole('alertdialog')).toBeTruthy()
  expect(screen.getByText(/akan dihapus dari/)).not.toBeNull()
})

test('pengajuan yang sudah terkirim menampilkan tombol Kirim abu-abu dan tidak bisa ditekan lagi', async () => {
  const user = userEvent.setup()
  const handlers = renderList([pendingEntry])

  const card = screen.getByRole('button', { name: 'Lihat detail Migrasi Server' })
  const kirim = within(card).getByRole('button', { name: /sudah dikirim/ })
  expect(kirim.disabled).toBe(true)
  expect(kirim.className).toContain('bg-gray-200')
  expect(kirim.className).toContain('cursor-not-allowed')
  expect(within(card).getByText('Menunggu Pemeriksaan')).not.toBeNull()

  await user.click(kirim)
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(screen.queryByRole('dialog')).toBeNull()

  await user.click(card)
  const dialog = screen.getByRole('dialog')
  expect(within(dialog).queryByRole('button', { name: 'Edit' })).toBeNull()
  expect(within(dialog).queryByRole('button', { name: 'Hapus' })).toBeNull()
  expect(within(dialog).getByText(/menunggu pemeriksaan Admin/)).not.toBeNull()
  expect(handlers.onSubmit).not.toHaveBeenCalled()
})

test('saat pengiriman berlangsung tombol Kirim nonaktif dan berlabel Mengirim', () => {
  render(<CompanyOpportunityList menu={projectMenu} entries={[draftEntry]} submitting />)

  const card = screen.getByRole('button', { name: 'Lihat detail Aplikasi Kasir' })
  const kirim = within(card).getByRole('button', { name: /Kirim pengajuan/ })
  expect(kirim.disabled).toBe(true)
  expect(kirim.className).toContain('bg-gray-200')
  expect(kirim.textContent).toContain('Mengirim...')
})

test('tombol Kirim di kartu meminta konfirmasi tanpa membuka detail', async () => {
  const user = userEvent.setup()
  renderList([draftEntry])

  await user.click(screen.getByRole('button', { name: /Kirim pengajuan Aplikasi Kasir/ }))

  expect(screen.getByRole('alertdialog')).toBeTruthy()
  expect(screen.getByText(/Kirim Pengajuan ke Admin/)).not.toBeNull()
  expect(screen.queryByRole('dialog')).toBeNull()
})

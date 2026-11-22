import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import HomepageCtaSection from '../src/components/HomepageCtaSection'
import HomepageCtaPage from '../src/pages/HomepageCtaPage'
import { DEFAULT_HOMEPAGE_CTA } from '../src/data/homepageCta'
import {
  isHomepageCtaRecord, resolveHomepageCta, toHomepageCtaPayload, validateHomepageCta,
} from '../src/utils/homepageCta'
import * as ctaApi from '../src/api/homepageCta'

vi.mock('../src/api/posts', () => ({
  resolveImageUrl: (url) => url || '',
  uploadImageApi: vi.fn(),
}))

vi.mock('../src/api/homepageCta', () => ({
  HOMEPAGE_CTA_PATH: '/homepage/cta',
  getHomepageCtaApi: vi.fn(),
  getPublicHomepageCtaApi: vi.fn(),
  createHomepageCtaApi: vi.fn(),
  updateHomepageCtaApi: vi.fn(),
  deleteHomepageCtaApi: vi.fn(),
}))

const record = {
  id: 1,
  title: 'SIAP Menjadi Bagian INOTAL Partner?',
  description: 'Bergabunglah dengan 25 stakeholder dalam program digital',
  button_label: 'GABUNG SEKARANG',
  button_target: 'register',
  logo_url: '',
}

describe('utils homepageCta', () => {
  it('menerima record valid dan menolak yang cacat', () => {
    expect(isHomepageCtaRecord(record)).toBe(true)
    expect(isHomepageCtaRecord({ ...record, button_target: 'halaman-asing' })).toBe(false)
    expect(isHomepageCtaRecord({ ...record, title: 'A' })).toBe(false)
    expect(isHomepageCtaRecord(null)).toBe(false)
  })

  it('menolak karakter kontrol dan judul kosong', () => {
    expect(validateHomepageCta({ ...record, title: 'baris\nbaru' }).title).toMatch(/karakter kontrol/)
    expect(validateHomepageCta({ ...record, button_label: '' }).button_label).toMatch(/wajib diisi/)
  })

  it('menolak URL logo yang tidak aman, menerima kosong', () => {
    expect(validateHomepageCta({ ...record, logo_url: 'javascript:alert(1)' }).logo_url).toMatch(/URL/)
    expect(validateHomepageCta({ ...record, logo_url: '/uploads/../x.png' }).logo_url).toMatch(/URL/)
    expect(validateHomepageCta({ ...record, logo_url: '' }).logo_url).toBeUndefined()
    expect(validateHomepageCta({ ...record, logo_url: '/uploads/logo.webp' }).logo_url).toBeUndefined()
  })

  it('payload hanya berisi lima field kontrak dan di-trim', () => {
    const payload = toHomepageCtaPayload({ ...record, title: '  Judul  ', extra: 'buang' })
    expect(Object.keys(payload).sort()).toEqual(['button_label', 'button_target', 'description', 'logo_url', 'title'])
    expect(payload.title).toBe('Judul')
  })

  it('resolve jatuh ke defaults saat record tidak valid', () => {
    expect(resolveHomepageCta(null)).toEqual(DEFAULT_HOMEPAGE_CTA)
    expect(resolveHomepageCta({ ...record, button_target: 'x' })).toEqual(DEFAULT_HOMEPAGE_CTA)
    expect(resolveHomepageCta(record).title).toBe(record.title)
  })
})

describe('HomepageCtaSection', () => {
  it('render teks dan memanggil onNavigate sesuai target', () => {
    const onNavigate = vi.fn()
    render(<HomepageCtaSection configuration={record} onNavigate={onNavigate} />)

    expect(screen.getByText(record.title)).toBeTruthy()
    expect(screen.getByText(record.description)).toBeTruthy()
    expect(screen.getByText('Logo Placeholder')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: record.button_label }))
    expect(onNavigate).toHaveBeenCalledWith('register')
  })

  it('mode preview tidak menavigasi', () => {
    const onNavigate = vi.fn()
    render(<HomepageCtaSection configuration={record} onNavigate={onNavigate} preview />)

    fireEvent.click(screen.getByRole('button', { name: record.button_label }))
    expect(onNavigate).not.toHaveBeenCalled()
  })

  it('menampilkan gambar saat logo_url diisi', () => {
    render(<HomepageCtaSection configuration={{ ...record, logo_url: 'https://cdn.test/logo.png' }} />)
    expect(screen.getByAltText(new RegExp(record.title)).getAttribute('src')).toBe('https://cdn.test/logo.png')
    expect(screen.queryByText('Logo Placeholder')).toBeNull()
  })
})

describe('HomepageCtaPage', () => {
  beforeEach(() => {
    vi.mocked(ctaApi.getHomepageCtaApi).mockReset()
    vi.mocked(ctaApi.updateHomepageCtaApi).mockReset()
    vi.mocked(ctaApi.createHomepageCtaApi).mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it('menolak role yang tidak berwenang tanpa fetch', () => {
    render(<HomepageCtaPage role="operator" />)
    expect(screen.getByRole('alert').textContent).toMatch(/tidak memiliki akses/)
    expect(ctaApi.getHomepageCtaApi).not.toHaveBeenCalled()
  })

  it('GET gagal menonaktifkan simpan dan menampilkan pesan', async () => {
    vi.mocked(ctaApi.getHomepageCtaApi).mockRejectedValue(new Error('jaringan mati'))
    render(<HomepageCtaPage role="admin" />)

    await waitFor(() => expect(screen.getByText(/jaringan mati/)).toBeTruthy())
    expect(screen.getByRole('button', { name: /Buat Pengaturan|Simpan Perubahan/ }).disabled).toBe(true)
  })

  it('GET null memakai defaults dan mengizinkan pembuatan', async () => {
    vi.mocked(ctaApi.getHomepageCtaApi).mockResolvedValue(null)
    render(<HomepageCtaPage role="admin" />)

    await waitFor(() => expect(screen.getByDisplayValue(DEFAULT_HOMEPAGE_CTA.title)).toBeTruthy())
    expect(screen.getByText(/CTA beranda belum diatur/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Buat Pengaturan' }).disabled).toBe(false)
  })

  it('simpan sukses hanya setelah GET verifikasi cocok', async () => {
    vi.mocked(ctaApi.getHomepageCtaApi).mockResolvedValue(null)
    vi.mocked(ctaApi.createHomepageCtaApi).mockResolvedValue(undefined)
    render(<HomepageCtaPage role="admin" />)

    await waitFor(() => expect(screen.getByRole('button', { name: 'Buat Pengaturan' })).toBeTruthy())

    // GET verifikasi mengembalikan baris yang persis sama dengan payload formulir.
    vi.mocked(ctaApi.getHomepageCtaApi).mockResolvedValue({ id: 1, ...DEFAULT_HOMEPAGE_CTA })
    fireEvent.click(screen.getByRole('button', { name: 'Buat Pengaturan' }))

    await waitFor(() => expect(ctaApi.createHomepageCtaApi).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByText(/berhasil dibuat/)).toBeTruthy())
  })

  it('verifikasi gagal mempertahankan draf dan tidak mengirim ulang', async () => {
    vi.mocked(ctaApi.getHomepageCtaApi).mockResolvedValue(record)
    vi.mocked(ctaApi.updateHomepageCtaApi).mockResolvedValue(undefined)
    render(<HomepageCtaPage role="admin" />)

    await waitFor(() => expect(screen.getByDisplayValue(record.title)).toBeTruthy())

    const titleInput = screen.getByDisplayValue(record.title)
    fireEvent.change(titleInput, { target: { value: 'Judul Baru Sekali' } })

    // GET verifikasi mengembalikan record lama -> mismatch
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))

    await waitFor(() => expect(ctaApi.updateHomepageCtaApi).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/belum sesuai/))
    expect(screen.getByDisplayValue('Judul Baru Sekali')).toBeTruthy()
    expect(ctaApi.updateHomepageCtaApi).toHaveBeenCalledTimes(1)
  })

  it('validasi kosong memblokir submit tanpa memanggil API', async () => {
    vi.mocked(ctaApi.getHomepageCtaApi).mockResolvedValue(record)
    render(<HomepageCtaPage role="admin" />)

    await waitFor(() => expect(screen.getByDisplayValue(record.title)).toBeTruthy())
    fireEvent.change(screen.getByDisplayValue(record.title), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))

    await waitFor(() => expect(screen.getAllByRole('alert')[0].textContent).toMatch(/wajib diisi/))
    expect(ctaApi.updateHomepageCtaApi).not.toHaveBeenCalled()
  })

  it('tombol pratinjau tidak men-submit atau memanggil API', async () => {
    vi.mocked(ctaApi.getHomepageCtaApi).mockResolvedValue(record)
    render(<HomepageCtaPage role="admin" />)

    await waitFor(() => expect(screen.getByDisplayValue(record.title)).toBeTruthy())
    const preview = screen.getByRole('region', { name: 'Pratinjau CTA Beranda' })
    const previewButton = within(preview).getByRole('button', { name: record.button_label })
    expect(previewButton.getAttribute('type')).toBe('button')

    fireEvent.click(previewButton)
    expect(ctaApi.updateHomepageCtaApi).not.toHaveBeenCalled()
    expect(ctaApi.createHomepageCtaApi).not.toHaveBeenCalled()
  })
})

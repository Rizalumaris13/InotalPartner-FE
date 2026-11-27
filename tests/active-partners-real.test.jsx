import { expect, test } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import ActivePartnersList from '../src/components/ActivePartnersList'
import { server } from './setup'

const rows = [
  {
    id: 2,
    company_name: 'CV Budi Sejahtera',
    email: 'budi@example.test',
    logo_url: '',
    created_at: '2026-11-18T10:12:07+07:00',
    project_count: 0,
    collaboration_count: 0,
    status: 'on-hold',
  },
  {
    id: 1,
    company_name: 'PT Andi Nusantara',
    email: 'andi@example.test',
    logo_url: '',
    created_at: '2026-10-19T10:12:07+07:00',
    project_count: 2,
    collaboration_count: 1,
    status: 'active',
  },
]

test('kartu menampilkan perusahaan dari API, bukan contoh, dengan proyek dan kolaborasi nyata', async () => {
  server.use(
    http.get('*/api/companies', () =>
      HttpResponse.json({ success: true, message: 'ok', data: rows }),
    ),
  )

  render(<ActivePartnersList role="admin" />)

  expect(await screen.findByText('PT Andi Nusantara')).not.toBeNull()
  expect(screen.getByText('CV Budi Sejahtera')).not.toBeNull()
  expect(screen.queryByText('PT Maju Bersama')).toBeNull()
  expect(screen.getByText('2 total')).not.toBeNull()
  expect(screen.getByText('2 proyek · 1 kolaborasi')).not.toBeNull()
  expect(screen.getByText('0 proyek · 0 kolaborasi')).not.toBeNull()
  expect(screen.getByText(/Terdaftar sejak Okt 2026/)).not.toBeNull()
  expect(screen.getByText('Active')).not.toBeNull()
  expect(screen.getByText('On Hold')).not.toBeNull()
})

test('perusahaan aktif diurutkan lebih dulu walau API mengirim terbalik', async () => {
  server.use(
    http.get('*/api/companies', () =>
      HttpResponse.json({ success: true, message: 'ok', data: rows }),
    ),
  )

  render(<ActivePartnersList role="admin" />)
  await screen.findByText('PT Andi Nusantara')

  const names = screen
    .getAllByText(/^(PT Andi Nusantara|CV Budi Sejahtera)$/)
    .map((node) => node.textContent)
  expect(names).toEqual(['PT Andi Nusantara', 'CV Budi Sejahtera'])
})

test('daftar kosong menampilkan ajakan melengkapi profil tanpa angka palsu', async () => {
  server.use(
    http.get('*/api/companies', () =>
      HttpResponse.json({ success: true, message: 'ok', data: [] }),
    ),
  )

  render(<ActivePartnersList role="admin" />)

  expect(await screen.findByText(/Belum ada perusahaan terdaftar/)).not.toBeNull()
  expect(screen.getByText('0 total')).not.toBeNull()
})

test('kegagalan API ditampilkan apa adanya dan Coba Lagi memuat ulang', async () => {
  let attempt = 0
  server.use(
    http.get('*/api/companies', () => {
      attempt += 1
      if (attempt === 1) {
        return HttpResponse.json({ success: false, message: 'Gagal mengambil daftar perusahaan' }, { status: 500 })
      }
      return HttpResponse.json({ success: true, message: 'ok', data: rows })
    }),
  )

  render(<ActivePartnersList role="admin" />)

  const alert = await screen.findByRole('alert')
  expect(within(alert).getByText('Gagal mengambil daftar perusahaan')).not.toBeNull()

  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Coba Lagi' }))

  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  expect(await screen.findByText('PT Andi Nusantara')).not.toBeNull()
  expect(attempt).toBe(2)
})

test('respons dengan bentuk tidak sesuai kontrak tidak dirender sebagai data', async () => {
  server.use(
    http.get('*/api/companies', () =>
      HttpResponse.json({
        success: true,
        message: 'ok',
        data: [{ id: 'satu', company_name: 9 }],
      }),
    ),
  )

  render(<ActivePartnersList role="admin" />)

  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toMatch(/tidak sesuai kontrak/)
})

test('akun company tidak melihat kartu admin sama sekali, tanpa memanggil API', async () => {
  let calls = 0
  server.use(
    http.get('*/api/companies', () => {
      calls += 1
      return HttpResponse.json({ success: false, message: 'Akses ditolak' }, { status: 403 })
    }),
  )

  render(<ActivePartnersList role={{ name: 'company' }} />)

  expect(screen.queryByText('Collaborating Companies')).toBeNull()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(calls).toBe(0)
})

test('operator tetap boleh melihat daftar perusahaan', async () => {
  server.use(
    http.get('*/api/companies', () =>
      HttpResponse.json({ success: true, message: 'ok', data: rows }),
    ),
  )

  render(<ActivePartnersList role="operator" />)

  expect(await screen.findByText('PT Andi Nusantara')).not.toBeNull()
})

test('403 dari backend dijelaskan sebagai akses admin, bukan pesan mentah', async () => {
  server.use(
    http.get('*/api/companies', () =>
      HttpResponse.json({ success: false, message: 'Akses ditolak: hak akses tidak mencukupi' }, { status: 403 }),
    ),
  )

  render(<ActivePartnersList role="admin" />)

  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toMatch(/hanya dapat dilihat oleh admin/)
  expect(alert.textContent).not.toMatch(/hak akses tidak mencukupi/)
})

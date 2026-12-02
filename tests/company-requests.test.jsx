import { afterEach, expect, test, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import DashboardPage from '../src/pages/DashboardPage'
import { server } from './setup'

const session = vi.hoisted(() => ({ user: null }))
vi.mock('../src/hooks/useAuth', () => ({ useAuth: () => ({ user: session.user }) }))

const project = {
  id: 51,
  user_id: 5,
  actor_id: 8,
  type: 'company_project_submitted',
  title: 'Pengajuan Proyek Berbayar Baru',
  message: 'PT Karya mengirim pengajuan proyek berbayar dan menunggu pemeriksaan.',
  data: { submission_id: 14, submission_type: 'company_project', title: 'Aplikasi Gudang', company: 'PT Karya', sender_id: 8 },
  target_type: 'company_project',
  target_key: 'companyProjects',
  target_id: '14',
  read_at: null,
  created_at: '2026-11-27T08:15:00Z',
}

const collaboration = {
  ...project,
  id: 52,
  actor_id: 9,
  type: 'company_collaboration_submitted',
  title: 'Pengajuan Kolaborasi Baru',
  message: 'PT Mitra mengirim pengajuan kolaborasi baru dan menunggu pemeriksaan.',
  data: { submission_id: 14, submission_type: 'company_collaboration', title: 'Pelatihan Mitra', company: 'PT Mitra', sender_id: 9 },
  target_type: 'company_collaboration',
  target_key: 'companyCollaborations',
  read_at: '2026-11-27T12:00:00Z',
  created_at: '2026-11-27T10:15:00Z',
}

function mockNotifications(items = []) {
  const requests = []
  server.use(
    http.get('*/api/notifications', ({ request }) => {
      const query = new URL(request.url).searchParams
      const page = Number(query.get('page') || 1)
      const limit = Number(query.get('limit') || 20)
      requests.push({ page, limit, unreadOnly: query.get('unread_only') })
      return HttpResponse.json({
        success: true,
        data: items.slice((page - 1) * limit, page * limit),
        meta: { page, limit, total: items.length, total_pages: Math.ceil(items.length / limit) },
      })
    }),
    http.get('*/api/notifications/unread-count', () => HttpResponse.json({ success: true, data: { count: 1 } })),
  )
  return requests
}

function renderDashboard(role, initialSubPage = 'changePassword') {
  session.user = { id: 5, full_name: 'Akun Uji', role }
  return render(<DashboardPage initialSubPage={initialSubPage} />)
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

test.each(['admin', { name: 'super_admin' }])('staf %j membuka pengajuan Proyek dan Kolaborasi dari sidebar', async (role) => {
  mockNotifications([collaboration, project])
  const user = userEvent.setup()
  renderDashboard(role)

  await user.click(screen.getByRole('button', { name: 'Pengajuan Masuk' }))
  const page = within(screen.getByRole('main'))
  expect(await page.findByRole('heading', { name: 'Pengajuan Masuk' })).not.toBeNull()
  expect(await page.findByText('Aplikasi Gudang')).not.toBeNull()
  expect(page.getByText('PT Karya')).not.toBeNull()
  expect(page.getByText('Pelatihan Mitra')).not.toBeNull()
  expect(page.getByText('PT Mitra')).not.toBeNull()
  expect(page.getByText(/Setujui dan Tolak belum tersedia/)).not.toBeNull()
})

test.each([project, collaboration])('notifikasi $type menuju Pengajuan Masuk untuk admin', async (notification) => {
  mockNotifications([notification])
  const marked = []
  server.use(http.patch('*/api/notifications/:id/read', ({ params }) => {
    marked.push(params.id)
    return HttpResponse.json({ success: true })
  }))
  const user = userEvent.setup()
  renderDashboard('admin')

  await user.click(screen.getByRole('button', { name: 'Notifikasi' }))
  await user.click(await screen.findByText(notification.title))

  expect(await within(screen.getByRole('main')).findByText(notification.data.title)).not.toBeNull()
  expect(window.location.hash).toBe('#dashboard/companyRequests')
  expect(marked).toEqual(notification.read_at ? [] : [String(notification.id)])
})

const receipt = {
  ...project,
  id: 53,
  actor_id: undefined,
  title: 'Pengajuan Berhasil Dikirim',
  data: { ...project.data, title: 'Pengajuan dari akun sendiri' },
}

test('notifikasi konfirmasi company tetap membuka Proyek miliknya', async () => {
  mockNotifications([receipt])
  server.use(
    http.get('*/api/company/projects', () => HttpResponse.json({ success: true, data: [] })),
    http.patch('*/api/notifications/:id/read', () => HttpResponse.json({ success: true })),
  )
  const user = userEvent.setup()
  renderDashboard('company')

  await user.click(screen.getByRole('button', { name: 'Notifikasi' }))
  await user.click(await screen.findByText(receipt.title))

  expect(await within(screen.getByRole('main')).findByRole('heading', { name: 'Proyek', exact: true })).not.toBeNull()
  expect(window.location.hash).toBe('#dashboard/companyProjects')
})

test.each(['company', 'operator', 'guest'])('role %s tidak punya akses Pengajuan Masuk lewat tautan langsung', async (role) => {
  const requests = mockNotifications([project])
  renderDashboard(role, 'companyRequests')

  expect(screen.queryByRole('button', { name: 'Pengajuan Masuk' })).toBeNull()
  const page = within(screen.getByRole('main'))
  expect(page.getByText(/hanya tersedia untuk Admin dan Super Admin/)).not.toBeNull()
  expect(page.queryByText(project.data.title)).toBeNull()
  // Company masih boleh memuat dropdown notifikasi miliknya, bukan daftar pengajuan.
  expect(requests.every(({ limit }) => limit === 20)).toBe(true)
})

test('menampilkan pengajuan dari halaman notifikasi lama tanpa memasukkan konfirmasi milik sendiri', async () => {
  const unrelated = Array.from({ length: 101 }, (_, index) => ({
    ...receipt,
    id: 1000 + index,
    type: 'system_alert',
    data: {},
  }))
  const requests = mockNotifications([receipt, ...unrelated, collaboration, project])
  renderDashboard('admin', 'companyRequests')

  const page = within(screen.getByRole('main'))
  expect(await page.findByText('Aplikasi Gudang')).not.toBeNull()
  expect(page.getByText('Pelatihan Mitra')).not.toBeNull()
  expect(page.queryByText(receipt.data.title)).toBeNull()
  expect(page.getAllByRole('listitem')).toHaveLength(2)
  expect(requests.some(({ page, unreadOnly }) => page > 1 && !unreadOnly)).toBe(true)
})

test('respons yang jumlahnya tidak cocok bukan daftar kosong; muat ulang bisa pulih', async () => {
  mockNotifications([])
  let invalidResponse = true
  server.use(http.get('*/api/notifications', ({ request }) => {
    const limit = Number(new URL(request.url).searchParams.get('limit'))
    return HttpResponse.json({
      success: true,
      data: [],
      meta: { page: 1, limit, total: invalidResponse && limit > 20 ? 1 : 0, total_pages: invalidResponse && limit > 20 ? 1 : 0 },
    })
  }))
  const user = userEvent.setup()
  renderDashboard('super_admin', 'companyRequests')

  const page = within(screen.getByRole('main'))
  expect((await page.findByRole('alert')).textContent).toContain('Gagal memuat pengajuan')
  invalidResponse = false
  await user.click(page.getByRole('button', { name: 'Muat ulang' }))
  expect(await page.findByText('Belum ada pengajuan di notifikasi akun Anda.')).not.toBeNull()
  expect(page.queryByRole('alert')).toBeNull()
})

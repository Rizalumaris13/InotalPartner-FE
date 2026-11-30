import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import ChangePasswordPage from '../src/pages/ChangePasswordPage'
import PasswordField from '../src/components/PasswordField'

vi.mock('../src/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { full_name: 'Perusahaan Uji', email: 'company@example.test', role: 'company' },
  }),
}))
vi.mock('../src/api/users', () => ({ changePasswordApi: vi.fn() }))

afterEach(cleanup)

test('desain panel keamanan menampilkan petunjuk dan identitas akun yang sedang masuk', () => {
  render(<ChangePasswordPage />)
  expect(screen.getByRole('heading', { name: 'Keamanan Akun' })).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Ubah Password' })).toBeTruthy()
  expect(screen.getByText('Minimal 8 karakter')).toBeTruthy()
  expect(screen.getByText('Campur huruf & angka')).toBeTruthy()
  expect(screen.getByText('Jangan pakai ulang')).toBeTruthy()
  expect(screen.getByText('Perusahaan Uji')).toBeTruthy()
  expect(screen.getByText('company@example.test')).toBeTruthy()
})

test('gaya input bisa disesuaikan per halaman tanpa mengubah tampilan default PasswordField', () => {
  const props = { label: 'Password Uji', value: '', visible: false, onChange: vi.fn(), onToggle: vi.fn() }
  const view = render(<PasswordField {...props} />)
  const originalClasses = screen.getByLabelText('Password Uji').className
  view.rerender(<PasswordField {...props} inputClassName="input-panel-uji" />)
  expect(screen.getByLabelText('Password Uji').className).toBe('input-panel-uji')
  view.rerender(<PasswordField {...props} />)
  expect(screen.getByLabelText('Password Uji').className).toBe(originalClasses)
})

import schema from '../contracts/homepageCta.schema.json'

export const DEFAULT_HOMEPAGE_CTA = Object.freeze({ ...schema.default })
export const HOMEPAGE_CTA_RULES = schema.properties
export const HOMEPAGE_CTA_FIELDS = schema.required
export const HOMEPAGE_CTA_ROLES = schema['x-http'].roles

// Pilihan tujuan tombol CTA. `value` harus ada di enum kontrak backend.
export const HOMEPAGE_CTA_TARGETS = [
  { value: 'register', label: 'Halaman Registrasi' },
  { value: 'tentang', label: 'Tentang Kami' },
  { value: 'kontak', label: 'Hubungi Kami' },
  { value: 'program', label: 'Program' },
  { value: 'partnership', label: 'Kemitraan' },
]

export const HOMEPAGE_CTA_LABELS = {
  title: 'Judul utama',
  description: 'Deskripsi',
  button_label: 'Label tombol',
  button_target: 'Tujuan tombol',
  logo_url: 'URL logo',
}

export const HOMEPAGE_CTA_TEXT_FIELDS = ['title', 'description', 'button_label']
export const HOMEPAGE_CTA_HELP = {
  title: 'Tampil sebagai judul besar di kartu CTA beranda.',
  description: 'Satu sampai tiga baris di bawah judul.',
  button_label: 'Teks di dalam tombol, mis. GABUNG SEKARANG.',
  button_target: 'Halaman yang dibuka saat tombol diklik.',
  logo_url: 'Kosongkan untuk menampilkan kotak logo bawaan. Unggah lewat tombol di bawah.',
}

export const HOMEPAGE_CTA_NAV = {
  key: 'homeCTA',
  group: 'CTA Beranda',
  label: 'Pengaturan CTA',
  roles: HOMEPAGE_CTA_ROLES,
}

import {
  SlidersHorizontal,
  MessageSquareQuote,
  Sparkles,
  Briefcase,
  Handshake,
  Megaphone,
  ChevronRight,
  ExternalLink,
} from 'lucide-react'

const HOMEPAGE_SHORTCUT_ITEMS = [
  {
    key: 'listSlider',
    title: 'Slider',
    description: 'Kelola banner slider halaman Beranda.',
    icon: SlidersHorizontal,
  },
  {
    key: 'listTestimonial',
    title: 'Testimoni',
    description: 'Kelola testimoni pada halaman Beranda.',
    icon: MessageSquareQuote,
  },
  {
    key: 'homeJoinCards',
    title: 'Mengapa Bergabung',
    description: 'Kelola alasan dan keunggulan bergabung.',
    icon: Sparkles,
  },
  {
    key: 'homeServices',
    title: 'Layanan Kami',
    description: 'Kelola daftar layanan pada Beranda.',
    icon: Briefcase,
  },
  {
    key: 'partners',
    title: 'Kemitraan',
    description: 'Kelola daftar logo dan mitra pada bagian Kemitraan Beranda.',
    icon: Handshake,
  },
  {
    key: 'homeCTA',
    title: 'CTA Beranda',
    description: 'Kelola bagian ajakan bergabung di Beranda.',
    icon: Megaphone,
  },
]

export default function HomepageManagementPage({ onNavigate, onSelectNav }) {
  return (
    <div className="w-full space-y-6">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-100">
        <div>
          <nav className="flex items-center gap-1.5 text-xs text-gray-500 mb-1" aria-label="Breadcrumb">
            <button
              type="button"
              onClick={() => onSelectNav?.('dashboard')}
              className="hover:text-gray-900 transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <ChevronRight size={12} className="text-gray-400" />
            <span className="text-gray-900 font-medium">Beranda</span>
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">Beranda</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Kelola seluruh konten yang ditampilkan pada halaman utama website.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate?.('landing')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors shadow-xs self-start sm:self-auto cursor-pointer"
        >
          <ExternalLink size={14} className="text-gray-500" />
          <span>Lihat Halaman Publik</span>
        </button>
      </div>

      {/* ── Shortcut Management Cards (Grid responsif sama dengan About) ───── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {HOMEPAGE_SHORTCUT_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectNav?.(item.key)}
              className="group relative flex flex-col justify-between p-4 bg-white rounded-xl border border-gray-100 shadow-xs hover:border-sky-200 hover:shadow-sm transition-all duration-200 text-left cursor-pointer min-h-[128px]"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center transition-colors group-hover:bg-sky-500 group-hover:text-white">
                    <Icon size={18} strokeWidth={2} />
                  </div>
                  <ChevronRight size={14} className="text-gray-300 group-hover:text-sky-500 transition-colors" />
                </div>
                <h2 className="text-sm font-semibold text-gray-900 group-hover:text-sky-600 transition-colors">
                  {item.title}
                </h2>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

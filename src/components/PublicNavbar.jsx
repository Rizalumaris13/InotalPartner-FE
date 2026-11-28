import { useState } from 'react'
import { Menu, X, Sun, Moon } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

export default function PublicNavbar({ onNavigate, activePage, scrolled }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  const navLinks = [
    { label: 'Home',        page: 'landing'      },
    { label: 'About',       page: 'tentang'      },
    { label: 'Programs',    page: 'program'      },
    { label: 'Events',      page: 'event'        },
    { label: 'News',        page: 'berita'       },
    { label: 'Articles',    page: 'artikel'      },
    { label: 'Partnership', page: 'partnership'  },
    { label: 'Contact',     page: 'kontak'       },
  ]

  const handleNav = (page) => {
    setMenuOpen(false)
    onNavigate?.(page)
  }

  const isHero = activePage === 'landing'
  const transparent = isHero && !scrolled && !menuOpen

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        transparent
          ? 'bg-transparent border-transparent'
          : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-sky-100 dark:border-slate-800 shadow-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

        <button
          className="flex items-center gap-2 cursor-pointer"
          onClick={() => handleNav('landing')}
        >
          <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center">
            <span className="text-white font-extrabold text-xs tracking-tight">IN</span>
          </div>
          <span className={`font-extrabold text-lg tracking-tight transition-colors ${
            transparent ? 'text-white' : 'text-gray-900 dark:text-white'
          }`}>
            INOTAL <span className="text-sky-400">PARTNER</span>
          </span>
        </button>

        <div className="hidden xl:flex items-center gap-6 text-sm font-medium">
          {navLinks.map(({ label, page }) => (
            <button
              key={page}
              onClick={() => handleNav(page)}
              className={`transition-colors cursor-pointer ${
                activePage === page
                  ? 'text-sky-400 font-semibold'
                  : transparent
                    ? 'text-white/80 hover:text-white'
                    : 'text-gray-500 dark:text-slate-300 hover:text-sky-500 dark:hover:text-sky-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="hidden xl:flex items-center gap-3">
          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Beralih ke Light Mode" : "Beralih ke Dark Mode"}
            className={`p-2 rounded-lg border transition-all cursor-pointer ${
              transparent
                ? 'text-white border-white/30 hover:border-white/60 hover:bg-white/10'
                : 'text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:text-sky-500 dark:hover:text-sky-400 hover:border-sky-300 dark:hover:border-slate-600'
            }`}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
          </button>

          <button
            onClick={() => handleNav('login')}
            className={`text-sm font-medium px-4 py-2 rounded-lg border transition-all cursor-pointer ${
              transparent
                ? 'text-white border-white/30 hover:border-white/60 hover:bg-white/10'
                : 'text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:text-sky-500 dark:hover:text-sky-400 hover:border-sky-300 dark:hover:border-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => handleNav('register')}
            className="text-sm bg-sky-500 hover:bg-sky-600 text-white px-5 py-2.5 rounded-lg transition-colors font-semibold cursor-pointer"
          >
            Join Us
          </button>
        </div>

        <div className="flex xl:hidden items-center gap-2">
          {/* Dark Mode Toggle Mobile */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Beralih ke Light Mode" : "Beralih ke Dark Mode"}
            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
              transparent
                ? 'text-white border-white/30'
                : 'text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700'
            }`}
          >
            {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
          </button>

          <button
            className={`transition-colors p-1 cursor-pointer ${transparent ? 'text-white' : 'text-gray-500 dark:text-slate-300'}`}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="xl:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto bg-white dark:bg-slate-900 border-t border-sky-100 dark:border-slate-800 px-6 py-4 flex flex-col gap-3 text-sm text-gray-600 dark:text-slate-300">
          {navLinks.map(({ label, page }) => (
            <button
              key={page}
              onClick={() => handleNav(page)}
              className={`text-left py-1 font-medium transition-colors cursor-pointer ${
                activePage === page ? 'text-sky-500 font-semibold' : 'hover:text-sky-500 dark:hover:text-sky-400'
              }`}
            >
              {label}
            </button>
          ))}
          <hr className="border-sky-100 dark:border-slate-800 my-1" />
          <button
            onClick={() => handleNav('login')}
            className="text-left text-gray-700 dark:text-slate-200 font-medium cursor-pointer"
          >
            Sign In
          </button>
          <button
            onClick={() => handleNav('register')}
            className="bg-sky-500 text-white px-4 py-2 rounded-lg w-fit font-semibold text-sm cursor-pointer"
          >
            Join Us
          </button>
        </div>
      )}
    </nav>
  )
}

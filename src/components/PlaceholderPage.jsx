import { createElement } from 'react'
import { LayoutDashboard } from 'lucide-react'
import { navItems } from '../data/sidebarNavItems'

export default function PlaceholderPage({ activeNav }) {
  // Cari di top-level navItems
  let item = navItems.find((nav) => nav.key === activeNav)

  // Jika tidak ditemukan, cari di subItems atau subGroups
  if (!item) {
    for (const nav of navItems) {
      if (nav.subItems) {
        const found = nav.subItems.find((s) => s.key === activeNav)
        if (found) {
          item = { ...found, icon: nav.icon }
          break
        }
      }
      if (nav.subGroups) {
        for (const group of nav.subGroups) {
          const found = group.items?.find((s) => s.key === activeNav)
          if (found) {
            item = { ...found, icon: nav.icon }
            break
          }
        }
      }
      if (item) break
    }
  }

  return (
    <div className="flex flex-col items-center rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
      <div className="w-16 h-16 rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-100 dark:border-sky-900/60 flex items-center justify-center mb-4">
        {createElement(item?.icon || LayoutDashboard, {
          size: 28,
          className: 'text-sky-400',
        })}
      </div>
      <h2 className="text-lg font-bold text-gray-800 dark:text-slate-100 mb-1">
        {item?.label || activeNav}
      </h2>
      <p className="text-sm text-gray-400 dark:text-slate-400 max-w-xs">
        Halaman ini sedang dalam pengembangan. Fitur akan tersedia setelah selesai disiapkan.
      </p>
    </div>
  )
}
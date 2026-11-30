import { useState, useRef, useEffect, useCallback } from 'react'
import {
  Menu,
  ChevronRight,
  ChevronDown,
  User,
  Key,
  Settings,
  LogOut,
  Bell,
  CheckCheck,
  Handshake,
  Briefcase,
  TrendingUp,
  ClipboardList,
  Moon,
  Sun,
} from 'lucide-react'
import { navItems } from '../data/sidebarNavItems'
import { JOIN_SECTION_NAV_GROUP } from '../data/homepageJoinSection'
import { ABOUT_INTRO_NAV } from '../data/aboutIntro'
import { HOMEPAGE_SERVICES_NAV } from '../data/homepageServices'
import { ABOUT_EMPOWERING_NAV } from '../data/aboutEmpowering'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { useNotificationSSE } from '../hooks/useNotificationSSE'
import {
  getMyNotificationsApi,
  getMyUnreadCountApi,
  markNotificationAsReadApi,
  markAllNotificationsAsReadApi,
} from '../api/notifications'

// Data dummy awal notifikasi (aktivitas akun & kemitraan)
const INITIAL_NOTIFICATIONS = [
  {
    id: 1,
    title: 'Pengajuan Kemitraan Diterima',
    description: 'Proposal kemitraan strategis Anda telah disetujui oleh tim Inotal Partner.',
    time: '10 menit yang lalu',
    unread: true,
  },
  {
    id: 2,
    title: 'Verifikasi Dokumen Profil',
    description: 'Dokumen legalitas profil perusahaan Anda berhasil diverifikasi.',
    time: '1 jam yang lalu',
    unread: true,
  },
  {
    id: 3,
    title: 'Undangan Kolaborasi Baru',
    description: 'Ada 1 program kolaborasi inovasi baru yang sesuai dengan industri Anda.',
    time: '3 jam yang lalu',
    unread: true,
  },
  {
    id: 4,
    title: 'Pembaruan Kebijakan Kemitraan',
    description: 'Kami telah memperbarui syarat dan ketentuan kemitraan tahun 2026.',
    time: 'Kemarin',
    unread: false,
  },
  {
    id: 5,
    title: 'Selamat Datang di Inotal Partner',
    description: 'Akun Anda telah aktif. Jelajahi fitur dan peluang kemitraan sekarang.',
    time: '3 hari yang lalu',
    unread: false,
  },
]

export default function Topbar({
  activeNav,
  setSidebarOpen,
  user: userProp,
  setActiveNav,
  onNavigate,
  onNotificationNavigate,
}) {
  const { user: authUser, role: authRole, logout } = useAuth()
  const { theme, isDark, toggleTheme } = useTheme()
  const user = userProp || authUser
  const currentRole =
    (typeof user?.role === 'object' ? user?.role?.name : user?.role) ||
    authRole ||
    'guest'
  const isGuestRole = currentRole === 'guest'
  const isCompany = currentRole === 'company'
  const isAdminOrSuperAdmin = currentRole === 'admin' || currentRole === 'super_admin'
  const isServerNotificationRole = isCompany || isAdminOrSuperAdmin

  // State notifikasi
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)
  const [serverNotifications, setServerNotifications] = useState([])
  const [serverUnreadCount, setServerUnreadCount] = useState(0)
  const [notifOpen, setNotifOpen] = useState(false)
  const notifRef = useRef(null)

  const fetchServerNotifications = useCallback(async () => {
    if (!isServerNotificationRole) return
    try {
      const [listRes, countRes] = await Promise.all([
        getMyNotificationsApi({ page: 1, limit: 20 }),
        getMyUnreadCountApi(),
      ])
      if (listRes?.data) {
        setServerNotifications(listRes.data)
      }
      if (countRes?.data?.count !== undefined) {
        setServerUnreadCount(Number(countRes.data.count))
      }
    } catch {
      // Abaikan error background fetch jika session belum siap
    }
  }, [isServerNotificationRole])

  // Fetch awal saat komponen dimuat atau role berubah
  useEffect(() => {
    if (isServerNotificationRole) {
      fetchServerNotifications()
    }
  }, [isServerNotificationRole, fetchServerNotifications])

  // Real-time SSE listener: dengarkan notifikasi baru dan update data secara instan
  useNotificationSSE({
    enabled: isServerNotificationRole && !!localStorage.getItem('inotal_token'),
    onNotification: useCallback(() => {
      fetchServerNotifications()
    }, [fetchServerNotifications]),
  })

  const unreadCount = isServerNotificationRole
    ? serverUnreadCount
    : notifications.filter((n) => n.unread).length

  const handleMarkAllAsRead = async () => {
    if (isServerNotificationRole) {
      try {
        await markAllNotificationsAsReadApi()
        setServerNotifications((prev) =>
          prev.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() }))
        )
        setServerUnreadCount(0)
      } catch (err) {
        console.error('Gagal menandai semua notifikasi:', err)
      }
    } else {
      setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })))
    }
  }

  const handleNotificationClick = async (item) => {
    if (isServerNotificationRole) {
      if (!item.read_at) {
        try {
          await markNotificationAsReadApi(item.id)
          setServerNotifications((prev) =>
            prev.map((n) => (n.id === item.id ? { ...n, read_at: new Date().toISOString() } : n))
          )
          setServerUnreadCount((prev) => Math.max(0, prev - 1))
        } catch (err) {
          console.error('Gagal menandai notifikasi sebagai dibaca:', err)
        }
      }
      // Arahkan ke halaman pengajuan dengan deep-link ke detail jika tersedia
      if (item.target_key) {
        const targetId = item.target_id || null
        if (onNotificationNavigate) {
          // Gunakan callback khusus yang mendukung deep-link ke detail entry
          onNotificationNavigate(item.target_key, targetId)
        } else {
          setActiveNav?.(item.target_key)
        }
        setNotifOpen(false)
      }
    } else {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
      )
    }
  }

  // Profile dropdown state
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    setDropdownOpen(false)
    if (logout) {
      logout()
    } else {
      localStorage.removeItem('inotal_token')
      localStorage.removeItem('inotal_user')
    }
    onNavigate?.('login')
  }

  const handleMenuClick = (navKey) => {
    setDropdownOpen(false)
    setActiveNav?.(navKey)
  }

  const initials = user?.full_name?.slice(0, 2).toUpperCase() || '??'
  const displayName = user?.full_name || 'Guest User'
  const getActiveLabel = () => {
    if (activeNav === 'dashboard') return 'Dashboard'
    if (activeNav === 'profile') return 'Profil'
    if (activeNav === 'changePassword') return 'Change Password'
    if (activeNav === 'settings') return 'Pengaturan Aplikasi'
    if (activeNav === 'about') return 'About'
    if (activeNav === 'formAboutMember') return 'About / Form Member'
    if (activeNav === 'listAbout') return 'About / Tim Kami'
    if (activeNav === 'createAbout') return 'About / Tambah Tim Kami'
    if (activeNav === 'listVideo') return 'About / Video Profil'
    if (activeNav === 'createVideo') return 'About / Tambah Video'
    if (activeNav === 'videoSetting') return 'About / Deskripsi Video'
    if (activeNav === 'listVideoHighlight') return 'About / Poin Video'
    if (activeNav === 'createVideoHighlight') return 'About / Tambah Poin Video'
    if (activeNav === 'listStatistic') return 'About / Statistik'
    if (activeNav === 'createStatistic') return 'About / Tambah Statistik'
    if (activeNav === 'listFAQ') return 'About / FAQ'
    if (activeNav === 'createFAQ') return 'About / Tambah FAQ'
    if (activeNav === 'listJoinInvitation') return 'About / Ajakan Bergabung'
    if (activeNav === 'createJoinInvitation') return 'About / Tambah Ajakan Bergabung'

    if (activeNav === 'aboutEmpowering') return 'About / Memberdayakan Bisnis'
    if (activeNav === 'aboutCards') return 'About / Memberdayakan Bisnis'
    if (activeNav === 'createAboutCard') return 'About / Memberdayakan Bisnis / Form Kartu'

    const empoweringItem = ABOUT_EMPOWERING_NAV.subItems.find((item) => item.key === activeNav)
    if (empoweringItem) return `About / ${empoweringItem.label}`

    const joinItem = JOIN_SECTION_NAV_GROUP.items.find((item) => item.key === activeNav)
    if (joinItem) return `Home Page / ${JOIN_SECTION_NAV_GROUP.label} / ${joinItem.label}`

    if (activeNav === ABOUT_INTRO_NAV.key) {
      return `${ABOUT_INTRO_NAV.parent} / ${ABOUT_INTRO_NAV.group} / ${ABOUT_INTRO_NAV.label}`
    }

    if (activeNav === HOMEPAGE_SERVICES_NAV.key) {
      return `${HOMEPAGE_SERVICES_NAV.parent} / ${HOMEPAGE_SERVICES_NAV.group} / ${HOMEPAGE_SERVICES_NAV.label}`
    }

    for (const item of navItems) {
      if (item.key === activeNav) return item.label
      if (item.subItems) {
        const sub = item.subItems.find((s) => s.key === activeNav)
        if (sub) return `${item.label} / ${sub.label}`
      }
      if (item.subGroups) {
        for (const group of item.subGroups) {
          if (group.items) {
            for (const sub of group.items) {
              if (sub.key === activeNav) return `${item.label} / ${group.label} / ${sub.label}`
              if (sub.isSubGroup && sub.items) {
                const nested = sub.items.find((n) => n.key === activeNav)
                if (nested) return `${item.label} / ${group.label} / ${sub.label} / ${nested.label}`
              }
            }
          }
        }
      }
    }

    return activeNav
  }

  return (
    <header className="h-14 bg-white dark:bg-slate-900 border-b border-sky-100 dark:border-slate-800 flex items-center justify-between px-5 shrink-0 transition-colors duration-200">
      <div className="flex items-center gap-3">
        <button
          className="lg:hidden text-gray-400 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu size={20} />
        </button>
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-400 dark:text-slate-500">
          <span>Home</span>
          <ChevronRight size={12} />
          <span className="text-gray-700 dark:text-slate-200 font-medium capitalize">
            {getActiveLabel()}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Notification Dropdown (untuk role guest, company, admin, super_admin) */}
        {(isGuestRole || isServerNotificationRole) && (
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifikasi"
              aria-expanded={notifOpen}
              className={`relative p-2 rounded-lg transition-colors focus:outline-none ${
                notifOpen
                  ? 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-slate-800'
                  : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-[10px] font-bold text-white leading-none shadow-sm">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl shadow-[0_4px_24px_-4px_rgba(0,0,0,0.12)] dark:shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                {/* Header Notifikasi */}
                <div className="px-4 py-2.5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-gray-800 dark:text-slate-100">Notifikasi</h3>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400">
                        {unreadCount} baru
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllAsRead}
                      className="text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 flex items-center gap-1 transition-colors"
                    >
                      <CheckCheck size={14} />
                      <span>Tandai dibaca</span>
                    </button>
                  )}
                </div>

                {/* List Notifikasi */}
                <div className="max-h-80 overflow-y-auto divide-y divide-gray-50 dark:divide-slate-800/60">
                  {isServerNotificationRole ? (
                    serverNotifications.length === 0 ? (
                      <div className="py-8 text-center text-gray-400 dark:text-slate-500 text-xs">
                        Tidak ada notifikasi saat ini
                      </div>
                    ) : (
                      serverNotifications.map((item) => {
                        const isUnread = !item.read_at
                        const isCollab = item.type === 'company_collaboration_submitted'
                        const isProj = item.type === 'company_project_submitted'
                        const isInvest = item.type === 'company_investment_submitted'
                        const isJob = item.type === 'company_job_vacancy_submitted'
                        return (
                          <div
                            key={item.id}
                            onClick={() => handleNotificationClick(item)}
                            className={`p-3.5 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                              isUnread ? 'bg-sky-50/40 dark:bg-sky-950/30' : ''
                            }`}
                          >
                            <div className="mt-1 shrink-0">
                              {isCollab ? (
                                <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                                  <Handshake size={14} />
                                </span>
                              ) : isProj ? (
                                <span className="grid h-7 w-7 place-items-center rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
                                  <Briefcase size={14} />
                                </span>
                              ) : isInvest ? (
                                <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
                                  <TrendingUp size={14} />
                                </span>
                              ) : isJob ? (
                                <span className="grid h-7 w-7 place-items-center rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
                                  <ClipboardList size={14} />
                                </span>
                              ) : (
                                <div
                                  className={`w-2 h-2 rounded-full mt-2.5 ${
                                    isUnread ? 'bg-sky-500' : 'bg-transparent'
                                  }`}
                                />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <p
                                  className={`text-xs ${
                                    isUnread
                                      ? 'font-bold text-gray-900 dark:text-slate-100'
                                      : 'font-medium text-gray-700 dark:text-slate-300'
                                  }`}
                                >
                                  {item.title}
                                </p>
                                {isUnread && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                                )}
                              </div>
                              <p className="text-[11.5px] leading-relaxed text-gray-500 dark:text-slate-400 mt-1 line-clamp-2 break-words">
                                {item.message}
                              </p>
                              <span className="inline-block text-[10px] font-medium text-gray-400 dark:text-slate-500 mt-1.5">
                                {item.created_at ? new Date(item.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : ''}
                              </span>
                            </div>
                          </div>
                        )
                      })
                    )
                  ) : notifications.length === 0 ? (
                    <div className="py-8 text-center text-gray-400 dark:text-slate-500 text-xs">
                      Tidak ada notifikasi saat ini
                    </div>
                  ) : (
                    notifications.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleNotificationClick(item)}
                        className={`p-3.5 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                          item.unread ? 'bg-sky-50/40 dark:bg-sky-950/30' : ''
                        }`}
                      >
                        <div
                          className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                            item.unread ? 'bg-sky-500' : 'bg-transparent'
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-xs ${
                              item.unread
                                ? 'font-bold text-gray-900 dark:text-slate-100'
                                : 'font-medium text-gray-700 dark:text-slate-300'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="text-[11.5px] leading-relaxed text-gray-500 dark:text-slate-400 mt-1 line-clamp-2 break-words">
                            {item.description}
                          </p>
                          <span className="inline-block text-[10px] font-medium text-gray-400 dark:text-slate-500 mt-1.5">
                            {item.time}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer Dropdown Notifikasi */}
                <div className="px-4 py-2 border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 text-center">
                  <span className="text-[11px] text-gray-400 dark:text-slate-500">
                    {isAdminOrSuperAdmin
                      ? 'Pemberitahuan Sistem & Pengajuan'
                      : isCompany
                      ? 'Status Pengajuan & Aktivitas Kemitraan'
                      : 'Aktivitas Akun & Kemitraan'}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Global Dark Mode Toggle (Moon / Sun) */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          title={isDark ? 'Mode Terang' : 'Mode Gelap'}
          className="p-2 rounded-lg text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus:outline-none cursor-pointer"
        >
          {isDark ? (
            <Sun size={18} className="text-amber-400 transition-transform duration-200 hover:rotate-45" />
          ) : (
            <Moon size={18} className="text-slate-600 dark:text-slate-300 transition-transform duration-200 hover:-rotate-12" />
          )}
        </button>

        {/* User profile dropdown (Shopee-style) */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2.5 py-1 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus:outline-none"
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
          >
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={displayName}
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-sky-500 flex items-center justify-center shrink-0">
                <span className="text-white text-xs font-bold">{initials}</span>
              </div>
            )}

            <span className="hidden md:inline-block text-xs font-medium text-gray-700 dark:text-slate-200 max-w-[140px] truncate">
              {displayName}
            </span>

            <ChevronDown
              size={14}
              className={`text-gray-400 dark:text-slate-500 transition-transform duration-200 ${
                dropdownOpen ? 'rotate-180 text-sky-500 dark:text-sky-400' : ''
              }`}
            />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-[0_4px_24px_-4px_rgba(0,0,0,0.12)] dark:shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              {/* User quick info in dropdown */}
              <div className="px-4 py-2.5 border-b border-gray-100 dark:border-slate-800 mb-1">
                <p className="text-xs font-semibold text-gray-800 dark:text-slate-100 truncate" title={displayName}>
                  {displayName}
                </p>
                <p className="text-[11px] text-gray-400 dark:text-slate-500 truncate" title={user?.email}>
                  {user?.email || 'No email available'}
                </p>
              </div>

              {/* 1. Profile */}
              <button
                type="button"
                onClick={() => handleMenuClick('profile')}
                className="w-full flex items-center gap-3 px-4 py-2 text-xs font-medium text-gray-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-sky-600 dark:hover:text-sky-400 transition-colors text-left"
              >
                <User size={15} className="text-gray-400 dark:text-slate-500" />
                <span>Profile</span>
              </button>

              {/* 2. Change Password */}
              <button
                type="button"
                onClick={() => handleMenuClick('changePassword')}
                className="w-full flex items-center gap-3 px-4 py-2 text-xs font-medium text-gray-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-sky-600 dark:hover:text-sky-400 transition-colors text-left"
              >
                <Key size={15} className="text-gray-400 dark:text-slate-500" />
                <span>Change Password</span>
              </button>

              {/* 3. Application Settings */}
              <button
                type="button"
                onClick={() => handleMenuClick('settings')}
                className="w-full flex items-center gap-3 px-4 py-2 text-xs font-medium text-gray-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-sky-600 dark:hover:text-sky-400 transition-colors text-left"
              >
                <Settings size={15} className="text-gray-400 dark:text-slate-500" />
                <span>Application Settings</span>
              </button>

              {/* Divider */}
              <div className="my-1 border-t border-gray-100 dark:border-slate-800" />

              {/* 4. Log Out */}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2 text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 transition-colors text-left"
              >
                <LogOut size={15} className="text-red-500" />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

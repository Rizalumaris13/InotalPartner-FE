import {
  LayoutDashboard, Building2, Users, Settings, Pin, House,
  MessageSquare, Info, PanelsTopLeft,
} from 'lucide-react'
import { PAGE_BANNER_PAGES, PAGE_BANNER_ROLES } from './pageBanners'
import { COMPANY_MENUS, COMPANY_ROLES } from './companyInputs'

export const navItems = [
  { key: 'dashboard', label: 'Dashboard',     icon: LayoutDashboard, roles: ['super_admin','admin','operator','company','guest'] },
  {
    key: 'company', label: 'Input Company', icon: Building2, roles: COMPANY_ROLES,
    subItems: COMPANY_MENUS.map(({ key, label }) => ({ key, label })),
  },
  {
    key: 'post',
    label: 'Post',
    icon: Pin,
    roles: ['super_admin','admin','operator'],
    subItems: [
      { key: 'createPost', label: 'Create Post' },
      { key: 'listPost',   label: 'List Post' },
    ],
  },
  { key: 'contact',   label: 'Kontak',        icon: MessageSquare,   roles: ['super_admin','admin','operator'] },
  { key: 'companySubmissions', label: 'Company Submissions', icon: Building2, roles: ['super_admin','admin'] },
  {
    key: 'home',
    label: 'Home Page',
    icon: House,
    roles: ['super_admin','admin'],
  },
  {
    key: 'about',
    label: 'About',
    icon: Info,
    roles: ['super_admin','admin'],
  },
  { key: 'users',     label: 'Users',         icon: Users,           roles: ['super_admin','admin'] },
  {
    key: 'pageBanners',
    label: 'Banner Halaman',
    icon: PanelsTopLeft,
    roles: PAGE_BANNER_ROLES,
    subItems: PAGE_BANNER_PAGES.map((page) => ({
      key: page.navKey,
      label: page.name,
    })),
  },
  { key: 'settings',  label: 'Settings',      icon: Settings,        roles: ['super_admin','admin','operator','company','guest'] },
]

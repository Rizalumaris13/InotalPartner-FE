import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'
import MonthlyActivityChart from '../components/MonthlyActivityChart'
import ServiceDistributionChart from '../components/ServiceDistributionChart'
import ActivePartnersList from '../components/ActivePartnersList'
import CollaborationProjectsList from '../components/CollaborationProjectsList'
import PlaceholderPage from '../components/PlaceholderPage'
import ProfilePage from './ProfilePage'
import AdminCompanySubmissionsPage from './AdminCompanySubmissionsPage'
import ChangePasswordPage from './ChangePasswordPage'
import UserPage from './UserPage'
import CreatePost from './CreatePost'
import PostList from './PostListPage'
import CreateSlider from './CreateSlider'
import ListSliderPage from './ListSliderPage'
import FormTestimonialPage from './FormTestimonialPage'
import ListTestimonialPage from './ListTestimonialPage'
import FormJoinInvitationPage from './FormJoinInvitationPage'
import ListJoinInvitationPage from './ListJoinInvitationPage'
import FormStatisticPage from './FormStatisticPage'
import ListStatisticPage from './ListStatisticPage'
import CreateAboutPage from './CreateAboutPage'
import ListAboutPage from './ListAboutPage'
import FormTeamMemberPage from './FormTeamMemberPage'
import FormVideoPage from './FormVideoPage'
import ListVideoPage from './ListVideoPage'
import FormFAQPage from './FormFAQPage'
import ListFAQPage from './ListFAQPage'
import FormVideoSettingPage from './FormVideoSettingPage'
import FormVideoHighlightPage from './FormVideoHighlightPage'
import ListVideoHighlightPage from './ListVideoHighlightPage'
import KontakInboxPage from './KontakInboxPage'
import KemitraanPage from './KemitraanPage'
import KartuTentangPage from './KartuTentangPage'
import FormAboutCardPage from './FormAboutCardPage'
import AboutEmpoweringPage from './AboutEmpoweringPage'
import AboutIntroPage from './AboutIntroPage'
import AboutManagementPage from './AboutManagementPage'
import HomepageManagementPage from './HomepageManagementPage'
import PageBannerPage from './PageBannerPage'
import HomepageJoinImagesPage from './HomepageJoinImagesPage'
import HomepageJoinCardsPage from './HomepageJoinCardsPage'
import HomepageServicesPage from './HomepageServicesPage'
import HomepageCtaPage from './HomepageCtaPage'
import { PAGE_BANNER_PAGES } from '../data/pageBanners'
import CompanyInputPage from './CompanyInputPage'
import AdminReviewDialog from '../components/AdminReviewDialog'

import { useAuth } from '../hooks/useAuth'

const EDITOR_ROUTES = {
  post: { form: 'createPost', list: 'listPost' },
  slider: { form: 'createSlider', list: 'listSlider' },
  testimonial: { form: 'createTestimonial', list: 'listTestimonial' },
  joinInvitation: { form: 'createJoinInvitation', list: 'listJoinInvitation' },
  statistic: { form: 'createStatistic', list: 'listStatistic' },
  member: { form: 'formAboutMember', list: 'listAbout' },
  aboutCard: { form: 'createAboutCard', list: 'aboutCards' },
  video: { form: 'createVideo', list: 'listVideo' },
  highlight: { form: 'createVideoHighlight', list: 'listVideoHighlight' },
  faq: { form: 'createFAQ', list: 'listFAQ' },
}
const EMPTY_EDITING = Object.fromEntries(Object.keys(EDITOR_ROUTES).map((kind) => [kind, null]))

export default function DashboardPage({ onNavigate, initialSubPage = null }) {
  const [activeNav, setActiveNav] = useState(() => initialSubPage || 'dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [editing, setEditing] = useState(EMPTY_EDITING)
  // Deep-link dari klik notifikasi: { key: 'companyCollaborations', id: '42' }
  const [companyInitialView, setCompanyInitialView] = useState(null)
  // Target review pengajuan untuk Admin/Super Admin saat klik notifikasi
  const [adminReviewTarget, setAdminReviewTarget] = useState(null)
  const {
    post: editingPost,
    slider: editingSlider,
    testimonial: editingTestimonial,
    joinInvitation: editingJoinInvitation,
    statistic: editingStatistic,
    member: editingMember,
    aboutCard: editingAboutCard,
    video: editingVideo,
    highlight: editingHighlight,
    faq: editingFAQ,
  } = editing
  const { user } = useAuth()

  // Sinkronkan activeNav jika initialSubPage berubah (misal dari popstate / hashchange tombol Back/Forward)
  useEffect(() => {
    const isFormRoute = Object.values(EDITOR_ROUTES).some((r) => r.form === initialSubPage)
    if (initialSubPage && initialSubPage !== activeNav) {
      if (!isFormRoute) {
        setEditing(EMPTY_EDITING)
      }
      setActiveNav(initialSubPage)
    } else if (!initialSubPage && activeNav !== 'dashboard') {
      setEditing(EMPTY_EDITING)
      setActiveNav('dashboard')
    }
  }, [initialSubPage])

  const handleNav = (key, { preserveEditing = false } = {}) => {
    if (!preserveEditing) {
      setEditing(EMPTY_EDITING)
    }
    setActiveNav(key)
    const targetHash = key === 'dashboard' ? 'dashboard' : `dashboard/${key}`
    if (window.location.hash !== `#${targetHash}`) {
      window.location.hash = targetHash
    }
  }

  // Dipanggil dari Topbar saat notifikasi diklik — navigasi langsung ke detail entry
  const COMPANY_NAV_KEYS = ['companyCollaborations', 'companyProjects', 'companyInvestments', 'companyJobs', 'companyInternships']
  const handleNotificationNavigate = (targetKey, targetId) => {
    const roleName = typeof user?.role === 'object' ? user?.role?.name : user?.role
    const isAdminOrSuperAdmin = roleName === 'admin' || roleName === 'super_admin'

    if (COMPANY_NAV_KEYS.includes(targetKey)) {
      if (isAdminOrSuperAdmin && targetId) {
        // Admin / Super Admin: Buka modal review detail pengajuan secara read-only
        setAdminReviewTarget({ module: targetKey, id: String(targetId) })
      } else {
        // Company role: arahkan ke sub-halaman company dan buka modal detail
        setCompanyInitialView(targetId ? { key: targetKey, id: String(targetId) } : null)
        handleNav(targetKey)
      }
    } else {
      setCompanyInitialView(null)
      handleNav(targetKey)
    }
  }

  const selectRecord = (kind, value) => {
    setEditing((current) => (
      Object.is(current[kind], value) ? current : { ...current, [kind]: value }
    ))
  }

  const beginEdit = (kind, value) => {
    selectRecord(kind, value)
    handleNav(EDITOR_ROUTES[kind].form, { preserveEditing: true })
  }

  const finishEditing = (kind) => {
    selectRecord(kind, null)
    handleNav(EDITOR_ROUTES[kind].list)
  }

  const finishEdit = () => finishEditing('post')
  const finishEditSlider = () => finishEditing('slider')
  const finishEditTestimonial = () => finishEditing('testimonial')
  const finishEditJoinInvitation = () => finishEditing('joinInvitation')
  const finishEditStatistic = () => finishEditing('statistic')
  const handleEditJoinInvitation = (item) => beginEdit('joinInvitation', item)
  const handleEditStatistic = (statistic) => beginEdit('statistic', statistic)
  const finishEditMember = () => finishEditing('member')
  const finishEditAboutCard = () => finishEditing('aboutCard')
  const finishEditVideo = () => finishEditing('video')
  const finishEditHighlight = () => finishEditing('highlight')
  const finishEditFAQ = () => finishEditing('faq')
  const handleEditMember = (member) => beginEdit('member', member)
  const addMember = () => beginEdit('member', null)

  const renderContent = () => {
    switch (activeNav) {
      case 'dashboard':
        return (
          <>
            <div className="mb-6">
              <h1 className="text-xl font-extrabold text-gray-900 dark:text-white tracking-tight">Dashboard Overview</h1>
              <p className="text-sm text-gray-400 dark:text-slate-500 mt-0.5">Monitor partnership activities and ongoing projects.</p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-5 mb-5">
              <MonthlyActivityChart />
              <ServiceDistributionChart />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
              <ActivePartnersList role={user?.role} />
              <CollaborationProjectsList />
            </div>
          </>
        )
      case 'profile':
        return <ProfilePage />
      case 'changePassword':
        return <ChangePasswordPage />
      case 'company':
      case 'companyInternships':
      case 'companyInvestments':
      case 'companyJobs':
      case 'companyCollaborations':
      case 'companyProjects':
        return (
          <CompanyInputPage
            activeNav={activeNav === 'company' ? 'companyInternships' : activeNav}
            role={user?.role}
            onNavigateProfile={() => handleNav('profile')}
            initialView={companyInitialView}
          />
        )
      case 'users':
        return <UserPage />

      case 'contact':
        return <KontakInboxPage />

      case 'companySubmissions':
        return <AdminCompanySubmissionsPage />

      case 'partners':
        return <KemitraanPage role={user?.role} />

      case 'home':
      case 'slider':
        return (
          <HomepageManagementPage
            onNavigate={onNavigate}
            onSelectNav={handleNav}
            role={user?.role}
          />
        )

      case 'about':
        return (
          <AboutManagementPage
            onNavigate={onNavigate}
            onSelectNav={handleNav}
            role={user?.role}
          />
        )

      case 'aboutCards':
        return (
          <KartuTentangPage
            role={user?.role}
            onAddNew={() => beginEdit('aboutCard', null)}
            onEdit={(card) => beginEdit('aboutCard', card)}
          />
        )

      case 'createAboutCard':
        return (
          <FormAboutCardPage
            key={editingAboutCard ? `edit-card-${editingAboutCard.id}` : 'new-card'}
            card={editingAboutCard}
            onFinish={finishEditAboutCard}
            onOpenList={finishEditAboutCard}
          />
        )

      case 'aboutEmpowering':
        return (
          <KartuTentangPage
            role={user?.role}
            onAddNew={() => beginEdit('aboutCard', null)}
            onEdit={(card) => beginEdit('aboutCard', card)}
          />
        )

      case 'aboutIntro':
        return <AboutIntroPage role={user?.role} />

      case 'bannerTentang':
      case 'bannerEvent':
      case 'bannerBerita':
      case 'bannerArtikel':
      case 'bannerKontak':
        return (
          <PageBannerPage
            key={activeNav}
            pageKey={PAGE_BANNER_PAGES.find((page) => page.navKey === activeNav)?.key}
            role={user?.role}
          />
        )
        
      case 'createPost':
        return (
          <CreatePost
            // Key memaksa form direset setiap kali beralih antar post yang diedit atau ke post baru
            key={editingPost ? `edit-${editingPost.post.id}` : 'new'}
            editingPost={editingPost}
            onFinishEdit={finishEdit}
          />
        )
        
      case 'listPost':
        return <PostList onEdit={(postType, post) => beginEdit('post', { postType, post })} />

      case 'homeJoinImages':
        return <HomepageJoinImagesPage role={user?.role} />

      case 'homeJoinCards':
        return <HomepageJoinCardsPage role={user?.role} />

      case 'homeServices':
        return <HomepageServicesPage role={user?.role} />

      case 'homeCTA':
        return <HomepageCtaPage role={user?.role} />

      case 'createSlider':
        return (
          <CreateSlider
            key={
              editingSlider
                ? `edit-slider-${editingSlider.id}`
                : 'new-slider'
            }
            editingSlider={editingSlider}
            onFinishEdit={finishEditSlider}
            onOpenList={finishEditSlider}
          />
        )

      case 'listSlider':
        return (
          <ListSliderPage
            onAddNew={() => beginEdit('slider', null)}
            onEdit={(slider) => beginEdit('slider', slider)}
          />
        )

      case 'createTestimonial':
        return (
          <FormTestimonialPage
            key={editingTestimonial ? `edit-testi-${editingTestimonial.id}` : 'new-testi'}
            editingTestimonial={editingTestimonial}
            onFinish={finishEditTestimonial}
            onOpenList={finishEditTestimonial}
          />
        )

      case 'listTestimonial':
        return (
          <ListTestimonialPage
            onAddNew={() => beginEdit('testimonial', null)}
            onEdit={(testimonial) => beginEdit('testimonial', testimonial)}
          />
        )

      case 'createJoinInvitation':
      case 'createHomeCTA':
        return (
          <FormJoinInvitationPage
            key={editingJoinInvitation ? `edit-join-${editingJoinInvitation.id}` : 'new-join'}
            editingCTA={editingJoinInvitation}
            onFinish={finishEditJoinInvitation}
            onOpenList={finishEditJoinInvitation}
          />
        )

      case 'listJoinInvitation':
      case 'listHomeCTA':
        return (
          <ListJoinInvitationPage
            onAddNew={() => beginEdit('joinInvitation', null)}
            onEdit={handleEditJoinInvitation}
          />
        )

      case 'createStatistic':
        return (
          <FormStatisticPage
            key={editingStatistic ? `edit-stat-${editingStatistic.id}` : 'new-stat'}
            editingStatistic={editingStatistic}
            onFinish={finishEditStatistic}
            onOpenList={finishEditStatistic}
          />
        )

      case 'listStatistic':
        return (
          <ListStatisticPage
            onAddNew={() => beginEdit('statistic', null)}
            onEdit={handleEditStatistic}
          />
        )

      case 'createAbout':
        return (
          <FormTeamMemberPage
            key="new-member-createAbout"
            editingMember={null}
            onFinish={finishEditMember}
            onOpenList={finishEditMember}
          />
        )

      case 'listAbout':
        return (
          <ListAboutPage
            onAddNew={addMember}
            onEdit={handleEditMember}
          />
        )

      case 'formAboutMember':
        return (
          <FormTeamMemberPage
            key={editingMember ? `edit-member-${editingMember.id}` : 'new-member'}
            editingMember={editingMember}
            onFinish={finishEditMember}
            onOpenList={finishEditMember}
          />
        )

      case 'createVideo':
        return (
          <FormVideoPage
            key={editingVideo ? `edit-video-${editingVideo.id}` : 'new-video'}
            editingVideo={editingVideo}
            onFinish={finishEditVideo}
            onOpenList={finishEditVideo}
          />
        )

      case 'listVideo':
        return (
          <ListVideoPage
            onAddNew={() => beginEdit('video', null)}
            onEdit={(video) => beginEdit('video', video)}
          />
        )

      case 'videoSetting':
        return <FormVideoSettingPage />

      case 'createVideoHighlight':
        return (
          <FormVideoHighlightPage
            key={editingHighlight ? 'edit-highlight-' + editingHighlight.id : 'new-highlight'}
            editingHighlight={editingHighlight}
            onFinish={finishEditHighlight}
            onOpenList={finishEditHighlight}
          />
        )

      case 'listVideoHighlight':
        return (
          <ListVideoHighlightPage
            onAddNew={() => beginEdit('highlight', null)}
            onEdit={(highlight) => beginEdit('highlight', highlight)}
          />
        )

      case 'createFAQ':
        return (
          <FormFAQPage
            key={editingFAQ ? `edit-faq-${editingFAQ.id}` : 'new-faq'}
            editingFAQ={editingFAQ}
            onFinish={finishEditFAQ}
            onOpenList={finishEditFAQ}
          />
        )

      case 'listFAQ':
        return (
          <ListFAQPage
            onAddNew={() => beginEdit('faq', null)}
            onEdit={(faq) => beginEdit('faq', faq)}
          />
        )

      default:
        return <PlaceholderPage activeNav={activeNav} />
    }
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 font-sans overflow-hidden transition-colors duration-200">
      
      <Sidebar 
        user={user} 
        activeNav={activeNav} 
        setActiveNav={handleNav}
        sidebarOpen={sidebarOpen} 
        setSidebarOpen={setSidebarOpen} 
        onNavigate={onNavigate} 
      />
      
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Topbar 
          activeNav={activeNav} 
          setSidebarOpen={setSidebarOpen} 
          user={user}
          setActiveNav={handleNav}
          onNavigate={onNavigate}
          onNotificationNavigate={handleNotificationNavigate}
        />

        <main className="flex-1 overflow-y-auto p-5 lg:p-6 bg-slate-50 dark:bg-slate-950 text-gray-900 dark:text-slate-100 transition-colors duration-200">
          {renderContent()}
        </main>
      </div>

      {adminReviewTarget && (
        <AdminReviewDialog
          module={adminReviewTarget.module}
          submissionId={adminReviewTarget.id}
          onClose={() => setAdminReviewTarget(null)}
        />
      )}
    </div>
  )
}

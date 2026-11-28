import PublicNavbar from "../../components/PublicNavbar"

export default function PartnershipPage({ onNavigate }) {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 pt-[68px] font-sans">
        <PublicNavbar onNavigate={onNavigate} activePage="partnership" />
        <div className="mx-3 mt-6 flex flex-col items-center rounded-2xl border border-sky-100 dark:border-slate-800 bg-sky-50 dark:bg-sky-950/40/40 px-6 py-12 text-center md:mx-4">
            <p className="text-sky-500 text-xs font-bold tracking-[0.2em] uppercase mb-3">
                Page
            </p>
            <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-4">Partnership</h1>
            <p className="text-gray-400 dark:text-slate-400 text-base max-w-sm">
                This page is currently under development.
            </p>
            <button
                onClick={() => onNavigate?.('landing')}
                className="mt-8 text-sm text-sky-500 hover:text-sky-600 font-semibold transition-colors"
            >
                ← Back to Home
            </button>
        </div>
    </div>
  )
}
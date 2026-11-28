import { resolveImageUrl } from '../api/posts'

// Renderer bersama untuk bagian CTA beranda: dipakai LandingPage publik dan
// pratinjau editor admin, supaya markup serta gayanya tidak pernah menyimpang.
export default function HomepageCtaSection({ configuration, onNavigate, preview = false }) {
  const { title, description, button_label: buttonLabel, button_target: buttonTarget, logo_url: logoUrl } = configuration
  const logo = resolveImageUrl(logoUrl || '')

  const handleClick = () => {
    if (preview) return
    onNavigate?.(buttonTarget)
  }

  return (
    <section className={preview ? 'relative px-6 pb-12 md:pb-16 bg-gray-50 dark:bg-slate-900' : 'relative px-6 pb-12 md:pb-16 bg-gray-50 dark:bg-slate-900 overflow-hidden'}>
      <div
        className="absolute inset-0 opacity-50 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(#cbd5e1 2px, transparent 2px)',
          backgroundSize: '30px 30px',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto bg-white dark:bg-slate-950 rounded-[2rem] shadow-2xl border border-gray-100 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between p-6 md:p-10 lg:p-12 gap-8">
        <div className="w-full md:w-3/5 flex flex-col items-center md:items-start text-center md:text-left">
          {title && (
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-[#0f172a] dark:text-white leading-tight mb-5">
              {title}
            </h2>
          )}

          {description && (
            <p className="text-gray-500 dark:text-slate-400 text-base md:text-lg leading-relaxed mb-8 max-w-lg">
              {description}
            </p>
          )}

          {buttonLabel && (
            <button
              type="button"
              onClick={handleClick}
              className="bg-sky-500 hover:bg-sky-600 text-white font-bold px-10 py-3.5 rounded-xl transition-all shadow-lg shadow-sky-500/30 text-sm tracking-wide"
            >
              {buttonLabel}
            </button>
          )}
        </div>

        <div className="w-full md:w-2/5 flex justify-center md:justify-end">
          {logo ? (
            <div className="w-48 h-48 sm:w-56 sm:h-56 bg-gray-900 rounded-lg transform rotate-12 flex items-center justify-center shadow-lg overflow-hidden">
              <img
                src={logo}
                alt={title ? `Logo ${title}` : 'Logo INOTAL Partner'}
                className="w-full h-full object-contain p-6 rotate-[-12deg]"
                loading="lazy"
              />
            </div>
          ) : (
            <div className="w-48 h-48 sm:w-56 sm:h-56 bg-gray-900 rounded-lg transform rotate-12 flex items-center justify-center shadow-lg">
              <span className="text-white font-bold rotate-[-12deg]">
                Logo Placeholder
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

import React from 'react'

/**
 * Skeleton Table Loader yang fleksibel untuk tabel dashboard/CMS
 * Digunakan untuk menggantikan spinner/teks loading sederhana
 */
export function SkeletonTable({ rows = 5, cols = 4, className = '' }) {
  return (
    <div className={`p-4 space-y-4 animate-pulse ${className}`}>
      {/* Table Header Placeholder */}
      <div className="flex gap-4 pb-3 border-b border-gray-100">
        {[...Array(cols)].map((_, i) => (
          <div
            key={`th-${i}`}
            className="h-4 bg-slate-200 rounded"
            style={{ width: i === 0 ? '30%' : `${70 / (cols - 1)}%` }}
          />
        ))}
      </div>

      {/* Table Row Placeholders */}
      {[...Array(rows)].map((_, r) => (
        <div key={`tr-${r}`} className="flex items-center gap-4 py-3 border-b border-gray-50 last:border-b-0">
          {[...Array(cols)].map((_, c) => (
            <div
              key={`td-${r}-${c}`}
              className="h-4 bg-slate-100 rounded"
              style={{
                width: c === 0 ? '30%' : `${70 / (cols - 1)}%`,
                opacity: 0.9 - r * 0.1,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * Skeleton Card Loader untuk tampilan grid kartu admin/dashboard
 */
export function SkeletonCards({ count = 3, className = '' }) {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse ${className}`}>
      {[...Array(count)].map((_, i) => (
        <div
          key={`card-${i}`}
          className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs space-y-4"
        >
          <div className="h-40 w-full bg-slate-100 rounded-xl" />
          <div className="h-4 w-3/4 bg-slate-200 rounded" />
          <div className="space-y-2">
            <div className="h-3.5 w-full bg-slate-100 rounded" />
            <div className="h-3.5 w-5/6 bg-slate-100 rounded" />
          </div>
          <div className="flex justify-between items-center pt-2">
            <div className="h-3 w-16 bg-slate-200 rounded" />
            <div className="h-8 w-20 bg-slate-200 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Skeleton Form Loader untuk form editor CMS
 */
export function SkeletonForm({ fields = 4, className = '' }) {
  return (
    <div className={`p-6 space-y-6 animate-pulse max-w-3xl mx-auto bg-white rounded-2xl border border-gray-100 ${className}`}>
      <div className="space-y-2">
        <div className="h-6 w-48 bg-slate-200 rounded-lg" />
        <div className="h-4 w-72 bg-slate-100 rounded" />
      </div>

      <div className="space-y-5 pt-4">
        {[...Array(fields)].map((_, i) => (
          <div key={`form-fld-${i}`} className="space-y-2">
            <div className="h-3.5 w-28 bg-slate-200 rounded" />
            <div className={`w-full bg-slate-100 rounded-xl ${i === fields - 1 ? 'h-28' : 'h-10'}`} />
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
        <div className="h-10 w-24 bg-slate-100 rounded-xl" />
        <div className="h-10 w-32 bg-slate-200 rounded-xl" />
      </div>
    </div>
  )
}

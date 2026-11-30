import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts'
import { RefreshCw, AlertCircle, PieChart as PieIcon } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { getCompanyServiceDistributionApi } from '../api/dashboard'

const PIE_COLORS = [
  '#0ea5e9',
  '#38bdf8',
  '#7dd3fc',
  '#0284c7',
  '#0369a1',
  '#075985',
  '#bae6fd',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
]

export default function ServiceDistributionChart() {
  const { isDark } = useTheme()
  const [data, setData] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDistribution = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await getCompanyServiceDistributionApi()
      const rawData = res?.data || []
      // Recharts butuh key name & value
      const formatted = rawData.map((item) => ({
        name: item.name,
        value: item.count,
        percentage: item.percentage,
      }))
      setData(formatted)
      setTotal(res?.total ?? formatted.reduce((acc, curr) => acc + curr.value, 0))
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal memuat distribusi bidang layanan.'
      setError(msg)
      setData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDistribution()
  }, [])

  const legendTextColor = isDark ? '#94a3b8' : '#64748b'
  const tooltipContentStyle = isDark
    ? {
        fontSize: 12,
        borderRadius: 10,
        backgroundColor: '#0f172a',
        border: '1px solid #1e293b',
        boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
        color: '#f8fafc',
      }
    : {
        fontSize: 12,
        borderRadius: 10,
        backgroundColor: '#ffffff',
        border: '1px solid #e0f2fe',
        boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
        color: '#0f172a',
      }

  const tooltipItemStyle = isDark
    ? { color: '#38bdf8' }
    : { color: '#0369a1' }

  return (
    <div className="xl:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-sky-100 dark:border-slate-800 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <p className="text-xs font-semibold text-sky-500 dark:text-sky-400 uppercase tracking-widest mb-1">Service Distribution</p>
          <h2 className="text-base font-bold text-gray-900 dark:text-white">Company Industry Distribution</h2>
          <p className="text-xs text-gray-400 dark:text-slate-400 mt-0.5">Distribution of registered companies by business field</p>
        </div>
        {total > 0 && (
          <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 border border-sky-100 dark:border-sky-800 px-2 py-0.5 rounded-full whitespace-nowrap">
            {total} entitas
          </span>
        )}
      </div>

      {loading ? (
        <div className="h-[220px] flex flex-col items-center justify-center gap-2 text-gray-400 dark:text-slate-500">
          <RefreshCw size={24} className="animate-spin text-sky-500" />
          <p className="text-xs">Memuat data distribusi layanan...</p>
        </div>
      ) : error ? (
        <div className="h-[220px] flex flex-col items-center justify-center gap-2 p-4 text-center">
          <AlertCircle size={24} className="text-red-500 dark:text-red-400" />
          <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
          <button
            type="button"
            onClick={fetchDistribution}
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
          >
            <RefreshCw size={12} />
            Coba lagi
          </button>
        </div>
      ) : data.length === 0 ? (
        <div className="h-[220px] flex flex-col items-center justify-center gap-2 text-gray-400 dark:text-slate-500 p-4 text-center">
          <PieIcon size={32} className="text-sky-300 dark:text-slate-600" />
          <p className="text-xs font-medium">Belum ada data bidang usaha / layanan yang terdaftar.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="45%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={3}
              dataKey="value"
              stroke={isDark ? '#0f172a' : '#ffffff'}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Legend
              iconType="circle"
              iconSize={7}
              formatter={(value) => <span style={{ fontSize: 10, color: legendTextColor }}>{value}</span>}
            />
            <Tooltip
              formatter={(value, name, item) => [
                `${value} perusahaan (${Number(item?.payload?.percentage || 0).toFixed(1)}%)`,
                'Jumlah',
              ]}
              contentStyle={tooltipContentStyle}
              itemStyle={tooltipItemStyle}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}

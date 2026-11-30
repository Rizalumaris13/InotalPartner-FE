import { useState, useEffect } from 'react'
import { Building2, AlertCircle, RefreshCw } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useTheme } from '../hooks/useTheme'
import { getCompanyRegistrationTrendsApi } from '../api/dashboard'

const defaultMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const CustomBarTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-sky-100 dark:border-slate-800 rounded-xl px-4 py-2.5 shadow-lg">
        <p className="text-xs text-gray-400 dark:text-slate-400 mb-0.5">{label}</p>
        <p className="text-sm font-bold text-sky-600 dark:text-sky-400">{payload[0].value} perusahaan</p>
      </div>
    )
  }
  return null
}

export default function MonthlyActivityChart() {
  const { isDark } = useTheme()
  const currentYear = new Date().getFullYear()
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [chartData, setChartData] = useState([])
  const [totalRegistrations, setTotalRegistrations] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchTrends = async (year) => {
    setLoading(true)
    setError('')
    try {
      const res = await getCompanyRegistrationTrendsApi(year)
      const data = res?.data || []
      // Pastikan 12 bulan selalu ada
      const formatted = defaultMonths.map((m) => {
        const found = data.find((d) => d.month === m)
        return {
          month: m,
          registrations: found ? found.count : 0,
        }
      })
      setChartData(formatted)
      setTotalRegistrations(res?.total ?? formatted.reduce((acc, curr) => acc + curr.registrations, 0))
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal memuat tren registrasi perusahaan.'
      setError(msg)
      setChartData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTrends(selectedYear)
  }, [selectedYear])

  const gridColor = isDark ? 'rgba(51, 65, 85, 0.4)' : '#f0f9ff'
  const tickColor = isDark ? '#64748b' : '#94a3b8'
  const cursorFill = isDark ? 'rgba(30, 41, 59, 0.6)' : '#f0f9ff'

  return (
    <div className="xl:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-sky-100 dark:border-slate-800 p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
        <div>
          <p className="text-xs font-semibold text-sky-500 dark:text-sky-400 uppercase tracking-widest mb-1">Monthly Activity</p>
          <h2 className="text-base font-bold text-gray-900 dark:text-white">Company Registration Trends</h2>
          <p className="text-xs text-gray-400 dark:text-slate-400 mt-0.5">Number of registered companies per month</p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <select
            aria-label="Pilih Tahun"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="text-xs font-semibold bg-sky-50 dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-slate-700 rounded-xl px-2.5 py-1 outline-none focus:ring-1 focus:ring-sky-400 transition"
          >
            {[currentYear, currentYear - 1, currentYear - 2].map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1.5 text-xs text-sky-600 dark:text-sky-400 font-semibold bg-sky-50 dark:bg-sky-950/60 border border-sky-100 dark:border-sky-800 px-2.5 py-1 rounded-full whitespace-nowrap">
            <Building2 size={12} />
            Total: {totalRegistrations}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-[220px] flex flex-col items-center justify-center gap-2 text-gray-400 dark:text-slate-500">
          <RefreshCw size={24} className="animate-spin text-sky-500" />
          <p className="text-xs">Memuat data registrasi perusahaan...</p>
        </div>
      ) : error ? (
        <div className="h-[220px] flex flex-col items-center justify-center gap-2 p-4 text-center">
          <AlertCircle size={24} className="text-red-500 dark:text-red-400" />
          <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
          <button
            type="button"
            onClick={() => fetchTrends(selectedYear)}
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
          >
            <RefreshCw size={12} />
            Coba lagi
          </button>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} barSize={18} margin={{ top: 0, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomBarTooltip />} cursor={{ fill: cursorFill }} />
            <Bar dataKey="registrations" fill="#38bdf8" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}

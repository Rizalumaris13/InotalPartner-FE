export default function EditorTextField({ id, label, value, onChange, maxLength, textarea, type = 'text', error, help }) {
  const describedBy = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ')
  const input = {
    id,
    value,
    onChange: (event) => onChange(event.target.value),
    maxLength,
    'aria-invalid': Boolean(error),
    'aria-describedby': describedBy || undefined,
    className: 'mt-2 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-800 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 dark:focus:ring-sky-950/40',
  }

  return (
    <div>
      <label htmlFor={id} className="text-xs font-semibold text-gray-600 dark:text-slate-300">{label}</label>
      {textarea ? <textarea {...input} rows={3} /> : <input {...input} type={type} />}
      {help && <p id={`${id}-help`} className="mt-1 text-xs text-gray-400 dark:text-slate-500">{help}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
}

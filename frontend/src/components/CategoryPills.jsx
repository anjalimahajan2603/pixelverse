export default function CategoryPills({ categories = [], active, onChange }) {
  const items = ['', ...(Array.isArray(categories) ? categories : [])]
  return (
    <div className="no-scrollbar -mx-1 flex gap-gutter-sm overflow-x-auto px-1 pb-1">
      {items.map((item) => {
        const selected = active === item
        return (
          <button
            key={item || 'all'}
            type="button"
            onClick={() => onChange(item)}
            aria-pressed={selected}
            className={`shrink-0 rounded-full border px-gutter-md py-2 font-label text-label-lg transition duration-state-change ease-state-change ${
              selected
                ? 'border-primary-container bg-primary-container text-on-primary-container'
                : 'border-outline-variant bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
            }`}
          >
            {item || 'All'}
          </button>
        )
      })}
    </div>
  )
}

export default function CategoryPills({ categories = [], active, onChange }) {
  const items = ['', ...(Array.isArray(categories) ? categories : [])]
  return (
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {items.map((item) => {
        const selected = active === item
        return (
          <button
            key={item || 'all'}
            type="button"
            onClick={() => onChange(item)}
            aria-pressed={selected}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              selected
                ? 'border-accent bg-accent text-neutral-950'
                : 'border-line bg-surface text-muted hover:border-accent/40 hover:text-ink'
            }`}
          >
            {item || 'All'}
          </button>
        )
      })}
    </div>
  )
}

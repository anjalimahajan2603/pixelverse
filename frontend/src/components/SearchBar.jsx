import Icon from './Icon'

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search photos, creators, tags...',
  ariaLabel = 'Search photos',
  className = '',
  inputClassName = '',
}) {
  function handleSubmit(event) {
    event.preventDefault()
    onSubmit?.()
  }
  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={`relative flex w-full items-center rounded-full border border-outline-variant bg-surface-container px-gutter-md py-2 transition-colors duration-state-change ease-state-change focus-within:border-primary ${className}`}
    >
      <Icon name="search" className="mr-gutter-sm text-body-lg text-outline" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-0 ${inputClassName}`}
      />
    </form>
  )
}

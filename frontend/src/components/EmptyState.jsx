import Icon from './Icon'

export default function EmptyState({ title, description, action, icon = 'photo_library' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-outline-variant bg-surface-container-low px-gutter-lg py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-high text-primary">
        <Icon name={icon} className="text-headline-md" />
      </div>
      <h3 className="mt-4 font-headline text-title-lg text-on-surface">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-md font-body text-body-md text-on-surface-variant">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

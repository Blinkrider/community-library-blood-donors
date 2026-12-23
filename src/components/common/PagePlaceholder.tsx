type PagePlaceholderProps = {
  title: string
  description: string
  phase: string
}

/**
 * Phase 1 only wires up routing and the shared layout -- the real content for
 * each page arrives in its own phase (see docs/progress.md). This keeps every
 * route navigable and legible in the meantime instead of a blank screen.
 */
export function PagePlaceholder({ title, description, phase }: PagePlaceholderProps) {
  return (
    <div className="mx-auto max-w-prose px-4 py-16 text-center sm:px-6">
      <p className="font-body text-sm text-gold">{phase}</p>
      <h1 className="mt-2 font-display text-3xl text-ink sm:text-4xl">{title}</h1>
      <p className="mt-4 font-body text-ink-soft">{description}</p>
    </div>
  )
}

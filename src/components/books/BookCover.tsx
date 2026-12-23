import { useState } from 'react'
import { BookOpen } from 'lucide-react'

type BookCoverProps = {
  title: string
  coverUrl: string | null
  className?: string
}

export function BookCover({ title, coverUrl, className = 'aspect-[3/4] w-full' }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false)

  if (coverUrl && !imgFailed) {
    return (
      <img
        src={coverUrl}
        alt={title}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`${className} rounded-sm border border-line object-cover bg-paper-dim`}
      />
    )
  }

  return (
    <div
      className={`${className} flex flex-col items-center justify-center rounded-sm border border-line bg-paper-dim/70 p-4 text-center text-teal`}
      aria-hidden="true"
    >
      <BookOpen className="size-8 opacity-60" />
      <span className="mt-2 line-clamp-2 font-display text-sm text-ink-soft">{title}</span>
    </div>
  )
}

import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-prose px-4 py-20 text-center sm:px-6">
      <h1 className="font-display text-3xl text-ink">পৃষ্ঠাটি পাওয়া যায়নি</h1>
      <p className="mt-3 font-body text-ink-soft">
        আপনি যে পৃষ্ঠাটি খুঁজছেন তা হয়তো সরিয়ে ফেলা হয়েছে বা ঠিকানাটি ভুল।
      </p>
      <Link to="/" className="mt-6 inline-block font-body text-teal underline">
        হোমপেজে ফিরে যান
      </Link>
    </div>
  )
}

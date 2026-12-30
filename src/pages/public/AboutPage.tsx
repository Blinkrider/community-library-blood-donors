import { useState } from 'react'
import { ChevronDown, ChevronUp, MapPin, Phone } from 'lucide-react'

const dawahActivities = [
  'সাপ্তাহিক ও মাসিক দারস (কিতাব ভিত্তিক ও বিষয়ভিত্তিক দারস)',
  'লাইব্রেরি পরিচালনা',
  'মাসিক সেমিনার ও প্রশিক্ষণ (দিনব্যাপী কোর্স বা বিষয়ভিত্তিক আলোচনা)',
  'প্রশ্নোত্তর পর্ব',
  'অনলাইন দাওয়াহ কার্যক্রম',
  'শিক্ষা ও গবেষণা কার্যক্রম',
  'সামাজিক কার্যক্রম',
]

export function AboutPage() {
  const [creedOpen, setCreedOpen] = useState(true)

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="border-b border-line pb-8">
        <p className="font-body text-sm text-gold">কেন্দ্র পরিচিতি</p>
        <h1 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
          ইবনে উসাইমীন দাওয়াহ্ ও গাইডেন্স সেন্টার
        </h1>
        <p className="mt-1 font-body text-base text-teal" lang="ar" dir="rtl">
          مرکز ابن عثیمین للدعوۃ والإرشاد
        </p>
        <p className="mt-4 max-w-prose font-body text-base leading-8 text-ink-soft">
          ইবনে উসাইমীন দাওয়াহ্ ও গাইডেন্স সেন্টার কুমিল্লা ভিত্তিক একটি অরাজনৈতিক ও অলাভজনক ইসলামী
          প্রতিষ্ঠান, যা প্রতিষ্ঠিত হয়েছে ২০২৪ সালে প্রখ্যাত আলেম শাইখ ড. আবু বকর জাকারিয়া (হফি.)-এর
          দিকনির্দেশনায়।
        </p>
      </header>

      <section aria-labelledby="goal-heading" className="mt-10">
        <h2 id="goal-heading" className="font-display text-2xl text-ink">
          ১. আমাদের লক্ষ্য
        </h2>
        <div className="mt-4 max-w-prose space-y-4 font-body text-base leading-8 text-ink-soft">
          <p>
            তাওহীদ ও সহীহ সুন্নাহর আলোকে একটি জ্ঞানভিত্তিক সমাজ গঠন করা, যেখানে প্রতিটি মুসলিম
            ব্যক্তি কুরআন ও সুন্নাহ অনুসারে জীবন পরিচালনা করতে পারে।
          </p>
          <p>
            এই কেন্দ্রটি এমন একটি প্ল্যাটফর্ম, যেখানে ইসলামী শিক্ষা, দাওয়াহ, গবেষণা, এবং
            সমাজসেবামূলক কার্যক্রম একত্রে পরিচালিত হয়। আমরা চেষ্টা করি আল্লাহর দীনকে জ্ঞানের আলো,
            দাওয়াহর চেতনা এবং আমলের বাস্তবতার মাধ্যমে মানুষের কাছে পৌঁছে দিতে — যেন জ্ঞান, ইমান ও
            আমল একসাথে সমাজে পরিবর্তন আনে।
          </p>
        </div>
      </section>

      <section aria-labelledby="activities-heading" className="mt-10">
        <h2 id="activities-heading" className="font-display text-2xl text-ink">
          ২. আমাদের দাওয়াহ কার্যক্রমসমূহ
        </h2>
        <ul className="mt-4 max-w-prose list-disc space-y-2.5 pl-5 font-body text-base leading-7 text-ink-soft">
          {dawahActivities.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="creed-heading" className="mt-10 border border-line bg-paper p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id="creed-heading" className="font-display text-2xl text-ink">
            ৩. আমাদের বিশ্বাস (২৪ দফা)
          </h2>
          <button
            type="button"
            aria-expanded={creedOpen}
            aria-controls="creed-content"
            onClick={() => setCreedOpen((open) => !open)}
            className="inline-flex items-center gap-1 rounded-sm border border-line px-3 py-1.5 font-body text-xs text-ink-soft hover:border-teal hover:text-teal"
          >
            {creedOpen ? (
              <>
                <span>সংকুচিত করুন</span>
                <ChevronUp className="size-4" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>বিস্তারিত দেখুন</span>
                <ChevronDown className="size-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        {creedOpen && (
          <div id="creed-content" className="mt-4 max-w-prose font-body text-sm leading-7 text-ink-soft">
            <p className="border border-gold/40 bg-gold/10 p-4 text-ink">
              আমাদের বিশ্বাসের পূর্ণ ২৪ দফা (১–২৪) এখনো যুক্ত করা হয়নি। সম্পূর্ণ প্রতিলিপি পাওয়া
              গেলে এখানে যুক্ত করা হবে।
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="credits-heading" className="mt-10 border-t border-line pt-8">
        <h2 id="credits-heading" className="font-display text-xl text-ink">
          ৪. সংকলন ও সম্পাদনা
        </h2>
        <div className="mt-3 max-w-prose space-y-2 font-body text-sm leading-7 text-ink-soft">
          <p>
            সংকলনঃ উস্তায শামছুল হুদা হাছান ﷻ (দাওরা, ফযিলত, ডিপ্লোমা ইন এরাবিক ল্যাঙ্গুয়েজ, কিং
            আব্দুল আজিজ বিশ্ববিদ্যালয়।)
          </p>
          <p>
            সোর্সঃ{' '}
            <a
              href="https://www.dorar.net"
              target="_blank"
              rel="noreferrer"
              className="text-teal underline hover:text-teal-deep"
            >
              موقع الدرر السنية — www.dorar.net
            </a>
          </p>
          <p>
            সম্পাদনায়ঃ উস্তায শামছুল হুদা হাছান ﷻ (দাওরা, ফযিলত, ডিপ্লোমা ইন এরাবিক ল্যাঙ্গুয়েজ,
            কিং আব্দুল আজিজ বিশ্ববিদ্যালয়।)
          </p>
        </div>
      </section>

      <section aria-labelledby="quote-heading" className="mt-10">
        <h2 id="quote-heading" className="sr-only">
          ৫. অনুপ্রেরণামূলক বাণী
        </h2>
        <figure className="border-l-4 border-gold bg-paper-dim/50 px-6 py-6 sm:px-8">
          <p className="font-body text-sm font-medium text-teal">
            ইবনু তাইমিয়্যাহ ﷻ বলেন —
          </p>
          <blockquote className="mt-3 max-w-prose font-display text-lg leading-9 text-ink">
            “আহলুল হাদীস ও সুন্নাহ-ই প্রকৃত ফিরকা নাজিয়া (উদ্ধারপ্রাপ্ত দল)। তাদের কোনো ইমাম নেই
            যাকে তারা অন্ধভাবে অনুসরণ করে; তারা শুধু রাসূল ﷺ-এর অনুসারী। তারা নবীর হাদীসের জ্ঞান,
            বিশুদ্ধতা যাচাই, ও তা অনুযায়ী আমলে সর্বাধিক পারদর্শী। যে বিষয়ে মানুষ মতভেদ করে, তারা
            তা আল্লাহ ও তাঁর রাসূলের দিকে ফিরিয়ে দেয়, এবং কুরআন-সুন্নাহর বিরোধী কোনো মতবাদ গ্রহণ
            করে না। আহলুল হাদীস বলতে শুধু বর্ণনাকারী নয়—বরং যে কেউ হাদীস ভালোবাসে, শেখে, বোঝে ও
            সে অনুযায়ী আমল করে, তিনিও এ দলের অন্তর্ভুক্ত।”
          </blockquote>
          <figcaption className="mt-3 font-body text-xs text-ink-soft">
            — মাজমু&apos;উল ফাতাওয়া (৩৪৭/৩৪৮- খণ্ড ৩)
          </figcaption>
        </figure>
      </section>

      <section aria-labelledby="sadaqah-heading" className="mt-10 border border-teal/40 bg-teal/5 p-6">
        <h2 id="sadaqah-heading" className="font-display text-2xl text-ink">
          ৬. সদকায়ে জারিয়াহ হিসেবে অংশ নিন
        </h2>
        <blockquote className="mt-4 max-w-prose border-l-2 border-teal pl-4 font-body text-sm leading-7 text-ink-soft">
          রাসূলুল্লাহ ﷺ বলেছেন: &ldquo;যে ব্যক্তি আল্লাহর রাস্তায় একটি খর্জুরের সমমূল্য সম্পদও দান
          করে, হালাল উপার্জন থেকে, আল্লাহ তা নিজ হাতে গ্রহণ করেন এবং তা বাড়িয়ে দেন, যতক্ষণ না তা
          পাহাড়সমান হয়ে যায়।&rdquo; — সহীহ বুখারী: ১৪১০
        </blockquote>
        <p className="mt-4 max-w-prose font-body text-base leading-8 text-ink">
          আপনি হতে পারেন এই দাওয়াহর অংশীদার — আপনার জ্ঞান, আপনার দান, আপনার দু&apos;আ — সবই হতে
          পারে এক অনন্ত সদকায়ে জারিয়াহ্।
        </p>
        <div className="mt-4 border-t border-teal/20 pt-4 font-body text-sm text-ink">
          <p className="font-medium text-teal">ডোনেট করতে পারেন এই নাম্বারেঃ</p>
          <p className="mt-1">বিকাশঃ +880 1878-434444 (পেমেন্ট)</p>
          <p className="mt-0.5">নগদঃ +880 1878-434444 (পার্সোনাল)</p>
        </div>
      </section>

      <section aria-labelledby="contact-heading" className="mt-10 border border-line bg-paper p-5">
        <h2 id="contact-heading" className="font-display text-xl text-ink">
          যোগাযোগ
        </h2>
        <p className="mt-3 flex gap-2 font-body text-sm text-ink-soft">
          <MapPin size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>প্লেনেট এস আর, লিফট ৬ (৭ম তলা), জিল স্কুল রোড, কান্দিরপাড়, কুমিল্লা</span>
        </p>
        <p className="mt-2 flex gap-2 font-body text-sm text-ink-soft">
          <Phone size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <a href="tel:+8801878434444" className="hover:text-teal">
            01878-434444
          </a>
        </p>
      </section>
    </main>
  )
}

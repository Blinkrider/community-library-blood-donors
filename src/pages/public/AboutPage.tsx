import { MapPin, Phone } from 'lucide-react'

export function AboutPage() {
  return <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
    <p className="font-body text-xs uppercase tracking-wider text-gold">IUDGC</p>
    <h1 className="mt-2 font-display text-3xl text-ink sm:text-4xl">আমাদের সম্পর্কে</h1>
    <p className="mt-4 max-w-3xl font-body leading-8 text-ink-soft">ইবনে উসাইমীন দাওয়াহ্ ও গাইডেন্স সেন্টার (Ibn Uthaymeen Dawah And Guidance Centre) কুমিল্লার একটি কমিউনিটি প্রতিষ্ঠান। জ্ঞানচর্চা, ইসলামী দাওয়াহ এবং মানুষের কল্যাণে কাজ করাই আমাদের উদ্দেশ্য।</p>
    <div className="mt-8 grid gap-4 md:grid-cols-3">
      <section className="border border-line bg-paper p-5"><h2 className="font-display text-xl text-ink">লক্ষ্য</h2><p className="mt-2 text-sm leading-7 text-ink-soft">সহজে বই খুঁজে পাওয়া, নিয়মিত পাঠাভ্যাস গড়ে তোলা এবং উপকারী জ্ঞান সবার কাছে পৌঁছে দেওয়া।</p></section>
      <section className="border border-line bg-paper p-5"><h2 className="font-display text-xl text-ink">দৃষ্টিভঙ্গি</h2><p className="mt-2 text-sm leading-7 text-ink-soft">একটি জ্ঞানভিত্তিক, সহমর্মী ও পরস্পরকে সহযোগিতা করা কমিউনিটি গড়ে তোলা।</p></section>
      <section className="border border-line bg-paper p-5"><h2 className="font-display text-xl text-ink">কার্যক্রম</h2><p className="mt-2 text-sm leading-7 text-ink-soft">লাইব্রেরি, দাওয়াহ কার্যক্রম এবং সম্মতিভিত্তিক রক্তদাতা নেটওয়ার্কের মাধ্যমে কমিউনিটির পাশে থাকা।</p></section>
    </div>
    <section className="mt-8 border border-line bg-paper p-5"><h2 className="font-display text-xl text-ink">যোগাযোগ</h2><p className="mt-3 flex gap-2 text-sm text-ink-soft"><MapPin size={17} />প্লেনেট এস আর, লিফট ৬ (৭ম তলা), জিল স্কুল রোড, কান্দিরপাড়, কুমিল্লা</p><p className="mt-2 flex gap-2 text-sm text-ink-soft"><Phone size={17} /><a href="tel:+8801878434444">01878-434444</a></p></section>
  </main>
}

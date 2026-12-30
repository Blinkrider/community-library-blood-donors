import { Link } from 'react-router-dom'
import { MapPin, Phone, Send } from 'lucide-react'

const currentYear = new Date().getFullYear()

const quickLinks = [
  { to: '/catalog', label: 'বইয়ের ক্যাটালগ' },
  { to: '/notices', label: 'নোটিশ বোর্ড' },
  { to: '/blood-donors', label: 'রক্তদাতা তালিকা' },
  { to: '/about', label: 'আমাদের সম্পর্কে' },
  { to: '/login', label: 'সদস্য লগইন' },
]

export function Footer() {
  return (
    <footer className="bg-teal-deep font-body text-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-display text-lg text-gold-light">
            ইবনে উসাইমীন দাওয়াহ্ ও গাইডেন্স সেন্টার
          </p>
          <p className="mt-1 text-xs text-paper/70">Ibn Uthaymeen Dawah And Guidance Centre (IUDGC)</p>
          <p className="mt-3 flex items-start gap-2 text-sm text-paper/80">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>প্লেনেট এস আর, লিফট ৬ (৭ম তলা), জিল স্কুল রোড, কান্দিরপাড়, কুমিল্লা</span>
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-paper/80">
            <Phone className="size-4 shrink-0" aria-hidden="true" />
            <a href="tel:+8801878434444" className="hover:text-gold-light">01878-434444</a>
          </p>
        </div>

        <div>
          <p className="font-display text-base text-paper">গুরুত্বপূর্ণ লিংক</p>
          <ul className="mt-3 space-y-2 text-sm">
            {quickLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="text-paper/80 transition-colors hover:text-gold-light">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-display text-base text-paper">সামাজিক যোগাযোগ</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a href="https://www.facebook.com/iudawahcentre" target="_blank" rel="noreferrer" className="text-paper/80 transition-colors hover:text-gold-light">
                ফেসবুক পেজ
              </a>
            </li>
            <li>
              <a href="https://www.instagram.com/IbnUthaymeenDawahCentre" target="_blank" rel="noreferrer" className="text-paper/80 transition-colors hover:text-gold-light">
                ইনস্টাগ্রাম
              </a>
            </li>
            <li>
              <a href="https://t.me/FhHoEMRsFFXIMTf7dauL68" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-paper/80 transition-colors hover:text-gold-light">
                <Send className="size-3.5" aria-hidden="true" />
                <span>টেলিগ্রাম</span>
              </a>
            </li>
            <li>
              <a href="https://www.youtube.com/@IbnUthaymeenDawahCentre" target="_blank" rel="noreferrer" className="text-paper/80 transition-colors hover:text-gold-light">
                ইউটিউব চ্যানেল
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-paper/15 px-4 py-4 text-center text-xs text-paper/60 sm:px-6">
        &copy; {currentYear} ইবনে উসাইমীন দাওয়াহ্ ও গাইডেন্স সেন্টার (IUDGC)। সর্বস্বত্ব সংরক্ষিত।
      </div>
    </footer>
  )
}

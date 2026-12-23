import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'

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
            কমিউনিটি ইসলামিক লাইব্রেরি ও দাওয়াহ সেন্টার
          </p>
          <p className="mt-3 flex items-start gap-2 text-sm text-paper/80">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>ঠিকানা শীঘ্রই যোগ করা হবে</span>
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-paper/80">
            <Phone className="size-4 shrink-0" aria-hidden="true" />
            <span>ফোন নম্বর শীঘ্রই যোগ করা হবে</span>
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-paper/80">
            <Mail className="size-4 shrink-0" aria-hidden="true" />
            <span>ইমেইল শীঘ্রই যোগ করা হবে</span>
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
              <a href="#" className="text-paper/80 transition-colors hover:text-gold-light">
                ফেসবুক পেজ
              </a>
            </li>
            <li>
              <a href="#" className="text-paper/80 transition-colors hover:text-gold-light">
                ইউটিউব চ্যানেল
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-paper/15 px-4 py-4 text-center text-xs text-paper/60 sm:px-6">
        &copy; {currentYear} কমিউনিটি ইসলামিক লাইব্রেরি ও দাওয়াহ সেন্টার। সর্বস্বত্ব সংরক্ষিত।
      </div>
    </footer>
  )
}

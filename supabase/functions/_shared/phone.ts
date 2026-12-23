const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
}

const CANONICAL_PHONE_RE = /^880[0-9]{10}$/

export function normalizePhone(raw: string): string | null {
  const ascii = raw.replace(/[০-৯]/g, (ch) => BENGALI_DIGITS[ch] ?? ch)
  const digits = ascii.replace(/[\s\-()+]/g, '')
  if (!/^[0-9]+$/.test(digits)) return null

  const canonical =
    digits.length === 11 && digits.startsWith('0') ? `88${digits}` : digits

  return CANONICAL_PHONE_RE.test(canonical) ? canonical : null
}

export function phoneToSyntheticEmail(canonicalPhone: string): string {
  return `${canonicalPhone}@members.internal`
}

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

/**
 * Normalizes a Bangladesh phone number into the canonical `880` + 10 digits
 * format enforced by `members_phone_format_check` in Postgres.
 * Accepts Bengali or Latin digits, optional `+`, spaces, and dashes,
 * and either `01XXXXXXXXX` or `8801XXXXXXXXX` (or `0` + 10 digits).
 * Returns `null` if the input cannot be normalized to `^880[0-9]{10}$`.
 */
export function normalizePhone(raw: string): string | null {
  const ascii = raw.replace(/[০-৯]/g, (ch) => BENGALI_DIGITS[ch] ?? ch)
  const digits = ascii.replace(/[\s\-()+]/g, '')

  if (!/^[0-9]+$/.test(digits)) {
    return null
  }

  let canonical = digits
  if (digits.length === 11 && digits.startsWith('0')) {
    canonical = `88${digits}`
  }

  return CANONICAL_PHONE_RE.test(canonical) ? canonical : null
}

/**
 * Maps a canonical phone number (`880` + 10 digits) to the synthetic internal
 * email used for Supabase email+password authentication.
 */
export function phoneToSyntheticEmail(canonicalPhone: string): string {
  return `${canonicalPhone}@members.internal`
}

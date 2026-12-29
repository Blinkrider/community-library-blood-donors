export const DONATION_MONTHS = [
  { value: 1, label: 'জানুয়ারি' },
  { value: 2, label: 'ফেব্রুয়ারি' },
  { value: 3, label: 'মার্চ' },
  { value: 4, label: 'এপ্রিল' },
  { value: 5, label: 'মে' },
  { value: 6, label: 'জুন' },
  { value: 7, label: 'জুলাই' },
  { value: 8, label: 'আগস্ট' },
  { value: 9, label: 'সেপ্টেম্বর' },
  { value: 10, label: 'অক্টোবর' },
  { value: 11, label: 'নভেম্বর' },
  { value: 12, label: 'ডিসেম্বর' },
] as const

export const DONATION_STATUSES = [
  { value: 'paid', label: 'পরিশোধিত' },
  { value: 'partial', label: 'আংশিক' },
  { value: 'unpaid', label: 'অপরিশোধিত' },
] as const

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'নগদ (Cash)' },
  { value: 'bkash', label: 'বিকাশ (bKash)' },
  { value: 'nagad', label: 'নগদ অ্যাপ (Nagad)' },
  { value: 'other', label: 'অন্যান্য' },
] as const

export function getMonthLabel(month: number): string {
  return DONATION_MONTHS.find((m) => m.value === month)?.label ?? String(month)
}

export function getStatusLabel(status: string): string {
  return DONATION_STATUSES.find((s) => s.value === status)?.label ?? status
}

export function getPaymentMethodLabel(method: string | null): string {
  if (!method) return '—'
  return PAYMENT_METHODS.find((m) => m.value === method)?.label ?? method
}

export function formatDonationDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('bn-BD', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function calculateActualPaidTotal(
  rows: ReadonlyArray<{ amount: number; status: string }>,
): number {
  return rows.reduce((sum, row) => {
    if (row.status === 'paid' || row.status === 'partial') {
      return sum + Number(row.amount)
    }
    return sum
  }, 0)
}

import { useParams } from 'react-router-dom'
import { PagePlaceholder } from '@/components/common/PagePlaceholder'

export function BookDetailsPage() {
  const { bookId } = useParams<{ bookId: string }>()

  return (
    <PagePlaceholder
      title="বইয়ের বিস্তারিত"
      description={`বইয়ের সম্পূর্ণ তথ্য, লেখক ও প্রকাশনী এখানে যুক্ত হবে। (আইডি: ${bookId ?? 'অজানা'})`}
      phase="ফেজ ৪ — ডায়নামিক ক্যাটালগ"
    />
  )
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type MemberRow = Database['public']['Tables']['members']['Row']

type ToggleActiveConfirmProps = {
  member: MemberRow
  onClose: () => void
  onCompleted: (message: string) => void
}

export function ToggleActiveConfirm({
  member,
  onClose,
  onCompleted,
}: ToggleActiveConfirmProps) {
  const client = useQueryClient()
  const willDeactivate = member.is_active

  const activeLoansQuery = useQuery({
    queryKey: ['member-active-loans-count', member.id],
    enabled: willDeactivate,
    queryFn: async () => {
      const { count, error } = await supabase
        .from('loans')
        .select('id', { count: 'exact', head: true })
        .eq('member_id', member.id)
        .is('returned_at', null)
      if (error) throw error
      return count ?? 0
    },
  })

  const toggleMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('members')
        .update({ is_active: !member.is_active })
        .eq('id', member.id)
      if (error) throw error
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['admin-members'] })
      onCompleted(
        willDeactivate
          ? `"${member.name}"-কে নিষ্ক্রিয় করা হয়েছে।`
          : `"${member.name}"-কে পুনরায় সক্রিয় করা হয়েছে।`,
      )
    },
  })

  const unreturnedCount = activeLoansQuery.data ?? 0

  return (
    <section
      role="alertdialog"
      aria-labelledby="toggle-active-title"
      className={[
        'mt-6 border p-5',
        willDeactivate ? 'border-maroon/50 bg-maroon/5' : 'border-teal/50 bg-teal/5',
      ].join(' ')}
    >
      <h2 id="toggle-active-title" className="font-display text-xl text-ink">
        {willDeactivate ? 'সদস্য নিষ্ক্রিয় করার নিশ্চিতকরণ' : 'সদস্য পুনরায় সক্রিয় করুন'}
      </h2>
      <p className="mt-1 font-body text-sm text-ink-soft">
        {willDeactivate
          ? `আপনি কি নিশ্চিত যে "${member.name}" (${member.phone})-কে নিষ্ক্রিয় করতে চান? নিষ্ক্রিয় করলে তিনি লগইন করতে বা রক্তদাতা তালিকায় থাকতে পারবেন না।`
          : `আপনি কি "${member.name}" (${member.phone})-কে পুনরায় সক্রিয় করতে চান?`}
      </p>

      {willDeactivate && activeLoansQuery.isLoading && (
        <p role="status" className="mt-3 font-body text-xs text-ink-soft">
          ফেরত না দেওয়া বইয়ের তথ্য যাচাই হচ্ছে…
        </p>
      )}

      {willDeactivate && activeLoansQuery.isError && (
        <p role="alert" className="mt-3 font-body text-xs text-maroon">
          সতর্কতা: ফেরত না দেওয়া বইয়ের সংখ্যা যাচাই করা যায়নি।
        </p>
      )}

      {willDeactivate && unreturnedCount > 0 && (
        <p
          role="alert"
          className="mt-3 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm font-medium text-maroon"
        >
          সতর্কতা: এই সদস্যের কাছে এখনো {unreturnedCount}টি ফেরত না দেওয়া বই রয়েছে!
        </p>
      )}

      {toggleMutation.isError && (
        <p role="alert" className="mt-3 font-body text-sm text-maroon">
          {toggleMutation.error instanceof Error
            ? toggleMutation.error.message
            : 'অবস্থা পরিবর্তন করা যায়নি।'}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={toggleMutation.isPending}
          onClick={() => toggleMutation.mutate()}
          className={[
            'rounded-sm px-4 py-2 font-body text-sm font-medium text-paper transition-colors disabled:opacity-60',
            willDeactivate
              ? 'bg-maroon hover:bg-maroon/90'
              : 'bg-teal hover:bg-teal-deep',
          ].join(' ')}
        >
          {toggleMutation.isPending
            ? 'প্রক্রিয়াধীন…'
            : willDeactivate
              ? 'হ্যাঁ, নিষ্ক্রিয় করুন'
              : 'হ্যাঁ, সক্রিয় করুন'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-sm border border-line bg-paper px-4 py-2 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
        >
          বাতিল
        </button>
      </div>
    </section>
  )
}

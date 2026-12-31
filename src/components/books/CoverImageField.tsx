import { useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { BookCover } from '@/components/books/BookCover'
import { supabase } from '@/lib/supabase'

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_SIZE_BYTES = 2 * 1024 * 1024 // 2 MB

const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

type CoverImageFieldProps = {
  title: string
  value: string
  onChange: (nextUrl: string) => void
}

export function CoverImageField({ title, value, onChange }: CoverImageFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setErrorMsg('')
    setSuccessMsg('')

    if (!ALLOWED_TYPES.has(file.type)) {
      setErrorMsg('শুধুমাত্র JPG, PNG অথবা WebP ছবি আপলোড করা যাবে।')
      return
    }

    if (file.size > MAX_SIZE_BYTES) {
      setErrorMsg('ছবির আকার সর্বোচ্চ ২ মেগাবাইট (2 MB) হতে পারবে।')
      return
    }

    const ext = EXT_BY_TYPE[file.type] ?? 'jpg'
    const filePath = `covers/${Date.now()}-${crypto.randomUUID()}.${ext}`

    setUploading(true)
    try {
      const { error: uploadError } = await supabase.storage
        .from('book-covers')
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        })

      if (uploadError) {
        setErrorMsg('ছবি আপলোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।')
        return
      }

      const { data } = supabase.storage.from('book-covers').getPublicUrl(filePath)
      onChange(data.publicUrl)
      setSuccessMsg('কভারের ছবি আপলোড হয়েছে। সংরক্ষণ করতে ভুলবেন না।')
    } catch {
      setErrorMsg('ছবি আপলোড করার সময় সমস্যা হয়েছে।')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-3 border border-line/80 bg-paper-dim/30 p-3 sm:col-span-2">
      <div className="flex flex-wrap items-start gap-4">
        <div className="w-24 shrink-0">
          <BookCover title={title || 'কভার'} coverUrl={value || null} />
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="font-body text-sm font-medium text-ink">বইয়ের কভার</p>
          <p className="font-body text-xs text-ink-soft">
            JPG, PNG বা WebP ছবি (সর্বোচ্চ ২ মেগাবাইট) আপলোড করুন অথবা নিচে ছবির লিংক দিন।
          </p>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => void handleFileChange(e)}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-teal bg-teal/10 px-3 py-2 font-body text-sm font-medium text-teal hover:bg-teal hover:text-paper disabled:opacity-60"
            >
              <ImagePlus className="size-4" aria-hidden="true" />
              {uploading ? 'আপলোড হচ্ছে…' : value ? 'ছবি পরিবর্তন করুন' : 'ছবি আপলোড করুন'}
            </button>

            {value && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  onChange('')
                  setErrorMsg('')
                  setSuccessMsg('')
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-line px-3 py-2 font-body text-sm text-maroon hover:border-maroon disabled:opacity-60"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                ছবি সরান
              </button>
            )}
          </div>

          {successMsg && (
            <p role="status" className="font-body text-xs text-teal">
              {successMsg}
            </p>
          )}
          {errorMsg && (
            <p role="alert" className="font-body text-xs text-maroon">
              {errorMsg}
            </p>
          )}
        </div>
      </div>

      <label className="grid gap-1 font-body text-sm text-ink-soft">
        কভার URL (ঐচ্ছিক)
        <input
          type="url"
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
            setSuccessMsg('')
            setErrorMsg('')
          }}
          placeholder="https://..."
          className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal"
        />
      </label>
    </div>
  )
}

import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

export type CatalogBook = Database['public']['Views']['book_catalog_public']['Row']

export type CategoryOption = {
  id: string
  name: string
}

export const CATALOG_PAGE_SIZE = 12

function sanitizeOrSearch(raw: string): string {
  return raw.trim().replace(/[(),]/g, ' ')
}

export async function fetchPublicCategories(): Promise<CategoryOption[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function fetchCatalogBooks(params: {
  search: string
  categoryId: string
  page: number
  pageSize?: number
}): Promise<{ books: CatalogBook[]; totalCount: number }> {
  const pageSize = params.pageSize ?? CATALOG_PAGE_SIZE
  const from = (params.page - 1) * pageSize
  const to = from + pageSize - 1

  let query = supabase
    .from('book_catalog_public')
    .select('*', { count: 'exact' })
    .order('added_at', { ascending: false })
    .range(from, to)

  if (params.categoryId) {
    query = query.eq('category_id', params.categoryId)
  }

  const term = sanitizeOrSearch(params.search)
  if (term) {
    const pattern = `%${term}%`
    query = query.or(
      `title.ilike.${pattern},original_title.ilike.${pattern},author_names.ilike.${pattern}`,
    )
  }

  const { data, error, count } = await query
  if (error) throw error

  return {
    books: data ?? [],
    totalCount: count ?? 0,
  }
}

export async function fetchPublicBookById(bookId: string): Promise<CatalogBook | null> {
  const { data, error } = await supabase
    .from('book_catalog_public')
    .select('*')
    .eq('id', bookId)
    .maybeSingle()

  if (error) throw error
  return data
}

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Class, Database } from '@/types/database'

export const DEFAULT_CLASS_NAMES = [
  '5-ci sinif',
  '6-cı sinif',
  '7-ci sinif',
  '8-ci sinif',
  '9-cu sinif',
  '10-cu sinif',
  '11-ci sinif',
]

/**
 * Sinifləri ədədi ardıcıllıqla sıralayır (5, 6, 7, 8, 9, 10, 11...)
 */
export function sortClasses(classes: Class[]): Class[] {
  return [...classes].sort((a, b) =>
    a.name.localeCompare(b.name, 'az', { numeric: true, sensitivity: 'base' })
  )
}

/**
 * Əgər classes cədvəli boşdursa, 5-dən 11-ə qədər standart sinifləri yaradır.
 */
export async function ensureDefaultClasses(
  supabase: SupabaseClient<Database>
): Promise<Class[]> {
  const { data: existing } = await supabase.from('classes').select('*')
  const list = (existing ?? []) as Class[]

  if (list.length > 0) {
    return sortClasses(list)
  }

  const { data: inserted } = await supabase
    .from('classes')
    .insert(DEFAULT_CLASS_NAMES.map((name) => ({ name, is_active: true })))
    .select('*')

  return sortClasses((inserted ?? []) as Class[])
}

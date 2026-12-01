import { createClient } from '@/lib/supabase/server'
import { ensureDefaultClasses } from '@/lib/classes'
import { MaterialsManager } from '@/components/admin/MaterialsManager'
import type {
  MaterialWithClasses,
  Subject,
  Topic,
} from '@/types/database'

export default async function AdminMaterialsPage() {
  const supabase = await createClient()

  const [
    { data: materialsData },
    classes,
    { data: subjectsData },
    { data: topicsData },
  ] = await Promise.all([
    supabase
      .from('materials')
      .select('*, subjects(*), topics(*), material_classes(class_id)')
      .order('created_at', { ascending: false }),
    ensureDefaultClasses(supabase),
    supabase.from('subjects').select('*').order('name', { ascending: true }),
    supabase.from('topics').select('*').order('name', { ascending: true }),
  ])

  return (
    <MaterialsManager
      initialMaterials={
        (materialsData ?? []) as unknown as MaterialWithClasses[]
      }
      classes={classes}
      subjects={(subjectsData ?? []) as Subject[]}
      topics={(topicsData ?? []) as Topic[]}
    />
  )
}

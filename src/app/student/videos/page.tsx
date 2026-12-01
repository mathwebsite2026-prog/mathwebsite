import { createClient } from '@/lib/supabase/server'
import { StudentVideosView } from '@/components/student/StudentVideosView'
import type { Subject, VideoWithClasses } from '@/types/database'

export default async function StudentVideosPage() {
  const supabase = await createClient()

  const [{ data: videosData }, { data: subjectsData }] = await Promise.all([
    supabase
      .from('videos')
      .select('*, subjects(*), topics(*), video_classes(class_id)')
      .order('created_at', { ascending: false }),
    supabase
      .from('subjects')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true }),
  ])

  return (
    <StudentVideosView
      videos={(videosData ?? []) as unknown as VideoWithClasses[]}
      subjects={(subjectsData ?? []) as Subject[]}
    />
  )
}

import { createClient } from '@/lib/supabase/server'
import { ensureDefaultClasses } from '@/lib/classes'
import { VideosManager } from '@/components/admin/VideosManager'
import type { Subject, Topic, VideoWithClasses } from '@/types/database'

export default async function AdminVideosPage() {
  const supabase = await createClient()

  const [
    { data: videosData },
    classes,
    { data: subjectsData },
    { data: topicsData },
  ] = await Promise.all([
    supabase
      .from('videos')
      .select('*, subjects(*), topics(*), video_classes(class_id)')
      .order('created_at', { ascending: false }),
    ensureDefaultClasses(supabase),
    supabase.from('subjects').select('*').order('name', { ascending: true }),
    supabase.from('topics').select('*').order('name', { ascending: true }),
  ])

  return (
    <VideosManager
      initialVideos={(videosData ?? []) as unknown as VideoWithClasses[]}
      classes={classes}
      subjects={(subjectsData ?? []) as Subject[]}
      topics={(topicsData ?? []) as Topic[]}
    />
  )
}

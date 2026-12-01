// =====================
// Verilənlər bazası tipləri
// =====================

export type UserRole = 'admin' | 'student'
export type UserStatus = 'active' | 'blocked' | 'inactive'
export type ContentStatus = 'active' | 'inactive'
export type FileType = 'pdf' | 'image'

export type Profile = {
  id: string
  first_name: string
  last_name: string
  login: string
  phone?: string | null
  role: UserRole
  class_id: string | null
  status: UserStatus
  created_at: string
  updated_at: string
  last_seen_at: string | null
}

export type Class = {
  id: string
  name: string
  is_active: boolean
  created_at: string
}

export type Subject = {
  id: string
  name: string
  is_active: boolean
  created_at: string
}

export type Topic = {
  id: string
  subject_id: string
  name: string
  is_active: boolean
  created_at: string
}

export type Video = {
  id: string
  title: string
  description: string | null
  youtube_url: string
  embed_url: string
  subject_id: string | null
  topic_id: string | null
  status: ContentStatus
  created_at: string
  updated_at: string
}

export type Material = {
  id: string
  title: string
  description: string | null
  file_path: string
  file_type: FileType
  file_size: number
  subject_id: string | null
  topic_id: string | null
  status: ContentStatus
  created_at: string
  updated_at: string
}

export type Test = {
  id: string
  title: string
  description: string | null
  forms_url: string | null
  pdf_path: string | null
  total_questions: number
  closed_questions: number
  open_questions: number
  starts_at: string | null
  duration_minutes: number
  subject_id: string | null
  topic_id: string | null
  test_date: string | null
  status: ContentStatus
  created_at: string
  updated_at: string
}

export type TestQuestion = {
  id: string
  test_id: string
  question_number: number
  question_type: 'closed' | 'open'
  correct_answer: string
  points: number
  created_at: string
}

export type TestAttempt = {
  id: string
  test_id: string
  student_id: string
  started_at: string
  submitted_at: string | null
  answers: Record<string, string>
  score: number | null
  created_at: string
  updated_at: string
}

export type TestResult = {
  id: string
  student_id: string
  test_id: string
  score: number
  max_score: number
  percentage: number
  test_date: string
  note: string | null
  created_at: string
  updated_at: string
}

// =====================
// Join tipləri (relational)
// =====================

export interface ProfileWithClass extends Profile {
  classes: Class | null
}

export interface VideoWithClasses extends Video {
  subjects: Subject | null
  topics: Topic | null
  video_classes: { class_id: string }[]
}

export interface MaterialWithClasses extends Material {
  subjects: Subject | null
  topics: Topic | null
  material_classes: { class_id: string }[]
}

export interface TestWithClasses extends Test {
  subjects: Subject | null
  topics: Topic | null
  test_classes: { class_id: string }[]
}

export interface TestResultFull extends TestResult {
  profiles: Pick<Profile, 'first_name' | 'last_name' | 'login' | 'class_id'>
  tests: Pick<Test, 'title'> & {
    subjects: Pick<Subject, 'name'> | null
  }
}

// =====================
// Database tip xəritəsi (Supabase üçün)
// =====================

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Omit<Profile, 'created_at' | 'updated_at'>
        Update: Partial<Omit<Profile, 'id'>>
        Relationships: []
      }
      classes: {
        Row: Class
        Insert: Omit<Class, 'id' | 'created_at'>
        Update: Partial<Omit<Class, 'id' | 'created_at'>>
        Relationships: []
      }
      subjects: {
        Row: Subject
        Insert: Omit<Subject, 'id' | 'created_at'>
        Update: Partial<Omit<Subject, 'id' | 'created_at'>>
        Relationships: []
      }
      topics: {
        Row: Topic
        Insert: Omit<Topic, 'id' | 'created_at'>
        Update: Partial<Omit<Topic, 'id' | 'created_at'>>
        Relationships: []
      }
      videos: {
        Row: Video
        Insert: Omit<Video, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Video, 'id' | 'created_at'>>
        Relationships: []
      }
      video_classes: {
        Row: { video_id: string; class_id: string }
        Insert: { video_id: string; class_id: string }
        Update: never
        Relationships: []
      }
      materials: {
        Row: Material
        Insert: Omit<Material, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Material, 'id' | 'created_at'>>
        Relationships: []
      }
      material_classes: {
        Row: { material_id: string; class_id: string }
        Insert: { material_id: string; class_id: string }
        Update: never
        Relationships: []
      }
      tests: {
        Row: Test
        Insert: Omit<Test, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Test, 'id' | 'created_at'>>
        Relationships: []
      }
      test_questions: {
        Row: TestQuestion
        Insert: Omit<TestQuestion, 'id' | 'created_at'>
        Update: Partial<Omit<TestQuestion, 'id' | 'created_at'>>
        Relationships: []
      }
      test_attempts: {
        Row: TestAttempt
        Insert: Omit<TestAttempt, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<TestAttempt, 'id' | 'created_at'>>
        Relationships: []
      }
      test_classes: {
        Row: { test_id: string; class_id: string }
        Insert: { test_id: string; class_id: string }
        Update: never
        Relationships: []
      }
      test_results: {
        Row: TestResult
        Insert: Omit<TestResult, 'id' | 'percentage' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<TestResult, 'id' | 'percentage' | 'created_at'>>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

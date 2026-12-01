'use client'

import type { Class, Subject, Topic } from '@/types/database'

interface SubjectTopicSelectProps {
  subjects: Subject[]
  topics: Topic[]
  subjectId: string
  topicId: string
  onSubjectChange: (nextSubjectId: string) => void
  onTopicChange: (nextTopicId: string) => void
}

export function SubjectTopicSelect({
  subjects,
  topics,
  subjectId,
  topicId,
  onSubjectChange,
  onTopicChange,
}: SubjectTopicSelectProps) {
  const availableTopics = subjectId
    ? topics.filter((t) => t.subject_id === subjectId)
    : []

  function handleSubjectChange(nextId: string) {
    onSubjectChange(nextId)
    if (topicId) {
      const stillValid = topics.some(
        (t) => t.id === topicId && t.subject_id === nextId
      )
      if (!stillValid) onTopicChange('')
    }
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-sm font-medium text-text-primary mb-1.5">
          Fənn
        </label>
        <select
          value={subjectId}
          onChange={(e) => handleSubjectChange(e.target.value)}
          className="w-full h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        >
          <option value="">Fənn seçin (isteğe bağlı)</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-text-primary mb-1.5">
          Mövzu
        </label>
        <select
          value={topicId}
          onChange={(e) => onTopicChange(e.target.value)}
          disabled={!subjectId}
          className="w-full h-10 px-3 text-sm bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-gray-50 disabled:text-text-secondary"
        >
          <option value="">
            {subjectId ? 'Mövzu seçin (isteğe bağlı)' : 'Əvvəlcə fənn seçin'}
          </option>
          {availableTopics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

interface ClassCheckboxGroupProps {
  classes: Class[]
  selectedIds: string[]
  onChange: (nextIds: string[]) => void
}

export function ClassCheckboxGroup({
  classes,
  selectedIds,
  onChange,
}: ClassCheckboxGroupProps) {
  function toggleClass(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((cid) => cid !== id))
    } else {
      onChange([...selectedIds, id])
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-sm font-medium text-text-primary">
          Təyin edilən siniflər
        </label>
        {classes.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-primary hover:underline"
            >
              Ümumi (Hamı üçün)
            </button>
            <span className="text-border">|</span>
            <button
              type="button"
              onClick={() => onChange(classes.map((c) => c.id))}
              className="text-text-secondary hover:text-text-primary"
            >
              Hamısını seç
            </button>
          </div>
        )}
      </div>

      {classes.length === 0 ? (
        <p className="text-xs text-text-secondary py-2 px-3 bg-gray-50 rounded-lg border border-border">
          Hələ sinif yaradılmayıb.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-2.5 bg-gray-50/60 border border-border rounded-lg">
            {classes.map((cls) => {
              const checked = selectedIds.includes(cls.id)
              return (
                <label
                  key={cls.id}
                  className="flex items-center gap-2 text-sm text-text-primary cursor-pointer select-none px-2 py-1 rounded hover:bg-white transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleClass(cls.id)}
                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary/20"
                  />
                  <span className="truncate">{cls.name}</span>
                </label>
              )
            })}
          </div>
          <p className="text-xs text-text-secondary mt-1.5">
            {selectedIds.length === 0
              ? 'Heç bir sinif seçilməyib — bu kontent ümumi olaraq bütün aktiv şagirdlərə görünəcək.'
              : `${selectedIds.length} sinif seçildi — yalnız seçilmiş siniflərin şagirdləri görəcək.`}
          </p>
        </>
      )}
    </div>
  )
}

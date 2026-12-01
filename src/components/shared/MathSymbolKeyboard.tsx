'use client'

import React from 'react'

const MATH_SYMBOLS = [
  { label: '√', value: '√', title: 'Kökaltı' },
  { label: 'π', value: 'π', title: 'Pi' },
  { label: 'x²', value: '^2', title: 'Kvadrat' },
  { label: 'x³', value: '^3', title: 'Kub' },
  { label: 'a/b', value: '/', title: 'Kəsr' },
  { label: '±', value: '±', title: 'Müsbət-mənfi' },
  { label: '≤', value: '≤', title: 'Kiçik bərabər' },
  { label: '≥', value: '≥', title: 'Böyük bərabər' },
  { label: '≠', value: '≠', title: 'Bərabər deyil' },
  { label: '∞', value: '∞', title: 'Sonsuzluq' },
  { label: '°', value: '°', title: 'Dərəcə' },
  { label: '∈', value: '∈', title: 'Daxildir' },
  { label: '∪', value: '∪', title: 'Birləşmə' },
  { label: '∩', value: '∩', title: 'Kəsişmə' },
  { label: '∅', value: '∅', title: 'Boş çoxluq' },
  { label: 'α', value: 'α', title: 'Alfa' },
  { label: 'β', value: 'β', title: 'Beta' },
]

interface MathSymbolKeyboardProps {
  onInsert: (symbol: string) => void
  compact?: boolean
}

export function MathSymbolKeyboard({ onInsert, compact = false }: MathSymbolKeyboardProps) {
  return (
    <div
      className={`flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 ${
        compact ? 'p-1.5' : 'p-2.5'
      }`}
    >
      {MATH_SYMBOLS.map((sym) => (
        <button
          key={sym.label}
          type="button"
          title={sym.title}
          onClick={() => onInsert(sym.value)}
          className="inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
        >
          {sym.label}
        </button>
      ))}
    </div>
  )
}

export type Priority = 'high' | 'medium' | 'low'

export type View = 'dashboard' | 'tasks' | 'upcoming' | 'completed' | 'settings'

export type StatusFilter = 'all' | 'pending' | 'completed' | 'overdue'

export type PriorityFilter = 'all' | Priority

export type SortKey = 'deadline' | 'priority' | 'newest' | 'title'

export interface Task {
  id: string
  title: string
  subject: string
  description: string
  /** YYYY-MM-DD local date, never UTC-shifted */
  deadline: string
  priority: Priority
  completed: boolean
  createdAt: number
  completedAt: number | null
}

export interface TaskInput {
  title: string
  subject: string
  description: string
  deadline: string
  priority: Priority
}

export interface ToastItem {
  id: string
  tone: 'success' | 'info' | 'warning' | 'danger'
  title: string
  message?: string
  undoLabel?: string
  onUndo?: () => void
}

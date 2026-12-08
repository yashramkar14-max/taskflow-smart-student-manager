import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Ambient } from './components/Ambient.tsx'
import { DeadlineHorizonCard } from './components/DeadlineHorizonCard.tsx'
import { PageHeader } from './components/PageHeader.tsx'
import { ProgressCard } from './components/ProgressCard.tsx'
import { RecommendationHero } from './components/RecommendationHero.tsx'
import { SettingsView } from './components/SettingsView.tsx'
import { Sidebar } from './components/Sidebar.tsx'
import { StatsCards } from './components/StatsCards.tsx'
import { TaskBoard } from './components/TaskBoard.tsx'
import { TaskModal } from './components/TaskModal.tsx'
import { Toasts } from './components/Toasts.tsx'
import { useTasks } from './hooks/useTasks.ts'
import { daysUntil } from './lib/dates.ts'
import { getRecommendation } from './lib/recommend.ts'
import {
  computeStats,
  makeId,
  subjectBreakdown,
  uniqueSubjects,
} from './lib/tasks.ts'
import {
  PriorityFilter,
  SortKey,
  StatusFilter,
  Task,
  TaskInput,
  ToastItem,
  View,
} from './types.ts'

export function App() {
  const {
    tasks,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    restoreTask,
    resetSamples,
    clearCompleted,
    clearAll,
  } = useTasks()

  const [activeView, setActiveView] = useState<View>('dashboard')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [sortBy, setSortBy] = useState<SortKey>('deadline')

  const [mobileOpen, setMobileOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const searchInputRef = useRef<HTMLInputElement>(null)

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = makeId()
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 4500)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const stats = useMemo(() => computeStats(tasks), [tasks])
  const subjects = useMemo(() => subjectBreakdown(tasks), [tasks])
  const subjectNames = useMemo(() => uniqueSubjects(tasks), [tasks])
  const recommendation = useMemo(() => getRecommendation(tasks), [tasks])
  const upcomingCount = useMemo(
    () => tasks.filter((t) => !t.completed && daysUntil(t.deadline) <= 7).length,
    [tasks]
  )

  const openAddModal = useCallback(() => {
    setEditingTask(null)
    setModalOpen(true)
  }, [])

  const openEditModal = useCallback((task: Task) => {
    setEditingTask(task)
    setModalOpen(true)
  }, [])

  const closeModal = useCallback(() => {
    setModalOpen(false)
  }, [])

  // Keyboard shortcuts: '/' focuses search, 'n' opens Add Task
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)

      if (isTyping || modalOpen) return

      if (event.key === '/') {
        event.preventDefault()
        searchInputRef.current?.focus()
      } else if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        openAddModal()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalOpen, openAddModal])

  const handleSaveTask = (input: TaskInput) => {
    if (editingTask) {
      updateTask(editingTask.id, input)
      pushToast({
        tone: 'info',
        title: 'Task updated',
        message: `"${input.title}" changes saved.`,
      })
    } else {
      addTask(input)
      pushToast({
        tone: 'success',
        title: 'Task added',
        message: `"${input.title}" added to your queue.`,
      })
    }
    closeModal()
  }

  const handleToggleTask = (id: string) => {
    const target = tasks.find((t) => t.id === id)
    if (!target) return
    const nextDone = !target.completed
    toggleTask(id)
    pushToast({
      tone: nextDone ? 'success' : 'info',
      title: nextDone ? 'Task completed!' : 'Moved back to pending',
      message: target.title,
    })
  }

  const handleDeleteTask = (task: Task) => {
    const index = tasks.findIndex((t) => t.id === task.id)
    deleteTask(task.id)
    pushToast({
      tone: 'danger',
      title: 'Task deleted',
      message: task.title,
      undoLabel: 'Undo',
      onUndo: () => {
        restoreTask(task, index)
      },
    })
  }

  const handleNavigate = (view: View, filter?: StatusFilter) => {
    setActiveView(view)
    if (filter) {
      setStatusFilter(filter)
    } else if (view === 'tasks') {
      setStatusFilter('all')
    }
  }

  const handleResetSamples = () => {
    resetSamples()
    pushToast({
      tone: 'info',
      title: 'Sample workspace restored',
      message: 'Loaded 9 sample tasks across 6 subjects.',
    })
  }

  const handleClearCompleted = () => {
    const count = stats.completed
    clearCompleted()
    pushToast({
      tone: 'info',
      title: 'Cleared completed tasks',
      message: `Removed ${count} finished ${count === 1 ? 'task' : 'tasks'}.`,
    })
  }

  const handleClearAll = () => {
    clearAll()
    pushToast({
      tone: 'warning',
      title: 'Workspace cleared',
      message: 'All tasks have been removed from local storage.',
    })
  }

  return (
    <div className="min-h-screen text-ink">
      <Ambient />

      <Sidebar
        activeView={activeView}
        onSelectView={(view) => handleNavigate(view)}
        stats={stats}
        upcomingCount={upcomingCount}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main className="lg:pl-72">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <PageHeader
            activeView={activeView}
            query={query}
            onQueryChange={setQuery}
            onOpenAdd={openAddModal}
            onOpenMobileNav={() => setMobileOpen(true)}
            searchInputRef={searchInputRef}
          />

          <div key={activeView} className="flex flex-col gap-6">
            {activeView === 'dashboard' && (
              <>
                <StatsCards
                  stats={stats}
                  subjectCount={subjects.length}
                  onNavigate={handleNavigate}
                />

                <RecommendationHero
                  recommendation={recommendation}
                  onComplete={handleToggleTask}
                  onEdit={openEditModal}
                  onOpenAdd={openAddModal}
                />

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                  <ProgressCard stats={stats} subjects={subjects} />
                  <DeadlineHorizonCard tasks={tasks} onNavigate={(v) => handleNavigate(v)} />
                </div>

                <TaskBoard
                  tasks={tasks}
                  title="Task Queue"
                  query={query}
                  onQueryChange={setQuery}
                  statusFilter={statusFilter}
                  onStatusChange={setStatusFilter}
                  priorityFilter={priorityFilter}
                  onPriorityChange={setPriorityFilter}
                  subjectFilter={subjectFilter}
                  onSubjectChange={setSubjectFilter}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  onToggle={handleToggleTask}
                  onEdit={openEditModal}
                  onDelete={handleDeleteTask}
                  onOpenAdd={openAddModal}
                />
              </>
            )}

            {activeView === 'tasks' && (
              <TaskBoard
                tasks={tasks}
                title="All Tasks"
                query={query}
                onQueryChange={setQuery}
                statusFilter={statusFilter}
                onStatusChange={setStatusFilter}
                priorityFilter={priorityFilter}
                onPriorityChange={setPriorityFilter}
                subjectFilter={subjectFilter}
                onSubjectChange={setSubjectFilter}
                sortBy={sortBy}
                onSortChange={setSortBy}
                onToggle={handleToggleTask}
                onEdit={openEditModal}
                onDelete={handleDeleteTask}
                onOpenAdd={openAddModal}
              />
            )}

            {activeView === 'upcoming' && (
              <TaskBoard
                tasks={tasks}
                title="Upcoming & Overdue (Next 7 Days)"
                query={query}
                onQueryChange={setQuery}
                statusFilter={statusFilter}
                onStatusChange={setStatusFilter}
                priorityFilter={priorityFilter}
                onPriorityChange={setPriorityFilter}
                subjectFilter={subjectFilter}
                onSubjectChange={setSubjectFilter}
                sortBy={sortBy}
                onSortChange={setSortBy}
                upcomingOnly
                lockedStatus="pending"
                onToggle={handleToggleTask}
                onEdit={openEditModal}
                onDelete={handleDeleteTask}
                onOpenAdd={openAddModal}
              />
            )}

            {activeView === 'completed' && (
              <TaskBoard
                tasks={tasks}
                title="Completed Tasks"
                query={query}
                onQueryChange={setQuery}
                statusFilter={statusFilter}
                onStatusChange={setStatusFilter}
                priorityFilter={priorityFilter}
                onPriorityChange={setPriorityFilter}
                subjectFilter={subjectFilter}
                onSubjectChange={setSubjectFilter}
                sortBy={sortBy}
                onSortChange={setSortBy}
                lockedStatus="completed"
                onToggle={handleToggleTask}
                onEdit={openEditModal}
                onDelete={handleDeleteTask}
                onOpenAdd={openAddModal}
                onClearCompleted={handleClearCompleted}
              />
            )}

            {activeView === 'settings' && (
              <SettingsView
                stats={stats}
                onResetSamples={handleResetSamples}
                onClearCompleted={handleClearCompleted}
                onClearAll={handleClearAll}
              />
            )}
          </div>
        </div>
      </main>

      <TaskModal
        open={modalOpen}
        editingTask={editingTask}
        existingSubjects={subjectNames}
        onClose={closeModal}
        onSave={handleSaveTask}
      />

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}

export default App

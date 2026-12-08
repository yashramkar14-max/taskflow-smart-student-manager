import assert from 'node:assert/strict'
import test from 'node:test'
import { daysUntil, isValidDateKey, parseDateKey, toDateKey } from '../src/lib/dates.ts'
import { getRecommendation } from '../src/lib/recommend.ts'
import {
  STORAGE_KEY,
  buildSampleTasks,
  isTask,
  loadTasks,
  saveTasks,
} from '../src/lib/storage.ts'
import {
  computeStats,
  filterTasks,
  isOverdue,
  sortTasks,
  subjectBreakdown,
} from '../src/lib/tasks.ts'
import type { Task } from '../src/types.ts'

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial))
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
  }
}

const refNow = new Date(2026, 11, 8, 10, 0, 0) // Dec 8, 2026

test('date helpers parse and format local YYYY-MM-DD without UTC drift', () => {
  const key = toDateKey(refNow)
  assert.equal(key, '2026-12-08')
  assert.equal(isValidDateKey('2026-12-08'), true)
  assert.equal(isValidDateKey('2026-02-30'), false)
  assert.equal(parseDateKey('2026-12-09')?.getDate(), 9)
  assert.equal(daysUntil('2026-12-07', refNow), -1)
  assert.equal(daysUntil('2026-12-08', refNow), 0)
  assert.equal(daysUntil('2026-12-10', refNow), 2)
})

test('storage seeds 9 sample tasks across 6 subjects when absent and rejects corrupt JSON', () => {
  const emptyStorage = createMemoryStorage()
  const seeded = loadTasks(emptyStorage)
  assert.equal(seeded.length, 9)
  assert.equal(subjectBreakdown(seeded).length, 6)
  assert.equal(seeded.filter((t) => t.completed).length, 2)

  // Save custom task and reload
  const custom: Task = {
    id: 't-1',
    title: 'Algorithms Review',
    subject: 'Algorithms',
    description: 'Dynamic programming',
    deadline: '2026-12-10',
    priority: 'high',
    completed: false,
    createdAt: refNow.getTime(),
    completedAt: null,
  }
  assert.equal(isTask(custom), true)
  saveTasks([custom], emptyStorage)
  const reloaded = loadTasks(emptyStorage)
  assert.equal(reloaded.length, 1)
  assert.equal(reloaded[0].title, 'Algorithms Review')

  // Corrupt JSON -> []
  const corruptStorage = createMemoryStorage({ [STORAGE_KEY]: '{broken-json' })
  assert.deepEqual(loadTasks(corruptStorage), [])
})

test('recommendation engine implements exact urgency + priority scoring and tie-breakers', () => {
  const sample = buildSampleTasks(refNow)
  const rec = getRecommendation(sample, refNow)
  assert.ok(rec)
  // Sample-1 is -1 day overdue (urgency 52) + high (30) = 82
  assert.equal(rec.task.id, 'sample-1')
  assert.equal(rec.overdue, true)
  assert.equal(rec.score, 82)
  assert.match(rec.reason, /high priority/i)

  // All completed -> null
  const allDone = sample.map((t) => ({ ...t, completed: true, completedAt: refNow.getTime() }))
  assert.equal(getRecommendation(allDone, refNow), null)
})

test('computeStats, filterTasks, and sortTasks sink completed to bottom', () => {
  const sample = buildSampleTasks(refNow)
  const stats = computeStats(sample, refNow)
  assert.equal(stats.total, 9)
  assert.equal(stats.completed, 2)
  assert.equal(stats.pending, 7)
  assert.equal(stats.overdue, 1)
  assert.equal(stats.percent, 22)

  assert.equal(isOverdue(sample[0], refNow), true)

  const filtered = filterTasks(
    sample,
    { query: 'computer', status: 'pending', priority: 'high' },
    refNow
  )
  assert.equal(filtered.length, 1)
  assert.equal(filtered[0].id, 'sample-2')

  const sorted = sortTasks(sample, 'priority', refNow)
  // Last two items must be the completed tasks
  assert.equal(sorted[sorted.length - 1].completed, true)
  assert.equal(sorted[sorted.length - 2].completed, true)
})

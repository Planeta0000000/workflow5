import type {
  AssignFilter,
  RequestPriority,
  RequestStatus,
  SortMode
} from '~/types/models'
import { priorityLabels, statusLabels } from '#shared/utils/labels'

export const statusOptions = [
  { value: 'all', label: 'Все статусы' },
  ...Object.entries(statusLabels).map(([value, label]) => ({ value, label }))
] as { value: RequestStatus | 'all'; label: string }[]

export const priorityOptions = [
  { value: 'all', label: 'Все приоритеты' },
  ...Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))
] as { value: RequestPriority | 'all'; label: string }[]

export const assignOptions: { value: AssignFilter; label: string }[] = [
  { value: 'all', label: 'Все заявки' },
  { value: 'unassigned', label: 'Не назначены' },
  { value: 'assigned', label: 'Назначены' }
]

export const sortOptions: { value: SortMode; label: string }[] = [
  { value: 'new', label: 'Сначала новые' },
  { value: 'old', label: 'Сначала старые' },
  { value: 'priority', label: 'По приоритету' }
]

const months = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
]

const pad = (n: number) => String(n).padStart(2, '0')

export function formatTime(iso: string) {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatCreated(iso: string) {
  const d = new Date(iso)
  return `${d.getDate()} ${months[d.getMonth()]}, ${formatTime(iso)}`
}

export function formatDeadline(iso: string | null) {
  if (!iso) return 'Не указан'
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  return sameDay ? `Сегодня, ${formatTime(iso)}` : formatCreated(iso)
}

// «Олег Семёнов» превращается в «Олег С.»
export function shortName(name: string | null) {
  if (!name) return 'Не назначен'
  const parts = name.trim().split(/\s+/)
  if (parts.length < 2) return name
  return `${parts[0]} ${parts[1]![0]!.toUpperCase()}.`
}

export const ROLES = ['client', 'operator', 'agent', 'admin'] as const
export type Role = (typeof ROLES)[number]

export const STATUSES = ['new', 'assigned', 'in_progress', 'waiting', 'resolved', 'closed'] as const
export type RequestStatus = (typeof STATUSES)[number]

export const PRIORITIES = ['low', 'normal', 'high', 'critical'] as const
export type RequestPriority = (typeof PRIORITIES)[number]

export const SORT_MODES = ['new', 'old', 'priority'] as const
export type SortMode = (typeof SORT_MODES)[number]

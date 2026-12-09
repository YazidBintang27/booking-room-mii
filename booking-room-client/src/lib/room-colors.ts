export interface RoomColorTheme {
  borderLeft: string
  pillBg: string
  pillBorder: string
  pillText: string
  pillTime: string
  dot: string
}

const ROOM_PALETTES: RoomColorTheme[] = [
  {
    borderLeft: 'border-l-blue-500',
    pillBg: 'bg-blue-50 hover:bg-blue-100',
    pillBorder: 'border-blue-200',
    pillText: 'text-blue-950',
    pillTime: 'text-blue-700',
    dot: 'bg-blue-500',
  },
  {
    borderLeft: 'border-l-rose-500',
    pillBg: 'bg-rose-50 hover:bg-rose-100',
    pillBorder: 'border-rose-200',
    pillText: 'text-rose-950',
    pillTime: 'text-rose-700',
    dot: 'bg-rose-500',
  },
  {
    borderLeft: 'border-l-amber-500',
    pillBg: 'bg-amber-50 hover:bg-amber-100',
    pillBorder: 'border-amber-200',
    pillText: 'text-amber-950',
    pillTime: 'text-amber-700',
    dot: 'bg-amber-500',
  },
  {
    borderLeft: 'border-l-emerald-500',
    pillBg: 'bg-emerald-50 hover:bg-emerald-100',
    pillBorder: 'border-emerald-200',
    pillText: 'text-emerald-950',
    pillTime: 'text-emerald-700',
    dot: 'bg-emerald-500',
  },
  {
    borderLeft: 'border-l-violet-500',
    pillBg: 'bg-violet-50 hover:bg-violet-100',
    pillBorder: 'border-violet-200',
    pillText: 'text-violet-950',
    pillTime: 'text-violet-700',
    dot: 'bg-violet-500',
  },
  {
    borderLeft: 'border-l-cyan-500',
    pillBg: 'bg-cyan-50 hover:bg-cyan-100',
    pillBorder: 'border-cyan-200',
    pillText: 'text-cyan-950',
    pillTime: 'text-cyan-700',
    dot: 'bg-cyan-500',
  },
  {
    borderLeft: 'border-l-orange-500',
    pillBg: 'bg-orange-50 hover:bg-orange-100',
    pillBorder: 'border-orange-200',
    pillText: 'text-orange-950',
    pillTime: 'text-orange-700',
    dot: 'bg-orange-500',
  },
]

export function getRoomColorTheme(roomId: number): RoomColorTheme {
  const index = Math.abs(roomId) % ROOM_PALETTES.length
  return ROOM_PALETTES[index]
}

export function getFloorBadgeClass(floor: string): string {
  if (floor === 'FLOOR_37') {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200'
  }
  return 'bg-teal-50 text-teal-700 border-teal-200'
}

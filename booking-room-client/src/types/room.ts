import type { Facility } from './facility'

export type Floor = 'FLOOR_18' | 'FLOOR_37'

export const FLOOR_OPTIONS: {
  value: Floor
  label: string
  codePrefix: string
}[] = [
  { value: 'FLOOR_37', label: 'Lantai 37', codePrefix: 'LT37' },
  { value: 'FLOOR_18', label: 'Lantai 18', codePrefix: 'LT18' },
]

export function getFloorCodePrefix(floor: Floor): string {
  return (
    FLOOR_OPTIONS.find((opt) => opt.value === floor)?.codePrefix ??
    (floor === 'FLOOR_37' ? 'LT37' : 'LT18')
  )
}

export interface Room {
  id: number
  roomCode: string
  name: string
  description?: string | null
  capacity: number
  floor: Floor
  floorLabel: string
  partnerRoomId?: number | null
  partnerRoomCode?: string | null
  partnerRoomName?: string | null
  isActive: boolean
  facilities: Facility[]
  createdAt?: string
  updatedAt?: string
}

export interface RoomRequest {
  roomCode?: string
  name: string
  description?: string
  capacity: number
  floor: Floor
  partnerRoomId?: number | null
  isActive?: boolean
  facilityIds?: number[]
}

import type { Facility } from './facility'

export type Floor = 'FLOOR_18' | 'FLOOR_37'

export const FLOOR_OPTIONS: { value: Floor; label: string }[] = [
  { value: 'FLOOR_37', label: 'Lantai 37' },
  { value: 'FLOOR_18', label: 'Lantai 18' },
]

export interface Room {
  id: number
  name: string
  description?: string | null
  capacity: number
  floor: Floor
  floorLabel: string
  joinGroup?: string | null
  isActive: boolean
  facilities: Facility[]
  createdAt?: string
  updatedAt?: string
}

export interface RoomRequest {
  name: string
  description?: string
  capacity: number
  floor: Floor
  joinGroup?: string
  isActive?: boolean
  facilityIds?: number[]
}

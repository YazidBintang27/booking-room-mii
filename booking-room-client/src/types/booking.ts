import type { Room } from './room'

export type BookingStatus = 'AVAILABLE' | 'CONFIRMED' | 'CANCELLED'

export interface Booking {
  id: number
  title: string
  bookedByName: string
  email: string
  startTime: string // LocalDateTime ISO: "2026-12-09T09:00:00"
  endTime: string
  status: BookingStatus
  isJoin: boolean
  rooms: Room[]
  createdAt?: string
  updatedAt?: string
}

export interface BookingRequest {
  title: string
  bookedByName: string
  email: string
  startTime: string
  endTime: string
  roomIds: number[]
}

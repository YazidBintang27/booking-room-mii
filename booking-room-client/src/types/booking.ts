export interface Facility {
  id: number
  name: string
}

export interface Room {
  id: number
  name: string
  floorOrLocation: string
  capacity: number
  isActive: boolean
  facilities: Facility[]
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export interface Booking {
  id: number
  roomId: number
  roomName?: string
  bookedByName: string
  divisionOrContact: string
  eventTitle: string
  startTime: string // ISO string: "2026-12-08T09:00:00"
  endTime: string // ISO string: "2026-12-08T11:00:00"
  status: BookingStatus
}

export interface CreateBookingPayload {
  roomId: number
  bookedByName: string
  divisionOrContact: string
  eventTitle: string
  startTime: string
  endTime: string
}

export interface CreateRoomPayload {
  name: string
  floorOrLocation: string
  capacity: number
  isActive: boolean
  facilityNames: string[]
}

export type UpdateRoomPayload = Partial<CreateRoomPayload>

export type UpdateBookingPayload = Partial<CreateBookingPayload> & {
  status?: BookingStatus
}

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

export interface Booking {
  id: number
  roomId: number
  roomName?: string
  bookedByName: string
  divisionOrContact: string
  eventTitle: string
  startTime: string // ISO string: "2026-12-08T09:00:00"
  endTime: string // ISO string: "2026-12-08T11:00:00"
  status: 'CONFIRMED' | 'CANCELLED'
}

export interface CreateBookingPayload {
  roomId: number
  bookedByName: string
  divisionOrContact: string
  eventTitle: string
  startTime: string
  endTime: string
}

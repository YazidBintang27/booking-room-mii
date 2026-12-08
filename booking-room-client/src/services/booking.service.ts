import { checkBookingOverlap } from '@/lib/date-utils'
import type {
  Booking,
  CreateBookingPayload,
  UpdateBookingPayload,
} from '@/types/booking'
import { MOCK_BOOKINGS, MOCK_ROOMS } from './mock-data'

let bookingsStore: Booking[] = structuredClone(MOCK_BOOKINGS)

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms))

export const bookingService = {
  async getBookings(): Promise<Booking[]> {
    await delay()
    return structuredClone(bookingsStore)
  },

  async createBooking(payload: CreateBookingPayload): Promise<Booking> {
    await delay()

    const conflict = checkBookingOverlap(
      {
        roomId: payload.roomId,
        startTime: payload.startTime,
        endTime: payload.endTime,
      },
      bookingsStore,
    )

    if (conflict) {
      throw new Error(
        `Jadwal bentrok dengan "${conflict.eventTitle}" (${conflict.bookedByName})`,
      )
    }

    const room = MOCK_ROOMS.find((r) => r.id === payload.roomId)
    const newBooking: Booking = {
      id: Date.now(),
      roomId: payload.roomId,
      roomName: room?.name ?? 'Unknown Room',
      bookedByName: payload.bookedByName,
      divisionOrContact: payload.divisionOrContact,
      eventTitle: payload.eventTitle,
      startTime: payload.startTime,
      endTime: payload.endTime,
      status: 'CONFIRMED',
    }

    bookingsStore = [...bookingsStore, newBooking]
    return structuredClone(newBooking)
  },

  async updateBooking(
    id: number,
    payload: UpdateBookingPayload,
  ): Promise<Booking> {
    await delay()
    const index = bookingsStore.findIndex((b) => b.id === id)
    if (index === -1) throw new Error('Booking tidak ditemukan')

    const current = bookingsStore[index]
    const nextRoomId = payload.roomId ?? current.roomId
    const nextStart = payload.startTime ?? current.startTime
    const nextEnd = payload.endTime ?? current.endTime

    if (payload.status !== 'CANCELLED') {
      const conflict = checkBookingOverlap(
        {
          roomId: nextRoomId,
          startTime: nextStart,
          endTime: nextEnd,
          excludeBookingId: id,
        },
        bookingsStore,
      )

      if (conflict) {
        throw new Error(
          `Jadwal bentrok dengan "${conflict.eventTitle}" (${conflict.bookedByName})`,
        )
      }
    }

    const room = MOCK_ROOMS.find((r) => r.id === nextRoomId)
    const updated: Booking = {
      ...current,
      ...payload,
      roomName: room?.name ?? current.roomName,
    }

    bookingsStore[index] = updated
    return structuredClone(updated)
  },

  async cancelBooking(id: number): Promise<Booking> {
    return this.updateBooking(id, { status: 'CANCELLED' })
  },
}

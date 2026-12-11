import { api } from '@/lib/axios'
import type { BaseResponse } from '@/types/base'
import type { Booking, BookingRequest } from '@/types/booking'
// import { MOCK_BOOKINGS, MOCK_ROOMS } from './mock-data'

// let bookingsStore: Booking[] = structuredClone(MOCK_BOOKINGS)

// const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms))

export const bookingService = {
  async getBookings(): Promise<Booking[]> {
    const res = await api.get<BaseResponse<Booking[]>>('/v1/bookings')
    return res.data.data
  },

  async createBooking(payload: BookingRequest): Promise<Booking> {
    const res = await api.post<BaseResponse<Booking>>('/v1/bookings', payload)
    return res.data.data
  },

  async updateBooking(id: number, payload: BookingRequest): Promise<Booking> {
    const res = await api.put<BaseResponse<Booking>>(
      `/v1/bookings/${id}`,
      payload,
    )
    return res.data.data
  },

  async verifyBookingCode(id: number, bookingCode: string): Promise<void> {
    await api.post(`/v1/bookings/${id}/verify-code`, { bookingCode })
  },

  async cancelBooking(id: number, bookingCode: string): Promise<void> {
    await api.patch(`/v1/bookings/${id}/cancel`, { bookingCode })
  },

  async deleteBooking(id: number): Promise<void> {
    await api.delete(`/v1/bookings/${id}`)
  },
}

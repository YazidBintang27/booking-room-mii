import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { bookingService } from '@/services/booking.service'
import type { BookingRequest } from '@/types/booking'

export const BOOKING_KEYS = {
  all: ['bookings'] as const,
}

export function useBookings() {
  return useQuery({
    queryKey: BOOKING_KEYS.all,
    queryFn: () => bookingService.getBookings(),
  })
}

export function useCreateBooking() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: BookingRequest) =>
      bookingService.createBooking(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.all })
      toast.success('Booking ruangan berhasil dibuat')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal membuat booking')
    },
  })
}

export function useUpdateBooking() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: BookingRequest }) =>
      bookingService.updateBooking(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.all })
      toast.success('Jadwal booking berhasil diperbarui')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal memperbarui jadwal')
    },
  })
}

export function useVerifyBookingCode() {
  return useMutation({
    mutationFn: ({ id, bookingCode }: { id: number; bookingCode: string }) =>
      bookingService.verifyBookingCode(id, bookingCode),
  })
}

export function useCancelBooking() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, bookingCode }: { id: number; bookingCode: string }) =>
      bookingService.cancelBooking(id, bookingCode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.all })
      toast.success('Booking berhasil dibatalkan')
    },
  })
}

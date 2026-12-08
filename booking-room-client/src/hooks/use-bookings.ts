import { bookingService } from '@/services/booking.service'
import type {
  CreateBookingPayload,
  UpdateBookingPayload,
} from '@/types/booking'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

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
    mutationFn: (payload: CreateBookingPayload) =>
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
    mutationFn: ({
      id,
      payload,
    }: {
      id: number
      payload: UpdateBookingPayload
    }) => bookingService.updateBooking(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.all })
      toast.success('Jadwal booking berhasil diperbarui')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal memperbarui jadwal')
    },
  })
}

export function useCancelBooking() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => bookingService.cancelBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.all })
      toast.success('Booking berhasil dibatalkan')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal membatalkan booking')
    },
  })
}

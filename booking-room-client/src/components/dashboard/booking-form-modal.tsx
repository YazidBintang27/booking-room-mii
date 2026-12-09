import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import dayjs from 'dayjs'
import { AlertCircle, Check } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { checkBookingOverlap, formatTimeRange } from '@/lib/date-utils'
import { cn } from '@/lib/utils'
import { useCreateBooking, useUpdateBooking } from '@/hooks/use-bookings'
import type { Booking } from '@/types/booking'
import type { Room } from '@/types/room'

const bookingFormSchema = z
  .object({
    roomIds: z.array(z.number()).min(1, 'Pilih minimal 1 ruangan'),
    date: z.string().min(1, 'Tanggal wajib diisi'),
    startHour: z.string().min(1, 'Jam mulai wajib diisi'),
    endHour: z.string().min(1, 'Jam selesai wajib diisi'),
    title: z.string().min(2, 'Judul kegiatan minimal 2 karakter').max(150),
    bookedByName: z.string().min(2, 'Nama pemesan wajib diisi').max(100),
    email: z.string().email('Format email tidak valid'),
  })
  .refine((data) => data.endHour > data.startHour, {
    message: 'Jam selesai harus lebih akhir dari jam mulai',
    path: ['endHour'],
  })

type BookingFormValues = z.infer<typeof bookingFormSchema>

interface BookingFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  rooms: Room[]
  existingBookings: Booking[]
  defaultRoomId?: number
  defaultDate?: string
  editingBooking?: Booking | null
}

export function BookingFormModal({
  open,
  onOpenChange,
  rooms,
  existingBookings,
  defaultRoomId,
  defaultDate,
  editingBooking,
}: BookingFormModalProps) {
  const createBooking = useCreateBooking()
  const updateBooking = useUpdateBooking()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      roomIds: defaultRoomId ? [defaultRoomId] : [],
      date: defaultDate ?? dayjs().format('YYYY-MM-DD'),
      startHour: '09:00',
      endHour: '12:00',
      title: '',
      bookedByName: '',
      email: '',
    },
  })

  useEffect(() => {
    if (!open) return

    if (editingBooking) {
      reset({
        roomIds: editingBooking.rooms.map((r) => r.id),
        date: dayjs(editingBooking.startTime).format('YYYY-MM-DD'),
        startHour: dayjs(editingBooking.startTime).format('HH:mm'),
        endHour: dayjs(editingBooking.endTime).format('HH:mm'),
        title: editingBooking.title,
        bookedByName: editingBooking.bookedByName,
        email: editingBooking.email,
      })
    } else {
      reset({
        roomIds: defaultRoomId
          ? [defaultRoomId]
          : rooms[0]
            ? [rooms[0].id]
            : [],
        date: defaultDate ?? dayjs().format('YYYY-MM-DD'),
        startHour: '09:00',
        endHour: '12:00',
        title: '',
        bookedByName: '',
        email: '',
      })
    }
  }, [open, editingBooking, defaultRoomId, defaultDate, rooms, reset])

  const watchedRoomIds = watch('roomIds')
  const watchedDate = watch('date')
  const watchedStart = watch('startHour')
  const watchedEnd = watch('endHour')

  const toggleRoomSelection = (roomId: number) => {
    const exists = watchedRoomIds.includes(roomId)
    const next = exists
      ? watchedRoomIds.filter((id) => id !== roomId)
      : [...watchedRoomIds, roomId]
    setValue('roomIds', next, { shouldValidate: true })
  }

  const overlappingBooking =
    watchedRoomIds.length > 0 &&
    watchedDate &&
    watchedStart &&
    watchedEnd &&
    watchedEnd > watchedStart
      ? checkBookingOverlap(
          {
            roomIds: watchedRoomIds,
            startTime: `${watchedDate}T${watchedStart}:00`,
            endTime: `${watchedDate}T${watchedEnd}:00`,
            excludeBookingId: editingBooking?.id,
          },
          existingBookings,
        )
      : null

  const onSubmit = async (values: BookingFormValues) => {
    const payload = {
      title: values.title,
      bookedByName: values.bookedByName,
      email: values.email,
      startTime: `${values.date}T${values.startHour}:00`,
      endTime: `${values.date}T${values.endHour}:00`,
      roomIds: values.roomIds,
    }

    if (editingBooking) {
      await updateBooking.mutateAsync({ id: editingBooking.id, payload })
    } else {
      await createBooking.mutateAsync(payload)
    }

    onOpenChange(false)
  }

  const isPending = createBooking.isPending || updateBooking.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingBooking ? 'Edit Jadwal Booking' : 'Buat Booking Ruangan'}
          </DialogTitle>
          <DialogDescription>
            Pilih satu atau beberapa ruangan (jika digabung), lalu tentukan
            tanggal dan jam sesi.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Multi-Pilih Ruangan */}
          <div className="space-y-1.5">
            <Label>
              Pilih Ruangan{' '}
              <span className="text-xs font-normal text-slate-500">
                (bisa pilih lebih dari 1 untuk digabung)
              </span>
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {rooms.map((room) => {
                const isSelected = watchedRoomIds.includes(room.id)
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => toggleRoomSelection(room.id)}
                    className={cn(
                      'flex items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition-colors',
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                    )}
                  >
                    <div>
                      <div className="font-semibold">{room.name}</div>
                      <div
                        className={cn(
                          'text-[11px]',
                          isSelected ? 'text-slate-300' : 'text-slate-400',
                        )}
                      >
                        {room.floorLabel} • {room.capacity} org
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                )
              })}
            </div>
            {errors.roomIds && (
              <p className="text-xs text-red-500">{errors.roomIds.message}</p>
            )}
          </div>

          {/* Tanggal & Jam */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="booking-date">Tanggal</Label>
              <Input id="booking-date" type="date" {...register('date')} />
              {errors.date && (
                <p className="text-xs text-red-500">{errors.date.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="booking-start">Jam Mulai</Label>
              <Input
                id="booking-start"
                type="time"
                {...register('startHour')}
              />
              {errors.startHour && (
                <p className="text-xs text-red-500">
                  {errors.startHour.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="booking-end">Jam Selesai</Label>
              <Input id="booking-end" type="time" {...register('endHour')} />
              {errors.endHour && (
                <p className="text-xs text-red-500">{errors.endHour.message}</p>
              )}
            </div>
          </div>

          {overlappingBooking && (
            <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Jadwal bentrok terdeteksi!</p>
                <p>
                  Ruangan tersebut sudah dibooking untuk{' '}
                  <strong>{overlappingBooking.title}</strong> (
                  {formatTimeRange(
                    overlappingBooking.startTime,
                    overlappingBooking.endTime,
                  )}
                  ) oleh {overlappingBooking.bookedByName}.
                </p>
              </div>
            </div>
          )}

          {/* Judul Kegiatan */}
          <div className="space-y-1.5">
            <Label htmlFor="event-title">Nama Kegiatan / Meeting</Label>
            <Input
              id="event-title"
              placeholder="Contoh: Sprint Planning / Training Batch 4"
              {...register('title')}
            />
            {errors.title && (
              <p className="text-xs text-red-500">{errors.title.message}</p>
            )}
          </div>

          {/* Pemesan & Email */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="booked-by">Nama Pemesan / PIC</Label>
              <Input
                id="booked-by"
                placeholder="Contoh: Budi Santoso"
                {...register('bookedByName')}
              />
              {errors.bookedByName && (
                <p className="text-xs text-red-500">
                  {errors.bookedByName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="booked-email">Email Pemesan</Label>
              <Input
                id="booked-email"
                type="email"
                placeholder="budi@metrodata.co.id"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isPending || Boolean(overlappingBooking)}
            >
              {isPending
                ? 'Menyimpan...'
                : editingBooking
                  ? 'Simpan Perubahan'
                  : 'Konfirmasi Booking'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import dayjs from 'dayjs'
import { AlertCircle } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { checkBookingOverlap, formatTimeRange } from '@/lib/date-utils'
import { useCreateBooking, useUpdateBooking } from '@/hooks/use-bookings'
import type { Booking, Room } from '@/types/booking'

const bookingFormSchema = z
  .object({
    roomId: z.coerce.number().min(1, 'Pilih ruangan terlebih dahulu'),
    date: z.string().min(1, 'Tanggal wajib diisi'),
    startHour: z.string().min(1, 'Jam mulai wajib diisi'),
    endHour: z.string().min(1, 'Jam selesai wajib diisi'),
    eventTitle: z.string().min(2, 'Judul kegiatan minimal 2 karakter'),
    bookedByName: z.string().min(2, 'Nama pemesan wajib diisi'),
    divisionOrContact: z.string().min(2, 'Divisi atau kontak wajib diisi'),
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
      roomId: defaultRoomId ?? rooms[0]?.id ?? 0,
      date: defaultDate ?? dayjs().format('YYYY-MM-DD'),
      startHour: '09:00',
      endHour: '12:00',
      eventTitle: '',
      bookedByName: '',
      divisionOrContact: '',
    },
  })

  useEffect(() => {
    if (!open) return

    if (editingBooking) {
      reset({
        roomId: editingBooking.roomId,
        date: dayjs(editingBooking.startTime).format('YYYY-MM-DD'),
        startHour: dayjs(editingBooking.startTime).format('HH:mm'),
        endHour: dayjs(editingBooking.endTime).format('HH:mm'),
        eventTitle: editingBooking.eventTitle,
        bookedByName: editingBooking.bookedByName,
        divisionOrContact: editingBooking.divisionOrContact,
      })
    } else {
      reset({
        roomId: defaultRoomId ?? rooms[0]?.id ?? 0,
        date: defaultDate ?? dayjs().format('YYYY-MM-DD'),
        startHour: '09:00',
        endHour: '12:00',
        eventTitle: '',
        bookedByName: '',
        divisionOrContact: '',
      })
    }
  }, [open, editingBooking, defaultRoomId, defaultDate, rooms, reset])

  const watchedRoomId = Number(watch('roomId'))
  const watchedDate = watch('date')
  const watchedStart = watch('startHour')
  const watchedEnd = watch('endHour')

  // Live check bentrok jadwal saat user memilih jam
  const overlappingBooking =
    watchedRoomId &&
    watchedDate &&
    watchedStart &&
    watchedEnd &&
    watchedEnd > watchedStart
      ? checkBookingOverlap(
          {
            roomId: watchedRoomId,
            startTime: `${watchedDate}T${watchedStart}:00`,
            endTime: `${watchedDate}T${watchedEnd}:00`,
            excludeBookingId: editingBooking?.id,
          },
          existingBookings,
        )
      : null

  const onSubmit = async (values: BookingFormValues) => {
    const payload = {
      roomId: values.roomId,
      bookedByName: values.bookedByName,
      divisionOrContact: values.divisionOrContact,
      eventTitle: values.eventTitle,
      startTime: `${values.date}T${values.startHour}:00`,
      endTime: `${values.date}T${values.endHour}:00`,
    }

    if (editingBooking) {
      await updateBooking.mutateAsync({ id: editingBooking.id, payload })
    } else {
      await createBooking.mutateAsync(payload)
    }

    onOpenChange(false)
  }

  const isPending = createBooking.isPending || updateBooking.isPending
  const selectedRoomObj = rooms.find((r) => r.id === watchedRoomId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingBooking ? 'Edit Jadwal Booking' : 'Buat Booking Ruangan'}
          </DialogTitle>
          <DialogDescription>
            Isi detail pemesanan ruangan. Untuk sesi berbeda di hari yang sama,
            buat jadwal terpisah.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Pilihan Ruangan */}
          <div className="space-y-1.5">
            <Label>Ruangan</Label>
            <Select
              value={watchedRoomId ? String(watchedRoomId) : ''}
              onValueChange={(val) => setValue('roomId', Number(val))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih ruangan">
                  {selectedRoomObj
                    ? `${selectedRoomObj.name} (${selectedRoomObj.floorOrLocation} • ${selectedRoomObj.capacity} org)`
                    : 'Pilih ruangan'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {rooms.map((room) => (
                  <SelectItem key={room.id} value={String(room.id)}>
                    {room.name} ({room.floorOrLocation} • {room.capacity} org)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.roomId && (
              <p className="text-xs text-red-500">{errors.roomId.message}</p>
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

          {/* Peringatan Real-Time Jika Bentrok */}
          {overlappingBooking && (
            <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Jadwal bentrok terdeteksi!</p>
                <p>
                  Ruangan ini sudah dibooking untuk{' '}
                  <strong>{overlappingBooking.eventTitle}</strong> (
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
              {...register('eventTitle')}
            />
            {errors.eventTitle && (
              <p className="text-xs text-red-500">
                {errors.eventTitle.message}
              </p>
            )}
          </div>

          {/* Pemesan & Divisi/Kontak */}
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
              <Label htmlFor="division-contact">Divisi / No. Kontak</Label>
              <Input
                id="division-contact"
                placeholder="Contoh: IT App / 0812xxx"
                {...register('divisionOrContact')}
              />
              {errors.divisionOrContact && (
                <p className="text-xs text-red-500">
                  {errors.divisionOrContact.message}
                </p>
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

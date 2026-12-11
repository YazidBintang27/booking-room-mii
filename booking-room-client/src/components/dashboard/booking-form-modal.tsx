import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import dayjs from 'dayjs'
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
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
import { Switch } from '@/components/ui/switch'
import {
  addMinutesToTime,
  checkBookingOverlap,
  formatTimeRange,
  getNextBookableDate,
  isBookingOnDate,
  isPastDate,
  isSunday,
} from '@/lib/date-utils'
import { getRoomColorTheme } from '@/lib/room-colors'
import { cn } from '@/lib/utils'
import { useCreateBooking, useUpdateBooking } from '@/hooks/use-bookings'
import type { Booking } from '@/types/booking'
import type { Room } from '@/types/room'

const DURATION_PRESETS = [
  { label: '1 Jam', minutes: 60 },
  { label: '1,5 Jam', minutes: 90 },
  { label: '2 Jam', minutes: 120 },
  { label: '3 Jam', minutes: 180 },
]

const bookingFormSchema = z
  .object({
    roomIds: z.array(z.number()).min(1, 'Pilih minimal 1 ruangan'),
    date: z
      .string()
      .min(1, 'Tanggal wajib diisi')
      .refine((val) => !isSunday(val), {
        message: 'Booking tidak tersedia pada hari Minggu',
      })
      .refine((val) => !isPastDate(val), {
        message: 'Tanggal booking tidak boleh di masa lalu',
      }),
    startHour: z.string().min(1, 'Jam mulai wajib diisi'),
    endHour: z.string().min(1, 'Jam selesai wajib diisi'),
    title: z
      .string()
      .min(2, 'Judul kegiatan minimal 2 karakter')
      .max(60, 'Judul maksimal 60 karakter'),
    bookedByName: z
      .string()
      .min(2, 'Nama pemesan wajib diisi')
      .max(40, 'Nama maksimal 40 karakter'),
    email: z.email('Format email tidak valid'),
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
  verifiedBookingCode?: string
}

export function BookingFormModal({
  open,
  onOpenChange,
  rooms,
  existingBookings,
  defaultRoomId,
  defaultDate,
  editingBooking,
  verifiedBookingCode,
}: BookingFormModalProps) {
  const createBooking = useCreateBooking()
  const updateBooking = useUpdateBooking()

  const [primaryRoomId, setPrimaryRoomId] = useState<number | null>(
    defaultRoomId ?? null,
  )
  const [joinWithPartner, setJoinWithPartner] = useState(false)
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)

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
      date: getNextBookableDate(defaultDate),
      startHour: '08:00',
      endHour: '09:00',
      title: '',
      bookedByName: '',
      email: '',
    },
  })

  useEffect(() => {
    if (!open) {
      setCreatedBooking(null)
      setCopiedCode(false)
      return
    }

    setCreatedBooking(null)
    setCopiedCode(false)

    if (editingBooking) {
      const initialPrimaryId = editingBooking.rooms[0]?.id ?? null
      const initialJoined = editingBooking.rooms.length > 1
      setPrimaryRoomId(initialPrimaryId)
      setJoinWithPartner(initialJoined)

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
      const targetDate = getNextBookableDate(defaultDate)
      setPrimaryRoomId(defaultRoomId ?? null)
      setJoinWithPartner(false)

      reset({
        roomIds: defaultRoomId ? [defaultRoomId] : [],
        date: targetDate,
        startHour: '08:00',
        endHour: '09:00',
        title: '',
        bookedByName: '',
        email: '',
      })
    }
  }, [open, editingBooking, defaultRoomId, defaultDate, reset])

  const rawRoomIds = watch('roomIds')
  const watchedRoomIds = useMemo(() => rawRoomIds ?? [], [rawRoomIds])
  const watchedDate = watch('date')
  const watchedStart = watch('startHour')
  const watchedEnd = watch('endHour')
  const watchedTitle = watch('title') ?? ''
  const watchedBookedBy = watch('bookedByName') ?? ''

  const isSelectedDateSunday = isSunday(watchedDate)
  const isSelectedDatePast = isPastDate(watchedDate)

  const primaryRoom = rooms.find((r) => r.id === primaryRoomId)
  const partnerRoom = primaryRoom?.partnerRoomId
    ? rooms.find(
        (r) => r.id === primaryRoom.partnerRoomId && r.floor === primaryRoom.floor,
      )
    : undefined

  const handleSelectPrimaryRoom = (room: Room) => {
    setPrimaryRoomId(room.id)
    setJoinWithPartner(false)
    setValue('roomIds', [room.id], { shouldValidate: true })
  }

  const handleToggleJoinPartner = (checked: boolean) => {
    setJoinWithPartner(checked)
    if (!primaryRoom) return
    const nextIds =
      checked && partnerRoom ? [primaryRoom.id, partnerRoom.id] : [primaryRoom.id]
    setValue('roomIds', nextIds, { shouldValidate: true })
  }

  const handleApplyDuration = (minutes: number) => {
    if (!watchedStart) return
    setValue('endHour', addMinutesToTime(watchedStart, minutes), {
      shouldValidate: true,
    })
  }

  // Jadwal yang sudah terisi pada tanggal & ruangan terpilih agar user tidak menebak-nebak
  const occupiedSlotsOnDate = useMemo(() => {
    if (watchedRoomIds.length === 0 || !watchedDate || isSelectedDateSunday) {
      return []
    }

    return existingBookings
      .filter((b) => {
        if (b.status === 'CANCELLED') return false
        if (editingBooking && b.id === editingBooking.id) return false
        if (!isBookingOnDate(b, watchedDate)) return false
        return b.rooms.some((r) => watchedRoomIds.includes(r.id))
      })
      .sort((a, b) => dayjs(a.startTime).diff(dayjs(b.startTime)))
  }, [
    existingBookings,
    watchedRoomIds,
    watchedDate,
    isSelectedDateSunday,
    editingBooking,
  ])

  const conflictInfo =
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

  const totalSelectedCapacity = rooms
    .filter((r) => watchedRoomIds.includes(r.id))
    .reduce((sum, r) => sum + r.capacity, 0)

  const handleCopyBookingCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(true)
      toast.success('Kode booking berhasil disalin')
      setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      toast.error('Gagal menyalin kode booking')
    }
  }

  const onSubmit = async (values: BookingFormValues) => {
    const payload = {
      title: values.title,
      bookedByName: values.bookedByName,
      email: values.email,
      startTime: `${values.date}T${values.startHour}:00`,
      endTime: `${values.date}T${values.endHour}:00`,
      roomIds: values.roomIds,
      ...(editingBooking && verifiedBookingCode
        ? { bookingCode: verifiedBookingCode }
        : {}),
    }

    if (editingBooking) {
      await updateBooking.mutateAsync({ id: editingBooking.id, payload })
      onOpenChange(false)
    } else {
      const created = await createBooking.mutateAsync(payload)
      if (created.bookingCode) {
        setCreatedBooking(created)
      } else {
        onOpenChange(false)
      }
    }
  }

  const isPending = createBooking.isPending || updateBooking.isPending
  const todayMinDate = dayjs().format('YYYY-MM-DD')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        {createdBooking ? (
          <>
            <DialogHeader className="shrink-0 border-b px-5 pt-5 pr-10 pb-4">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
                <DialogTitle>Booking Berhasil Dibuat</DialogTitle>
              </div>
              <DialogDescription>
                Simpan kode booking berikut untuk mengubah atau membatalkan
                jadwal di kemudian hari.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 p-5">
              {/* Kotak Kode Booking */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-center">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700">
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Kode Booking Anda</span>
                </div>
                <div className="mt-2 font-mono text-2xl font-bold tracking-widest text-slate-900 select-all">
                  {createdBooking.bookingCode}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-3 h-8 bg-white text-xs"
                  onClick={() =>
                    createdBooking.bookingCode &&
                    handleCopyBookingCode(createdBooking.bookingCode)
                  }
                >
                  {copiedCode ? (
                    <>
                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                      Salin Kode Booking
                    </>
                  )}
                </Button>
              </div>

              {/* Ringkasan Singkat */}
              <div className="space-y-1.5 rounded-lg border bg-slate-50 p-3.5 text-xs text-slate-700">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Kegiatan</span>
                  <span className="text-right font-semibold text-slate-900">
                    {createdBooking.title}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Ruangan</span>
                  <span className="text-right font-semibold text-slate-900">
                    {createdBooking.rooms.map((r) => r.name).join(' + ')}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Jadwal</span>
                  <span className="text-right font-semibold text-slate-900">
                    {dayjs(createdBooking.startTime).format('DD MMM YYYY')} •{' '}
                    {formatTimeRange(
                      createdBooking.startTime,
                      createdBooking.endTime,
                    )}{' '}
                    WIB
                  </span>
                </div>
              </div>

              <p className="text-center text-xs text-slate-500">
                Informasi lengkap &amp; kode booking juga telah dikirim ke email{' '}
                <strong className="text-slate-700">
                  {createdBooking.email}
                </strong>
                .
              </p>
            </div>

            <DialogFooter className="mx-0 mb-0 shrink-0">
              <Button type="button" onClick={() => onOpenChange(false)}>
                Selesai
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader className="shrink-0 border-b px-4 pt-4 pr-10 pb-3">
          <DialogTitle>
            {editingBooking ? 'Edit Jadwal Booking' : 'Buat Booking Ruangan'}
          </DialogTitle>
          <DialogDescription>
            Pilih ruangan, tentukan jadwal, dan lengkapi data kegiatan Anda.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-auto flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-auto space-y-4 overflow-y-auto overscroll-contain p-4">
            {/* Pilih Ruangan (Single-select agar mudah ganti ruangan kapan saja) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Pilih Ruangan</Label>
                {watchedRoomIds.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    Total kapasitas: <strong>{totalSelectedCapacity} org</strong>
                  </span>
                )}
              </div>

              {(
                [
                  { floor: 'FLOOR_37', label: 'Lantai 37' },
                  { floor: 'FLOOR_18', label: 'Lantai 18' },
                ] as const
              ).map((section) => {
                const floorRooms = rooms.filter(
                  (r) => r.floor === section.floor,
                )
                if (floorRooms.length === 0) return null

                return (
                  <div key={section.floor} className="space-y-1.5">
                    <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      {section.label}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {floorRooms.map((room) => {
                        const isPrimary = primaryRoomId === room.id
                        const isJoinedPartner =
                          joinWithPartner && partnerRoom?.id === room.id
                        const isSelected = isPrimary || isJoinedPartner
                        const theme = getRoomColorTheme(room.id)

                        return (
                          <button
                            key={room.id}
                            type="button"
                            onClick={() => handleSelectPrimaryRoom(room)}
                            className={cn(
                              'flex items-center justify-between rounded-md border border-l-4 px-3 py-2 text-left text-xs transition-all',
                              theme.borderLeft,
                              isSelected
                                ? cn(
                                    theme.pillBg,
                                    theme.pillBorder,
                                    theme.pillText,
                                    'ring-1 ring-slate-400/50 shadow-2xs',
                                  )
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                            )}
                          >
                            <div className="min-w-0 pr-2">
                              <div className="flex items-center gap-1.5 font-semibold">
                                <span className="truncate">{room.name}</span>
                                {isJoinedPartner && (
                                  <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                                    Digabung
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 text-[11px] opacity-75">
                                {room.roomCode ? `${room.roomCode} • ` : ''}
                                {room.capacity} org
                              </div>
                            </div>

                            {isSelected && (
                              <Check
                                className={cn(
                                  'h-4 w-4 shrink-0',
                                  theme.pillTime,
                                )}
                              />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}

              {/* Opsi Gabung Ruangan yang eksplisit dengan Switch */}
              {primaryRoom && partnerRoom && (
                <label
                  htmlFor="join-partner-switch"
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors',
                    joinWithPartner
                      ? 'border-indigo-300 bg-indigo-50/80'
                      : 'border-dashed border-slate-300 bg-slate-50/70 hover:border-indigo-300',
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Gabungkan dengan {partnerRoom.name}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Kapasitas menjadi{' '}
                        <strong>
                          {primaryRoom.capacity + partnerRoom.capacity} orang
                        </strong>{' '}
                        ({primaryRoom.capacity} + {partnerRoom.capacity} org)
                        </p>
                    </div>
                  </div>

                  <Switch
                    id="join-partner-switch"
                    checked={joinWithPartner}
                    onCheckedChange={handleToggleJoinPartner}
                  />
                </label>
              )}

              {errors.roomIds && (
                <p className="text-xs text-red-500">{errors.roomIds.message}</p>
              )}
            </div>

            {/* Tanggal & Jam */}
            <div className="space-y-2.5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="booking-date">Tanggal</Label>
                  <Input
                    id="booking-date"
                    type="date"
                    min={todayMinDate}
                    aria-invalid={
                      Boolean(errors.date) ||
                      isSelectedDateSunday ||
                      isSelectedDatePast
                    }
                    {...register('date')}
                  />
                  {(errors.date ||
                    isSelectedDateSunday ||
                    isSelectedDatePast) && (
                    <p className="text-xs text-red-500">
                      {errors.date?.message ??
                        (isSelectedDateSunday
                          ? 'Booking tidak tersedia pada hari Minggu'
                          : 'Tanggal booking tidak boleh di masa lalu')}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="booking-start">Jam Mulai</Label>
                  <Input
                    id="booking-start"
                    type="time"
                    aria-invalid={Boolean(errors.startHour)}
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
                  <Input
                    id="booking-end"
                    type="time"
                    aria-invalid={Boolean(errors.endHour)}
                    {...register('endHour')}
                  />
                  {errors.endHour && (
                    <p className="text-xs text-red-500">
                      {errors.endHour.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Preset Durasi Cepat */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500">
                  Durasi cepat:
                </span>
                {DURATION_PRESETS.map((preset) => {
                  const targetEnd = addMinutesToTime(
                    watchedStart,
                    preset.minutes,
                  )
                  const isActivePreset = watchedEnd === targetEnd
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleApplyDuration(preset.minutes)}
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                        isActivePreset
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-900',
                      )}
                    >
                      {preset.label}
                    </button>
                  )
                })}
              </div>

              {/* Preview Jadwal Terisi pada Ruangan & Tanggal Terpilih */}
              {watchedRoomIds.length > 0 &&
                watchedDate &&
                !isSelectedDateSunday && (
                  <div
                    className={cn(
                      'rounded-md border px-3 py-2 text-xs',
                      occupiedSlotsOnDate.length === 0
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700',
                    )}
                  >
                    {occupiedSlotsOnDate.length === 0 ? (
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>
                          Belum ada jadwal terisi pada{' '}
                          <strong>
                            {dayjs(watchedDate).format('DD MMM YYYY')}
                          </strong>{' '}
                          — semua jam tersedia.
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 font-medium text-slate-800">
                          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          <span>
                            Sudah terisi pada{' '}
                            {dayjs(watchedDate).format('DD MMM YYYY')}:
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {occupiedSlotsOnDate.map((b) => {
                            const matchedRoomNames = b.rooms
                              .filter((r) => watchedRoomIds.includes(r.id))
                              .map((r) => r.name)
                              .join(' & ')
                            return (
                              <span
                                key={b.id}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                              >
                                <strong>
                                  {formatTimeRange(b.startTime, b.endTime)}
                                </strong>
                                {watchedRoomIds.length > 1 && (
                                  <span className="text-indigo-700">
                                    ({matchedRoomNames})
                                  </span>
                                )}
                                <span className="max-w-32 truncate text-slate-500">
                                  • {b.title}
                                </span>
                              </span>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </div>

            {/* Peringatan Bentrok Spesifik */}
            {conflictInfo && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Jadwal bentrok terdeteksi!</p>
                  <p>
                    Ruangan{' '}
                    <strong>
                      {conflictInfo.conflictingRoomNames.join(' & ')}
                    </strong>{' '}
                    sudah dibooking untuk{' '}
                    <strong>{conflictInfo.booking.title}</strong> (
                    {formatTimeRange(
                      conflictInfo.booking.startTime,
                      conflictInfo.booking.endTime,
                    )}
                    ) oleh {conflictInfo.booking.bookedByName}.
                  </p>
                </div>
              </div>
            )}

            {/* Judul Kegiatan */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="event-title">Nama Kegiatan / Meeting</Label>
                <span
                  className={cn(
                    'text-xs',
                    watchedTitle.length > 60
                      ? 'font-semibold text-red-500'
                      : 'text-slate-400',
                  )}
                >
                  {watchedTitle.length}/60
                </span>
              </div>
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
                <div className="flex items-center justify-between">
                  <Label htmlFor="booked-by">Nama Pemesan / PIC</Label>
                  <span
                    className={cn(
                      'text-xs',
                      watchedBookedBy.length > 40
                        ? 'font-semibold text-red-500'
                        : 'text-slate-400',
                    )}
                  >
                    {watchedBookedBy.length}/40
                  </span>
                </div>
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
                {errors.email ? (
                  <p className="text-xs text-red-500">{errors.email.message}</p>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Informasi &amp; kode booking dikirim ke email ini
                  </p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="mx-0 mb-0 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                isPending ||
                Boolean(conflictInfo) ||
                isSelectedDateSunday ||
                isSelectedDatePast
              }
            >
              {isPending
                ? 'Menyimpan...'
                : editingBooking
                  ? 'Simpan Perubahan'
                  : 'Buat Booking'}
            </Button>
          </DialogFooter>
        </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

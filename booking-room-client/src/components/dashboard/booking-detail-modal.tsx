import { useState } from 'react'
import dayjs from 'dayjs'
import {
  Building2,
  Calendar,
  Clock,
  Mail,
  Pencil,
  Trash2,
  User,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatTimeRange } from '@/lib/date-utils'
import { useCancelBooking } from '@/hooks/use-bookings'
import type { Booking } from '@/types/booking'

interface BookingDetailModalProps {
  booking: Booking | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (booking: Booking) => void
}

export function BookingDetailModal({
  booking,
  open,
  onOpenChange,
  onEdit,
}: BookingDetailModalProps) {
  const cancelBooking = useCancelBooking()
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false)

  if (!booking) return null

  const roomNames = booking.rooms.map((r) => r.name).join(' + ')
  const totalCapacity = booking.rooms.reduce((sum, r) => sum + r.capacity, 0)
  const isCancelled = booking.status === 'CANCELLED'
  const isPast = !isCancelled && !dayjs(booking.endTime).isAfter(dayjs())
  const canModify = !isCancelled && !isPast

  const handleConfirmCancel = async () => {
    await cancelBooking.mutateAsync(booking.id)
    setConfirmCancelOpen(false)
    onOpenChange(false)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {isPast && (
                <Badge
                  variant="secondary"
                  className="bg-slate-100 text-slate-600"
                >
                  Selesai
                </Badge>
              )}
              {booking.isJoin && (
                <Badge
                  variant="secondary"
                  className="bg-indigo-50 text-indigo-700"
                >
                  Ruangan Digabung
                </Badge>
              )}
              <span className="text-xs text-slate-500">ID #{booking.id}</span>
            </div>
            <DialogTitle className="pt-1 text-lg break-words">
              {booking.title}
            </DialogTitle>
            <DialogDescription>
              Detail informasi pemesanan ruangan
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 rounded-lg border bg-slate-50 p-4 text-sm">
            <div className="flex items-center gap-3">
              <Building2 className="h-4 w-4 shrink-0 text-slate-500" />
              <div>
                <p className="text-xs text-slate-500">Ruangan</p>
                <p className="font-medium text-slate-900">
                  {roomNames}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    ({totalCapacity} org)
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 shrink-0 text-slate-500" />
              <div>
                <p className="text-xs text-slate-500">Tanggal</p>
                <p className="font-medium text-slate-900">
                  {dayjs(booking.startTime).format('dddd, DD MMMM YYYY')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 shrink-0 text-slate-500" />
              <div>
                <p className="text-xs text-slate-500">Waktu Sesi</p>
                <p className="font-medium text-slate-900">
                  {formatTimeRange(booking.startTime, booking.endTime)} WIB
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <User className="h-4 w-4 shrink-0 text-slate-500" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">Pemesan / PIC</p>
                <p className="font-medium text-slate-900 wrap-break-word">
                  {booking.bookedByName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 shrink-0 text-slate-500" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">Email</p>
                <p className="truncate font-medium text-slate-900">
                  {booking.email}
                </p>
              </div>
            </div>
          </div>

          <DialogFooter className="flex-row items-center justify-between sm:justify-between">
            {canModify ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={cancelBooking.isPending}
                onClick={() => setConfirmCancelOpen(true)}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Batalkan Booking
              </Button>
            ) : (
              <p className="text-xs text-slate-500">
                {isCancelled
                  ? 'Booking ini sudah dibatalkan.'
                  : 'Jadwal ini sudah selesai.'}
              </p>
            )}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                Tutup
              </Button>
              {canModify && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false)
                    onEdit(booking)
                  }}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit Jadwal
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Konfirmasi Pembatalan dengan AlertDialog */}
      <AlertDialog
        open={confirmCancelOpen}
        onOpenChange={setConfirmCancelOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan Booking Ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Booking <strong>&ldquo;{booking.title}&rdquo;</strong> di ruangan{' '}
              <strong>{roomNames}</strong> (
              {dayjs(booking.startTime).format('DD MMM YYYY')},{' '}
              {formatTimeRange(booking.startTime, booking.endTime)} WIB) akan
              dibatalkan dan slot waktu akan kembali tersedia.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelBooking.isPending}>
              Kembali
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={cancelBooking.isPending}
              onClick={handleConfirmCancel}
            >
              {cancelBooking.isPending ? 'Membatalkan...' : 'Ya, Batalkan'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

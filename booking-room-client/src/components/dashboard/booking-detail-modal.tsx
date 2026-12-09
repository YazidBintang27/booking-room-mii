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

  if (!booking) return null

  const roomNames = booking.rooms.map((r) => r.name).join(' + ')

  const handleCancel = async () => {
    const confirmed = window.confirm(
      `Batalkan booking "${booking.title}" di ruangan ${roomNames}?`,
    )
    if (!confirmed) return

    await cancelBooking.mutateAsync(booking.id)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="min-w-0">
          <div className="flex items-center gap-2">
            <Badge className="bg-emerald-600">{booking.status}</Badge>
            {booking.isJoin && (
              <Badge variant="secondary">Ruangan Digabung</Badge>
            )}
            <span className="text-xs text-slate-500">ID #{booking.id}</span>
          </div>
          <DialogTitle className="pt-1 text-lg break-all">
            {booking.title}
          </DialogTitle>
          <DialogDescription>
            Detail informasi pemesanan ruangan
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-lg border bg-slate-50 p-4 text-sm">
          <div className="flex items-center gap-3">
            <Building2 className="h-4 w-4 text-slate-500" />
            <div>
              <p className="text-xs text-slate-500">Ruangan</p>
              <p className="font-medium text-slate-900">{roomNames}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Calendar className="h-4 w-4 text-slate-500" />
            <div>
              <p className="text-xs text-slate-500">Tanggal</p>
              <p className="font-medium text-slate-900">
                {dayjs(booking.startTime).format('dddd, DD MMMM YYYY')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Clock className="h-4 w-4 text-slate-500" />
            <div>
              <p className="text-xs text-slate-500">Waktu Sesi</p>
              <p className="font-medium text-slate-900">
                {formatTimeRange(booking.startTime, booking.endTime)} WIB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <User className="h-4 w-4 text-slate-500" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-500">Pemesan / PIC</p>
              <p className="font-medium text-slate-900 wrap-break-word">
                {booking.bookedByName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-slate-500" />
            <div>
              <p className="text-xs text-slate-500">Email</p>
              <p className="font-medium text-slate-900">{booking.email}</p>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-row justify-between sm:justify-between">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={cancelBooking.isPending}
            onClick={handleCancel}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Batalkan Booking
          </Button>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Tutup
            </Button>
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
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

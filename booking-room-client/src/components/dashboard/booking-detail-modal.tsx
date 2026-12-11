import { useState } from 'react'
import dayjs from 'dayjs'
import {
  Building2,
  Calendar,
  Clock,
  KeyRound,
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatTimeRange } from '@/lib/date-utils'
import { useCancelBooking, useVerifyBookingCode } from '@/hooks/use-bookings'
import type { Booking } from '@/types/booking'

interface BookingDetailModalProps {
  booking: Booking | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (booking: Booking, verifiedBookingCode: string) => void
}

type CodePromptMode = 'edit' | 'cancel' | null

export function BookingDetailModal({
  booking,
  open,
  onOpenChange,
  onEdit,
}: BookingDetailModalProps) {
  const cancelBooking = useCancelBooking()
  const verifyBookingCode = useVerifyBookingCode()

  const [codePromptMode, setCodePromptMode] = useState<CodePromptMode>(null)
  const [bookingCodeInput, setBookingCodeInput] = useState('')
  const [codeError, setCodeError] = useState<string | null>(null)

  if (!booking) return null

  const roomNames = booking.rooms.map((r) => r.name).join(' + ')
  const totalCapacity = booking.rooms.reduce((sum, r) => sum + r.capacity, 0)
  const isCancelled = booking.status === 'CANCELLED'
  const isPast = !isCancelled && !dayjs(booking.endTime).isAfter(dayjs())
  const canModify = !isCancelled && !isPast

  const openCodePrompt = (mode: 'edit' | 'cancel') => {
    setBookingCodeInput('')
    setCodeError(null)
    setCodePromptMode(mode)
  }

  const closeCodePrompt = () => {
    setCodePromptMode(null)
    setBookingCodeInput('')
    setCodeError(null)
  }

  const handleSubmitCode = async () => {
    const normalized = bookingCodeInput.trim().toUpperCase()
    if (!normalized) {
      setCodeError('Masukkan kode booking terlebih dahulu')
      return
    }

    setCodeError(null)
    try {
      if (codePromptMode === 'edit') {
        await verifyBookingCode.mutateAsync({
          id: booking.id,
          bookingCode: normalized,
        })
        closeCodePrompt()
        onOpenChange(false)
        onEdit(booking, normalized)
      } else if (codePromptMode === 'cancel') {
        await cancelBooking.mutateAsync({
          id: booking.id,
          bookingCode: normalized,
        })
        closeCodePrompt()
        onOpenChange(false)
      }
    } catch (err) {
      setCodeError(
        err instanceof Error ? err.message : 'Kode booking tidak sesuai',
      )
    }
  }

  const isSubmittingCode =
    verifyBookingCode.isPending || cancelBooking.isPending

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="min-w-0">
            {(booking.bookingCode || isPast || booking.isJoin) && (
              <div className="flex flex-wrap items-center gap-2">
                {booking.bookingCode && (
                  <Badge
                    variant="outline"
                    className="bg-slate-50 font-mono text-xs font-semibold text-slate-700"
                  >
                    {booking.bookingCode}
                  </Badge>
                )}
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
              </div>
            )}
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
                onClick={() => openCodePrompt('cancel')}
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
                  onClick={() => openCodePrompt('edit')}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit Jadwal
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Verifikasi Kode Booking untuk Edit / Batalkan */}
      <AlertDialog
        open={Boolean(codePromptMode)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) closeCodePrompt()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-indigo-600" />
              <span>
                {codePromptMode === 'cancel'
                  ? 'Batalkan Booking Ini?'
                  : 'Verifikasi Kode Booking'}
              </span>
            </AlertDialogTitle>
            <AlertDialogDescription>
              {codePromptMode === 'cancel' ? (
                <>
                  Masukkan kode booking untuk membatalkan{' '}
                  <strong>&ldquo;{booking.title}&rdquo;</strong> di ruangan{' '}
                  <strong>{roomNames}</strong> (
                  {dayjs(booking.startTime).format('DD MMM YYYY')},{' '}
                  {formatTimeRange(booking.startTime, booking.endTime)} WIB).
                </>
              ) : (
                <>
                  Masukkan kode booking yang dikirim ke email pemesan untuk
                  mengubah jadwal <strong>&ldquo;{booking.title}&rdquo;</strong>
                  .
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="verify-booking-code">Kode Booking</Label>
            <Input
              id="verify-booking-code"
              placeholder="Contoh: BK-7K4M9P"
              value={bookingCodeInput}
              autoFocus
              aria-invalid={Boolean(codeError)}
              className="font-mono uppercase"
              onChange={(e) => {
                setBookingCodeInput(e.target.value)
                if (codeError) setCodeError(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleSubmitCode()
                }
              }}
            />
            {codeError && <p className="text-xs text-red-500">{codeError}</p>}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmittingCode}>
              Kembali
            </AlertDialogCancel>
            <AlertDialogAction
              variant={codePromptMode === 'cancel' ? 'destructive' : 'default'}
              disabled={isSubmittingCode}
              onClick={handleSubmitCode}
            >
              {isSubmittingCode
                ? 'Memeriksa...'
                : codePromptMode === 'cancel'
                  ? 'Ya, Batalkan'
                  : 'Lanjut Edit'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

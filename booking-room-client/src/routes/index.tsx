import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import dayjs from 'dayjs'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { RoomSummaryCards } from '@/components/dashboard/room-summary-cards'
import { RoomTimelineGrid } from '@/components/dashboard/room-timeline-grid'
import { BookingFormModal } from '@/components/dashboard/booking-form-modal'
import { BookingDetailModal } from '@/components/dashboard/booking-detail-modal'
import { useRooms } from '@/hooks/use-rooms'
import { useBookings } from '@/hooks/use-bookings'
import type { Booking } from '@/types/booking'
import { getNextBookableDate } from '@/lib/date-utils'

const searchSchema = z.object({
  date: z.string().optional(),
})

export const Route = createFileRoute('/')({
  validateSearch: (search) => searchSchema.parse(search),
  component: SchedulePage,
})

function SchedulePage() {
  const { date: rawDate } = Route.useSearch()
  const date = getNextBookableDate(rawDate)
  const navigate = Route.useNavigate()

  const { data: allRooms = [], isLoading: isLoadingRooms } = useRooms()
  const { data: bookings = [], isLoading: isLoadingBookings } = useBookings()

  const [floorFilter, setFloorFilter] = useState<string>('ALL')

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [presetRoomId, setPresetRoomId] = useState<number | undefined>()
  const [presetDate, setPresetDate] = useState<string | undefined>()
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)
  const [verifiedBookingCode, setVerifiedBookingCode] = useState<
    string | undefined
  >()

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  const activeRooms = allRooms.filter((r) => r.isActive)
  const floorLabels = ['ALL', ...new Set(activeRooms.map((r) => r.floorLabel))]

  const filteredRooms =
    floorFilter === 'ALL'
      ? activeRooms
      : activeRooms.filter((r) => r.floorLabel === floorFilter)

  const handleOpenCreateModal = (roomId?: number, targetDate?: string) => {
    setEditingBooking(null)
    setVerifiedBookingCode(undefined)
    setPresetRoomId(roomId)
    setPresetDate(getNextBookableDate(targetDate ?? date))
    setIsFormOpen(true)
  }

  const handleOpenDetailModal = (booking: Booking) => {
    setSelectedBooking(booking)
    setIsDetailOpen(true)
  }

  const handleOpenEditFromDetail = (booking: Booking, code: string) => {
    setEditingBooking(booking)
    setVerifiedBookingCode(code)
    setPresetRoomId(booking.rooms[0]?.id)
    setPresetDate(dayjs(booking.startTime).format('YYYY-MM-DD'))
    setIsFormOpen(true)
  }

  const isLoading = isLoadingRooms || isLoadingBookings

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Jadwal Ruangan</h1>
          <p className="text-sm text-slate-500">
            Cek ketersediaan ruang meeting dan buat pemesanan dengan cepat
          </p>
        </div>

        <Button onClick={() => handleOpenCreateModal()}>
          <Plus className="mr-1.5 h-4 w-4" />
          Buat Booking
        </Button>
      </div>

      {/* Filter Lantai */}
      {floorLabels.length > 2 && (
        <div className="flex flex-wrap items-center gap-2">
          {floorLabels.map((label) => (
            <Button
              key={label}
              size="sm"
              variant={floorFilter === label ? 'default' : 'outline'}
              className={
                floorFilter === label
                  ? 'bg-blue-700 text-white hover:bg-blue-800'
                  : 'bg-white text-slate-600 hover:text-slate-900'
              }
              onClick={() => setFloorFilter(label)}
            >
              {label === 'ALL' ? 'Semua Lantai' : label}
            </Button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-lg border bg-white py-12 text-center text-sm text-slate-500">
          Memuat jadwal ruangan...
        </div>
      ) : (
        <>
          <RoomSummaryCards
            rooms={filteredRooms}
            allRooms={activeRooms}
            bookings={bookings}
            onQuickBook={(roomId) => handleOpenCreateModal(roomId, date)}
          />

          <RoomTimelineGrid
            rooms={filteredRooms}
            bookings={bookings}
            selectedDate={date}
            onChangeDate={(newDate) =>
              navigate({ search: { date: newDate }, resetScroll: false })
            }
            onSelectSlot={(roomId, slotDate) =>
              handleOpenCreateModal(roomId, slotDate)
            }
            onSelectBooking={handleOpenDetailModal}
          />
        </>
      )}

      <BookingFormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        rooms={activeRooms}
        existingBookings={bookings}
        defaultRoomId={presetRoomId}
        defaultDate={presetDate}
        editingBooking={editingBooking}
        verifiedBookingCode={verifiedBookingCode}
      />

      <BookingDetailModal
        booking={selectedBooking}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        onEdit={handleOpenEditFromDetail}
      />
    </div>
  )
}

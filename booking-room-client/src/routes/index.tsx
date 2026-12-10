import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import dayjs from 'dayjs'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RoomSummaryCards } from '@/components/dashboard/room-summary-cards'
import { RoomTimelineGrid } from '@/components/dashboard/room-timeline-grid'
import { BookingFormModal } from '@/components/dashboard/booking-form-modal'
import { BookingDetailModal } from '@/components/dashboard/booking-detail-modal'
import { useRooms } from '@/hooks/use-rooms'
import { useBookings } from '@/hooks/use-bookings'
import type { Booking } from '@/types/booking'
import { getNextBookableDate, isSunday } from '@/lib/date-utils'

const searchSchema = z.object({
  date: z
    .string()
    .optional()
    .default(() => getNextBookableDate()),
})

export const Route = createFileRoute('/')({
  validateSearch: (search) => searchSchema.parse(search),
  component: DashboardPage,
})

function DashboardPage() {
  const { date } = Route.useSearch()
  const navigate = Route.useNavigate()

  const { data: allRooms = [], isLoading: isLoadingRooms } = useRooms()
  const { data: bookings = [], isLoading: isLoadingBookings } = useBookings()

  const [floorFilter, setFloorFilter] = useState<string>('ALL')

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [presetRoomId, setPresetRoomId] = useState<number | undefined>()
  const [presetDate, setPresetDate] = useState<string | undefined>()
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)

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
    setPresetRoomId(roomId ?? filteredRooms[0]?.id)
    setPresetDate(getNextBookableDate(targetDate ?? date))
    setIsFormOpen(true)
  }

  const handleOpenDetailModal = (booking: Booking) => {
    setSelectedBooking(booking)
    setIsDetailOpen(true)
  }

  const handleOpenEditFromDetail = (booking: Booking) => {
    setEditingBooking(booking)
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
            Monitoring ketersediaan dan pemesanan ruangan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Input
            type="date"
            value={date}
            onChange={(e) => {
              if (!e.target.value) return
              if (isSunday(e.target.value)) {
                toast.warning(
                  'Hari Minggu tidak tersedia untuk booking. Dialihkan ke hari Senin.',
                )
                navigate({
                  search: { date: getNextBookableDate(e.target.value) },
                  resetScroll: false,
                })
                return
              }
              navigate({
                search: { date: e.target.value },
                resetScroll: false,
              })
            }}
            className="w-44 bg-white"
          />
          <Button onClick={() => handleOpenCreateModal()}>
            <Plus className="mr-1.5 h-4 w-4" />
            Buat Booking
          </Button>
        </div>
      </div>

      {/* Filter Lantai */}
      {/* <div className="flex flex-wrap items-center gap-2">
        {floorLabels.map((label) => (
          <Button
            key={label}
            size="sm"
            variant={floorFilter === label ? 'default' : 'outline'}
            onClick={() => setFloorFilter(label)}
          >
            {label === 'ALL' ? 'Semua Lantai' : label}
          </Button>
        ))}
      </div> */}

      {isLoading ? (
        <div className="rounded-lg border bg-white py-12 text-center text-sm text-slate-500">
          Memuat jadwal ruangan...
        </div>
      ) : (
        <>
          <RoomSummaryCards
            rooms={filteredRooms}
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

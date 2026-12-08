import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import dayjs from 'dayjs'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RoomSummaryCards } from '@/components/dashboard/room-summary-cards'
import { RoomTimelineGrid } from '@/components/dashboard/room-timeline-grid'
import { BookingFormModal } from '@/components/dashboard/booking-form-modal'
import { BookingDetailModal } from '@/components/dashboard/booking-detail-modal'
import { useRooms } from '@/hooks/use-rooms'
import { useBookings } from '@/hooks/use-bookings'
import type { Booking } from '@/types/booking'

const searchSchema = z.object({
  date: z.string().optional().default(dayjs().format('YYYY-MM-DD')),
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

  const [locationFilter, setLocationFilter] = useState<string>('ALL')

  // State Modal Form (Create / Edit)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [presetRoomId, setPresetRoomId] = useState<number | undefined>()
  const [presetDate, setPresetDate] = useState<string | undefined>()
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)

  // State Modal Detail
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  // Hanya tampilkan ruangan yang statusnya aktif
  const activeRooms = allRooms.filter((r) => r.isActive)
  const locations = [
    'ALL',
    ...new Set(activeRooms.map((r) => r.floorOrLocation)),
  ]
  const filteredRooms =
    locationFilter === 'ALL'
      ? activeRooms
      : activeRooms.filter((r) => r.floorOrLocation === locationFilter)

  const handleOpenCreateModal = (roomId?: number, targetDate?: string) => {
    setEditingBooking(null)
    setPresetRoomId(roomId ?? filteredRooms[0]?.id)
    setPresetDate(targetDate ?? date)
    setIsFormOpen(true)
  }

  const handleOpenDetailModal = (booking: Booking) => {
    setSelectedBooking(booking)
    setIsDetailOpen(true)
  }

  const handleOpenEditFromDetail = (booking: Booking) => {
    setEditingBooking(booking)
    setPresetRoomId(booking.roomId)
    setPresetDate(dayjs(booking.startTime).format('YYYY-MM-DD'))
    setIsFormOpen(true)
  }

  const isLoading = isLoadingRooms || isLoadingBookings

  return (
    <div className="space-y-6">
      {/* Header & Aksi Utama */}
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
              if (e.target.value) {
                navigate({ search: { date: e.target.value } })
              }
            }}
            className="w-44 bg-white"
          />
          <Button onClick={() => handleOpenCreateModal()}>
            <Plus className="mr-1.5 h-4 w-4" />
            Buat Booking
          </Button>
        </div>
      </div>

      {/* Filter Lokasi */}
      <div className="flex flex-wrap items-center gap-2">
        {locations.map((loc) => (
          <Button
            key={loc}
            size="sm"
            variant={locationFilter === loc ? 'default' : 'outline'}
            onClick={() => setLocationFilter(loc)}
          >
            {loc === 'ALL' ? 'Semua Lokasi' : loc}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="rounded-lg border bg-white py-12 text-center text-sm text-slate-500">
          Memuat jadwal ruangan...
        </div>
      ) : (
        <>
          {/* Kartu Ringkasan & Status Real-Time */}
          <RoomSummaryCards
            rooms={filteredRooms}
            bookings={bookings}
            onQuickBook={(roomId) => handleOpenCreateModal(roomId, date)}
          />

          {/* Kalender Timeline Mingguan */}
          <RoomTimelineGrid
            rooms={filteredRooms}
            bookings={bookings}
            selectedDate={date}
            onChangeDate={(newDate) => navigate({ search: { date: newDate } })}
            onSelectSlot={(roomId, slotDate) =>
              handleOpenCreateModal(roomId, slotDate)
            }
            onSelectBooking={handleOpenDetailModal}
          />
        </>
      )}

      {/* Modal Form Create / Edit Booking */}
      <BookingFormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        rooms={activeRooms}
        existingBookings={bookings}
        defaultRoomId={presetRoomId}
        defaultDate={presetDate}
        editingBooking={editingBooking}
      />

      {/* Modal Detail & Batalkan Booking */}
      <BookingDetailModal
        booking={selectedBooking}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        onEdit={handleOpenEditFromDetail}
      />
    </div>
  )
}

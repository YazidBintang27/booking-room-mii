import dayjs from 'dayjs'
import isBetween from 'dayjs/plugin/isBetween'
import { Building2, CalendarPlus, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { isBookingInRoom } from '@/lib/date-utils'
import { getRoomColorTheme } from '@/lib/room-colors'
import { cn } from '@/lib/utils'
import type { Booking } from '@/types/booking'
import type { Floor, Room } from '@/types/room'

dayjs.extend(isBetween)

// Mapping gambar statis di folder public/images/rooms/
const ROOM_IMAGES: Record<string, string> = {
  liverpool: '/images/rooms/liverpool.jpg',
  manchester: '/images/rooms/manchester.jpg',
  madrid: '/images/rooms/madrid.jpg',
  valencia: '/images/rooms/valencia.jpg',
  munich: '/images/rooms/munich.jpg',
  amsterdam: '/images/rooms/amsterdam.jpg',
  osaka: '/images/rooms/osaka.jpg',
}

const DEFAULT_ROOM_IMAGE = '/meeting-room.jpg'

function getRoomImage(roomName: string): string {
  return ROOM_IMAGES[roomName.trim().toLowerCase()] ?? DEFAULT_ROOM_IMAGE
}

const FLOOR_SECTIONS: { floor: Floor; title: string; accentClass: string }[] = [
  {
    floor: 'FLOOR_37',
    title: 'Lantai 37',
    accentClass: 'bg-indigo-600',
  },
  {
    floor: 'FLOOR_18',
    title: 'Lantai 18',
    accentClass: 'bg-teal-600',
  },
]

interface RoomSummaryCardsProps {
  rooms: Room[]
  bookings: Booking[]
  onQuickBook: (roomId: number) => void
}

export function RoomSummaryCards({
  rooms,
  bookings,
  onQuickBook,
}: RoomSummaryCardsProps) {
  const now = dayjs()

  return (
    <div className="space-y-8">
      {FLOOR_SECTIONS.map((section) => {
        const floorRooms = rooms.filter((r) => r.floor === section.floor)
        if (floorRooms.length === 0) return null

        return (
          <section key={section.floor} className="space-y-3">
            {/* Header Section Lantai */}
            <div className="flex items-center gap-2.5">
              <span
                className={cn('h-5 w-1.5 rounded-full', section.accentClass)}
              />
              <Building2 className="h-4 w-4 text-slate-500" />
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                {section.title}
              </h2>
              <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-600">
                {floorRooms.length} Ruangan
              </span>
            </div>

            {/* Grid Kartu Ruangan per Lantai */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {floorRooms.map((room) => {
                const theme = getRoomColorTheme(room.id)

                const activeBooking = bookings.find(
                  (b) =>
                    b.status === 'CONFIRMED' &&
                    isBookingInRoom(b, room.id) &&
                    now.isBetween(
                      dayjs(b.startTime),
                      dayjs(b.endTime),
                      null,
                      '[)',
                    ),
                )

                return (
                  <Card
                    key={room.id}
                    className={cn(
                      'group relative flex flex-col justify-between gap-3 overflow-hidden border-0 border-l-4 !py-4 text-white shadow-sm',
                      theme.borderLeft,
                    )}
                  >
                    {/* Overlay ditaruh lebih dulu agar <img> tidak kena selector :first-child */}
                    <div className="absolute inset-0 z-[1] bg-linear-to-b from-slate-950/75 via-slate-900/65 to-slate-950/90" />

                    <img
                      src={getRoomImage(room.name)}
                      alt={`Ruangan ${room.name}`}
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_ROOM_IMAGE
                      }}
                      className="absolute inset-0 z-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    <CardHeader className="relative z-10 px-4 pt-0 pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base leading-tight text-white">
                            {room.name}
                          </CardTitle>
                          <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-200">
                            <Users className="h-3.5 w-3.5 text-slate-300" />
                            Kapasitas {room.capacity} orang
                          </p>
                        </div>

                        {activeBooking ? (
                          <Badge className="bg-amber-500 text-white hover:bg-amber-600">
                            Dipakai s/d{' '}
                            {dayjs(activeBooking.endTime).format('HH:mm')}
                          </Badge>
                        ) : (
                          <Badge className="border-emerald-400/40 bg-emerald-600/90 text-white hover:bg-emerald-600">
                            Tersedia
                          </Badge>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="relative z-10 space-y-2.5 px-4 pt-0 pb-0">
                      <div className="flex flex-wrap gap-1.5">
                        {room.facilities.map((fac) => (
                          <Badge
                            key={fac.id}
                            variant="outline"
                            className="border-white/25 bg-white/15 text-[11px] font-normal text-white backdrop-blur-xs"
                          >
                            {fac.name}
                          </Badge>
                        ))}
                      </div>

                      <Button
                        size="sm"
                        className="w-full bg-white font-semibold text-slate-900 hover:bg-slate-100"
                        onClick={() => onQuickBook(room.id)}
                      >
                        <CalendarPlus className="mr-1.5 h-3.5 w-3.5 text-blue-700" />
                        Book {room.name}
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

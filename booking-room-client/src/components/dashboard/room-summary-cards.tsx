import { useState } from 'react'
import dayjs from 'dayjs'
import isBetween from 'dayjs/plugin/isBetween'
import {
  Building2,
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  Link2,
  Users,
} from 'lucide-react'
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
  allRooms?: Room[]
  bookings: Booking[]
  onQuickBook: (roomId: number) => void
}

export function RoomSummaryCards({
  rooms,
  allRooms,
  bookings,
  onQuickBook,
}: RoomSummaryCardsProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const now = dayjs()
  const lookupRooms = allRooms ?? rooms

  const availableNowCount = rooms.filter((room) => {
    const activeBooking = bookings.find(
      (b) =>
        b.status === 'CONFIRMED' &&
        isBookingInRoom(b, room.id) &&
        now.isBetween(dayjs(b.startTime), dayjs(b.endTime), null, '[)'),
    )
    return !activeBooking
  }).length

  return (
    <div className="space-y-4">
      {/* Header Status Live yang bisa di-collapse agar mudah lompat ke kalender */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span className="text-sm font-semibold text-slate-900">
            Status Ruangan Saat Ini
          </span>
          <span className="text-xs text-slate-500">
            ({availableNowCount} dari {rooms.length} tersedia sekarang •{' '}
            {now.format('HH:mm')} WIB)
          </span>
        </div>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 gap-1 px-2 text-xs text-slate-600"
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          <span>{isExpanded ? 'Sembunyikan Kartu' : 'Tampilkan Kartu'}</span>
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>

      {isExpanded && (
        <div className="space-y-6">
          {FLOOR_SECTIONS.map((section) => {
            const floorRooms = rooms.filter((r) => r.floor === section.floor)
            if (floorRooms.length === 0) return null

            return (
              <section key={section.floor} className="space-y-3">
                {/* Header Section Lantai */}
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      'h-5 w-1.5 rounded-full',
                      section.accentClass,
                    )}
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
                    const partnerRoom = room.partnerRoomId
                      ? lookupRooms.find(
                          (r) => r.id === room.partnerRoomId && r.isActive,
                        )
                      : undefined
                    const combinedCapacity = partnerRoom
                      ? room.capacity + partnerRoom.capacity
                      : null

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
                              <div className="flex items-center gap-2">
                                <CardTitle className="text-base leading-tight text-white">
                                  {room.name}
                                </CardTitle>
                                {room.roomCode && (
                                  <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                                    {room.roomCode}
                                  </span>
                                )}
                              </div>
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
                          {partnerRoom && combinedCapacity && (
                            <div className="inline-flex items-center gap-1.5 rounded-md border border-indigo-300/40 bg-indigo-500/30 px-2 py-1 text-[11px] font-medium text-indigo-100 backdrop-blur-xs">
                              <Link2 className="h-3 w-3 shrink-0" />
                              <span>
                                Bisa gabung dengan {partnerRoom.name} (Total{' '}
                                {combinedCapacity} org)
                              </span>
                            </div>
                          )}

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
      )}
    </div>
  )
}

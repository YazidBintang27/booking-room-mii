import dayjs from 'dayjs'
import isBetween from 'dayjs/plugin/isBetween'
import { CalendarPlus, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { isBookingInRoom } from '@/lib/date-utils'
import { getFloorBadgeClass, getRoomColorTheme } from '@/lib/room-colors'
import { cn } from '@/lib/utils'
import type { Booking } from '@/types/booking'
import type { Room } from '@/types/room'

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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room) => {
        const theme = getRoomColorTheme(room.id)

        const activeBooking = bookings.find(
          (b) =>
            b.status === 'CONFIRMED' &&
            isBookingInRoom(b, room.id) &&
            now.isBetween(dayjs(b.startTime), dayjs(b.endTime), null, '[)'),
        )

        return (
          <Card
            key={room.id}
            className={cn(
              'group relative flex flex-col justify-between overflow-hidden border-0 border-l-4 py-5 text-white shadow-sm',
              theme.borderLeft,
            )}
          >
            {/* Background Foto Full Card */}
            <img
              src={getRoomImage(room.name)}
              alt={`Ruangan ${room.name}`}
              onError={(e) => {
                e.currentTarget.src = DEFAULT_ROOM_IMAGE
              }}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />

            {/* Overlay gelap merata atas-bawah supaya teks putih tetap tajam */}
            <div className="absolute inset-0 bg-linear-to-b from-slate-950/75 via-slate-900/65 to-slate-950/90" />

            <CardHeader className="relative z-10 pt-1 pb-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base text-white">
                    {room.name}
                  </CardTitle>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-200">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-300" />
                      {room.capacity} orang
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        'border-white/25 text-[11px] backdrop-blur-xs',
                        room.floor === 'FLOOR_37'
                          ? 'bg-indigo-500/40 text-indigo-100'
                          : 'bg-teal-500/40 text-teal-100',
                      )}
                    >
                      {room.floorLabel}
                    </Badge>
                  </div>
                </div>

                {activeBooking ? (
                  <Badge className="bg-amber-500 text-white hover:bg-amber-600">
                    Dipakai s/d {dayjs(activeBooking.endTime).format('HH:mm')}
                  </Badge>
                ) : (
                  <Badge className="border-emerald-400/40 bg-emerald-600/90 text-white hover:bg-emerald-600">
                    Tersedia
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="relative z-10 space-y-4 pb-1">
              <div className="flex flex-wrap gap-1.5">
                {room.facilities.map((fac) => (
                  <Badge
                    key={fac.id}
                    variant="outline"
                    className="border-white/25 bg-white/15 text-xs font-normal text-white backdrop-blur-xs"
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
  )
}

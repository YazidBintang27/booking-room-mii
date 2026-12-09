import dayjs from 'dayjs'
import isBetween from 'dayjs/plugin/isBetween'
import { CalendarPlus, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { isBookingInRoom } from '@/lib/date-utils'
import type { Booking } from '@/types/booking'
import type { Room } from '@/types/room'

dayjs.extend(isBetween)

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
        const activeBooking = bookings.find(
          (b) =>
            b.status === 'CONFIRMED' &&
            isBookingInRoom(b, room.id) &&
            now.isBetween(dayjs(b.startTime), dayjs(b.endTime), null, '[)'),
        )

        return (
          <Card key={room.id} className="flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{room.name}</CardTitle>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                    <Users className="h-3.5 w-3.5" />
                    Kapasitas {room.capacity} orang • {room.floorLabel}
                  </p>
                </div>

                {activeBooking ? (
                  <Badge className="bg-amber-500 text-white hover:bg-amber-600">
                    Dipakai s/d {dayjs(activeBooking.endTime).format('HH:mm')}
                  </Badge>
                ) : (
                  <Badge
                    variant="secondary"
                    className="border-emerald-200 bg-emerald-50 text-emerald-700"
                  >
                    Tersedia
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {room.facilities.map((fac) => (
                  <Badge key={fac.id} variant="outline" className="text-xs">
                    {fac.name}
                  </Badge>
                ))}
              </div>

              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => onQuickBook(room.id)}
              >
                <CalendarPlus className="mr-1.5 h-3.5 w-3.5" />
                Book {room.name}
              </Button>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

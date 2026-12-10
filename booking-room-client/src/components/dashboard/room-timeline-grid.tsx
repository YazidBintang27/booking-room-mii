import dayjs from 'dayjs'
import { ChevronLeft, ChevronRight, Link2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  formatTimeRange,
  getNextBookableDate,
  getWeekDays,
  isBookingInRoom,
  isBookingOnDate,
} from '@/lib/date-utils'
import { getFloorBadgeClass, getRoomColorTheme } from '@/lib/room-colors'
import { cn } from '@/lib/utils'
import type { Booking } from '@/types/booking'
import type { Room } from '@/types/room'

interface RoomTimelineGridProps {
  rooms: Room[]
  bookings: Booking[]
  selectedDate: string
  onChangeDate: (newDate: string) => void
  onSelectSlot: (roomId: number, dateStr: string) => void
  onSelectBooking: (booking: Booking) => void
}

export function RoomTimelineGrid({
  rooms,
  bookings,
  selectedDate,
  onChangeDate,
  onSelectSlot,
  onSelectBooking,
}: RoomTimelineGridProps) {
  const weekDays = getWeekDays(selectedDate)
  const startLabel = dayjs(weekDays[0].dateStr).format('D MMM')
  const endLabel = dayjs(weekDays[weekDays.length - 1].dateStr).format(
    'D MMM YYYY',
  )

  const handlePrevWeek = () => {
    onChangeDate(dayjs(selectedDate).subtract(7, 'day').format('YYYY-MM-DD'))
  }

  const handleNextWeek = () => {
    onChangeDate(dayjs(selectedDate).add(7, 'day').format('YYYY-MM-DD'))
  }

  const handleToday = () => {
    onChangeDate(getNextBookableDate())
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <CardTitle className="text-base">
            Room Monitoring ({startLabel} – {endLabel})
          </CardTitle>
          <p className="mt-0.5 text-xs text-slate-500">
            Klik jadwal untuk melihat detail/ubah, atau klik kotak kosong untuk
            booking baru
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button size="icon" variant="outline" onClick={handlePrevWeek}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={handleToday}>
            Hari Ini
          </Button>
          <Button size="icon" variant="outline" onClick={handleNextWeek}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-225 border-collapse text-sm">
            <thead>
              <tr className="border-b bg-slate-50/80">
                <th className="sticky left-0 z-10 w-44 border-r bg-slate-50 px-4 py-3 text-left font-semibold text-slate-700">
                  Ruangan
                </th>
                {weekDays.map((day) => (
                  <th
                    key={day.dateStr}
                    className={cn(
                      'min-w-36.25 border-r px-3 py-2.5 text-center font-medium last:border-r-0',
                      day.isToday ? 'bg-blue-700 text-white' : 'text-slate-700',
                    )}
                  >
                    <div className="text-xs opacity-80">{day.dayName}</div>
                    <div className="font-semibold">{day.dayLabel}</div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y">
              {rooms.length === 0 ? (
                <tr>
                  <td
                    colSpan={weekDays.length + 1}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    Tidak ada ruangan aktif yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                rooms.map((room) => {
                  // 1. Ambil tema warna untuk ruangan ini
                  const theme = getRoomColorTheme(room.id)

                  return (
                    <tr key={room.id} className="group">
                      {/* 2. Kolom kiri nama ruangan + garis aksen warna + badge lantai */}
                      <td
                        className={cn(
                          'sticky left-0 z-10 border-r border-l-4 bg-white px-4 py-3 align-top group-hover:bg-slate-50/50',
                          theme.borderLeft,
                        )}
                      >
                        <div className="font-semibold text-slate-900">
                          {room.name}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={cn(
                              'text-[11px]',
                              getFloorBadgeClass(room.floor),
                            )}
                          >
                            {room.floorLabel}
                          </Badge>
                          <span className="text-xs text-slate-400">
                            {room.capacity} org
                          </span>
                        </div>
                      </td>

                      {weekDays.map((day) => {
                        const cellBookings = bookings
                          .filter(
                            (b) =>
                              isBookingInRoom(b, room.id) &&
                              isBookingOnDate(b, day.dateStr),
                          )
                          .sort((a, b) =>
                            dayjs(a.startTime).diff(dayjs(b.startTime)),
                          )

                        return (
                          <td
                            key={day.dateStr}
                            onClick={() => onSelectSlot(room.id, day.dateStr)}
                            className={cn(
                              'cursor-pointer border-r p-2 align-top transition-colors last:border-r-0 hover:bg-slate-100/70',
                              day.isToday && 'bg-slate-50/60',
                            )}
                          >
                            <div className="flex min-h-19 flex-col gap-1.5">
                              {cellBookings.map((booking) => (
                                <button
                                  key={booking.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    onSelectBooking(booking)
                                  }}
                                  /* 3. Pill jadwal memakai warna lembut senada ruangan */
                                  className={cn(
                                    'w-full rounded-md border px-2 py-1.5 text-left shadow-2xs transition-colors',
                                    theme.pillBg,
                                    theme.pillBorder,
                                    theme.pillText,
                                  )}
                                >
                                  <div
                                    className={cn(
                                      'flex items-center justify-between gap-1 text-[11px] font-semibold',
                                      theme.pillTime,
                                    )}
                                  >
                                    <span>
                                      {formatTimeRange(
                                        booking.startTime,
                                        booking.endTime,
                                      )}
                                    </span>
                                    {booking.isJoin && (
                                      <Link2
                                        className="h-3 w-3 shrink-0"
                                        title="Ruangan Digabung"
                                      />
                                    )}
                                  </div>
                                  <div className="line-clamp-1 text-xs font-semibold">
                                    {booking.title}
                                  </div>
                                  <div className="line-clamp-1 text-[10px] opacity-75">
                                    {booking.bookedByName}
                                  </div>
                                </button>
                              ))}

                              <div className="mt-auto flex items-center justify-center pt-1 opacity-0 transition-opacity group-hover:opacity-60 hover:opacity-100!">
                                <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500">
                                  <Plus className="h-3 w-3" />
                                  Book
                                </span>
                              </div>
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

import { Fragment } from 'react'
import dayjs from 'dayjs'
import { Building2, ChevronLeft, ChevronRight, Link2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  formatTimeRange,
  getNextBookableDate,
  getWeekDays,
  isBookingInRoom,
  isBookingOnDate,
  isSunday,
} from '@/lib/date-utils'
import { getRoomColorTheme } from '@/lib/room-colors'
import { cn } from '@/lib/utils'
import type { Booking } from '@/types/booking'
import type { Floor, Room } from '@/types/room'

const FLOOR_GROUPS: { floor: Floor; label: string; badgeClass: string }[] = [
  {
    floor: 'FLOOR_37',
    label: 'Lantai 37',
    badgeClass: 'bg-indigo-600',
  },
  {
    floor: 'FLOOR_18',
    label: 'Lantai 18',
    badgeClass: 'bg-teal-600',
  },
]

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
    onChangeDate(
      getNextBookableDate(
        dayjs(selectedDate).subtract(7, 'day').format('YYYY-MM-DD'),
      ),
    )
  }

  const handleNextWeek = () => {
    onChangeDate(
      getNextBookableDate(
        dayjs(selectedDate).add(7, 'day').format('YYYY-MM-DD'),
      ),
    )
  }

  const handleToday = () => {
    onChangeDate(getNextBookableDate())
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <CardTitle className="text-base">
            Jadwal Mingguan ({startLabel} – {endLabel})
          </CardTitle>
          <p className="mt-0.5 text-xs text-slate-500">
            Klik jadwal untuk melihat detail/ubah, atau klik kotak kosong untuk
            booking baru
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            aria-label="Pilih tanggal minggu jadwal"
            value={selectedDate}
            onChange={(e) => {
              if (!e.target.value) return
              if (isSunday(e.target.value)) {
                toast.warning(
                  'Hari Minggu tidak tersedia untuk booking. Dialihkan ke hari Senin.',
                )
                onChangeDate(getNextBookableDate(e.target.value))
                return
              }
              onChangeDate(e.target.value)
            }}
            className="h-8 w-40 bg-white text-xs"
          />

          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8"
              onClick={handlePrevWeek}
              title="Minggu Sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8"
              onClick={handleToday}
            >
              Hari Ini
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8"
              onClick={handleNextWeek}
              title="Minggu Berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-225 border-collapse text-sm">
            <thead>
              <tr className="border-b bg-slate-50/80">
                <th className="sticky left-0 z-10 w-48 border-r bg-slate-50 px-4 py-3 text-left font-semibold text-slate-700">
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
                    colSpan={8}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    Tidak ada ruangan aktif yang tersedia.
                  </td>
                </tr>
              ) : (
                FLOOR_GROUPS.map((group) => {
                  const groupRooms = rooms.filter(
                    (r) => r.floor === group.floor,
                  )
                  if (groupRooms.length === 0) return null

                  return (
                    <Fragment key={group.floor}>
                      {/* Baris Pemisah Lantai */}
                      <tr className="bg-slate-100/90">
                        <td
                          colSpan={8}
                          className="sticky left-0 z-10 px-4 py-2 text-xs font-bold tracking-wide text-slate-700 uppercase"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                'h-3.5 w-1.5 rounded-full',
                                group.badgeClass,
                              )}
                            />
                            <Building2 className="h-3.5 w-3.5 text-slate-500" />
                            <span>{group.label}</span>
                            <span className="font-normal text-slate-400 normal-case">
                              ({groupRooms.length} ruangan)
                            </span>
                          </div>
                        </td>
                      </tr>

                      {/* Baris Tiap Ruangan di Lantai Tersebut */}
                      {groupRooms.map((room) => {
                        const theme = getRoomColorTheme(room.id)

                        return (
                          <tr key={room.id} className="group">
                            <td
                              className={cn(
                                'sticky left-0 z-10 border-r border-l-4 bg-white px-4 py-3 align-top group-hover:bg-slate-50/50',
                                theme.borderLeft,
                              )}
                            >
                              <div className="font-semibold text-slate-900">
                                {room.name}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-400">
                                Kapasitas {room.capacity} org
                              </div>
                              {room.partnerRoomName && (
                                <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600">
                                  <Link2 className="h-3 w-3 shrink-0" />
                                  <span>
                                    Gabung dengan {room.partnerRoomName}
                                  </span>
                                </div>
                              )}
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
                                  onClick={() =>
                                    onSelectSlot(room.id, day.dateStr)
                                  }
                                  className={cn(
                                    'cursor-pointer border-r p-2 align-top transition-colors last:border-r-0 hover:bg-slate-100/70',
                                    day.isToday && 'bg-slate-50/60',
                                  )}
                                >
                                  <div className="flex min-h-19 flex-col gap-1.5">
                                    {cellBookings.map((booking) => {
                                      const otherJoinedRoom = booking.isJoin
                                        ? booking.rooms.find(
                                            (r) => r.id !== room.id,
                                          )
                                        : undefined

                                      return (
                                        <button
                                          key={booking.id}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation()
                                            onSelectBooking(booking)
                                          }}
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
                                          </div>
                                          <div className="line-clamp-1 text-xs font-semibold">
                                            {booking.title}
                                          </div>
                                          <div className="line-clamp-1 text-[10px] opacity-75">
                                            {booking.bookedByName}
                                          </div>
                                          {booking.isJoin && (
                                            <div className="mt-1 inline-flex items-center gap-1 rounded bg-white/75 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                                              <Link2 className="h-2.5 w-2.5 shrink-0" />
                                              <span className="truncate">
                                                +{' '}
                                                {otherJoinedRoom?.name ??
                                                  'Gabung'}
                                              </span>
                                            </div>
                                          )}
                                        </button>
                                      )
                                    })}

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
                      })}
                    </Fragment>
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

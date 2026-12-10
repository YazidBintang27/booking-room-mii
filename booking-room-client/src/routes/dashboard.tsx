import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import dayjs from 'dayjs'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import {
  Award,
  BarChart3,
  CalendarCheck2,
  Clock,
  Search,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useBookings } from '@/hooks/use-bookings'
import { useRooms } from '@/hooks/use-rooms'
import { formatTimeRange } from '@/lib/date-utils'
import { getFloorBadgeClass, getRoomColorTheme } from '@/lib/room-colors'
import { cn } from '@/lib/utils'
import type { BookingStatus } from '@/types/booking'

dayjs.extend(isSameOrAfter)

export const Route = createFileRoute('/dashboard')({
  component: DashboardAnalyticsPage,
})

type PeriodFilter = '7D' | '30D' | 'THIS_MONTH' | 'ALL'

const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: '7D', label: '7 Hari Terakhir' },
  { value: '30D', label: '30 Hari Terakhir' },
  { value: 'THIS_MONTH', label: 'Bulan Ini' },
  { value: 'ALL', label: 'Semua Waktu' },
]

function DashboardAnalyticsPage() {
  const { data: rooms = [], isLoading: isLoadingRooms } = useRooms()
  const { data: bookings = [], isLoading: isLoadingBookings } = useBookings()

  const [period, setPeriod] = useState<PeriodFilter>('30D')
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  // 1. Filter booking berdasarkan rentang waktu terpilih
  const periodBookings = useMemo(() => {
    const now = dayjs()

    return bookings.filter((b) => {
      const start = dayjs(b.startTime)
      if (period === '7D') {
        return start.isSameOrAfter(now.subtract(7, 'day').startOf('day'))
      }
      if (period === '30D') {
        return start.isSameOrAfter(now.subtract(30, 'day').startOf('day'))
      }
      if (period === 'THIS_MONTH') {
        return start.isSame(now, 'month')
      }
      return true
    })
  }, [bookings, period])

  // 2. Kalkulasi KPI Utama & Ranking Utilisasi Ruangan
  const stats = useMemo(() => {
    const confirmed = periodBookings.filter((b) => b.status === 'CONFIRMED')
    const cancelled = periodBookings.filter((b) => b.status === 'CANCELLED')

    let totalHours = 0
    const roomUsageMap = new Map<number, { count: number; hours: number }>()

    for (const booking of confirmed) {
      const durationHours = Math.max(
        0,
        dayjs(booking.endTime).diff(dayjs(booking.startTime), 'minute') / 60,
      )
      totalHours += durationHours

      for (const room of booking.rooms) {
        const current = roomUsageMap.get(room.id) ?? { count: 0, hours: 0 }
        roomUsageMap.set(room.id, {
          count: current.count + 1,
          hours: current.hours + durationHours,
        })
      }
    }

    const roomRanking = rooms
      .map((room) => {
        const usage = roomUsageMap.get(room.id) ?? { count: 0, hours: 0 }
        return {
          room,
          count: usage.count,
          hours: Number(usage.hours.toFixed(1)),
        }
      })
      .sort((a, b) => b.hours - a.hours || b.count - a.count)

    const topRoom =
      roomRanking.length > 0 && roomRanking[0].count > 0 ? roomRanking[0] : null

    const maxHours = Math.max(...roomRanking.map((r) => r.hours), 1)

    return {
      totalConfirmed: confirmed.length,
      totalCancelled: cancelled.length,
      totalAll: periodBookings.length,
      totalHours: Number(totalHours.toFixed(1)),
      topRoom,
      roomRanking,
      maxHours,
    }
  }, [periodBookings, rooms])

  // 3. Filter tabel riwayat berdasarkan status & pencarian teks
  const filteredHistory = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()

    return periodBookings
      .filter((b) => {
        if (statusFilter !== 'ALL' && b.status !== statusFilter) return false
        if (!keyword) return true

        const roomNames = b.rooms.map((r) => r.name.toLowerCase()).join(' ')
        return (
          b.title.toLowerCase().includes(keyword) ||
          b.bookedByName.toLowerCase().includes(keyword) ||
          b.email.toLowerCase().includes(keyword) ||
          roomNames.includes(keyword)
        )
      })
      .sort((a, b) => dayjs(b.startTime).diff(dayjs(a.startTime)))
  }, [periodBookings, statusFilter, searchQuery])

  const isLoading = isLoadingRooms || isLoadingBookings

  return (
    <div className="space-y-6">
      {/* Header & Filter Periode */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Dashboard Rekapitulasi
          </h1>
          <p className="text-sm text-slate-500">
            Ringkasan okupansi ruangan, total jam pemakaian, dan riwayat booking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border bg-white p-1 shadow-2xs">
          {PERIOD_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              size="sm"
              variant={period === opt.value ? 'default' : 'ghost'}
              className={cn(
                'h-8 text-xs',
                period === opt.value
                  ? 'bg-blue-700 text-white hover:bg-blue-800'
                  : 'text-slate-600 hover:text-slate-900',
              )}
              onClick={() => setPeriod(opt.value)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-lg border bg-white py-12 text-center text-sm text-slate-500">
          Memuat data rekapitulasi...
        </div>
      ) : (
        <>
          {/* 4 Kartu KPI Utama */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-l-4 border-l-blue-600 py-4">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-xs font-medium text-slate-500 uppercase">
                  Booking Terkonfirmasi
                </CardTitle>
                <CalendarCheck2 className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">
                  {stats.totalConfirmed}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Dari total {stats.totalAll} pengajuan jadwal
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-indigo-600 py-4">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-xs font-medium text-slate-500 uppercase">
                  Total Jam Terpakai
                </CardTitle>
                <Clock className="h-4 w-4 text-indigo-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">
                  {stats.totalHours} Jam
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Akumulasi durasi sesi aktif
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-emerald-600 py-4">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-xs font-medium text-slate-500 uppercase">
                  Ruangan Terfavorit
                </CardTitle>
                <Award className="h-4 w-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="truncate text-2xl font-bold text-slate-900">
                  {stats.topRoom ? stats.topRoom.room.name : '-'}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {stats.topRoom
                    ? `${stats.topRoom.count}x booking (${stats.topRoom.hours} jam)`
                    : 'Belum ada pemakaian'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-rose-500 py-4">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-xs font-medium text-slate-500 uppercase">
                  Booking Dibatalkan
                </CardTitle>
                <XCircle className="h-4 w-4 text-rose-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">
                  {stats.totalCancelled}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Status CANCELLED pada periode ini
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Utilisasi per Ruangan */}
          <Card>
            <CardHeader className="border-b pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-700" />
                <CardTitle className="text-base">
                  Utilisasi Pemakaian per Ruangan
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {stats.roomRanking.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Belum ada data ruangan.
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {stats.roomRanking.map(({ room, count, hours }) => {
                    const theme = getRoomColorTheme(room.id)
                    const percentage =
                      hours > 0
                        ? Math.max(
                            6,
                            Math.round((hours / stats.maxHours) * 100),
                          )
                        : 0

                    return (
                      <div
                        key={room.id}
                        className="space-y-1.5 rounded-lg border bg-slate-50/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <div className="flex items-center gap-2 font-semibold text-slate-900">
                            <span
                              className={cn(
                                'h-2.5 w-2.5 rounded-full',
                                theme.dot,
                              )}
                            />
                            <span>{room.name}</span>
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-[10px]',
                                getFloorBadgeClass(room.floor),
                              )}
                            >
                              {room.floorLabel}
                            </Badge>
                          </div>
                          <span className="text-xs font-medium text-slate-600">
                            {count}x • <strong>{hours} jam</strong>
                          </span>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-500',
                              theme.dot,
                            )}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tabel Riwayat Booking */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b pb-4">
              <CardTitle className="text-base">
                Riwayat Pemesanan ({filteredHistory.length})
              </CardTitle>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-60">
                  <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Cari kegiatan, PIC, ruangan..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-9 pl-8 text-xs"
                  />
                </div>

                {(
                  [
                    { value: 'ALL', label: 'Semua' },
                    { value: 'CONFIRMED', label: 'Confirmed' },
                    { value: 'CANCELLED', label: 'Cancelled' },
                  ] as const
                ).map((st) => (
                  <Button
                    key={st.value}
                    size="sm"
                    variant={statusFilter === st.value ? 'default' : 'outline'}
                    className="h-9 text-xs"
                    onClick={() => setStatusFilter(st.value)}
                  >
                    {st.label}
                  </Button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">No</TableHead>
                    <TableHead>Tanggal & Waktu</TableHead>
                    <TableHead>Ruangan</TableHead>
                    <TableHead>Nama Kegiatan</TableHead>
                    <TableHead>Pemesan / PIC</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredHistory.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="py-8 text-center text-sm text-slate-500"
                      >
                        Tidak ada riwayat booking yang cocok.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredHistory.map((booking, index) => (
                      <TableRow key={booking.id}>
                        <TableCell className="text-center font-medium text-slate-500">
                          {index + 1}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-slate-900">
                            {dayjs(booking.startTime).format('DD MMM YYYY')}
                          </div>
                          <div className="text-xs text-slate-500">
                            {formatTimeRange(
                              booking.startTime,
                              booking.endTime,
                            )}{' '}
                            WIB
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {booking.rooms.map((r) => {
                              const theme = getRoomColorTheme(r.id)
                              return (
                                <Badge
                                  key={r.id}
                                  variant="outline"
                                  className={cn(
                                    'text-xs font-medium',
                                    theme.pillBg,
                                    theme.pillBorder,
                                    theme.pillText,
                                  )}
                                >
                                  {r.name}
                                </Badge>
                              )
                            })}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-60">
                          <p className="truncate font-medium text-slate-900">
                            {booking.title}
                          </p>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium text-slate-800">
                            {booking.bookedByName}
                          </div>
                          <div className="text-xs text-slate-400">
                            {booking.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          {booking.status === 'CONFIRMED' ? (
                            <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                              CONFIRMED
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="bg-rose-50 text-rose-700"
                            >
                              CANCELLED
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

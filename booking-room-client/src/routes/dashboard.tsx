import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import dayjs from 'dayjs'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
import {
  Award,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Link2,
  Plus,
  Search,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { BookingDetailModal } from '@/components/dashboard/booking-detail-modal'
import { BookingFormModal } from '@/components/dashboard/booking-form-modal'
import { useBookings } from '@/hooks/use-bookings'
import { useRooms } from '@/hooks/use-rooms'
import { formatTimeRange, getNextBookableDate } from '@/lib/date-utils'
import { getRoomColorTheme } from '@/lib/room-colors'
import { cn } from '@/lib/utils'
import type { Booking } from '@/types/booking'

dayjs.extend(isSameOrAfter)
dayjs.extend(isSameOrBefore)

export const Route = createFileRoute('/dashboard')({
  component: BookingHistoryPage,
})

type PeriodFilter = 'ALL' | 'THIS_MONTH' | 'LAST_30D' | 'LAST_7D'

const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: 'ALL', label: 'Semua Waktu' },
  { value: 'THIS_MONTH', label: 'Bulan Ini' },
  { value: 'LAST_30D', label: '30 Hari Terakhir' },
  { value: 'LAST_7D', label: '7 Hari Terakhir' },
]

const PAGE_SIZE_OPTIONS = [10, 20, 50]

function getPageNumbers(
  currentPage: number,
  totalPages: number,
): (number | 'ellipsis')[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const pages: (number | 'ellipsis')[] = [1]
  if (currentPage > 3) pages.push('ellipsis')

  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }

  if (currentPage < totalPages - 2) pages.push('ellipsis')
  pages.push(totalPages)

  return pages
}

function BookingHistoryPage() {
  const { data: rooms = [], isLoading: isLoadingRooms } = useRooms()
  const { data: bookings = [], isLoading: isLoadingBookings } = useBookings()

  const [period, setPeriod] = useState<PeriodFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)

  const activeRooms = useMemo(() => rooms.filter((r) => r.isActive), [rooms])

  // 1. Ambil hanya booking aktif (tidak dibatalkan) sesuai rentang waktu terpilih
  const periodBookings = useMemo(() => {
    const now = dayjs()
    const endOfToday = now.endOf('day')

    return bookings.filter((b) => {
      if (b.status === 'CANCELLED') return false
      const start = dayjs(b.startTime)
      if (period === 'LAST_7D') {
        return (
          start.isSameOrAfter(now.subtract(7, 'day').startOf('day')) &&
          start.isSameOrBefore(endOfToday)
        )
      }
      if (period === 'LAST_30D') {
        return (
          start.isSameOrAfter(now.subtract(30, 'day').startOf('day')) &&
          start.isSameOrBefore(endOfToday)
        )
      }
      if (period === 'THIS_MONTH') {
        return start.isSame(now, 'month')
      }
      return true
    })
  }, [bookings, period])

  // 2. Kalkulasi Ringkasan & Utilisasi Ruangan
  const stats = useMemo(() => {
    const now = dayjs()
    const upcomingCount = periodBookings.filter((b) =>
      dayjs(b.endTime).isAfter(now),
    ).length

    let totalHours = 0
    const roomUsageMap = new Map<number, { count: number; hours: number }>()

    for (const booking of periodBookings) {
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

    return {
      totalBookings: periodBookings.length,
      upcomingCount,
      totalHours: Number(totalHours.toFixed(1)),
      topRoom,
    }
  }, [periodBookings, rooms])

  // 3. Filter daftar booking berdasarkan pencarian teks
  const filteredBookings = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()

    return periodBookings
      .filter((b) => {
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
  }, [periodBookings, searchQuery])

  // 4. Pagination
  const totalItems = filteredBookings.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = (safePage - 1) * pageSize
  const paginatedBookings = filteredBookings.slice(
    startIndex,
    startIndex + pageSize,
  )
  const showingFrom = totalItems === 0 ? 0 : startIndex + 1
  const showingTo = Math.min(startIndex + pageSize, totalItems)
  const pageNumbers = getPageNumbers(safePage, totalPages)

  const handlePeriodChange = (next: PeriodFilter) => {
    setPeriod(next)
    setCurrentPage(1)
  }

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize)
    setCurrentPage(1)
  }

  const handleOpenDetail = (booking: Booking) => {
    setSelectedBooking(booking)
    setIsDetailOpen(true)
  }

  const handleOpenEdit = (booking: Booking) => {
    setEditingBooking(booking)
    setIsFormOpen(true)
  }

  const handleOpenCreate = () => {
    setEditingBooking(null)
    setIsFormOpen(true)
  }

  const isLoading = isLoadingRooms || isLoadingBookings

  return (
    <div className="space-y-6">
      {/* Header & Filter Periode */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daftar Booking</h1>
          <p className="text-sm text-slate-500">
            Cari, pantau, dan kelola jadwal pemesanan ruang meeting
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-white p-1 shadow-2xs">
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
                onClick={() => handlePeriodChange(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <Button onClick={handleOpenCreate}>
            <Plus className="mr-1.5 h-4 w-4" />
            Buat Booking
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-lg border bg-white py-12 text-center text-sm text-slate-500">
          Memuat data booking...
        </div>
      ) : (
        <>
          {/* Ringkasan Angka Kompak */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-l-4 border-l-blue-600 py-3">
              <CardContent className="flex items-center justify-between py-0">
                <div>
                  <p className="text-[11px] font-medium text-slate-500 uppercase">
                    Total Booking
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-slate-900">
                    {stats.totalBookings}
                  </p>
                </div>
                <CalendarDays className="h-5 w-5 text-blue-600" />
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-amber-500 py-3">
              <CardContent className="flex items-center justify-between py-0">
                <div>
                  <p className="text-[11px] font-medium text-slate-500 uppercase">
                    Jadwal Akan Datang
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-slate-900">
                    {stats.upcomingCount}
                  </p>
                </div>
                <CalendarClock className="h-5 w-5 text-amber-500" />
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-indigo-600 py-3">
              <CardContent className="flex items-center justify-between py-0">
                <div>
                  <p className="text-[11px] font-medium text-slate-500 uppercase">
                    Total Jam Terpakai
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-slate-900">
                    {stats.totalHours} Jam
                  </p>
                </div>
                <Clock className="h-5 w-5 text-indigo-600" />
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-emerald-600 py-3">
              <CardContent className="flex items-center justify-between gap-2 py-0">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-500 uppercase">
                    Ruangan Terfavorit
                  </p>
                  <p className="mt-0.5 truncate text-xl font-bold text-slate-900">
                    {stats.topRoom ? stats.topRoom.room.name : '-'}
                  </p>
                  {stats.topRoom && (
                    <p className="text-[11px] text-slate-500">
                      {stats.topRoom.count}x • {stats.topRoom.hours} jam
                    </p>
                  )}
                </div>
                <Award className="h-5 w-5 shrink-0 text-emerald-600" />
              </CardContent>
            </Card>
          </div>

          {/* Tabel Daftar Booking (Interaktif + Pagination, tanpa kolom Status) */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b pb-4">
              <div>
                <CardTitle className="text-base">
                  Daftar Pemesanan ({totalItems})
                </CardTitle>
                <p className="mt-0.5 text-xs text-slate-500">
                  Klik baris booking untuk melihat detail, mengubah, atau
                  membatalkan jadwal
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Cari kegiatan, nama PIC, ruangan..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="h-9 pl-8 text-xs"
                />
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16 pl-5 text-center">No</TableHead>
                    <TableHead>Tanggal & Waktu</TableHead>
                    <TableHead>Ruangan</TableHead>
                    <TableHead>Nama Kegiatan</TableHead>
                    <TableHead>Pemesan / PIC</TableHead>
                    <TableHead className="w-28 pr-8 text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedBookings.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="py-10 text-center text-sm text-slate-500"
                      >
                        Tidak ada jadwal booking yang cocok dengan filter.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedBookings.map((booking, index) => (
                      <TableRow
                        key={booking.id}
                        onClick={() => handleOpenDetail(booking)}
                        className="cursor-pointer transition-colors hover:bg-slate-50"
                      >
                        <TableCell className="pl-5 text-center font-medium text-slate-500">
                          {startIndex + index + 1}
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
                          <div className="flex flex-wrap items-center gap-1">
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
                            {booking.isJoin && (
                              <Badge
                                variant="secondary"
                                className="gap-1 bg-indigo-50 text-[10px] text-indigo-700"
                              >
                                <Link2 className="h-2.5 w-2.5" />
                                Gabung
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-72">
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
                        <TableCell className="pr-5 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-3 text-xs text-blue-700 hover:bg-blue-50 hover:text-blue-800"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleOpenDetail(booking)
                            }}
                          >
                            Detail
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              {/* Footer Pagination */}
              {totalItems > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-slate-600">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>
                      Menampilkan{' '}
                      <strong className="text-slate-900">
                        {showingFrom}–{showingTo}
                      </strong>{' '}
                      dari{' '}
                      <strong className="text-slate-900">{totalItems}</strong>{' '}
                      booking
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500">Per halaman:</span>
                      <Select
                        value={String(pageSize)}
                        onValueChange={(val) => {
                          if (val) handlePageSizeChange(Number(val))
                        }}
                      >
                        <SelectTrigger size="sm" className="h-7 w-16 text-xs">
                          <SelectValue>{pageSize}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {PAGE_SIZE_OPTIONS.map((size) => (
                            <SelectItem key={size} value={String(size)}>
                              {size}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 px-2.5 text-xs"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage(safePage - 1)}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Sebelumnya</span>
                    </Button>

                    {pageNumbers.map((pageItem, idx) =>
                      pageItem === 'ellipsis' ? (
                        <span
                          key={`ellipsis-${idx}`}
                          className="px-1.5 text-slate-400"
                        >
                          ...
                        </span>
                      ) : (
                        <Button
                          key={pageItem}
                          type="button"
                          size="sm"
                          variant={
                            pageItem === safePage ? 'default' : 'outline'
                          }
                          className={cn(
                            'h-8 min-w-8 px-2 text-xs',
                            pageItem === safePage &&
                              'bg-blue-700 text-white hover:bg-blue-800',
                          )}
                          onClick={() => setCurrentPage(pageItem)}
                        >
                          {pageItem}
                        </Button>
                      ),
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 px-2.5 text-xs"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage(safePage + 1)}
                    >
                      <span className="hidden sm:inline">Berikutnya</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <BookingDetailModal
        booking={selectedBooking}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        onEdit={handleOpenEdit}
      />

      <BookingFormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        rooms={activeRooms}
        existingBookings={bookings}
        defaultDate={getNextBookableDate()}
        editingBooking={editingBooking}
      />
    </div>
  )
}

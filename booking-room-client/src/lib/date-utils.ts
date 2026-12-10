import dayjs from 'dayjs'
import isoWeek from 'dayjs/plugin/isoWeek'
import isBetween from 'dayjs/plugin/isBetween'
import type { Booking } from '@/types/booking'

dayjs.extend(isoWeek)
dayjs.extend(isBetween)

export interface WeekDayItem {
  dateStr: string // "2026-12-08"
  dayLabel: string // "Tue 8/12"
  dayName: string // "Selasa"
  isToday: boolean
}

const DAY_NAMES_ID: Record<number, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
}

/**
 * Mengecek apakah tanggal jatuh pada hari Minggu (isoWeekday === 7)
 */
export function isSunday(dateStr: string): boolean {
  if (!dateStr) return false
  const parsed = dayjs(dateStr)
  return parsed.isValid() && parsed.isoWeekday() === 7
}

/**
 * Mengembalikan tanggal yang bisa dibooking (Senin - Sabtu).
 * Jika tanggal jatuh pada hari Minggu, otomatis digeser ke hari Senin berikutnya.
 */
export function getNextBookableDate(dateStr?: string): string {
  const base = dateStr ? dayjs(dateStr) : dayjs()
  const target = base.isValid() ? base : dayjs()
  if (target.isoWeekday() === 7) {
    return target.add(1, 'day').format('YYYY-MM-DD')
  }
  return target.format('YYYY-MM-DD')
}

/**
 * Menghasilkan 6 hari (Senin - Sabtu) berdasarkan tanggal referensi
 */
export function getWeekDays(referenceDate: string): WeekDayItem[] {
  const startOfWeek = dayjs(referenceDate).startOf('isoWeek')
  const todayStr = dayjs().format('YYYY-MM-DD')

  return Array.from({ length: 6 }, (_, index) => {
    const current = startOfWeek.add(index, 'day')
    const dateStr = current.format('YYYY-MM-DD')

    return {
      dateStr,
      dayLabel: `${current.format('ddd')} ${current.format('D/M')}`,
      dayName: DAY_NAMES_ID[current.isoWeekday()] ?? current.format('dddd'),
      isToday: dateStr === todayStr,
    }
  })
}

export function formatTimeRange(startTime: string, endTime: string): string {
  return `${dayjs(startTime).format('HH:mm')} - ${dayjs(endTime).format('HH:mm')}`
}

export function isBookingInRoom(booking: Booking, roomId: number): boolean {
  return booking.rooms.some((room) => room.id === roomId)
}

/**
 * Mengecek apakah sebuah booking jatuh pada tanggal tertentu (mendukung booking 1 hari maupun multi-hari)
 */
export function isBookingOnDate(
  booking: Booking,
  targetDateStr: string,
): boolean {
  if (booking.status === 'CANCELLED') return false

  const target = dayjs(targetDateStr).startOf('day')
  const start = dayjs(booking.startTime).startOf('day')
  const end = dayjs(booking.endTime).startOf('day')

  return target.isBetween(start, end, 'day', '[]')
}

/**
 * Validasi anti-bentrok untuk ruangan dan rentang waktu yang sama
 */
export function checkBookingOverlap(
  candidate: {
    roomIds: number[]
    startTime: string
    endTime: string
    excludeBookingId?: number
  },
  existingBookings: Booking[],
): Booking | null {
  const newStart = dayjs(candidate.startTime)
  const newEnd = dayjs(candidate.endTime)

  const conflict = existingBookings.find((item) => {
    if (item.status === 'CANCELLED') return false
    if (candidate.excludeBookingId && item.id === candidate.excludeBookingId) {
      return false
    }

    const hasSharedRoom = item.rooms.some((r) =>
      candidate.roomIds.includes(r.id),
    )
    if (!hasSharedRoom) return false

    const existingStart = dayjs(item.startTime)
    const existingEnd = dayjs(item.endTime)

    // Rumus standar interval overlap: A_start < B_end && A_end > B_start
    return newStart.isBefore(existingEnd) && newEnd.isAfter(existingStart)
  })

  return conflict ?? null
}

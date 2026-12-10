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
 * Daftar slot waktu kelipatan 30 menit (07:00 - 21:00)
 */
export const TIME_SLOTS: string[] = Array.from({ length: 29 }, (_, index) => {
  const totalMinutes = 7 * 60 + index * 30
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0')
  const minutes = String(totalMinutes % 60).padStart(2, '0')
  return `${hours}:${minutes}`
})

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
 * Menghasilkan jam mulai & selesai default yang kontekstual (durasi 1 jam).
 * Jika tanggal adalah hari ini, otomatis membulatkan ke kelipatan 30 menit berikutnya.
 */
export function getSmartDefaultTimeRange(targetDateStr?: string): {
  startHour: string
  endHour: string
} {
  const now = dayjs()
  const todayStr = now.format('YYYY-MM-DD')

  if (!targetDateStr || targetDateStr !== todayStr) {
    return { startHour: '09:00', endHour: '10:00' }
  }

  const currentMinutes = now.hour() * 60 + now.minute()
  const roundedStart = Math.ceil((currentMinutes + 1) / 30) * 30
  const clampedStart = Math.max(8 * 60, Math.min(roundedStart, 20 * 60))
  const clampedEnd = Math.min(clampedStart + 60, 21 * 60)

  const formatMin = (m: number) =>
    `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

  return {
    startHour: formatMin(clampedStart),
    endHour: formatMin(clampedEnd),
  }
}

/**
 * Menambahkan durasi menit ke jam "HH:mm" (dibatasi maksimal 21:00)
 */
export function addMinutesToTime(timeStr: string, deltaMinutes: number): string {
  const [h, m] = timeStr.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return '10:00'
  const total = Math.min(h * 60 + m + deltaMinutes, 21 * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/**
 * Mengecek apakah kombinasi tanggal + jam sudah terlewat dari waktu saat ini
 */
export function isPastDateTime(dateStr: string, timeStr: string): boolean {
  if (!dateStr || !timeStr) return false
  const candidate = dayjs(`${dateStr}T${timeStr}:00`)
  return candidate.isValid() && candidate.isBefore(dayjs())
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

export interface BookingConflictInfo {
  booking: Booking
  conflictingRoomNames: string[]
}

/**
 * Validasi anti-bentrok beserta informasi spesifik ruangan mana yang bentrok
 */
export function checkBookingOverlap(
  candidate: {
    roomIds: number[]
    startTime: string
    endTime: string
    excludeBookingId?: number
  },
  existingBookings: Booking[],
): BookingConflictInfo | null {
  const newStart = dayjs(candidate.startTime)
  const newEnd = dayjs(candidate.endTime)

  for (const item of existingBookings) {
    if (item.status === 'CANCELLED') continue
    if (candidate.excludeBookingId && item.id === candidate.excludeBookingId) {
      continue
    }

    const sharedRooms = item.rooms.filter((r) =>
      candidate.roomIds.includes(r.id),
    )
    if (sharedRooms.length === 0) continue

    const existingStart = dayjs(item.startTime)
    const existingEnd = dayjs(item.endTime)

    // Rumus standar interval overlap: A_start < B_end && A_end > B_start
    if (newStart.isBefore(existingEnd) && newEnd.isAfter(existingStart)) {
      return {
        booking: item,
        conflictingRoomNames: sharedRooms.map((r) => r.name),
      }
    }
  }

  return null
}

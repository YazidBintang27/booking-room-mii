import type { Booking, Room } from '@/types/booking'

export const MOCK_ROOMS: Room[] = [
  {
    id: 1,
    name: 'Training Center',
    floorOrLocation: 'Lt. 37',
    capacity: 40,
    isActive: true,
    facilities: [
      { id: 1, name: 'Proyektor' },
      { id: 2, name: 'Sound System' },
      { id: 3, name: 'Whiteboard' },
    ],
  },
  {
    id: 2,
    name: 'Osaka',
    floorOrLocation: 'Lt. 37',
    capacity: 12,
    isActive: true,
    facilities: [
      { id: 4, name: 'TV LED 65"' },
      { id: 5, name: 'Video Conference' },
    ],
  },
  {
    id: 3,
    name: 'Amsterdam',
    floorOrLocation: 'Lt. 37',
    capacity: 10,
    isActive: true,
    facilities: [
      { id: 3, name: 'Whiteboard' },
      { id: 4, name: 'TV LED 65"' },
    ],
  },
]

export const MOCK_BOOKINGS: Booking[] = [
  {
    id: 101,
    roomId: 1,
    roomName: 'Training Center',
    bookedByName: 'Budi Santoso',
    divisionOrContact: 'IT Application',
    eventTitle: 'Onboarding Magang Batch 4',
    startTime: '2026-12-08T09:00:00',
    endTime: '2026-12-08T12:00:00',
    status: 'CONFIRMED',
  },
  {
    id: 102,
    roomId: 2,
    roomName: 'Osaka',
    bookedByName: 'Siti Rahma',
    divisionOrContact: 'Product Team',
    eventTitle: 'Sprint Planning',
    startTime: '2026-12-08T13:30:00',
    endTime: '2026-12-08T15:00:00',
    status: 'CONFIRMED',
  },
]

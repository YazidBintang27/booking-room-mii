import type {
  CreateRoomPayload,
  Facility,
  Room,
  UpdateRoomPayload,
} from '@/types/booking'
import { MOCK_FACILITIES, MOCK_ROOMS } from './mock-data'

// Simulasi in-memory database sementara
let roomsStore: Room[] = structuredClone(MOCK_ROOMS)
let facilitiesStore: Facility[] = structuredClone(MOCK_FACILITIES)

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms))

function resolveFacilities(facilityNames: string[]): Facility[] {
  return facilityNames
    .map((rawName) => rawName.trim())
    .filter(Boolean)
    .map((name) => {
      const existing = facilitiesStore.find(
        (f) => f.name.toLowerCase() === name.toLowerCase(),
      )
      if (existing) return existing

      const created: Facility = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        name,
      }
      facilitiesStore.push(created)
      return created
    })
}

export const roomService = {
  async getRooms(): Promise<Room[]> {
    await delay()
    return structuredClone(roomsStore)
  },

  async getFacilities(): Promise<Facility[]> {
    await delay(100)
    return structuredClone(facilitiesStore)
  },

  async createRoom(payload: CreateRoomPayload): Promise<Room> {
    await delay()
    const newRoom: Room = {
      id: Date.now(),
      name: payload.name,
      floorOrLocation: payload.floorOrLocation,
      capacity: payload.capacity,
      isActive: payload.isActive,
      facilities: resolveFacilities(payload.facilityNames),
    }
    roomsStore = [...roomsStore, newRoom]
    return structuredClone(newRoom)
  },

  async updateRoom(id: number, payload: UpdateRoomPayload): Promise<Room> {
    await delay()
    const index = roomsStore.findIndex((r) => r.id === id)
    if (index === -1) throw new Error('Ruangan tidak ditemukan')

    const current = roomsStore[index]
    const updated: Room = {
      ...current,
      ...(payload.name !== undefined && { name: payload.name }),
      ...(payload.floorOrLocation !== undefined && {
        floorOrLocation: payload.floorOrLocation,
      }),
      ...(payload.capacity !== undefined && { capacity: payload.capacity }),
      ...(payload.isActive !== undefined && { isActive: payload.isActive }),
      ...(payload.facilityNames !== undefined && {
        facilities: resolveFacilities(payload.facilityNames),
      }),
    }

    roomsStore[index] = updated
    return structuredClone(updated)
  },

  async deleteRoom(id: number): Promise<void> {
    await delay()
    roomsStore = roomsStore.filter((r) => r.id !== id)
  },
}

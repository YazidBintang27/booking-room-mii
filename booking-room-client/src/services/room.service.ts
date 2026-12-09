import { api } from '@/lib/axios'
import type { BaseResponse } from '@/types/base'
import type { Room, RoomRequest } from '@/types/room'
import type { Facility, FacilityRequest } from '@/types/facility'
// import { MOCK_FACILITIES, MOCK_ROOMS } from './mock-data'

// Simulasi in-memory database sementara
// let roomsStore: Room[] = structuredClone(MOCK_ROOMS)
// let facilitiesStore: Facility[] = structuredClone(MOCK_FACILITIES)

export const roomService = {
  async getRooms(): Promise<Room[]> {
    const res = await api.get<BaseResponse<Room[]>>('/rooms')
    return res.data.data
  },

  async getFacilities(): Promise<Facility[]> {
    const res = await api.get<BaseResponse<Facility[]>>('/facilities')
    return res.data.data
  },

  async createFacility(payload: FacilityRequest): Promise<Facility> {
    const res = await api.post<BaseResponse<Facility>>('/facilities', payload)
    return res.data.data
  },

  async createRoom(payload: RoomRequest): Promise<Room> {
    const res = await api.post<BaseResponse<Room>>('/rooms', payload)
    return res.data.data
  },

  async updateRoom(id: number, payload: RoomRequest): Promise<Room> {
    const res = await api.put<BaseResponse<Room>>(`/rooms/${id}`, payload)
    return res.data.data
  },

  async deleteRoom(id: number): Promise<void> {
    await api.delete(`/rooms/${id}`)
  },
}

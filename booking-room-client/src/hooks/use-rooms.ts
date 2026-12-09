import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { roomService } from '@/services/room.service'
import type { RoomRequest } from '@/types/room'

export const ROOM_KEYS = {
  all: ['rooms'] as const,
  facilities: ['facilities'] as const,
}

export function useRooms() {
  return useQuery({
    queryKey: ROOM_KEYS.all,
    queryFn: () => roomService.getRooms(),
  })
}

export function useFacilities() {
  return useQuery({
    queryKey: ROOM_KEYS.facilities,
    queryFn: () => roomService.getFacilities(),
  })
}

export function useCreateRoom() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: RoomRequest) => roomService.createRoom(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all })
      toast.success('Ruangan berhasil ditambahkan')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal menambahkan ruangan')
    },
  })
}

export function useUpdateRoom() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: RoomRequest }) =>
      roomService.updateRoom(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all })
      toast.success('Data ruangan berhasil diperbarui')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal memperbarui ruangan')
    },
  })
}

export function useDeleteRoom() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => roomService.deleteRoom(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ROOM_KEYS.all })
      toast.success('Ruangan berhasil dihapus')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal menghapus ruangan')
    },
  })
}

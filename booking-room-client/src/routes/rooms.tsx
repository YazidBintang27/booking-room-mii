import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Pencil, Plus, Trash2, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { RoomFormModal } from '@/components/rooms/room-form-modal'
import { useDeleteRoom, useRooms, useUpdateRoom } from '@/hooks/use-rooms'
import type { Room } from '@/types/room'

export const Route = createFileRoute('/rooms')({
  component: RoomsPage,
})

function RoomsPage() {
  const { data: rooms = [], isLoading } = useRooms()
  const updateRoom = useUpdateRoom()
  const deleteRoom = useDeleteRoom()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [floorFilter, setFloorFilter] = useState<string>('ALL')

  const floors = ['ALL', ...new Set(rooms.map((r) => r.floorLabel))]

  const filteredRooms =
    floorFilter === 'ALL'
      ? rooms
      : rooms.filter((r) => r.floorLabel === floorFilter)

  const handleOpenCreate = () => {
    setEditingRoom(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (room: Room) => {
    setEditingRoom(room)
    setIsModalOpen(true)
  }

  const handleToggleActive = (room: Room) => {
    updateRoom.mutate({
      id: room.id,
      payload: {
        roomCode: room.roomCode || undefined,
        name: room.name,
        description: room.description ?? undefined,
        capacity: room.capacity,
        floor: room.floor,
        partnerRoomId: room.partnerRoomId ?? null,
        isActive: !room.isActive,
        facilityIds: room.facilities.map((f) => f.id),
      },
    })
  }

  const handleDelete = (room: Room) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus ruangan "${room.name}"?`,
    )
    if (confirmed) {
      deleteRoom.mutate(room.id)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Kelola Ruangan & Fasilitas
          </h1>
          <p className="text-sm text-slate-500">
            Atur daftar ruangan yang tersedia untuk booking beserta fasilitasnya
          </p>
        </div>

        <Button onClick={handleOpenCreate}>
          <Plus className="mr-1.5 h-4 w-4" />
          Tambah Ruangan
        </Button>
      </div>

      {/* Filter Lantai */}
      <div className="flex flex-wrap items-center gap-2">
        {floors.map((label) => (
          <Button
            key={label}
            size="sm"
            variant={floorFilter === label ? 'default' : 'outline'}
            onClick={() => setFloorFilter(label)}
          >
            {label === 'ALL' ? 'Semua Lantai' : label}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Daftar Ruangan ({filteredRooms.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Memuat data ruangan...
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Ruangan</TableHead>
                  <TableHead>Lantai</TableHead>
                  <TableHead>Kapasitas</TableHead>
                  <TableHead>Fasilitas</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRooms.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-8 text-center text-slate-500"
                    >
                      Belum ada data ruangan.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRooms.map((room) => (
                    <TableRow key={room.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{room.name}</span>
                          {room.roomCode && (
                            <Badge
                              variant="outline"
                              className="font-mono text-[11px] text-slate-600"
                            >
                              {room.roomCode}
                            </Badge>
                          )}
                        </div>
                        {room.partnerRoomName && (
                          <span className="text-xs text-slate-400">
                            Gabung dengan: {room.partnerRoomName}
                            {room.partnerRoomCode
                              ? ` (${room.partnerRoomCode})`
                              : ''}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{room.floorLabel}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1 text-sm text-slate-600">
                          <Users className="h-3.5 w-3.5" />
                          {room.capacity} org
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {room.facilities.map((fac) => (
                            <Badge
                              key={fac.id}
                              variant="outline"
                              className="text-xs"
                            >
                              {fac.name}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(room)}
                          title="Klik untuk ubah status aktif"
                        >
                          <Badge
                            variant={room.isActive ? 'default' : 'secondary'}
                            className={
                              room.isActive
                                ? 'bg-emerald-600 hover:bg-emerald-700'
                                : 'text-slate-500'
                            }
                          >
                            {room.isActive ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </button>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleOpenEdit(room)}
                            title="Edit Ruangan"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => handleDelete(room)}
                            title="Hapus Ruangan"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <RoomFormModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        editingRoom={editingRoom}
      />
    </div>
  )
}

import { Fragment, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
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
import { cn } from '@/lib/utils'
import type { Floor, Room } from '@/types/room'

export const Route = createFileRoute('/rooms')({
  component: RoomsPage,
})

const FLOOR_GROUPS: { floor: Floor; label: string; accentClass: string }[] = [
  { floor: 'FLOOR_37', label: 'Lantai 37', accentClass: 'bg-indigo-600' },
  { floor: 'FLOOR_18', label: 'Lantai 18', accentClass: 'bg-teal-600' },
]

function RoomsPage() {
  const { data: rooms = [], isLoading } = useRooms()
  const updateRoom = useUpdateRoom()
  const deleteRoom = useDeleteRoom()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [collapsedFloors, setCollapsedFloors] = useState<
    Record<string, boolean>
  >({})

  const toggleFloorSection = (floor: Floor) => {
    setCollapsedFloors((prev) => ({ ...prev, [floor]: !prev[floor] }))
  }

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
        name: room.name,
        description: room.description ?? undefined,
        capacity: room.capacity,
        floor: room.floor,
        partnerRoomId: room.partnerRoomId ?? undefined,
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
          <h1 className="text-2xl font-bold tracking-tight">Kelola Ruangan</h1>
          <p className="text-sm text-slate-500">
            Atur daftar ruangan yang tersedia untuk booking beserta fasilitasnya
          </p>
        </div>

        <Button onClick={handleOpenCreate}>
          <Plus className="mr-1.5 h-4 w-4" />
          Tambah Ruangan
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Daftar Ruangan ({rooms.length})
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
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Nama Ruangan</TableHead>
                  <TableHead>Kapasitas</TableHead>
                  <TableHead>Fasilitas</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rooms.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-8 text-center text-slate-500"
                    >
                      Belum ada data ruangan.
                    </TableCell>
                  </TableRow>
                ) : (
                  FLOOR_GROUPS.map((group) => {
                    const groupRooms = rooms.filter(
                      (r) => r.floor === group.floor,
                    )
                    if (groupRooms.length === 0) return null
                    const isCollapsed = Boolean(collapsedFloors[group.floor])

                    return (
                      <Fragment key={group.floor}>
                        {/* Header Lantai yang bisa di-klik untuk buka/tutup */}
                        <TableRow
                          onClick={() => toggleFloorSection(group.floor)}
                          className="cursor-pointer bg-slate-100/80 hover:bg-slate-200/60"
                        >
                          <TableCell colSpan={6} className="py-2.5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase">
                                <span
                                  className={cn(
                                    'h-4 w-1.5 rounded-full',
                                    group.accentClass,
                                  )}
                                />
                                <Building2 className="h-3.5 w-3.5 text-slate-500" />
                                <span>{group.label}</span>
                                <span className="font-normal text-slate-500 normal-case">
                                  ({groupRooms.length} ruangan)
                                </span>
                              </div>
                              {isCollapsed ? (
                                <ChevronRight className="h-4 w-4 text-slate-500" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-slate-500" />
                              )}
                            </div>
                          </TableCell>
                        </TableRow>

                        {!isCollapsed &&
                          groupRooms.map((room, index) => (
                            <TableRow key={room.id}>
                              <TableCell className="text-center font-medium text-slate-500">
                                {index + 1}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2 font-medium">
                                  <span>{room.name}</span>
                                  {room.roomCode && (
                                    <Badge
                                      variant="outline"
                                      className="text-[11px] font-normal text-slate-500"
                                    >
                                      {room.roomCode}
                                    </Badge>
                                  )}
                                </div>
                                {room.partnerRoomName && (
                                  <span className="text-xs text-slate-400">
                                    Gabung dengan: {room.partnerRoomName}
                                  </span>
                                )}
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
                                    variant={
                                      room.isActive ? 'default' : 'secondary'
                                    }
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
                          ))}
                      </Fragment>
                    )
                  })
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

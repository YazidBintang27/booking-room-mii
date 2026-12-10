import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ROOM_KEYS,
  useCreateRoom,
  useFacilities,
  useRooms,
  useUpdateRoom,
} from '@/hooks/use-rooms'
import { roomService } from '@/services/room.service'
import {
  FLOOR_OPTIONS,
  getFloorCodePrefix,
  type Floor,
  type Room,
} from '@/types/room'

const NO_PARTNER_VALUE = '__NONE__'

const roomFormSchema = z
  .object({
    roomCode: z
      .string()
      .max(30, 'Kode ruangan maksimal 30 karakter')
      .optional(),
    name: z.string().min(2, 'Nama ruangan minimal 2 karakter').max(100),
    floor: z.enum(['FLOOR_18', 'FLOOR_37']),
    capacity: z.coerce.number().min(1, 'Kapasitas minimal 1 orang'),
    description: z.string().optional(),
    partnerRoomId: z.string().optional(),
    isActive: z.boolean(),
  })
  .refine(
    (data) => {
      const trimmed = data.roomCode?.trim().toUpperCase()
      if (!trimmed) return true
      const prefix = `${getFloorCodePrefix(data.floor)}-`
      return trimmed.startsWith(prefix) && trimmed.length > prefix.length
    },
    {
      message:
        'Kode ruangan harus diawali prefix lantai (contoh: LT37-01 / LT18-01)',
      path: ['roomCode'],
    },
  )

type RoomFormValues = z.infer<typeof roomFormSchema>

interface RoomFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingRoom?: Room | null
}

export function RoomFormModal({
  open,
  onOpenChange,
  editingRoom,
}: RoomFormModalProps) {
  const queryClient = useQueryClient()
  const { data: allRooms = [] } = useRooms()
  const { data: existingFacilities = [] } = useFacilities()
  const createRoom = useCreateRoom()
  const updateRoom = useUpdateRoom()

  const [selectedFacilityNames, setSelectedFacilityNames] = useState<string[]>(
    [],
  )
  const [newFacilityInput, setNewFacilityInput] = useState('')
  const [isSavingFacilities, setIsSavingFacilities] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: {
      roomCode: '',
      name: '',
      floor: 'FLOOR_37',
      capacity: 10,
      description: '',
      partnerRoomId: '',
      isActive: true,
    },
  })

  const watchedFloor = watch('floor')
  const watchedRoomCode = watch('roomCode') ?? ''
  const watchedPartnerRoomId = watch('partnerRoomId') ?? ''
  const isActiveValue = watch('isActive')

  const floorCodePrefix = getFloorCodePrefix(watchedFloor)

  // Ruangan lain di lantai yang sama yang bisa dipilih sebagai pasangan gabung
  const sameFloorRooms = allRooms.filter(
    (r) => r.floor === watchedFloor && r.id !== editingRoom?.id,
  )

  const selectedPartnerRoom = sameFloorRooms.find(
    (r) => String(r.id) === watchedPartnerRoomId,
  )

  const handleFloorChange = (nextFloor: Floor) => {
    setValue('floor', nextFloor, { shouldValidate: true })

    // Reset pasangan ruangan jika tidak berada di lantai baru
    if (watchedPartnerRoomId) {
      const partnerStillSameFloor = allRooms.some(
        (r) => String(r.id) === watchedPartnerRoomId && r.floor === nextFloor,
      )
      if (!partnerStillSameFloor) {
        setValue('partnerRoomId', '', { shouldValidate: true })
      }
    }

    // Reset kode ruangan jika masih memakai prefix lantai lama
    const trimmedCode = watchedRoomCode.trim().toUpperCase()
    const nextPrefix = `${getFloorCodePrefix(nextFloor)}-`
    if (trimmedCode && !trimmedCode.startsWith(nextPrefix)) {
      setValue('roomCode', '', { shouldValidate: true })
    }
  }

  useEffect(() => {
    if (!open) return

    if (editingRoom) {
      reset({
        roomCode: editingRoom.roomCode ?? '',
        name: editingRoom.name,
        floor: editingRoom.floor,
        capacity: editingRoom.capacity,
        description: editingRoom.description ?? '',
        partnerRoomId: editingRoom.partnerRoomId
          ? String(editingRoom.partnerRoomId)
          : '',
        isActive: editingRoom.isActive,
      })
      setSelectedFacilityNames(editingRoom.facilities.map((f) => f.name))
    } else {
      reset({
        roomCode: '',
        name: '',
        floor: 'FLOOR_37',
        capacity: 10,
        description: '',
        partnerRoomId: '',
        isActive: true,
      })
      setSelectedFacilityNames([])
    }
    setNewFacilityInput('')
  }, [open, editingRoom, reset])

  const handleAddFacility = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const alreadyExists = selectedFacilityNames.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase(),
    )
    if (!alreadyExists) {
      setSelectedFacilityNames((prev) => [...prev, trimmed])
    }
    setNewFacilityInput('')
  }

  const handleRemoveFacility = (name: string) => {
    setSelectedFacilityNames((prev) => prev.filter((item) => item !== name))
  }

  const onSubmit = async (values: RoomFormValues) => {
    setIsSavingFacilities(true)
    try {
      // Ubah daftar nama fasilitas terpilih menjadi array facilityIds
      const facilityIds: number[] = []
      for (const facName of selectedFacilityNames) {
        const matched = existingFacilities.find(
          (f) => f.name.toLowerCase() === facName.toLowerCase(),
        )
        if (matched) {
          facilityIds.push(matched.id)
        } else {
          const created = await roomService.createFacility({ name: facName })
          facilityIds.push(created.id)
        }
      }

      await queryClient.invalidateQueries({ queryKey: ROOM_KEYS.facilities })

      const payload = {
        roomCode: values.roomCode?.trim()
          ? values.roomCode.trim().toUpperCase()
          : undefined,
        name: values.name,
        floor: values.floor,
        capacity: values.capacity,
        description: values.description || undefined,
        partnerRoomId: values.partnerRoomId
          ? Number(values.partnerRoomId)
          : null,
        isActive: values.isActive,
        facilityIds,
      }

      if (editingRoom) {
        await updateRoom.mutateAsync({ id: editingRoom.id, payload })
      } else {
        await createRoom.mutateAsync(payload)
      }

      onOpenChange(false)
    } finally {
      setIsSavingFacilities(false)
    }
  }

  const isPending =
    isSavingFacilities || createRoom.isPending || updateRoom.isPending

  const suggestedFacilities = existingFacilities.filter(
    (fac) =>
      !selectedFacilityNames.some(
        (sel) => sel.toLowerCase() === fac.name.toLowerCase(),
      ),
  )

  const currentFloorLabel =
    FLOOR_OPTIONS.find((f) => f.value === watchedFloor)?.label ?? watchedFloor

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b px-4 pt-4 pr-10 pb-3">
          <DialogTitle>
            {editingRoom ? 'Edit Ruangan' : 'Tambah Ruangan Baru'}
          </DialogTitle>
          <DialogDescription>
            Atur detail ruangan, kode unik, lantai, pasangan gabung, serta
            fasilitasnya.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-auto flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-auto space-y-4 overflow-y-auto overscroll-contain p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="room-name">Nama Ruangan</Label>
                <Input
                  id="room-name"
                  placeholder="Contoh: Madrid"
                  {...register('name')}
                />
                {errors.name && (
                  <p className="text-xs text-red-500">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Lantai</Label>
                <Select
                  value={watchedFloor}
                  onValueChange={(val) => handleFloorChange(val as Floor)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{currentFloorLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {FLOOR_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="room-code">Kode Ruangan (Opsional)</Label>
                <Input
                  id="room-code"
                  placeholder={`Otomatis (misal: ${floorCodePrefix}-01)`}
                  className="font-mono uppercase"
                  {...register('roomCode')}
                />
                {errors.roomCode && (
                  <p className="text-xs text-red-500">
                    {errors.roomCode.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Dapat Digabung Dengan (Opsional)</Label>
                <Select
                  value={watchedPartnerRoomId || NO_PARTNER_VALUE}
                  onValueChange={(val) =>
                    setValue(
                      'partnerRoomId',
                      val === NO_PARTNER_VALUE ? '' : (val ?? ''),
                      { shouldValidate: true },
                    )
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {selectedPartnerRoom
                        ? `${selectedPartnerRoom.name} (${selectedPartnerRoom.roomCode})`
                        : 'Tidak digabung'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="w-auto min-w-(--anchor-width)">
                    <SelectItem value={NO_PARTNER_VALUE}>
                      Tidak digabung
                    </SelectItem>
                    {sameFloorRooms.map((room) => {
                      const alreadyPairedWithOther =
                        Boolean(room.partnerRoomId) &&
                        room.partnerRoomId !== editingRoom?.id

                      return (
                        <SelectItem
                          key={room.id}
                          value={String(room.id)}
                          disabled={alreadyPairedWithOther}
                        >
                          <span>
                            {room.name}{' '}
                            <span className="font-mono text-xs text-slate-500">
                              ({room.roomCode})
                            </span>
                            {alreadyPairedWithOther && (
                              <span className="text-xs text-slate-400">
                                {' '}
                                · Berpasangan dgn {room.partnerRoomName}
                              </span>
                            )}
                          </span>
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="room-capacity">Kapasitas (Org)</Label>
                <Input
                  id="room-capacity"
                  type="number"
                  min={1}
                  {...register('capacity')}
                />
                {errors.capacity && (
                  <p className="text-xs text-red-500">
                    {errors.capacity.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Status</Label>
                <div className="flex h-8 items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={isActiveValue ? 'default' : 'outline'}
                    className={
                      isActiveValue
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : ''
                    }
                    onClick={() => setValue('isActive', true)}
                  >
                    Aktif
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={!isActiveValue ? 'destructive' : 'outline'}
                    onClick={() => setValue('isActive', false)}
                  >
                    Nonaktif
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="room-desc">Deskripsi (Opsional)</Label>
              <Input
                id="room-desc"
                placeholder="Catatan tambahan tentang ruangan..."
                {...register('description')}
              />
            </div>

            {/* Pengelolaan Fasilitas */}
            <div className="space-y-2">
              <Label>Fasilitas Ruangan</Label>

              <div className="flex min-h-10 flex-wrap gap-1.5 rounded-md border bg-slate-50 p-2">
                {selectedFacilityNames.length === 0 ? (
                  <span className="text-xs text-slate-400">
                    Belum ada fasilitas dipilih
                  </span>
                ) : (
                  selectedFacilityNames.map((fac) => (
                    <Badge
                      key={fac}
                      variant="secondary"
                      className="flex items-center gap-1 pr-1"
                    >
                      {fac}
                      <button
                        type="button"
                        onClick={() => handleRemoveFacility(fac)}
                        className="rounded-full p-0.5 hover:bg-slate-300"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))
                )}
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Ketik nama fasilitas baru..."
                  value={newFacilityInput}
                  onChange={(e) => setNewFacilityInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddFacility(newFacilityInput)
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleAddFacility(newFacilityInput)}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Tambah
                </Button>
              </div>

              {suggestedFacilities.length > 0 && (
                <div className="pt-1">
                  <p className="mb-1 text-xs text-slate-500">
                    Klik untuk menambahkan cepat:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedFacilities.map((fac) => (
                      <button
                        key={fac.id}
                        type="button"
                        onClick={() => handleAddFacility(fac.name)}
                        className="rounded-full border border-dashed border-slate-300 bg-white px-2.5 py-0.5 text-xs text-slate-600 transition-colors hover:border-slate-900 hover:text-slate-900"
                      >
                        + {fac.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="mx-0 mb-0 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? 'Menyimpan...'
                : editingRoom
                  ? 'Simpan Perubahan'
                  : 'Tambah Ruangan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

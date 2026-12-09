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
  useUpdateRoom,
} from '@/hooks/use-rooms'
import { roomService } from '@/services/room.service'
import { FLOOR_OPTIONS, type Floor, type Room } from '@/types/room'

const roomFormSchema = z.object({
  name: z.string().min(2, 'Nama ruangan minimal 2 karakter').max(100),
  floor: z.enum(['FLOOR_18', 'FLOOR_37']),
  capacity: z.coerce.number().min(1, 'Kapasitas minimal 1 orang'),
  description: z.string().optional(),
  joinGroup: z.string().max(50).optional(),
  isActive: z.boolean(),
})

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
      name: '',
      floor: 'FLOOR_37',
      capacity: 10,
      description: '',
      joinGroup: '',
      isActive: true,
    },
  })

  const watchedFloor = watch('floor')
  const isActiveValue = watch('isActive')

  useEffect(() => {
    if (!open) return

    if (editingRoom) {
      reset({
        name: editingRoom.name,
        floor: editingRoom.floor,
        capacity: editingRoom.capacity,
        description: editingRoom.description ?? '',
        joinGroup: editingRoom.joinGroup ?? '',
        isActive: editingRoom.isActive,
      })
      setSelectedFacilityNames(editingRoom.facilities.map((f) => f.name))
    } else {
      reset({
        name: '',
        floor: 'FLOOR_37',
        capacity: 10,
        description: '',
        joinGroup: '',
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
        name: values.name,
        floor: values.floor,
        capacity: values.capacity,
        description: values.description || undefined,
        joinGroup: values.joinGroup || undefined,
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingRoom ? 'Edit Ruangan' : 'Tambah Ruangan Baru'}
          </DialogTitle>
          <DialogDescription>
            Atur detail ruangan, lantai, kapasitas, serta fasilitasnya.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                onValueChange={(val) => setValue('floor', val as Floor)}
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

          <div className="grid gap-4 sm:grid-cols-3">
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
              <Label htmlFor="room-join-group">Join Group (Opsional)</Label>
              <Input
                id="room-join-group"
                placeholder="Misal: LT37-A"
                {...register('joinGroup')}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <div className="flex h-9 items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={isActiveValue ? 'default' : 'outline'}
                  className={
                    isActiveValue
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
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

          <DialogFooter>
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

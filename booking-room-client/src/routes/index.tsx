import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import dayjs from 'dayjs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MOCK_ROOMS, MOCK_BOOKINGS } from '@/services/mock-data'
import { Plus } from 'lucide-react'

const searchSchema = z.object({
  date: z.string().optional().default(dayjs().format('YYYY-MM-DD')),
})

export const Route = createFileRoute('/')({
  validateSearch: (search) => searchSchema.parse(search),
  component: DashboardPage,
})

function DashboardPage() {
  const { date } = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <div className="space-y-6">
      {/* Header & Filter Tanggal */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Jadwal Ruangan</h1>
          <p className="text-sm text-slate-500">
            Training Center Lt. 37, Osaka & Amsterdam
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Input
            type="date"
            value={date}
            onChange={(e) => navigate({ search: { date: e.target.value } })}
            className="w-44 bg-white"
          />
          <Button>
            <Plus className="mr-1.5 h-4 w-4" />
            Buat Booking
          </Button>
        </div>
      </div>

      {/* Ringkasan Kartu Ruangan */}
      <div className="grid gap-4 md:grid-cols-3">
        {MOCK_ROOMS.map((room) => (
          <Card key={room.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{room.name}</CardTitle>
                <Badge variant="secondary">{room.floorOrLocation}</Badge>
              </div>
              <p className="text-xs text-slate-500">
                Kapasitas: {room.capacity} orang
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {room.facilities.map((fac) => (
                  <Badge key={fac.id} variant="outline" className="text-xs">
                    {fac.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Placeholder Tabel Jadwal (Besok tinggal sambung ke API / Modal Form) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Daftar Booking ({dayjs(date).format('DD MMM YYYY')})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {MOCK_BOOKINGS.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg border bg-white p-3"
            >
              <div>
                <p className="font-medium">{item.eventTitle}</p>
                <p className="text-xs text-slate-500">
                  {item.roomName} • {item.bookedByName} (
                  {item.divisionOrContact})
                </p>
              </div>
              <Badge>
                {dayjs(item.startTime).format('HH:mm')} -{' '}
                {dayjs(item.endTime).format('HH:mm')}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

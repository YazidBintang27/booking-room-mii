import { createFileRoute } from '@tanstack/react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const Route = createFileRoute('/rooms')({
  component: RoomsManagementPage,
})

function RoomsManagementPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Kelola Ruangan & Fasilitas</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-slate-500">
        Halaman manajemen ruangan (Training Center Lt. 37, Osaka, Amsterdam) dan
        master fasilitas.
      </CardContent>
    </Card>
  )
}

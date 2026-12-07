import { createRootRoute, Link, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import { CalendarDays, DoorOpen } from 'lucide-react'
import { Toaster } from '@/components/ui/sonner'

export const Route = createRootRoute({
  component: () => (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar Admin */}
      <header className="sticky top-0 z-10 border-b bg-white px-6 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <CalendarDays className="h-5 w-5 text-primary" />
            <span>Admin Room Booking</span>
          </div>

          <nav className="flex items-center gap-2">
            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 [&.active]:bg-slate-900 [&.active]:text-white"
            >
              <CalendarDays className="h-4 w-4" />
              Jadwal Booking
            </Link>
            <Link
              to="/rooms"
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 [&.active]:bg-slate-900 [&.active]:text-white"
            >
              <DoorOpen className="h-4 w-4" />
              Ruangan & Fasilitas
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl p-6">
        <Outlet />
      </main>

      <Toaster richColors position="top-right" />
      <TanStackRouterDevtools />
    </div>
  ),
})

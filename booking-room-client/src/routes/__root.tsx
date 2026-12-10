import { createRootRoute, Link, Outlet } from '@tanstack/react-router'
import { CalendarDays, ClipboardList, DoorOpen } from 'lucide-react'
import { Toaster } from '@/components/ui/sonner'

export const Route = createRootRoute({
  component: RootLayout,
})

function RootLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            search={{ date: undefined }}
            className="flex items-center gap-3 transition-opacity hover:opacity-90"
          >
            <img
              src="/favicon.svg"
              alt="Logo"
              className="h-9 w-9 rounded-lg object-contain"
            />
            <div>
              <p className="text-sm font-bold leading-none text-slate-900">
                Room Monitoring
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Pemesanan Ruang Meeting
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to="/"
              search={{ date: undefined }}
              activeOptions={{ exact: true }}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-700 [&.active]:text-white"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Jadwal Ruangan</span>
            </Link>
            <Link
              to="/dashboard"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-700 [&.active]:text-white"
            >
              <ClipboardList className="h-4 w-4" />
              <span>Daftar Booking</span>
            </Link>
            <Link
              to="/rooms"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-700 [&.active]:text-white"
            >
              <DoorOpen className="h-4 w-4" />
              <span>Kelola Ruangan</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <Toaster richColors position="top-right" />
    </div>
  )
}

import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import BottomNav from './BottomNav'

export default function AppLayout() {
  return (
    <div className="min-h-dvh bg-background md:flex">
      <Sidebar />
      <div className="flex flex-1 flex-col md:ml-60">
        <main className="mx-auto flex-1 px-4 pt-4 pb-20 w-full max-w-lg md:max-w-4xl md:px-8 md:py-8 md:pb-8">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

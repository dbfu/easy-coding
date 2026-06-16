import Sidebar from './Sidebar'
import Header from './Header'
import { useUserStore } from '../../store/userStore'

interface LayoutProps {
  children: React.ReactNode
  title?: string
}

export default function Layout({ children, title }: LayoutProps) {
  const { isAuthenticated } = useUserStore()

  if (!isAuthenticated) {
    return <>{children}</>
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header title={title} />
        <div className="flex-1 p-6">{children}</div>
      </main>
    </div>
  )
}
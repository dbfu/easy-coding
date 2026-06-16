interface HeaderProps {
  title?: string
  actions?: React.ReactNode
}

export default function Header({ title, actions }: HeaderProps) {
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      <h1 className="text-lg font-medium text-gray-900">{title || 'CRM系统'}</h1>
      <div className="flex items-center gap-4">
        {actions}
        <div className="flex items-center gap-2 text-gray-500">
          <i className="fas fa-bell cursor-pointer hover:text-blue-500"></i>
          <i className="fas fa-cog cursor-pointer hover:text-blue-500"></i>
        </div>
      </div>
    </header>
  )
}
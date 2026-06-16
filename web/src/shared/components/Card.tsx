interface CardProps {
  title?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export default function Card({ title, action, children, className = '' }: CardProps) {
  return (
    <div className={`bg-white rounded shadow-sm ${className}`}>
      {title && (
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <span className="text-base font-medium">{title}</span>
          {action}
        </div>
      )}
      <div className="px-5 py-4">{children}</div>
    </div>
  )
}
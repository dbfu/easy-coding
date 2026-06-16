interface EmptyStateProps {
  icon?: string
  title?: string
  description?: string
  action?: React.ReactNode
}

export default function EmptyState({ icon = 'fa-inbox', title = '暂无数据', description, action }: EmptyStateProps) {
  return (
    <div className="text-center py-10">
      <i className={`fas ${icon} text-4xl text-gray-300 mb-4`}></i>
      <div className="text-base text-gray-600 mb-2">{title}</div>
      {description && <div className="text-sm text-gray-400 mb-4">{description}</div>}
      {action}
    </div>
  )
}
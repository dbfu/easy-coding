interface TagProps {
  type?: 'blue' | 'green' | 'orange' | 'gray' | 'red'
  children: React.ReactNode
}

export default function Tag({ type = 'gray', children }: TagProps) {
  const colors = {
    blue: 'bg-blue-100 text-blue-500',
    green: 'bg-green-100 text-green-500',
    orange: 'bg-orange-100 text-orange-500',
    gray: 'bg-gray-100 text-gray-600',
    red: 'bg-red-100 text-red-500',
  }

  return (
    <span className={`px-2 py-0.5 rounded text-xs ${colors[type]}`}>
      {children}
    </span>
  )
}
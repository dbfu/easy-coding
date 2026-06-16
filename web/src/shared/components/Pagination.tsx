interface PaginationProps {
  current: number
  total: number
  pageSize: number
  onChange: (page: number) => void
}

export default function Pagination({ current, total, pageSize, onChange }: PaginationProps) {
  const totalPages = Math.ceil(total / pageSize)
  const start = (current - 1) * pageSize + 1
  const end = Math.min(current * pageSize, total)

  const pages: (number | string)[] = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    if (current <= 3) {
      pages.push(1, 2, 3, 4, '...', totalPages)
    } else if (current >= totalPages - 3) {
      pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
    } else {
      pages.push(1, '...', current - 1, current, current + 1, '...', totalPages)
    }
  }

  return (
    <div className="px-5 py-4 flex items-center justify-between border-t border-gray-200">
      <span className="text-sm text-gray-600">
        显示 {start}-{end} 条，共 {total} 条
      </span>
      <div className="flex gap-2">
        <button
          className="px-3 py-1 text-sm border border-gray-200 rounded hover:border-blue-500 hover:text-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={current === 1}
          onClick={() => onChange(current - 1)}
        >
          <i className="fas fa-chevron-left"></i>
        </button>
        {pages.map((page, index) => (
          <button
            key={index}
            className={`px-3 py-1 text-sm border rounded ${
              page === current
                ? 'bg-blue-500 border-blue-500 text-white'
                : 'border-gray-200 hover:border-blue-500 hover:text-blue-500'
            } ${page === '...' ? 'cursor-default' : ''}`}
            onClick={() => typeof page === 'number' && onChange(page)}
            disabled={page === '...'}
          >
            {page}
          </button>
        ))}
        <button
          className="px-3 py-1 text-sm border border-gray-200 rounded hover:border-blue-500 hover:text-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={current === totalPages}
          onClick={() => onChange(current + 1)}
        >
          <i className="fas fa-chevron-right"></i>
        </button>
      </div>
    </div>
  )
}
interface Column<T> {
  key: string
  title: string
  render?: (item: T, index: number) => React.ReactNode
  width?: string
}

interface TableProps<T> {
  columns: Column<T>[]
  data: T[]
  onRowClick?: (item: T, index: number) => void
  loading?: boolean
}

export default function Table<T extends { id?: number }>({
  columns,
  data,
  onRowClick,
  loading,
}: TableProps<T>) {
  if (loading) {
    return (
      <div className="text-center py-10 text-gray-400">
        <i className="fas fa-spinner fa-spin text-xl"></i>
        <div className="mt-2">加载中...</div>
      </div>
    )
  }

  return (
    <table className="w-full border-collapse">
      <thead>
        <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              className="px-4 py-3 text-left text-sm font-medium text-gray-600 bg-gray-50 border-b border-gray-200"
              style={{ width: col.width }}
            >
              {col.title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.length === 0 ? (
          <tr>
            <td colSpan={columns.length} className="text-center py-10 text-gray-400">
              暂无数据
            </td>
          </tr>
        ) : (
          data.map((item, index) => (
            <tr
              key={item.id || index}
              className={`border-b border-gray-100 hover:bg-blue-50/30 ${
                onRowClick ? 'cursor-pointer' : ''
              }`}
              onClick={() => onRowClick?.(item, index)}
            >
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-4 text-sm">
                  {col.render
                    ? col.render(item, index)
                    : String((item as Record<string, unknown>)[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  )
}
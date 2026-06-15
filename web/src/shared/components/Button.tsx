interface ButtonProps {
  children: React.ReactNode
  type?: 'default' | 'primary' | 'danger' | 'success'
  size?: 'default' | 'small' | 'large'
  onClick?: (e?: React.MouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  loading?: boolean
  className?: string
}

export default function Button({
  children,
  type = 'default',
  size = 'default',
  onClick,
  disabled,
  loading,
  className = '',
}: ButtonProps) {
  const baseClass = 'rounded border cursor-pointer inline-flex items-center gap-2 transition-all'

  const typeClass = {
    default: 'bg-white border-gray-200 hover:border-blue-500 hover:text-blue-500',
    primary: 'bg-blue-500 border-blue-500 text-white hover:bg-blue-600 hover:border-blue-600',
    danger: 'bg-white border-red-500 text-red-500 hover:bg-red-500 hover:text-white',
    success: 'bg-green-500 border-green-500 text-white hover:bg-green-600',
  }

  const sizeClass = {
    small: 'px-3 py-1 text-xs',
    default: 'px-4 py-2 text-sm',
    large: 'px-6 py-3 text-base',
  }

  const disabledClass = disabled ? 'opacity-50 cursor-not-allowed' : ''

  return (
    <button
      className={`${baseClass} ${typeClass[type]} ${sizeClass[size]} ${disabledClass} ${className}`}
      onClick={(e) => onClick?.(e)}
      disabled={disabled || loading}
    >
      {loading && <i className="fas fa-spinner fa-spin"></i>}
      {children}
    </button>
  )
}
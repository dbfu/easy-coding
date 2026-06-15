import { NavLink } from 'react-router-dom'
import { useUserStore } from '../../store/userStore'
import { typeMap } from '../../services/api'

const navItems = [
  { path: '/', icon: 'fa-home', label: '工作台' },
  { path: '/customers', icon: 'fa-user-friends', label: '客户管理' },
  { path: '/opportunities', icon: 'fa-th-large', label: '商机看板' },
  { path: '/pool', icon: 'fa-swimming-pool', label: '公海池' },
  { path: '/approvals', icon: 'fa-check-circle', label: '审批中心' },
  { path: '/reports', icon: 'fa-chart-bar', label: '销售报表' },
]

export default function Sidebar() {
  const { user, logout } = useUserStore()

  return (
    <aside className="w-[200px] bg-white border-r border-gray-200 flex flex-col">
      {/* Logo */}
      <div className="h-16 flex items-center justify-center text-lg font-semibold text-blue-500 border-b border-gray-200">
        <i className="fas fa-users mr-2"></i>
        CRM系统
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center px-6 py-3 text-gray-600 transition-all ${
                isActive
                  ? 'text-blue-500 bg-blue-50 border-r-[3px] border-blue-500'
                  : 'hover:text-blue-500 hover:bg-blue-50/50'
              }`
            }
          >
            <i className={`fas ${item.icon} w-4 mr-3`}></i>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User Info */}
      <div className="px-4 py-4 border-t border-gray-200 flex items-center">
        <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm mr-3">
          {user?.name?.charAt(0) || 'U'}
        </div>
        <div className="flex-1">
          <div className="text-sm font-medium">{user?.name || '未知用户'}</div>
          <div className="text-xs text-gray-500">
            {typeMap.userRole[user?.role || 'SALESMAN']}
          </div>
        </div>
        <button
          onClick={logout}
          className="text-gray-400 hover:text-gray-600"
          title="退出登录"
        >
          <i className="fas fa-sign-out-alt"></i>
        </button>
      </div>
    </aside>
  )
}
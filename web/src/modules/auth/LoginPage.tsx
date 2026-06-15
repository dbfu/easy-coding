import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useUserStore } from '../../shared/store/userStore'
import { Button } from '../../shared/components'

export default function LoginPage() {
  const { isAuthenticated, login, loading } = useUserStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  // 已登录用户跳转到首页
  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!email || !password) {
      setError('请输入邮箱和密码')
      return
    }

    const success = await login(email, password)
    if (!success) {
      setError('登录失败，请检查邮箱和密码')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-sm p-8 w-[400px]">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-500 text-white mb-4">
            <i className="fas fa-users text-xl"></i>
          </div>
          <h1 className="text-xl font-semibold">CRM销售管理系统</h1>
          <p className="text-sm text-gray-500 mt-2">请登录您的账号</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm mb-2">邮箱</label>
            <input
              type="email"
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              placeholder="请输入邮箱"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm mb-2">密码</label>
            <input
              type="password"
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="mb-4 text-sm text-red-500 text-center">{error}</div>
          )}

          <Button
            type="primary"
            className="w-full justify-center"
            loading={loading}
          >
            登录
          </Button>
        </form>

        {/* Demo hint */}
        <div className="mt-6 text-center text-sm text-gray-400">
          <p>演示账号：admin@example.com</p>
          <p>密码：123456</p>
        </div>
      </div>
    </div>
  )
}
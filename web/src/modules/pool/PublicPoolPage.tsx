import { useEffect, useState } from 'react'
import { Layout, Card, Table, Pagination, Tag, Button, Modal } from '../../shared/components'
import { poolApi, typeMap, type PoolCustomer } from '../../shared/services/api'

export default function PublicPoolPage() {
  const [customers, setCustomers] = useState<PoolCustomer[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [search, setSearch] = useState('')
  const [industry, setIndustry] = useState('')
  const [showClaimModal, setShowClaimModal] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<PoolCustomer | null>(null)
  const [claimReason, setClaimReason] = useState('')

  useEffect(() => {
    loadCustomers()
  }, [page, industry])

  const loadCustomers = async () => {
    setLoading(true)
    try {
      const res = await poolApi.list({
        page,
        pageSize,
        search,
        industry,
      })
      if (res.code === 0) {
        setCustomers(res.data.list)
        setTotal(res.data.total)
      }
    } catch (error) {
      console.error('加载公海池失败:', error)
    }
    setLoading(false)
  }

  const handleSearch = () => {
    setPage(1)
    loadCustomers()
  }

  const handleClaim = async () => {
    if (!selectedCustomer) return
    try {
      await poolApi.claim(selectedCustomer.id, claimReason)
      setShowClaimModal(false)
      loadCustomers()
    } catch (error) {
      console.error('认领失败:', error)
    }
  }

  const getDaysBadge = (days: number) => {
    if (days >= 45) return { type: 'red', label: `${days}天` }
    if (days >= 30) return { type: 'orange', label: `${days}天` }
    return { type: 'blue', label: `${days}天` }
  }

  const getEnterReasonTag = (reason?: string) => {
    if (reason?.includes('未跟进')) return <Tag type="orange">超30天未跟进</Tag>
    return <Tag type="gray">主动释放</Tag>
  }

  const stats: Array<{ icon: string; color: 'blue' | 'orange' | 'green'; value: number; label: string }> = [
    { icon: 'fa-users', color: 'blue', value: total, label: '公海客户总数' },
    { icon: 'fa-clock', color: 'orange', value: customers.filter(c => (c.daysInPool || 0) > 30).length, label: '超30天未跟进' },
    { icon: 'fa-handshake', color: 'green', value: 15, label: '本月已认领' },
  ]

  const iconColors: Record<'blue' | 'orange' | 'green', string> = {
    blue: 'bg-blue-100 text-blue-500',
    orange: 'bg-orange-100 text-orange-500',
    green: 'bg-green-100 text-green-500',
  }

  const columns = [
    {
      key: 'name',
      title: '客户名称',
      render: (customer: PoolCustomer) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center">
            <i className="fas fa-building text-gray-400"></i>
          </div>
          <div>
            <div className="font-medium">{customer.name}</div>
            <div className="text-xs text-gray-500">{customer.industry || '未知行业'} · {customer.address || '未知地址'}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      title: '客户类型',
      render: (customer: PoolCustomer) => (
        <Tag type={customer.type === 'KEY' ? 'blue' : customer.type === 'POTENTIAL' ? 'orange' : 'gray'}>
          {typeMap.customerType[customer.type]}
        </Tag>
      ),
    },
    {
      key: 'originalOwnerName',
      title: '原负责人',
      render: (customer: PoolCustomer) => (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-xs text-gray-500">
            {customer.originalOwnerName?.charAt(0) || '?'}
          </div>
          <span className="text-sm">{customer.originalOwnerName || '未知'}</span>
        </div>
      ),
    },
    {
      key: 'enterReason',
      title: '进入公海原因',
      render: (customer: PoolCustomer) => getEnterReasonTag(customer.enterReason),
    },
    {
      key: 'enteredAt',
      title: '进入时间',
      render: (customer: PoolCustomer) => customer.enteredAt?.split('T')[0] || '未知',
    },
    {
      key: 'daysInPool',
      title: '停留天数',
      render: (customer: PoolCustomer) => {
        const badge = getDaysBadge(customer.daysInPool || 0)
        return (
          <span className={`px-3 py-1 rounded text-xs font-medium ${
            badge.type === 'red' ? 'bg-red-100 text-red-500' :
            badge.type === 'orange' ? 'bg-orange-100 text-orange-500' :
            'bg-blue-100 text-blue-500'
          }`}>
            {badge.label}
          </span>
        )
      },
    },
    {
      key: 'actions',
      title: '操作',
      render: (customer: PoolCustomer) => (
        <Button
          type="primary"
          size="small"
          onClick={(e) => {
            e?.stopPropagation()
            setSelectedCustomer(customer)
            setShowClaimModal(true)
          }}
        >
          <i className="fas fa-hand-pointer"></i> 认领
        </Button>
      ),
    },
  ]

  return (
    <Layout title="公海池">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded shadow-sm p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${iconColors[stat.color]}`}>
              <i className={`fas ${stat.icon} text-lg`}></i>
            </div>
            <div>
              <div className="text-2xl font-semibold">{stat.value}</div>
              <div className="text-sm text-gray-500">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Alert */}
      <div className="mb-4 px-4 py-3 bg-blue-50 border border-blue-200 rounded flex items-center gap-3">
        <i className="fas fa-info-circle text-blue-500"></i>
        <span className="text-sm">公海池中的客户超过30天未被跟进将自动进入，认领客户需要主管审批</span>
      </div>

      {/* Search */}
      <Card className="mb-4">
        <div className="flex gap-4 items-center">
          <div className="relative flex-1 max-w-xs">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
            <input
              type="text"
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              placeholder="搜索客户名称"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <div className="flex gap-3 items-center">
            <span className="text-sm text-gray-500">行业:</span>
            <select
              className="px-3 py-1.5 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
            >
              <option value="">全部行业</option>
              <option>互联网/IT</option>
              <option>制造业</option>
              <option>金融业</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card>
        <div className="mb-4 font-medium">公海客户列表</div>
        <Table columns={columns} data={customers} loading={loading} />
        <Pagination current={page} total={total} pageSize={pageSize} onChange={setPage} />
      </Card>

      {/* Claim Modal */}
      <Modal
        open={showClaimModal}
        onClose={() => setShowClaimModal(false)}
        title="认领客户"
        footer={
          <>
            <Button onClick={() => setShowClaimModal(false)}>取消</Button>
            <Button type="primary" onClick={handleClaim}>提交认领申请</Button>
          </>
        }
      >
        {selectedCustomer && (
          <div>
            {/* Customer Preview */}
            <div className="bg-gray-50 rounded p-4 mb-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
                  <i className="fas fa-building text-gray-400"></i>
                </div>
                <div>
                  <div className="font-medium">{selectedCustomer.name}</div>
                  <div className="flex gap-2 mt-1">
                    <Tag type="gray">{typeMap.customerType[selectedCustomer.type]}</Tag>
                    <Tag type="gray">{selectedCustomer.industry || '未知'}</Tag>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                <div>原负责人: {selectedCustomer.originalOwnerName || '未知'}</div>
                <div>进入公海: {selectedCustomer.enteredAt?.split('T')[0] || '未知'}</div>
                <div>停留天数: {selectedCustomer.daysInPool || 0}天</div>
                <div>原因: {selectedCustomer.enterReason || '未知'}</div>
              </div>
            </div>

            {/* Warning */}
            <div className="mb-4 px-3 py-2 bg-orange-50 border border-orange-200 rounded flex items-center gap-2">
              <i className="fas fa-exclamation-circle text-orange-500"></i>
              <span className="text-sm">认领此客户需要主管审批，审批通过后客户将归属于您</span>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-sm mb-2">认领原因</label>
              <textarea
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none resize-none"
                rows={3}
                placeholder="请填写认领原因（可选）"
                value={claimReason}
                onChange={(e) => setClaimReason(e.target.value)}
              ></textarea>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  )
}
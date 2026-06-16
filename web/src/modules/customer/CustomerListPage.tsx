import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Layout, Card, Table, Pagination, Tag, Button, Modal } from '../../shared/components'
import { customerApi, typeMap, type Customer } from '../../shared/services/api'

export default function CustomerListPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({
    type: '',
    source: '',
    status: '',
  })
  const [showFollowModal, setShowFollowModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)

  useEffect(() => {
    loadCustomers()
  }, [page, filters])

  const loadCustomers = async () => {
    setLoading(true)
    try {
      const res = await customerApi.list({
        page,
        pageSize,
        search,
        ...filters,
      })
      if (res.code === 0) {
        setCustomers(res.data.list)
        setTotal(res.data.total)
      }
    } catch (error) {
      console.error('加载客户列表失败:', error)
    }
    setLoading(false)
  }

  const handleSearch = () => {
    setPage(1)
    loadCustomers()
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ ...filters, [key]: value })
    setPage(1)
  }

  const getTypeTag = (type: 'KEY' | 'POTENTIAL' | 'NORMAL') => {
    const typeColors: Record<'KEY' | 'POTENTIAL' | 'NORMAL', 'blue' | 'orange' | 'gray'> = {
      KEY: 'blue',
      POTENTIAL: 'orange',
      NORMAL: 'gray',
    }
    return (
      <Tag type={typeColors[type]}>
        {typeMap.customerType[type]}
      </Tag>
    )
  }

  const getStatusBadge = (status: 'ACTIVE' | 'PENDING' | 'PAUSED' | 'COMPLETED' | 'IN_POOL' | 'DELETED') => {
    const statusColors: Record<string, string> = {
      ACTIVE: 'bg-green-500',
      PENDING: 'bg-orange-500',
      PAUSED: 'bg-gray-400',
      COMPLETED: 'bg-blue-500',
      IN_POOL: 'bg-gray-400',
      DELETED: 'bg-gray-400',
    }
    return (
      <span className="flex items-center gap-2">
        <span className={`w-1.5 h-1.5 rounded-full ${statusColors[status] || 'bg-gray-400'}`}></span>
        {typeMap.customerStatus[status]}
      </span>
    )
  }

  const columns = [
    {
      key: 'name',
      title: '客户名称',
      render: (customer: Customer) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center">
            <i className="fas fa-building text-gray-400"></i>
          </div>
          <div>
            <div className="font-medium">{customer.name}</div>
            <div className="text-xs text-gray-500">{customer.industry || '未知行业'}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'contacts',
      title: '联系人',
      render: (customer: Customer) => {
        const mainContact = customer.contacts?.find((c) => c.isMain)
        return mainContact ? (
          <div>
            <div className="font-medium">{mainContact.name}</div>
            <div className="text-xs text-gray-500">{mainContact.phone || '无电话'}</div>
          </div>
        ) : (
          <span className="text-gray-400">无联系人</span>
        )
      },
    },
    {
      key: 'type',
      title: '客户类型',
      render: (customer: Customer) => getTypeTag(customer.type),
    },
    {
      key: 'source',
      title: '客户来源',
      render: (customer: Customer) => (
        <Tag type="gray">{typeMap.customerSource[customer.source] || customer.source}</Tag>
      ),
    },
    {
      key: 'lastFollowAt',
      title: '最后跟进',
      render: (customer: Customer) => customer.lastFollowAt?.split('T')[0] || '未跟进',
    },
    {
      key: 'ownerName',
      title: '负责人',
      render: (customer: Customer) => customer.ownerName || '未知',
    },
    {
      key: 'status',
      title: '状态',
      render: (customer: Customer) => getStatusBadge(customer.status),
    },
    {
      key: 'actions',
      title: '操作',
      render: (customer: Customer) => (
        <div className="flex gap-2">
          <button
            className="text-sm text-blue-500 hover:text-blue-600"
            onClick={(e) => {
              e.stopPropagation()
              setSelectedCustomer(customer)
              setShowFollowModal(true)
            }}
          >
            跟进
          </button>
          <Link
            to={`/customers/${customer.id}/edit`}
            className="text-sm text-blue-500 hover:text-blue-600"
            onClick={(e) => e.stopPropagation()}
          >
            编辑
          </Link>
          <button
            className="text-sm text-red-500 hover:text-red-600"
            onClick={(e) => {
              e.stopPropagation()
              setSelectedCustomer(customer)
              setShowDeleteModal(true)
            }}
          >
            删除
          </button>
        </div>
      ),
    },
  ]

  return (
    <Layout title="客户管理">
      {/* Search Bar */}
      <Card className="mb-4">
        <div className="flex gap-4 items-center">
          <div className="relative flex-1 max-w-xs">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
            <input
              type="text"
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              placeholder="搜索客户名称、联系人、电话"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <div className="flex gap-3 items-center">
            <span className="text-sm text-gray-500">来源:</span>
            <select
              className="px-3 py-1.5 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              value={filters.source}
              onChange={(e) => handleFilterChange('source', e.target.value)}
            >
              <option value="">全部来源</option>
              {Object.entries(typeMap.customerSource).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <span className="text-sm text-gray-500">类型:</span>
            <select
              className="px-3 py-1.5 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
            >
              <option value="">全部类型</option>
              {Object.entries(typeMap.customerType).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <span className="text-sm text-gray-500">状态:</span>
            <select
              className="px-3 py-1.5 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">全部状态</option>
              {Object.entries(typeMap.customerStatus).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <Button onClick={handleSearch}>筛选</Button>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <span className="text-base font-medium">客户列表 (共{total}条)</span>
          <div className="flex gap-3">
            <Button>
              <i className="fas fa-download"></i> 导出
            </Button>
            <Link to="/customers/new">
              <Button type="primary">
                <i className="fas fa-plus"></i> 新增客户
              </Button>
            </Link>
          </div>
        </div>
        <Table
          columns={columns}
          data={customers}
          loading={loading}
          onRowClick={(customer) => {
            window.location.href = `/customers/${customer.id}`
          }}
        />
        <Pagination
          current={page}
          total={total}
          pageSize={pageSize}
          onChange={setPage}
        />
      </Card>

      {/* Follow Modal */}
      <Modal
        open={showFollowModal}
        onClose={() => setShowFollowModal(false)}
        title="新增跟进记录"
        footer={
          <>
            <Button onClick={() => setShowFollowModal(false)}>取消</Button>
            <Button type="primary">保存</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm mb-2">跟进方式</label>
            <select className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none">
              {Object.entries(typeMap.followMethod).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm mb-2">跟进内容</label>
            <textarea
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none resize-none"
              rows={4}
              placeholder="请输入跟进内容"
            ></textarea>
          </div>
          <div>
            <label className="block text-sm mb-2">下次跟进时间</label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="确认删除"
        width="400px"
        footer={
          <>
            <Button onClick={() => setShowDeleteModal(false)}>取消</Button>
            <Button type="danger">删除</Button>
          </>
        }
      >
        <p className="text-gray-500">
          确定要删除客户"{selectedCustomer?.name}"吗？删除后数据将无法恢复。
        </p>
      </Modal>
    </Layout>
  )
}
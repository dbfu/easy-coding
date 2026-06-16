import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Layout, Card, Tag, Button, Modal } from '../../shared/components'
import { dashboardApi, opportunityApi, type DashboardOverview, type FollowReminder, type KanbanColumn } from '../../shared/services/api'

export default function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [kanbanColumns, setKanbanColumns] = useState<KanbanColumn[]>([])
  const [loading, setLoading] = useState(true)
  const [showOpportunityModal, setShowOpportunityModal] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [overviewRes, kanbanRes] = await Promise.all([
        dashboardApi.overview(),
        opportunityApi.kanban('mine'),
      ])
      if (overviewRes.code === 0) {
        setOverview(overviewRes.data)
      }
      if (kanbanRes.code === 0) {
        setKanbanColumns(kanbanRes.data.columns)
      }
    } catch (error) {
      console.error('加载工作台数据失败:', error)
    }
    setLoading(false)
  }

  const formatAmount = (amount: number) => {
    if (amount >= 1000000) {
      return `¥${(amount / 1000000).toFixed(2)}M`
    }
    return `¥${(amount / 1000).toFixed(0)}K`
  }

  type StatColor = 'blue' | 'green' | 'orange' | 'purple'

  const stats: Array<{ icon: string; color: StatColor; value: string | number; label: string; trend: string; trendUp: boolean }> = [
    {
      icon: 'fa-user-friends',
      color: 'blue',
      value: overview?.myCustomers || 0,
      label: '我的客户',
      trend: '+12% 较上月',
      trendUp: true,
    },
    {
      icon: 'fa-handshake',
      color: 'green',
      value: overview?.myOpportunities || 0,
      label: '跟进商机',
      trend: '+5 较昨日',
      trendUp: true,
    },
    {
      icon: 'fa-clock',
      color: 'orange',
      value: overview?.pendingFollow || 0,
      label: '待跟进客户',
      trend: '-3 较昨日',
      trendUp: false,
    },
    {
      icon: 'fa-dollar-sign',
      color: 'purple',
      value: formatAmount(overview?.monthRevenue || 0),
      label: '本月业绩',
      trend: '+28% 较上月',
      trendUp: true,
    },
  ]

  const iconColors: Record<StatColor, string> = {
    blue: 'bg-blue-100 text-blue-500',
    green: 'bg-green-100 text-green-500',
    orange: 'bg-orange-100 text-orange-500',
    purple: 'bg-purple-100 text-purple-500',
  }

  return (
    <Layout title="工作台">
      {loading ? (
        <div className="text-center py-10">
          <i className="fas fa-spinner fa-spin text-2xl text-blue-500"></i>
        </div>
      ) : (
        <>
          {/* Stats Row */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            {stats.map((stat, index) => (
              <div key={index} className="bg-white rounded shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${iconColors[stat.color]}`}>
                    <i className={`fas ${stat.icon}`}></i>
                  </div>
                </div>
                <div className="text-2xl font-semibold">{stat.value}</div>
                <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
                <div className={`text-xs mt-2 ${stat.trendUp ? 'text-green-500' : 'text-red-500'}`}>
                  <i className={`fas fa-arrow-${stat.trendUp ? 'up' : 'down'} mr-1`}></i>
                  {stat.trend}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Actions */}
          <Card className="mb-6">
            <div className="flex gap-3 py-2">
              <Link
                to="/customers/new"
                className="flex-1 flex flex-col items-center py-4 border border-gray-200 rounded hover:border-blue-500 hover:text-blue-500"
              >
                <i className="fas fa-user-plus text-xl mb-2"></i>
                <span className="text-sm">新增客户</span>
              </Link>
              <button
                onClick={() => setShowOpportunityModal(true)}
                className="flex-1 flex flex-col items-center py-4 border border-gray-200 rounded hover:border-blue-500 hover:text-blue-500"
              >
                <i className="fas fa-plus-circle text-xl mb-2"></i>
                <span className="text-sm">新增商机</span>
              </button>
              <Link
                to="/pool"
                className="flex-1 flex flex-col items-center py-4 border border-gray-200 rounded hover:border-blue-500 hover:text-blue-500"
              >
                <i className="fas fa-fish text-xl mb-2"></i>
                <span className="text-sm">公海认领</span>
              </Link>
              <Link
                to="/customers"
                className="flex-1 flex flex-col items-center py-4 border border-gray-200 rounded hover:border-blue-500 hover:text-blue-500"
              >
                <i className="fas fa-search text-xl mb-2"></i>
                <span className="text-sm">客户查询</span>
              </Link>
            </div>
          </Card>

          {/* Two Column Layout */}
          <div className="grid grid-cols-[1fr_300px] gap-6">
            {/* Pending Follow Customers */}
            <Card
              title="待跟进客户"
              action={
                <Link to="/customers" className="text-sm text-blue-500 hover:underline">
                  查看全部
                </Link>
              }
            >
              <div className="divide-y divide-gray-100">
                {(overview?.reminders || []).slice(0, 5).map((reminder: FollowReminder, index: number) => (
                  <Link
                    key={index}
                    to={`/customers/${reminder.customerId}`}
                    className="flex items-center py-3 hover:bg-blue-50/30"
                  >
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mr-3">
                      <i className="fas fa-building text-gray-400"></i>
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">{reminder.customerName}</div>
                      <div className="text-xs text-gray-500">
                        {reminder.isUrgent ? '今日需跟进' : `${reminder.daysOverdue || 0}天后跟进`}
                      </div>
                    </div>
                    <Tag type={reminder.isUrgent ? 'red' : 'blue'}>
                      {reminder.isUrgent ? '紧急' : '正常'}
                    </Tag>
                  </Link>
                ))}
                {(overview?.reminders || []).length === 0 && (
                  <div className="text-center py-6 text-gray-400">暂无待跟进客户</div>
                )}
              </div>
            </Card>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Pending Approvals */}
              <Card
                title="待审批事项"
                action={
                  <Link to="/approvals" className="text-sm text-blue-500 hover:underline">
                    查看全部
                  </Link>
                }
              >
                <div className="divide-y divide-gray-100">
                  {[1, 2, 3].slice(0, overview?.pendingApprovals || 0).map((_, index) => (
                    <Link
                      key={index}
                      to="/approvals"
                      className="flex items-center py-3 hover:bg-blue-50/30"
                    >
                      <div className={`w-1.5 h-1.5 rounded-full mr-3 ${
                        index === 0 ? 'bg-red-500' : index === 1 ? 'bg-orange-500' : 'bg-green-500'
                      }`}></div>
                      <div className="flex-1">
                        <div className="text-sm">审批申请 #{index + 1}</div>
                        <div className="text-xs text-gray-500">待处理</div>
                      </div>
                      <div className="text-xs text-gray-400">刚刚</div>
                    </Link>
                  ))}
                  {(overview?.pendingApprovals || 0) === 0 && (
                    <div className="text-center py-4 text-gray-400 text-sm">暂无待审批</div>
                  )}
                </div>
              </Card>

              {/* Monthly Ranking */}
              <Card title="本月业绩排名">
                <div className="space-y-3">
                  {kanbanColumns
                    .filter(col => col.stage === 'WIN')
                    .flatMap(col => col.opportunities)
                    .slice(0, 5)
                    .map((opp, index) => (
                      <div key={opp.id || index} className="flex items-center">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs mr-3 ${
                          index < 3
                            ? index === 0 ? 'bg-orange-500 text-white' : 'bg-gray-300 text-white'
                            : 'bg-gray-100 text-gray-500'
                        }`}>
                          {index + 1}
                        </div>
                        <div className="flex-1 text-sm">{opp.ownerName || '未知'}</div>
                        <div className="text-sm font-medium text-blue-500">
                          {formatAmount(opp.amount || 0)}
                        </div>
                      </div>
                    ))}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}

      {/* New Opportunity Modal */}
      <Modal
        open={showOpportunityModal}
        onClose={() => setShowOpportunityModal(false)}
        title="新增商机"
        footer={
          <>
            <Button onClick={() => setShowOpportunityModal(false)}>取消</Button>
            <Button type="primary">创建商机</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm mb-2">商机名称 *</label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              placeholder="输入商机名称"
            />
          </div>
          <div>
            <label className="block text-sm mb-2">关联客户 *</label>
            <select className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none">
              <option value="">请选择客户</option>
              <option>北京科技有限公司</option>
              <option>上海贸易集团</option>
            </select>
          </div>
          <div>
            <label className="block text-sm mb-2">预计金额</label>
            <input
              type="number"
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              placeholder="¥"
            />
          </div>
          <div>
            <label className="block text-sm mb-2">初始阶段</label>
            <select className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none">
              <option>初步接触</option>
              <option>需求确认</option>
              <option>方案报价</option>
            </select>
          </div>
          <div>
            <label className="block text-sm mb-2">预计成交日期</label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
      </Modal>
    </Layout>
  )
}
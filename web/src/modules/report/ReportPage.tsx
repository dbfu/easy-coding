import { useEffect, useState } from 'react'
import { Layout, Card, Button } from '../../shared/components'
import { reportApi, typeMap, type FunnelReport, type RankingItem } from '../../shared/services/api'

type StatColor = 'green' | 'blue' | 'orange' | 'purple'
type StageKey = 'INITIAL_CONTACT' | 'NEED_CONFIRM' | 'PROPOSAL_QUOTE' | 'NEGOTIATION' | 'WIN' | 'LOSS'

export default function ReportPage() {
  const [funnel, setFunnel] = useState<FunnelReport | null>(null)
  const [ranking, setRanking] = useState<RankingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<'month' | 'quarter' | 'year'>('month')
  const [scope, setScope] = useState<'mine' | 'team' | 'all'>('mine')

  useEffect(() => {
    loadReports()
  }, [period, scope])

  const loadReports = async () => {
    setLoading(true)
    try {
      const [funnelRes, rankingRes] = await Promise.all([
        reportApi.funnel(scope),
        reportApi.ranking({ period, sortBy: 'revenue' }),
      ])
      if (funnelRes.code === 0) {
        setFunnel(funnelRes.data)
      }
      if (rankingRes.code === 0) {
        setRanking(rankingRes.data)
      }
    } catch (error) {
      console.error('加载报表失败:', error)
    }
    setLoading(false)
  }

  const formatAmount = (amount: number) => {
    if (amount >= 1000000) {
      return `¥${(amount / 1000000).toFixed(2)}M`
    }
    return `¥${(amount / 1000).toFixed(0)}K`
  }

  const funnelWidths: Record<StageKey, string> = {
    INITIAL_CONTACT: '100%',
    NEED_CONFIRM: '85%',
    PROPOSAL_QUOTE: '65%',
    NEGOTIATION: '45%',
    WIN: '25%',
    LOSS: '15%',
  }

  const funnelBarColors: Record<StageKey, string> = {
    INITIAL_CONTACT: 'bg-blue-200',
    NEED_CONFIRM: 'bg-blue-300',
    PROPOSAL_QUOTE: 'bg-blue-400',
    NEGOTIATION: 'bg-blue-500',
    WIN: 'bg-green-500',
    LOSS: 'bg-red-500',
  }

  const stats: Array<{ icon: string; color: StatColor; value: string; label: string; trend: string; trendUp: boolean }> = [
    {
      icon: 'fa-dollar-sign',
      color: 'green',
      value: '¥1.89M',
      label: '总成交金额',
      trend: '+28% 较上月',
      trendUp: true,
    },
    {
      icon: 'fa-handshake',
      color: 'blue',
      value: '23',
      label: '成交商机数',
      trend: '+5 较上月',
      trendUp: true,
    },
    {
      icon: 'fa-chart-line',
      color: 'orange',
      value: '¥82.6K',
      label: '平均成交金额',
      trend: '+12% 较上月',
      trendUp: true,
    },
    {
      icon: 'fa-percentage',
      color: 'purple',
      value: '31.7%',
      label: '商机转化率',
      trend: '-3.2% 较上月',
      trendUp: false,
    },
  ]

  const iconColors: Record<StatColor, string> = {
    green: 'bg-green-100 text-green-500',
    blue: 'bg-blue-100 text-blue-500',
    orange: 'bg-orange-100 text-orange-500',
    purple: 'bg-purple-100 text-purple-500',
  }

  const getRankBadge = (index: number) => {
    if (index === 0) return 'bg-gradient-to-r from-yellow-500 to-yellow-400 text-white'
    if (index === 1) return 'bg-gradient-to-r from-gray-300 to-gray-200 text-white'
    if (index === 2) return 'bg-gradient-to-r from-orange-400 to-orange-300 text-white'
    return 'bg-gray-100 text-gray-500'
  }

  return (
    <Layout title="销售报表">
      {/* Header Actions */}
      <div className="flex items-center gap-3 mb-4">
        <select
          className="px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
          value={period}
          onChange={(e) => setPeriod(e.target.value as 'month' | 'quarter' | 'year')}
        >
          <option value="month">本月</option>
          <option value="quarter">本季度</option>
          <option value="year">本年度</option>
        </select>
        <Button>
          <i className="fas fa-download"></i> 导出报表
        </Button>
      </div>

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

          {/* Two Column - Funnel & Trend */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            {/* Funnel */}
            <Card
              title="销售漏斗分析"
              action={
                <div className="flex gap-2">
                  {['mine', 'team', 'all'].map((s) => (
                    <button
                      key={s}
                      className={`px-3 py-1 text-xs border rounded ${
                        scope === s
                          ? 'bg-blue-500 border-blue-500 text-white'
                          : 'border-gray-200 hover:border-blue-500'
                      }`}
                      onClick={() => setScope(s as 'mine' | 'team' | 'all')}
                    >
                      {s === 'mine' ? '我的' : s === 'team' ? '团队' : '全部'}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="space-y-2">
                {funnel?.stages.map((stage) => (
                  <div key={stage.stage} className="flex items-center gap-2">
                    <div className="flex-1">
                      <div
                        className={`h-10 rounded flex items-center justify-between px-4 text-white ${funnelBarColors[stage.stage]}`}
                        style={{ width: funnelWidths[stage.stage] }}
                      >
                        <span className="text-sm font-medium">
                          {typeMap.opportunityStage[stage.stage]}
                        </span>
                        <span className="text-xs">{stage.count}个商机</span>
                      </div>
                    </div>
                    <span className="text-sm font-medium w-12 text-right">{stage.count}</span>
                    <span className="text-xs text-gray-500 w-16 text-right">{formatAmount(stage.amount)}</span>
                    <span className="text-xs text-gray-500 w-12 text-right">{stage.rate}%</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 px-4 py-3 bg-blue-50 rounded flex items-center justify-between">
                <span className="text-sm text-gray-600">从初步接触到成交的转化率</span>
                <span className="text-lg font-semibold text-blue-500">{funnel?.conversionRate || 0}%</span>
              </div>
            </Card>

            {/* Trend Chart */}
            <Card
              title="业绩趋势"
              action={
                <div className="flex gap-2">
                  {['按周', '按月', '按季'].map((label, index) => (
                    <button
                      key={label}
                      className={`px-3 py-1 text-xs border rounded ${
                        index === 1
                          ? 'bg-blue-500 border-blue-500 text-white'
                          : 'border-gray-200 hover:border-blue-500'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="h-[240px] flex">
                <div className="w-12 flex flex-col justify-between py-2 text-xs text-gray-500">
                  <span>¥200K</span>
                  <span>¥150K</span>
                  <span>¥100K</span>
                  <span>¥50K</span>
                  <span>¥0</span>
                </div>
                <div className="flex-1 border-b border-gray-200 flex items-end justify-around px-4">
                  {['10月', '11月', '12月', '1月', '2月'].map((month, index) => (
                    <div key={month} className="flex flex-col items-center">
                      <div
                        className={`w-10 rounded-t ${index === 3 ? 'bg-blue-500' : 'bg-blue-200'}`}
                        style={{ height: `${[60, 120, 80, 150, 90][index]}px` }}
                      ></div>
                      <span className="text-xs text-gray-500 mt-2">{month}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Two Column - Ranking & Distribution */}
          <div className="grid grid-cols-2 gap-6">
            {/* Ranking */}
            <Card
              title="团队业绩排名"
              action={
                <select className="px-2 py-1 text-xs border border-gray-200 rounded focus:border-blue-500 focus:outline-none">
                  <option>按成交金额</option>
                  <option>按成交数量</option>
                  <option>按转化率</option>
                </select>
              }
            >
              <div className="space-y-3">
                {ranking.slice(0, 5).map((item, index) => (
                  <div key={item.userId || index} className="flex items-center py-2 border-b border-gray-100 last:border-0">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs mr-3 ${getRankBadge(index)}`}>
                      {index + 1}
                    </div>
                    <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-sm text-gray-500 mr-3">
                      {item.userName?.charAt(0) || '?'}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium">{item.userName || '未知'}</div>
                      <div className="text-xs text-gray-500">
                        {item.wonCount}个商机 · 转化率 {item.conversionRate}%
                      </div>
                    </div>
                    <div className="text-base font-semibold text-blue-500">{formatAmount(item.revenue)}</div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Customer Distribution */}
            <Card title="客户类型分布">
              <div className="flex items-center justify-center gap-6">
                <div className="relative w-[160px] h-[160px]">
                  <div
                    className="w-full h-full rounded-full"
                    style={{
                      background: `conic-gradient(
                        #1890ff 0deg 120deg,
                        #52c41a 120deg 180deg,
                        #faad14 180deg 240deg,
                        #f5f5f5 240deg 360deg
                      )`,
                    }}
                  ></div>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80px] h-[80px] rounded-full bg-white flex items-center justify-center text-lg font-semibold">
                    128
                  </div>
                </div>
                <div className="space-y-2">
                  {[
                    { color: 'bg-blue-500', label: '重点客户', value: 45 },
                    { color: 'bg-green-500', label: '已成交客户', value: 28 },
                    { color: 'bg-orange-500', label: '潜在客户', value: 35 },
                    { color: 'bg-gray-200', label: '普通客户', value: 20 },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded ${item.color}`}></div>
                      <span className="text-sm text-gray-500 flex-1">{item.label}</span>
                      <span className="text-sm font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 px-4 py-3 bg-gray-50 rounded space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">本月新增客户</span>
                  <span className="text-sm font-medium text-green-500">+12</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">本月流失客户</span>
                  <span className="text-sm font-medium text-red-500">-3</span>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}
    </Layout>
  )
}
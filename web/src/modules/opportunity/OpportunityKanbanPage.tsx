import { useEffect, useState } from 'react'
import { Layout, Button, Modal, Tag } from '../../shared/components'
import { opportunityApi, typeMap, type Opportunity, type KanbanColumn } from '../../shared/services/api'

type StageKey = 'INITIAL_CONTACT' | 'NEED_CONFIRM' | 'PROPOSAL_QUOTE' | 'NEGOTIATION' | 'WIN' | 'LOSS'

const stageColors: Record<StageKey, string> = {
  INITIAL_CONTACT: 'bg-blue-100',
  NEED_CONFIRM: 'bg-blue-200',
  PROPOSAL_QUOTE: 'bg-blue-300',
  NEGOTIATION: 'bg-blue-400',
  WIN: 'bg-green-100',
  LOSS: 'bg-red-100',
}

const indicatorColors: Record<StageKey, string> = {
  INITIAL_CONTACT: 'bg-blue-200',
  NEED_CONFIRM: 'bg-blue-300',
  PROPOSAL_QUOTE: 'bg-blue-400',
  NEGOTIATION: 'bg-blue-500',
  WIN: 'bg-green-500',
  LOSS: 'bg-red-500',
}

const cardBorderColors: Record<StageKey, string> = {
  INITIAL_CONTACT: 'border-gray-200',
  NEED_CONFIRM: 'border-gray-200',
  PROPOSAL_QUOTE: 'border-gray-200',
  NEGOTIATION: 'border-gray-200',
  WIN: 'border-green-500',
  LOSS: 'border-red-500',
}

export default function OpportunityKanbanPage() {
  const [columns, setColumns] = useState<KanbanColumn[]>([])
  const [loading, setLoading] = useState(true)
  const [scope, setScope] = useState<'mine' | 'team' | 'all'>('mine')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null)

  useEffect(() => {
    loadKanban()
  }, [scope])

  const loadKanban = async () => {
    setLoading(true)
    try {
      const res = await opportunityApi.kanban(scope)
      if (res.code === 0) {
        setColumns(res.data.columns)
      }
    } catch (error) {
      console.error('加载商机看板失败:', error)
    }
    setLoading(false)
  }

  const formatAmount = (amount: number) => {
    if (!amount) return '¥0'
    return `¥${(amount / 1000).toFixed(0)}K`
  }

  const handleCardClick = (opp: Opportunity) => {
    setSelectedOpportunity(opp)
    setShowDetailModal(true)
  }

  return (
    <Layout title="商机看板">
      {/* Header Actions */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex border border-gray-200 rounded">
          <button
            className={`px-4 py-2 text-sm ${scope === 'mine' ? 'bg-blue-500 text-white' : 'text-gray-600 hover:text-blue-500'}`}
            onClick={() => setScope('mine')}
          >
            <i className="fas fa-columns mr-1"></i> 我的商机
          </button>
          <button
            className={`px-4 py-2 text-sm border-l border-gray-200 ${scope === 'team' ? 'bg-blue-500 text-white' : 'text-gray-600 hover:text-blue-500'}`}
            onClick={() => setScope('team')}
          >
            <i className="fas fa-list mr-1"></i> 团队商机
          </button>
          <button
            className={`px-4 py-2 text-sm border-l border-gray-200 ${scope === 'all' ? 'bg-blue-500 text-white' : 'text-gray-600 hover:text-blue-500'}`}
            onClick={() => setScope('all')}
          >
            <i className="fas fa-globe mr-1"></i> 全部
          </button>
        </div>
        <Button type="primary" onClick={() => setShowCreateModal(true)}>
          <i className="fas fa-plus"></i> 新增商机
        </Button>
      </div>

      {/* Kanban Board */}
      {loading ? (
        <div className="text-center py-10">
          <i className="fas fa-spinner fa-spin text-2xl text-blue-500"></i>
        </div>
      ) : (
        <div className="flex gap-4 h-[calc(100vh-200px)] overflow-x-auto pb-4">
          {columns.map((column) => (
            <div
              key={column.stage}
              className={`min-w-[280px] max-w-[280px] rounded flex flex-col shadow-sm ${
                stageColors[column.stage]
              }`}
            >
              {/* Column Header */}
              <div className="px-4 py-4 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${indicatorColors[column.stage]}`}></span>
                  <span className="text-sm font-medium">
                    {typeMap.opportunityStage[column.stage]}
                  </span>
                  <span className="text-xs text-gray-500">{column.count}个</span>
                </div>
                <span className={`text-xs ${
                  column.stage === 'WIN' ? 'text-green-500' :
                  column.stage === 'LOSS' ? 'text-red-500' : 'text-blue-500'
                } font-medium`}>
                  {formatAmount(column.amount)}
                </span>
              </div>

              {/* Column Body */}
              <div className="flex-1 p-2 overflow-y-auto">
                {column.opportunities.map((opp) => (
                  <div
                    key={opp.id}
                    className={`bg-white border rounded p-3 mb-2 cursor-pointer hover:shadow-md transition-all ${cardBorderColors[column.stage]}`}
                    onClick={() => handleCardClick(opp)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{opp.name}</span>
                      <span className={`text-sm font-semibold ${
                        column.stage === 'WIN' ? 'text-green-500' :
                        column.stage === 'LOSS' ? 'text-red-500' : 'text-blue-500'
                      }`}>
                        {formatAmount(opp.amount || 0)}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mb-2 flex items-center gap-2">
                      <i className="fas fa-building"></i>
                      {opp.customerName || '未知客户'}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">
                        预计 {opp.expectedDate?.split('T')[0] || '未知'}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-xs text-gray-500">
                          {opp.ownerName?.charAt(0) || '?'}
                        </div>
                        <span className="text-xs">{opp.ownerName || '未知'}</span>
                      </div>
                    </div>
                    {column.stage !== 'WIN' && column.stage !== 'LOSS' && (
                      <div className="text-xs text-green-500 mt-2">赢率 {opp.winRate || 0}%</div>
                    )}
                  </div>
                ))}
                {/* Add Button */}
                <div
                  className="flex items-center justify-center gap-1 p-2 text-gray-400 cursor-pointer hover:text-blue-500 hover:bg-blue-50 rounded"
                  onClick={() => setShowCreateModal(true)}
                >
                  <i className="fas fa-plus"></i>
                  <span className="text-sm">添加商机</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="新增商机"
        width="560px"
        footer={
          <>
            <Button onClick={() => setShowCreateModal(false)}>取消</Button>
            <Button type="primary">创建商机</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm mb-2">商机名称 <span className="text-red-500">*</span></label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none"
              placeholder="输入商机名称"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-2">关联客户 <span className="text-red-500">*</span></label>
              <select className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none">
                <option value="">请选择客户</option>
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
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-2">初始阶段</label>
              <select className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none">
                {Object.entries(typeMap.opportunityStage)
                  .filter(([key]) => key !== 'WIN' && key !== 'LOSS')
                  .map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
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
          <div>
            <label className="block text-sm mb-2">备注</label>
            <textarea
              className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none resize-none"
              rows={2}
              placeholder="输入备注信息"
            ></textarea>
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="商机详情"
        width="640px"
        footer={
          <>
            <Button onClick={() => setShowDetailModal(false)}>关闭</Button>
            <Button type="primary">新增跟进</Button>
          </>
        }
      >
        {selectedOpportunity && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <span className="text-xl font-semibold">{selectedOpportunity.name}</span>
              <Tag type="blue">{typeMap.opportunityStage[selectedOpportunity.stage]}</Tag>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <div className="text-xs text-gray-500 mb-1">关联客户</div>
                <div className="text-sm">{selectedOpportunity.customerName || '未知'}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">预计金额</div>
                <div className="text-sm text-blue-500 font-semibold">
                  ¥{(selectedOpportunity.amount || 0).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">预计成交日期</div>
                <div className="text-sm">{selectedOpportunity.expectedDate?.split('T')[0] || '未知'}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">负责人</div>
                <div className="text-sm">{selectedOpportunity.ownerName || '未知'}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">赢率</div>
                <div className="text-sm text-green-500">{selectedOpportunity.winRate || 0}%</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">创建时间</div>
                <div className="text-sm">{selectedOpportunity.createdAt?.split('T')[0] || '未知'}</div>
              </div>
            </div>

            {/* Stage Buttons */}
            <div className="mb-5">
              <span className="text-sm font-medium mb-3 block">推进阶段：</span>
              <div className="flex gap-2">
                {Object.entries(typeMap.opportunityStage).map(([key, label]) => (
                  <button
                    key={key}
                    className={`px-3 py-1 text-xs border rounded ${
                      selectedOpportunity.stage === key
                        ? 'bg-blue-500 border-blue-500 text-white'
                        : key === 'WIN'
                        ? 'border-green-500 text-green-500 hover:bg-green-500 hover:text-white'
                        : key === 'LOSS'
                        ? 'border-red-500 text-red-500 hover:bg-red-500 hover:text-white'
                        : 'border-gray-200 hover:border-blue-500 hover:text-blue-500'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Follow Timeline */}
            <div>
              <div className="text-sm font-medium mb-3">跟进记录</div>
              <div className="space-y-2">
                <div className="flex gap-3 py-2 border-b border-gray-100">
                  <div className="text-xs text-gray-500 w-20">2024-01-15</div>
                  <div className="text-sm">上门拜访客户，沟通合作细节</div>
                </div>
                <div className="flex gap-3 py-2 border-b border-gray-100">
                  <div className="text-xs text-gray-500 w-20">2024-01-10</div>
                  <div className="text-sm">电话确认需求</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  )
}
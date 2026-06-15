import { useEffect, useState } from 'react'
import { Layout, Card, Tag, Button, Modal } from '../../shared/components'
import { approvalApi, typeMap, type Approval } from '../../shared/services/api'

const approvalIcons: Record<string, { icon: string; color: string }> = {
  CLAIM: { icon: 'fa-hand-pointer', color: 'bg-blue-100 text-blue-500' },
  RELEASE: { icon: 'fa-fish', color: 'bg-orange-100 text-orange-500' },
  TRANSFER: { icon: 'fa-exchange-alt', color: 'bg-purple-100 text-purple-500' },
}

const statusColors: Record<string, 'orange' | 'green' | 'red'> = {
  PENDING: 'orange',
  APPROVED: 'green',
  REJECTED: 'red',
}

export default function ApprovalCenterPage() {
  const [activeTab, setActiveTab] = useState<'pending' | 'my' | 'history'>('pending')
  const [pendingApprovals, setPendingApprovals] = useState<Approval[]>([])
  const [myApprovals, setMyApprovals] = useState<Approval[]>([])
  const [historyApprovals, setHistoryApprovals] = useState<Approval[]>([])
  const [loading, setLoading] = useState(true)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  useEffect(() => {
    loadApprovals()
  }, [])

  const loadApprovals = async () => {
    setLoading(true)
    try {
      const [pendingRes, myRes, historyRes] = await Promise.all([
        approvalApi.list({ status: 'pending' }),
        approvalApi.my('all'),
        approvalApi.list({ status: 'all' }),
      ])
      if (pendingRes.code === 0) {
        setPendingApprovals(pendingRes.data.list)
      }
      if (myRes.code === 0) {
        setMyApprovals(myRes.data)
      }
      if (historyRes.code === 0) {
        setHistoryApprovals(historyRes.data.list)
      }
    } catch (error) {
      console.error('加载审批列表失败:', error)
    }
    setLoading(false)
  }

  const handleApprove = async () => {
    if (!selectedApproval) return
    try {
      await approvalApi.approve(selectedApproval.id)
      setShowApproveModal(false)
      loadApprovals()
    } catch (error) {
      console.error('审批失败:', error)
    }
  }

  const handleReject = async () => {
    if (!selectedApproval || !rejectReason) return
    try {
      await approvalApi.reject(selectedApproval.id, rejectReason)
      setShowRejectModal(false)
      loadApprovals()
    } catch (error) {
      console.error('拒绝失败:', error)
    }
  }

  const renderApprovalCard = (approval: Approval, showActions = false) => {
    const iconInfo = approvalIcons[approval.type] || approvalIcons.CLAIM

    return (
      <div
        key={approval.id}
        className="border border-gray-200 rounded p-4 mb-3 hover:border-blue-500 transition-all"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${iconInfo.color}`}>
              <i className={`fas ${iconInfo.icon}`}></i>
            </div>
            <span className="text-sm font-medium">
              {typeMap.approvalType[approval.type]}申请
            </span>
          </div>
          <Tag type={statusColors[approval.status]}>
            {typeMap.approvalStatus[approval.status]}
          </Tag>
        </div>

        <div className="flex gap-6 items-center mb-3">
          <div className="flex items-center gap-3 flex-1">
            <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center">
              <i className="fas fa-building text-gray-400"></i>
            </div>
            <div>
              <div className="font-medium">{approval.customerName || '未知客户'}</div>
              <div className="text-xs text-gray-500">客户信息</div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">申请人:</span>
              <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-xs text-gray-500">
                {approval.applicantName?.charAt(0) || '?'}
              </div>
              <span className="text-xs">{approval.applicantName || '未知'}</span>
            </div>
            {approval.type !== 'RELEASE' && (
              <>
                <i className="fas fa-arrow-right text-gray-400"></i>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">
                    {approval.type === 'CLAIM' ? '认领后归属:' : '转给:'}
                  </span>
                  <span className="text-xs">{approval.applicantName || '?'}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span>
              <i className="fas fa-clock mr-1"></i>
              {approval.createdAt?.split('T')[0] || '刚刚'}
            </span>
            {approval.reason && (
              <span>
                <i className="fas fa-comment mr-1"></i>
                原因: {approval.reason}
              </span>
            )}
          </div>
          {showActions && (
            <div className="flex gap-2">
              <Button size="small" onClick={() => {
                setSelectedApproval(approval)
                setShowDetailModal(true)
              }}>
                <i className="fas fa-eye"></i> 详情
              </Button>
              <Button type="danger" size="small" onClick={() => {
                setSelectedApproval(approval)
                setShowRejectModal(true)
              }}>
                <i className="fas fa-times"></i> 拒绝
              </Button>
              <Button type="success" size="small" onClick={() => {
                setSelectedApproval(approval)
                setShowApproveModal(true)
              }}>
                <i className="fas fa-check"></i> 同意
              </Button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <Layout title="审批中心">
      {/* Tabs */}
      <Card className="mb-4">
        <div className="flex border-b border-gray-200">
          <button
            className={`px-6 py-4 text-sm flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'pending'
                ? 'text-blue-500 border-blue-500 font-medium'
                : 'text-gray-500 border-transparent hover:text-blue-500'
            }`}
            onClick={() => setActiveTab('pending')}
          >
            待我审批
            {pendingApprovals.length > 0 && (
              <span className="bg-red-500 text-white px-1.5 py-0.5 rounded-full text-xs">
                {pendingApprovals.length}
              </span>
            )}
          </button>
          <button
            className={`px-6 py-4 text-sm flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'my'
                ? 'text-blue-500 border-blue-500 font-medium'
                : 'text-gray-500 border-transparent hover:text-blue-500'
            }`}
            onClick={() => setActiveTab('my')}
          >
            我发起的
          </button>
          <button
            className={`px-6 py-4 text-sm flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'history'
                ? 'text-blue-500 border-blue-500 font-medium'
                : 'text-gray-500 border-transparent hover:text-blue-500'
            }`}
            onClick={() => setActiveTab('history')}
          >
            审批记录
          </button>
        </div>

        {/* Approval List */}
        <div className="p-4">
          {loading ? (
            <div className="text-center py-10">
              <i className="fas fa-spinner fa-spin text-2xl text-blue-500"></i>
            </div>
          ) : (
            <>
              {activeTab === 'pending' && (
                <>
                  {pendingApprovals.length > 0 ? (
                    pendingApprovals.map((approval) => renderApprovalCard(approval, true))
                  ) : (
                    <div className="text-center py-10 text-gray-400">
                      <i className="fas fa-inbox text-4xl mb-4"></i>
                      <div>暂无待审批事项</div>
                    </div>
                  )}
                </>
              )}
              {activeTab === 'my' && (
                <>
                  {myApprovals.length > 0 ? (
                    myApprovals.map((approval) => renderApprovalCard(approval))
                  ) : (
                    <div className="text-center py-10 text-gray-400">
                      <i className="fas fa-inbox text-4xl mb-4"></i>
                      <div>暂无发起的审批</div>
                    </div>
                  )}
                </>
              )}
              {activeTab === 'history' && (
                <>
                  {historyApprovals.length > 0 ? (
                    historyApprovals.map((approval) => renderApprovalCard(approval))
                  ) : (
                    <div className="text-center py-10 text-gray-400">
                      <i className="fas fa-inbox text-4xl mb-4"></i>
                      <div>暂无审批记录</div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </Card>

      {/* Detail Modal */}
      <Modal
        open={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="审批详情"
        footer={
          <>
            <Button onClick={() => setShowDetailModal(false)}>关闭</Button>
            <Button type="danger" onClick={() => {
              setShowDetailModal(false)
              setShowRejectModal(true)
            }}>拒绝</Button>
            <Button type="success" onClick={() => {
              setShowDetailModal(false)
              setShowApproveModal(true)
            }}>同意</Button>
          </>
        }
      >
        {selectedApproval && (
          <div>
            <div className="bg-gray-50 rounded p-4 mb-4 space-y-2">
              <div className="flex">
                <div className="w-20 text-xs text-gray-500">申请类型</div>
                <div className="text-sm">{typeMap.approvalType[selectedApproval.type]}申请</div>
              </div>
              <div className="flex">
                <div className="w-20 text-xs text-gray-500">客户名称</div>
                <div className="text-sm">{selectedApproval.customerName || '未知'}</div>
              </div>
              <div className="flex">
                <div className="w-20 text-xs text-gray-500">申请人</div>
                <div className="text-sm">{selectedApproval.applicantName || '未知'}</div>
              </div>
              <div className="flex">
                <div className="w-20 text-xs text-gray-500">申请时间</div>
                <div className="text-sm">{selectedApproval.createdAt || '未知'}</div>
              </div>
            </div>
            <div>
              <label className="block text-sm mb-2">申请原因</label>
              <div className="bg-gray-50 rounded p-3 text-sm">
                {selectedApproval.reason || '无'}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Approve Modal */}
      <Modal
        open={showApproveModal}
        onClose={() => setShowApproveModal(false)}
        title="审批通过"
        width="400px"
        footer={
          <>
            <Button onClick={() => setShowApproveModal(false)}>取消</Button>
            <Button type="success" onClick={handleApprove}>确认通过</Button>
          </>
        }
      >
        <div className="text-center py-5">
          <i className="fas fa-check-circle text-5xl text-green-500 mb-4"></i>
          <p className="text-base mb-2">确认通过此审批？</p>
          <p className="text-sm text-gray-500">审批通过后，客户归属将自动变更</p>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        open={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="审批拒绝"
        width="400px"
        footer={
          <>
            <Button onClick={() => setShowRejectModal(false)}>取消</Button>
            <Button type="danger" onClick={handleReject}>确认拒绝</Button>
          </>
        }
      >
        <div className="text-center py-5">
          <i className="fas fa-times-circle text-5xl text-red-500 mb-4"></i>
          <p className="text-base mb-2">确认拒绝此审批？</p>
          <p className="text-sm text-gray-500">拒绝后申请人将收到通知</p>
        </div>
        <div className="mt-4">
          <label className="block text-sm mb-2">拒绝原因 <span className="text-red-500">*</span></label>
          <textarea
            className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-blue-500 focus:outline-none resize-none"
            rows={3}
            placeholder="请输入拒绝原因"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          ></textarea>
        </div>
      </Modal>
    </Layout>
  )
}
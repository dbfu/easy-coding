// API 响应格式
export interface ApiResponse<T = unknown> {
  code: number
  data: T
  message: string
}

// 分页响应格式
export interface PaginatedData<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

// API 错误码
export const ErrorCode = {
  SUCCESS: 0,
  PARAM_ERROR: 1001,
  AUTH_FAILED: 1002,
  PERMISSION_DENIED: 1003,
  TOKEN_EXPIRED: 1004,
} as const

// Token 管理
const TOKEN_KEY = 'crm_token'
const USER_KEY = 'crm_user'

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  removeToken: () => localStorage.removeItem(TOKEN_KEY),
  getUser: () => {
    const userStr = localStorage.getItem(USER_KEY)
    return userStr ? JSON.parse(userStr) : null
  },
  setUser: (user: unknown) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  removeUser: () => localStorage.removeItem(USER_KEY),
  clear: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  },
}

// 基础 API 请求函数
const BASE_URL = '/api'

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<ApiResponse<T>> {
  const token = authStorage.getToken()

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options?.headers,
  }

  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      headers,
      ...options,
    })

    if (response.status === 401) {
      // Token 过期或无效，清除登录状态
      authStorage.clear()
      window.location.href = '/login'
      throw new Error('登录已过期，请重新登录')
    }

    const result = await response.json()

    // 业务错误处理
    if (result.code === ErrorCode.TOKEN_EXPIRED || result.code === ErrorCode.AUTH_FAILED) {
      authStorage.clear()
      window.location.href = '/login'
      throw new Error(result.message || '登录已过期，请重新登录')
    }

    return result
  } catch (error) {
    console.error('API请求错误:', error)
    throw error
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, data?: unknown) =>
    request<T>(path, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),
  put: <T>(path: string, data?: unknown) =>
    request<T>(path, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    }),
  delete: <T>(path: string) =>
    request<T>(path, {
      method: 'DELETE',
    }),
}

// 用户相关接口
export interface User {
  id: number
  name: string
  email: string
  phone?: string
  role: 'SALESMAN' | 'SALES_MANAGER' | 'SALES_DIRECTOR'
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  user: User
  token: string
}

export const authApi = {
  login: (data: LoginRequest) => api.post<LoginResponse>('/auth/login', data),
  me: () => api.get<User>('/auth/me'),
  register: (data: { email: string; password: string; name: string; phone?: string; role?: string }) =>
    api.post<User>('/auth/register', data),
  getUsers: (params?: { role?: string; isActive?: boolean }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString()
    return api.get<User[]>(`/auth/users${query ? `?${query}` : ''}`)
  },
}

// 客户相关接口
export interface Customer {
  id: number
  name: string
  type: 'KEY' | 'POTENTIAL' | 'NORMAL'
  source: 'PHONE_INQUIRY' | 'EXHIBITION' | 'CUSTOMER_REFERRAL' | 'ONLINE_MARKETING' | 'OTHER'
  industry?: string
  companySize?: string
  address?: string
  notes?: string
  status: 'ACTIVE' | 'PENDING' | 'PAUSED' | 'COMPLETED' | 'IN_POOL' | 'DELETED'
  lastFollowAt?: string
  createdAt?: string
  ownerId?: number
  ownerName?: string
  contacts?: Contact[]
}

export interface Contact {
  id: number
  name: string
  position?: string
  department?: string
  phone?: string
  email?: string
  isMain: boolean
}

export const customerApi = {
  list: (params?: { page?: number; pageSize?: number; search?: string; type?: string; status?: string; ownerId?: number }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString()
    return api.get<PaginatedData<Customer>>(`/customers${query ? `?${query}` : ''}`)
  },
  get: (id: number) => api.get<Customer>(`/customers/${id}`),
  create: (data: Partial<Customer> & { contacts?: Partial<Contact>[] }) => api.post<Customer>('/customers', data),
  update: (id: number, data: Partial<Customer>) => api.put<Customer>(`/customers/${id}`, data),
  delete: (id: number) => api.delete(`/customers/${id}`),
  addContact: (customerId: number, data: Partial<Contact>) =>
    api.post<Contact>(`/customers/${customerId}/contacts`, data),
  updateContact: (customerId: number, contactId: number, data: Partial<Contact>) =>
    api.put<Contact>(`/customers/${customerId}/contacts/${contactId}`, data),
  deleteContact: (customerId: number, contactId: number) =>
    api.delete(`/customers/${customerId}/contacts/${contactId}`),
  setMainContact: (customerId: number, contactId: number) =>
    api.put(`/customers/${customerId}/contacts/${contactId}/main`),
  release: (id: number, reason: string) => api.post(`/customers/${id}/release`, { reason }),
}

// 商机相关接口
export interface Opportunity {
  id: number
  name: string
  customerId: number
  customerName?: string
  amount?: number
  stage: 'INITIAL_CONTACT' | 'NEED_CONFIRM' | 'PROPOSAL_QUOTE' | 'NEGOTIATION' | 'WIN' | 'LOSS'
  winRate?: number
  expectedDate?: string
  notes?: string
  ownerId?: number
  ownerName?: string
  createdAt?: string
}

export interface KanbanColumn {
  stage: 'INITIAL_CONTACT' | 'NEED_CONFIRM' | 'PROPOSAL_QUOTE' | 'NEGOTIATION' | 'WIN' | 'LOSS'
  name: string
  count: number
  amount: number
  opportunities: Opportunity[]
}

export const opportunityApi = {
  list: (params?: { page?: number; pageSize?: number; search?: string; stage?: string; customerId?: number; ownerId?: number }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString()
    return api.get<PaginatedData<Opportunity>>(`/opportunities${query ? `?${query}` : ''}`)
  },
  kanban: (scope?: 'mine' | 'team' | 'all') => {
    const query = scope ? `?scope=${scope}` : ''
    return api.get<{ columns: KanbanColumn[] }>(`/opportunities/kanban${query}`)
  },
  get: (id: number) => api.get<Opportunity>(`/opportunities/${id}`),
  create: (data: Partial<Opportunity>) => api.post<Opportunity>('/opportunities', data),
  update: (id: number, data: Partial<Opportunity>) => api.put<Opportunity>(`/opportunities/${id}`, data),
  delete: (id: number) => api.delete(`/opportunities/${id}`),
  updateStage: (id: number, stage: string, reason?: string) =>
    api.put(`/opportunities/${id}/stage`, { stage, reason }),
}

// 审批相关接口
export interface Approval {
  id: number
  customerId: number
  customerName?: string
  type: 'CLAIM' | 'RELEASE' | 'TRANSFER'
  applicantId: number
  applicantName?: string
  approverId?: number
  approverName?: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  reason?: string
  rejectReason?: string
  approvalComment?: string
  createdAt?: string
  updatedAt?: string
}

export const approvalApi = {
  list: (params?: { status?: string; type?: string; page?: number; pageSize?: number }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString()
    return api.get<PaginatedData<Approval>>(`/approvals${query ? `?${query}` : ''}`)
  },
  my: (status?: string) => {
    const query = status ? `?status=${status}` : ''
    return api.get<Approval[]>(`/approvals/my${query}`)
  },
  get: (id: number) => api.get<Approval>(`/approvals/${id}`),
  approve: (id: number, comment?: string) => api.post(`/approvals/${id}/approve`, { comment }),
  reject: (id: number, reason: string) => api.post(`/approvals/${id}/reject`, { reason }),
}

// 公海池相关接口
export interface PoolCustomer extends Customer {
  daysInPool?: number
  originalOwnerId?: number
  originalOwnerName?: string
  enteredAt?: string
  enterReason?: string
}

export const poolApi = {
  list: (params?: { page?: number; pageSize?: number; search?: string; industry?: string; sortBy?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString()
    return api.get<PaginatedData<PoolCustomer>>(`/pool/customers${query ? `?${query}` : ''}`)
  },
  claim: (customerId: number, reason?: string) => api.post(`/pool/customers/${customerId}/claim`, { reason }),
}

// 跟进记录相关接口
export interface FollowRecord {
  id: number
  customerId?: number
  customerName?: string
  opportunityId?: number
  method: 'PHONE' | 'WECHAT' | 'EMAIL' | 'VISIT' | 'OTHER'
  content: string
  nextFollowAt?: string
  createdAt?: string
  creatorId?: number
  creatorName?: string
}

export interface FollowReminder {
  customerId: number
  customerName: string
  nextFollowAt: string
  daysOverdue?: number
  isUrgent: boolean
}

export const followApi = {
  create: (data: Partial<FollowRecord>) => api.post<FollowRecord>('/follow-records', data),
  reminders: (date?: 'today' | 'week' | 'all') => {
    const query = date ? `?date=${date}` : ''
    return api.get<FollowReminder[]>(`/follow-records/reminders${query}`)
  },
  listByCustomer: (customerId: number, params?: { page?: number; pageSize?: number }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString()
    return api.get<PaginatedData<FollowRecord>>(`/customers/${customerId}/follow-records${query ? `?${query}` : ''}`)
  },
}

// 工作台相关接口
export interface DashboardOverview {
  myCustomers: number
  myOpportunities: number
  pendingFollow: number
  monthRevenue: number
  pendingApprovals: number
  reminders: FollowReminder[]
}

export const dashboardApi = {
  overview: () => api.get<DashboardOverview>('/dashboard/overview'),
}

// 报表相关接口
export interface PerformanceReport {
  period: string
  revenue: number
  wonCount: number
  lossCount: number
  conversionRate: number
}

export interface FunnelReport {
  stages: {
    stage: 'INITIAL_CONTACT' | 'NEED_CONFIRM' | 'PROPOSAL_QUOTE' | 'NEGOTIATION' | 'WIN' | 'LOSS'
    name: string
    count: number
    amount: number
    rate: number
  }[]
  conversionRate: number
}

export interface RankingItem {
  userId: number
  userName: string
  revenue: number
  wonCount: number
  conversionRate: number
}

export const reportApi = {
  performance: (params?: { period?: string; scope?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString()
    return api.get<PerformanceReport>(`/reports/performance${query ? `?${query}` : ''}`)
  },
  funnel: (scope?: string) => {
    const query = scope ? `?scope=${scope}` : ''
    return api.get<FunnelReport>(`/reports/funnel${query}`)
  },
  ranking: (params?: { period?: string; sortBy?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString()
    return api.get<RankingItem[]>(`/reports/ranking${query ? `?${query}` : ''}`)
  },
}

// 类型映射
export const typeMap = {
  customerType: {
    KEY: '重点客户',
    POTENTIAL: '潜在客户',
    NORMAL: '普通客户',
  },
  customerSource: {
    PHONE_INQUIRY: '电话咨询',
    EXHIBITION: '展会获取',
    CUSTOMER_REFERRAL: '客户推荐',
    ONLINE_MARKETING: '网络推广',
    OTHER: '其他',
  },
  customerStatus: {
    ACTIVE: '跟进中',
    PENDING: '待跟进',
    PAUSED: '已暂停',
    COMPLETED: '已成交',
    IN_POOL: '公海池',
    DELETED: '已删除',
  },
  opportunityStage: {
    INITIAL_CONTACT: '初步接触',
    NEED_CONFIRM: '需求确认',
    PROPOSAL_QUOTE: '方案报价',
    NEGOTIATION: '商务谈判',
    WIN: '赢单',
    LOSS: '输单',
  },
  approvalType: {
    CLAIM: '客户认领',
    RELEASE: '释放到公海',
    TRANSFER: '客户转移',
  },
  approvalStatus: {
    PENDING: '待审批',
    APPROVED: '已通过',
    REJECTED: '已拒绝',
  },
  followMethod: {
    PHONE: '电话',
    WECHAT: '微信',
    EMAIL: '邮件',
    VISIT: '上门拜访',
    OTHER: '其他',
  },
  userRole: {
    SALESMAN: '销售员',
    SALES_MANAGER: '销售主管',
    SALES_DIRECTOR: '销售总监',
  },
}
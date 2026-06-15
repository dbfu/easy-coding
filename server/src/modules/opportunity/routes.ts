import { FastifyPluginAsync } from 'fastify'
import { Prisma, OpportunityStage } from '@prisma/client'

// 阶段赢率映射
const STAGE_WIN_RATE: Record<OpportunityStage, number> = {
  INITIAL_CONTACT: 10,
  NEED_CONFIRM: 30,
  PROPOSAL_QUOTE: 50,
  NEGOTIATION: 70,
  WIN: 100,
  LOSS: 0,
}

// 创建商机请求
interface CreateOpportunityBody {
  customerId: number
  name: string
  amount?: number
  stage?: OpportunityStage
  expectedDate?: string
  notes?: string
}

// 更新商机阶段请求
interface UpdateStageBody {
  stage: OpportunityStage
  reason?: string
}

// 更新商机详情请求
interface UpdateOpportunityBody {
  name?: string
  amount?: number
  expectedDate?: string
  notes?: string
}

export const opportunityRoutes: FastifyPluginAsync = async (fastify) => {
  const { prisma } = fastify

  // 获取商机列表
  fastify.get('/opportunities', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const user = request.user!
    const {
      page = 1,
      pageSize = 10,
      search,
      stage,
      customerId,
      ownerId,
    } = request.query as any

    // 数据权限过滤
    const scope = fastify.getDataScope(user)
    let ownerFilter: any = {}

    if (scope === 'mine') {
      ownerFilter = { ownerId: user.id }
    } else if (ownerId) {
      ownerFilter = { ownerId: parseInt(ownerId) }
    }

    // 构建查询条件
    const where: Prisma.OpportunityWhereInput = {
      ...ownerFilter,
    }

    if (stage) {
      where.stage = stage as OpportunityStage
    }

    if (customerId) {
      where.customerId = parseInt(customerId)
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { customer: { name: { contains: search } } },
      ]
    }

    // 查询商机列表
    const [opportunities, total] = await Promise.all([
      prisma.opportunity.findMany({
        where,
        skip: (parseInt(page) - 1) * parseInt(pageSize),
        take: parseInt(pageSize),
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: { id: true, name: true },
          },
          owner: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.opportunity.count({ where }),
    ])

    return {
      code: 0,
      data: {
        list: opportunities,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      },
    }
  })

  // 获取商机看板数据
  fastify.get('/opportunities/kanban', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const user = request.user!
    const { scope = 'mine' } = request.query as any

    // 数据权限过滤
    let ownerFilter: any = {}
    const dataScope = fastify.getDataScope(user)

    if (scope === 'mine') {
      ownerFilter = { ownerId: user.id }
    } else if (scope === 'team' && dataScope !== 'mine') {
      // TODO: 获取团队成员列表
      ownerFilter = { ownerId: user.id }
    } else if (scope === 'all' && dataScope === 'all') {
      ownerFilter = {}
    } else {
      // 默认返回个人数据
      ownerFilter = { ownerId: user.id }
    }

    // 获取所有阶段的商机
    const opportunities = await prisma.opportunity.findMany({
      where: {
        ...ownerFilter,
        stage: { not: OpportunityStage.LOSS },
      },
      include: {
        customer: {
          select: { id: true, name: true },
        },
        owner: {
          select: { id: true, name: true },
        },
      },
    })

    // 按阶段分组
    const stages: OpportunityStage[] = [
      OpportunityStage.INITIAL_CONTACT,
      OpportunityStage.NEED_CONFIRM,
      OpportunityStage.PROPOSAL_QUOTE,
      OpportunityStage.NEGOTIATION,
      OpportunityStage.WIN,
    ]

    const stageNames: Record<OpportunityStage, string> = {
      INITIAL_CONTACT: '初步接触',
      NEED_CONFIRM: '需求确认',
      PROPOSAL_QUOTE: '方案报价',
      NEGOTIATION: '商务谈判',
      WIN: '赢单',
      LOSS: '输单',
    }

    const columns = stages.map((stage) => {
      const stageOpportunities = opportunities.filter((o) => o.stage === stage)
      return {
        stage,
        name: stageNames[stage],
        count: stageOpportunities.length,
        amount: stageOpportunities.reduce((sum, o) => sum + (o.amount || 0), 0),
        opportunities: stageOpportunities.map((o) => ({
          id: o.id,
          name: o.name,
          customer: o.customer,
          amount: o.amount,
          expectedDate: o.expectedDate,
          owner: o.owner,
          winRate: o.winRate,
        })),
      }
    })

    return {
      code: 0,
      data: { columns },
    }
  })

  // 创建商机
  fastify.post<{ Body: CreateOpportunityBody }>('/opportunities', {
    preHandler: [fastify.authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['customerId', 'name'],
        properties: {
          customerId: { type: 'number' },
          name: { type: 'string', minLength: 1 },
          amount: { type: 'number' },
          stage: { type: 'string', enum: ['INITIAL_CONTACT', 'NEED_CONFIRM', 'PROPOSAL_QUOTE', 'NEGOTIATION', 'WIN', 'LOSS'] },
          expectedDate: { type: 'string', format: 'date-time' },
          notes: { type: 'string' },
        },
      },
    },
  }, async (request, reply) => {
    const { customerId, name, amount, stage, expectedDate, notes } = request.body
    const user = request.user!

    // 检查客户是否存在
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    })

    if (!customer) {
      return reply.code(404).send({
        code: 10003,
        message: '客户不存在',
      })
    }

    // 权限检查
    if (customer.ownerId !== user.id) {
      return reply.code(403).send({
        code: 20003,
        message: '无权为该客户创建商机',
      })
    }

    const initialStage = stage || OpportunityStage.INITIAL_CONTACT

    // 创建商机
    const opportunity = await prisma.opportunity.create({
      data: {
        customerId,
        ownerId: user.id,
        name,
        amount,
        stage: initialStage,
        winRate: STAGE_WIN_RATE[initialStage],
        expectedDate: expectedDate ? new Date(expectedDate) : null,
        notes,
      },
      include: {
        customer: {
          select: { id: true, name: true },
        },
        owner: {
          select: { id: true, name: true },
        },
      },
    })

    return {
      code: 0,
      data: opportunity,
    }
  })

  // 更新商机阶段
  fastify.put<{ Params: { id: string }; Body: UpdateStageBody }>('/opportunities/:id/stage', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { id } = request.params
    const { stage, reason } = request.body
    const user = request.user!

    // 检查商机是否存在
    const opportunity = await prisma.opportunity.findUnique({
      where: { id: parseInt(id) },
    })

    if (!opportunity) {
      return reply.code(404).send({
        code: 10003,
        message: '商机不存在',
      })
    }

    // 权限检查
    if (opportunity.ownerId !== user.id) {
      return reply.code(403).send({
        code: 20003,
        message: '无权修改该商机',
      })
    }

    const fromStage = opportunity.stage
    const toStage = stage as OpportunityStage

    // 更新商机阶段
    const updated = await prisma.opportunity.update({
      where: { id: parseInt(id) },
      data: {
        stage: toStage,
        winRate: STAGE_WIN_RATE[toStage],
      },
    })

    // 记录阶段变更历史
    await prisma.stageHistory.create({
      data: {
        opportunityId: parseInt(id),
        fromStage,
        toStage,
        reason,
        createdBy: user.id,
      },
    })

    return {
      code: 0,
      data: {
        id: updated.id,
        stage: updated.stage,
        winRate: updated.winRate,
      },
    }
  })

  // 更新商机详情
  fastify.put<{ Params: { id: string }; Body: UpdateOpportunityBody }>('/opportunities/:id', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { id } = request.params
    const { name, amount, expectedDate, notes } = request.body
    const user = request.user!

    // 检查商机是否存在
    const opportunity = await prisma.opportunity.findUnique({
      where: { id: parseInt(id) },
    })

    if (!opportunity) {
      return reply.code(404).send({
        code: 10003,
        message: '商机不存在',
      })
    }

    // 权限检查
    if (opportunity.ownerId !== user.id) {
      return reply.code(403).send({
        code: 20003,
        message: '无权修改该商机',
      })
    }

    // 更新商机
    const updated = await prisma.opportunity.update({
      where: { id: parseInt(id) },
      data: {
        name,
        amount,
        expectedDate: expectedDate ? new Date(expectedDate) : undefined,
        notes,
      },
      include: {
        customer: {
          select: { id: true, name: true },
        },
        owner: {
          select: { id: true, name: true },
        },
      },
    })

    return {
      code: 0,
      data: updated,
    }
  })

  // 删除商机
  fastify.delete<{ Params: { id: string } }>('/opportunities/:id', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { id } = request.params
    const user = request.user!

    // 检查商机是否存在
    const opportunity = await prisma.opportunity.findUnique({
      where: { id: parseInt(id) },
    })

    if (!opportunity) {
      return reply.code(404).send({
        code: 10003,
        message: '商机不存在',
      })
    }

    // 权限检查
    if (opportunity.ownerId !== user.id) {
      return reply.code(403).send({
        code: 20003,
        message: '无权删除该商机',
      })
    }

    // 删除商机
    await prisma.opportunity.delete({
      where: { id: parseInt(id) },
    })

    return {
      code: 0,
      message: '商机已删除',
    }
  })

  // 获取商机详情
  fastify.get<{ Params: { id: string } }>('/opportunities/:id', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { id } = request.params
    const user = request.user!

    const opportunity = await prisma.opportunity.findUnique({
      where: { id: parseInt(id) },
      include: {
        customer: {
          select: { id: true, name: true },
        },
        owner: {
          select: { id: true, name: true },
        },
        stageHistory: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    })

    if (!opportunity) {
      return reply.code(404).send({
        code: 10003,
        message: '商机不存在',
      })
    }

    // 数据权限检查
    if (opportunity.ownerId !== user.id) {
      const scope = fastify.getDataScope(user)
      if (scope === 'mine') {
        return reply.code(403).send({
          code: 20003,
          message: '无权访问该商机',
        })
      }
    }

    return {
      code: 0,
      data: opportunity,
    }
  })
}
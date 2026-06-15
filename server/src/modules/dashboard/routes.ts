import { FastifyPluginAsync } from 'fastify'
import { Prisma, OpportunityStage } from '@prisma/client'

export const dashboardRoutes: FastifyPluginAsync = async (fastify) => {
  const { prisma } = fastify

  // 获取工作台概览
  fastify.get('/dashboard/overview', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const user = request.user!

    // 获取我的客户数量
    const myCustomers = await prisma.customer.count({
      where: {
        ownerId: user.id,
        status: { not: 'DELETED' },
      },
    })

    // 获取我的商机数量
    const myOpportunities = await prisma.opportunity.count({
      where: {
        ownerId: user.id,
        stage: { not: OpportunityStage.LOSS },
      },
    })

    // 获取待跟进数量
    const pendingFollow = await prisma.customer.count({
      where: {
        ownerId: user.id,
        nextFollowAt: { lt: new Date() },
      },
    })

    // 获取本月赢单金额
    const monthStart = new Date()
    monthStart.setDate(1)
    monthStart.setHours(0, 0, 0, 0)

    const wonOpportunities = await prisma.opportunity.findMany({
      where: {
        ownerId: user.id,
        stage: OpportunityStage.WIN,
        updatedAt: { gte: monthStart },
      },
      select: { amount: true },
    })

    const monthRevenue = wonOpportunities.reduce((sum, o) => sum + (o.amount || 0), 0)

    // 获取待审批数量（仅主管/总监可见）
    let pendingApprovals = 0
    if (user.role === 'SALES_MANAGER' || user.role === 'SALES_DIRECTOR') {
      pendingApprovals = await prisma.approval.count({
        where: { status: 'PENDING' },
      })
    }

    // 获取跟进提醒
    const reminders = await prisma.customer.findMany({
      where: {
        ownerId: user.id,
        nextFollowAt: { lt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      },
      orderBy: { nextFollowAt: 'asc' },
      take: 5,
      select: {
        id: true,
        name: true,
        nextFollowAt: true,
      },
    })

    return {
      code: 0,
      data: {
        myCustomers,
        myOpportunities,
        pendingFollow,
        monthRevenue,
        pendingApprovals,
        reminders: reminders.map((r) => ({
          customerId: r.id,
          customerName: r.name,
          nextFollowAt: r.nextFollowAt,
          isUrgent: r.nextFollowAt ? r.nextFollowAt < new Date() : false,
        })),
      },
    }
  })
}

export const reportRoutes: FastifyPluginAsync = async (fastify) => {
  const { prisma } = fastify

  // 获取业绩报表
  fastify.get('/reports/performance', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const user = request.user!
    const { period = 'month', scope = 'mine' } = request.query as any

    // 计算时间范围
    let startDate = new Date()
    if (period === 'month') {
      startDate.setDate(1)
    } else if (period === 'quarter') {
      const quarter = Math.floor(startDate.getMonth() / 3)
      startDate.setMonth(quarter * 3, 1)
    } else if (period === 'year') {
      startDate.setMonth(0, 1)
    }
    startDate.setHours(0, 0, 0, 0)

    // 计算上一个周期
    let previousStart = new Date(startDate)
    if (period === 'month') {
      previousStart.setMonth(previousStart.getMonth() - 1)
    } else if (period === 'quarter') {
      previousStart.setMonth(previousStart.getMonth() - 3)
    } else if (period === 'year') {
      previousStart.setFullYear(previousStart.getFullYear() - 1)
    }

    // 构建查询条件
    let ownerFilter: any = {}
    const dataScope = fastify.getDataScope(user)

    if (scope === 'mine' || dataScope === 'mine') {
      ownerFilter = { ownerId: user.id }
    } else if (scope === 'team') {
      // TODO: 团队成员查询
      ownerFilter = { ownerId: user.id }
    }

    // 当前周期数据
    const currentWon = await prisma.opportunity.findMany({
      where: {
        ...ownerFilter,
        stage: OpportunityStage.WIN,
        updatedAt: { gte: startDate },
      },
      select: { amount: true },
    })

    const currentRevenue = currentWon.reduce((sum, o) => sum + (o.amount || 0), 0)
    const currentCount = currentWon.length

    // 上一个周期数据
    const previousWon = await prisma.opportunity.findMany({
      where: {
        ...ownerFilter,
        stage: OpportunityStage.WIN,
        updatedAt: { gte: previousStart, lt: startDate },
      },
      select: { amount: true },
    })

    const previousRevenue = previousWon.reduce((sum, o) => sum + (o.amount || 0), 0)

    // 计算变化百分比
    const changePercent = previousRevenue > 0
      ? ((currentRevenue - previousRevenue) / previousRevenue) * 100
      : 0

    return {
      code: 0,
      data: {
        totalRevenue: currentRevenue,
        wonCount: currentCount,
        averageDealSize: currentCount > 0 ? currentRevenue / currentCount : 0,
        comparison: {
          current: currentRevenue,
          previous: previousRevenue,
          changePercent,
        },
      },
    }
  })

  // 获取漏斗分析
  fastify.get('/reports/funnel', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const user = request.user!
    const { scope = 'mine' } = request.query as any

    // 构建查询条件
    let ownerFilter: any = {}
    const dataScope = fastify.getDataScope(user)

    if (scope === 'mine' || dataScope === 'mine') {
      ownerFilter = { ownerId: user.id }
    }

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

    // 获取各阶段商机数据
    const opportunities = await prisma.opportunity.findMany({
      where: {
        ...ownerFilter,
        stage: { not: OpportunityStage.LOSS },
      },
      select: { stage: true, amount: true },
    })

    const funnel = stages.map((stage, index) => {
      const stageOpportunities = opportunities.filter((o) => o.stage === stage)
      const count = stageOpportunities.length
      const amount = stageOpportunities.reduce((sum, o) => sum + (o.amount || 0), 0)

      // 计算转化率
      const nextStageCount = index < stages.length - 1
        ? opportunities.filter((o) => o.stage === stages[index + 1]).length
        : 0
      const conversionRate = count > 0 ? (nextStageCount / count) * 100 : 0

      return {
        stage,
        name: stageNames[stage],
        count,
        amount,
        conversionRate: Math.round(conversionRate),
      }
    })

    return {
      code: 0,
      data: funnel,
    }
  })

  // 获取团队排名
  fastify.get('/reports/ranking', {
    preHandler: [fastify.authenticate, fastify.requireRole(['SALES_MANAGER', 'SALES_DIRECTOR'])],
  }, async (request, reply) => {
    const { period = 'month', sortBy = 'revenue' } = request.query as any

    // 计算时间范围
    let startDate = new Date()
    if (period === 'month') {
      startDate.setDate(1)
    } else if (period === 'quarter') {
      const quarter = Math.floor(startDate.getMonth() / 3)
      startDate.setMonth(quarter * 3, 1)
    } else if (period === 'year') {
      startDate.setMonth(0, 1)
    }
    startDate.setHours(0, 0, 0, 0)

    // 获取所有用户
    const users = await prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
    })

    // 获取各用户的赢单数据
    const rankingData = await Promise.all(
      users.map(async (u) => {
        const wonOpportunities = await prisma.opportunity.findMany({
          where: {
            ownerId: u.id,
            stage: OpportunityStage.WIN,
            updatedAt: { gte: startDate },
          },
          select: { amount: true },
        })

        const revenue = wonOpportunities.reduce((sum, o) => sum + (o.amount || 0), 0)
        const wonCount = wonOpportunities.length

        return {
          userId: u.id,
          userName: u.name,
          revenue,
          wonCount,
        }
      })
    )

    // 排序
    const sorted = rankingData.sort((a, b) => {
      if (sortBy === 'revenue') {
        return b.revenue - a.revenue
      }
      return b.wonCount - a.wonCount
    })

    // 添加排名
    const ranking = sorted.map((r, index) => ({
      ...r,
      rank: index + 1,
    }))

    return {
      code: 0,
      data: ranking,
    }
  })
}
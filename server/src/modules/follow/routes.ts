import { FastifyPluginAsync } from 'fastify'
import { Prisma, FollowMethod } from '@prisma/client'

// 创建跟进记录请求
interface CreateFollowRecordBody {
  customerId?: number
  opportunityId?: number
  method?: FollowMethod
  content: string
  nextFollowAt?: string
}

export const followRoutes: FastifyPluginAsync = async (fastify) => {
  const { prisma } = fastify

  // 获取跟进记录列表
  fastify.get<{ Params: { customerId: string } }>('/customers/:customerId/follow-records', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { customerId } = request.params
    const { page = 1, pageSize = 10 } = request.query as any

    const [records, total] = await Promise.all([
      prisma.followRecord.findMany({
        where: { customerId: parseInt(customerId) },
        skip: (parseInt(page) - 1) * parseInt(pageSize),
        take: parseInt(pageSize),
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.followRecord.count({
        where: { customerId: parseInt(customerId) },
      }),
    ])

    return {
      code: 0,
      data: {
        list: records.map((r) => ({
          id: r.id,
          method: r.method,
          content: r.content,
          nextFollowAt: r.nextFollowAt,
          createdBy: r.user,
          createdAt: r.createdAt,
        })),
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      },
    }
  })

  // 创建跟进记录
  fastify.post<{ Body: CreateFollowRecordBody }>('/follow-records', {
    preHandler: [fastify.authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['content'],
        properties: {
          customerId: { type: 'number' },
          opportunityId: { type: 'number' },
          method: { type: 'string', enum: ['PHONE', 'WECHAT', 'EMAIL', 'VISIT', 'OTHER'] },
          content: { type: 'string', minLength: 1 },
          nextFollowAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  }, async (request, reply) => {
    const { customerId, opportunityId, method, content, nextFollowAt } = request.body
    const user = request.user!

    // 创建跟进记录
    const record = await prisma.followRecord.create({
      data: {
        customerId,
        opportunityId,
        createdBy: user.id,
        method: method || FollowMethod.PHONE,
        content,
        nextFollowAt: nextFollowAt ? new Date(nextFollowAt) : null,
      },
    })

    // 更新客户的最后跟进时间
    if (customerId) {
      await prisma.customer.update({
        where: { id: customerId },
        data: {
          lastFollowAt: new Date(),
          nextFollowAt: nextFollowAt ? new Date(nextFollowAt) : null,
        },
      })
    }

    return {
      code: 0,
      data: record,
    }
  })

  // 获取待跟进提醒
  fastify.get('/follow-records/reminders', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const user = request.user!
    const { date = 'today' } = request.query as any

    // 构建查询条件
    const where: Prisma.CustomerWhereInput = {
      ownerId: user.id,
      nextFollowAt: { not: null },
    }

    if (date === 'today') {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)

      where.nextFollowAt = {
        lt: tomorrow,
      }
    } else if (date === 'week') {
      const now = new Date()
      const weekEnd = new Date(now)
      weekEnd.setDate(weekEnd.getDate() + 7)

      where.nextFollowAt = {
        lt: weekEnd,
      }
    }

    const customers = await prisma.customer.findMany({
      where,
      orderBy: { nextFollowAt: 'asc' },
      select: {
        id: true,
        name: true,
        nextFollowAt: true,
      },
    })

    const reminders = customers.map((c) => {
      const daysOverdue = c.nextFollowAt
        ? Math.floor((Date.now() - c.nextFollowAt.getTime()) / (1000 * 60 * 60 * 24))
        : 0

      return {
        customerId: c.id,
        customerName: c.name,
        nextFollowAt: c.nextFollowAt,
        daysOverdue: Math.max(0, daysOverdue),
        isUrgent: daysOverdue > 0,
      }
    })

    return {
      code: 0,
      data: reminders,
    }
  })
}
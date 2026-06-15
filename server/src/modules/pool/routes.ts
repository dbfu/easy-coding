import { FastifyPluginAsync } from 'fastify'
import { Prisma, ApprovalType, CustomerStatus } from '@prisma/client'

// 申请认领请求
interface ClaimBody {
  reason?: string
}

export const poolRoutes: FastifyPluginAsync = async (fastify) => {
  const { prisma } = fastify

  // 获取公海池列表
  fastify.get('/pool/customers', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const {
      page = 1,
      pageSize = 10,
      search,
      industry,
      sortBy = 'enteredAt',
    } = request.query as any

    // 构建查询条件
    const where: Prisma.CustomerWhereInput = {
      status: CustomerStatus.IN_POOL,
    }

    if (search) {
      where.name = { contains: search }
    }

    if (industry) {
      where.industry = { contains: industry }
    }

    // 查询公海池客户
    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip: (parseInt(page) - 1) * parseInt(pageSize),
        take: parseInt(pageSize),
        orderBy: sortBy === 'enteredAt' ? { createdAt: 'desc' } : { lastFollowAt: 'asc' },
        include: {
          poolEntry: {
            include: {
              customer: true,
            },
          },
        },
      }),
      prisma.customer.count({ where }),
    ])

    const list = customers.map((c) => {
      const poolEntry = c.poolEntry
      const daysInPool = poolEntry
        ? Math.floor((Date.now() - poolEntry.enteredAt.getTime()) / (1000 * 60 * 60 * 24))
        : 0

      return {
        id: c.id,
        name: c.name,
        type: c.type,
        industry: c.industry,
        previousOwner: poolEntry?.previousOwnerId
          ? { id: poolEntry.previousOwnerId }
          : null,
        enteredAt: poolEntry?.enteredAt || c.createdAt,
        daysInPool,
      }
    })

    return {
      code: 0,
      data: {
        list,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      },
    }
  })

  // 申请认领客户
  fastify.post<{ Params: { customerId: string }; Body: ClaimBody }>('/pool/customers/:customerId/claim', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { customerId } = request.params
    const { reason } = request.body
    const user = request.user!

    // 检查客户是否在公海池
    const customer = await prisma.customer.findUnique({
      where: { id: parseInt(customerId) },
    })

    if (!customer) {
      return reply.code(404).send({
        code: 10003,
        message: '客户不存在',
      })
    }

    if (customer.status !== CustomerStatus.IN_POOL) {
      return reply.code(400).send({
        code: 10005,
        message: '该客户不在公海池中',
      })
    }

    // 检查是否已有待处理的认领申请
    const existingApproval = await prisma.approval.findFirst({
      where: {
        customerId: parseInt(customerId),
        type: ApprovalType.CLAIM,
        status: 'PENDING',
      },
    })

    if (existingApproval) {
      return reply.code(400).send({
        code: 10004,
        message: '该客户已有认领申请待审批',
      })
    }

    // 创建审批申请
    const approval = await prisma.approval.create({
      data: {
        customerId: parseInt(customerId),
        type: ApprovalType.CLAIM,
        applicantId: user.id,
        reason: reason || '申请认领客户',
        status: 'PENDING',
      },
    })

    return {
      code: 0,
      data: {
        approvalId: approval.id,
        status: approval.status,
      },
    }
  })

  // 自动进入公海池检查（定时任务接口）
  fastify.post('/internal/pool/auto-release', {
    preHandler: [fastify.authenticate, fastify.requireRole(['SALES_DIRECTOR'])],
  }, async (request, reply) => {
    // 查找超过30天未跟进的客户
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const customersToRelease = await prisma.customer.findMany({
      where: {
        ownerId: { not: null },
        status: CustomerStatus.ACTIVE,
        lastFollowAt: {
          lt: thirtyDaysAgo,
        },
      },
    })

    let releasedCount = 0

    for (const customer of customersToRelease) {
      // 更新客户状态
      await prisma.customer.update({
        where: { id: customer.id },
        data: {
          ownerId: null,
          status: CustomerStatus.IN_POOL,
        },
      })

      // 创建公海池记录
      await prisma.customerPoolEntry.create({
        data: {
          customerId: customer.id,
          previousOwnerId: customer.ownerId,
          enterReason: '超过30天未跟进，自动进入公海池',
        },
      })

      releasedCount++
    }

    return {
      code: 0,
      data: {
        releasedCount,
        message: `已将 ${releasedCount} 个客户转入公海池`,
      },
    }
  })
}
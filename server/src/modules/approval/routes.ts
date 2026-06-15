import { FastifyPluginAsync } from 'fastify'
import { Prisma, ApprovalStatus, ApprovalType, CustomerStatus } from '@prisma/client'

// 审批通过请求
interface ApproveBody {
  comment?: string
}

// 审批拒绝请求
interface RejectBody {
  reason: string
}

export const approvalRoutes: FastifyPluginAsync = async (fastify) => {
  const { prisma } = fastify

  // 获取待审批列表
  fastify.get('/approvals', {
    preHandler: [fastify.authenticate, fastify.requireRole(['SALES_MANAGER', 'SALES_DIRECTOR'])],
  }, async (request, reply) => {
    const user = request.user!
    const {
      status = 'pending',
      type,
      page = 1,
      pageSize = 10,
    } = request.query as any

    // 构建查询条件
    const where: Prisma.ApprovalWhereInput = {}

    if (status !== 'all') {
      where.status = status.toUpperCase() as ApprovalStatus
    }

    if (type) {
      where.type = type as ApprovalType
    }

    // 查询审批列表
    const [approvals, total] = await Promise.all([
      prisma.approval.findMany({
        where,
        skip: (parseInt(page) - 1) * parseInt(pageSize),
        take: parseInt(pageSize),
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: { id: true, name: true },
          },
          applicant: {
            select: { id: true, name: true, role: true },
          },
        },
      }),
      prisma.approval.count({ where }),
    ])

    return {
      code: 0,
      data: {
        list: approvals,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      },
    }
  })

  // 获取我发起的审批
  fastify.get('/approvals/my', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const user = request.user!
    const { status = 'all' } = request.query as any

    const where: Prisma.ApprovalWhereInput = {
      applicantId: user.id,
    }

    if (status !== 'all') {
      where.status = status.toUpperCase() as ApprovalStatus
    }

    const approvals = await prisma.approval.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: {
          select: { id: true, name: true },
        },
        approver: {
          select: { id: true, name: true },
        },
      },
    })

    return {
      code: 0,
      data: approvals,
    }
  })

  // 审批通过
  fastify.post<{ Params: { id: string }; Body: ApproveBody }>('/approvals/:id/approve', {
    preHandler: [fastify.authenticate, fastify.requireRole(['SALES_MANAGER', 'SALES_DIRECTOR'])],
  }, async (request, reply) => {
    const { id } = request.params
    const { comment } = request.body
    const user = request.user!

    // 检查审批是否存在
    const approval = await prisma.approval.findUnique({
      where: { id: parseInt(id) },
      include: {
        customer: true,
      },
    })

    if (!approval) {
      return reply.code(404).send({
        code: 10003,
        message: '审批不存在',
      })
    }

    if (approval.status !== ApprovalStatus.PENDING) {
      return reply.code(400).send({
        code: 10005,
        message: '该审批已处理',
      })
    }

    // 更新审批状态
    const updated = await prisma.approval.update({
      where: { id: parseInt(id) },
      data: {
        status: ApprovalStatus.APPROVED,
        approverId: user.id,
        approvalComment: comment,
        approvedAt: new Date(),
      },
    })

    // 根据审批类型处理客户归属变更
    let customerOwnerId: number | null = null

    if (approval.type === ApprovalType.RELEASE) {
      // 释放到公海池
      await prisma.customer.update({
        where: { id: approval.customerId },
        data: {
          ownerId: null,
          status: CustomerStatus.IN_POOL,
        },
      })

      // 创建公海池记录
      await prisma.customerPoolEntry.create({
        data: {
          customerId: approval.customerId,
          previousOwnerId: approval.applicantId,
          enterReason: `审批通过释放: ${approval.reason}`,
        },
      })
    } else if (approval.type === ApprovalType.CLAIM) {
      // 从公海池认领
      const poolEntry = await prisma.customerPoolEntry.findUnique({
        where: { customerId: approval.customerId },
      })

      await prisma.customer.update({
        where: { id: approval.customerId },
        data: {
          ownerId: approval.applicantId,
          status: CustomerStatus.ACTIVE,
        },
      })

      if (poolEntry) {
        await prisma.customerPoolEntry.update({
          where: { customerId: approval.customerId },
          data: {
            exitAt: new Date(),
          },
        })
      }

      customerOwnerId = approval.applicantId
    } else if (approval.type === ApprovalType.TRANSFER && approval.transferToId) {
      // 转移给其他销售员
      await prisma.customer.update({
        where: { id: approval.customerId },
        data: {
          ownerId: approval.transferToId,
        },
      })

      customerOwnerId = approval.transferToId
    }

    return {
      code: 0,
      data: {
        status: updated.status,
        customerOwnerId,
      },
    }
  })

  // 审批拒绝
  fastify.post<{ Params: { id: string }; Body: RejectBody }>('/approvals/:id/reject', {
    preHandler: [fastify.authenticate, fastify.requireRole(['SALES_MANAGER', 'SALES_DIRECTOR'])],
  }, async (request, reply) => {
    const { id } = request.params
    const { reason } = request.body
    const user = request.user!

    // 检查审批是否存在
    const approval = await prisma.approval.findUnique({
      where: { id: parseInt(id) },
    })

    if (!approval) {
      return reply.code(404).send({
        code: 10003,
        message: '审批不存在',
      })
    }

    if (approval.status !== ApprovalStatus.PENDING) {
      return reply.code(400).send({
        code: 10005,
        message: '该审批已处理',
      })
    }

    // 更新审批状态
    const updated = await prisma.approval.update({
      where: { id: parseInt(id) },
      data: {
        status: ApprovalStatus.REJECTED,
        approverId: user.id,
        rejectReason: reason,
        approvedAt: new Date(),
      },
    })

    return {
      code: 0,
      data: {
        status: updated.status,
      },
    }
  })

  // 获取审批详情
  fastify.get<{ Params: { id: string } }>('/approvals/:id', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { id } = request.params

    const approval = await prisma.approval.findUnique({
      where: { id: parseInt(id) },
      include: {
        customer: {
          select: { id: true, name: true, type: true },
        },
        applicant: {
          select: { id: true, name: true, role: true },
        },
        approver: {
          select: { id: true, name: true },
        },
      },
    })

    if (!approval) {
      return reply.code(404).send({
        code: 10003,
        message: '审批不存在',
      })
    }

    return {
      code: 0,
      data: approval,
    }
  })
}
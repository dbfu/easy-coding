import { FastifyPluginAsync } from 'fastify'
import { Prisma, CustomerStatus, CustomerType, CustomerSource } from '@prisma/client'

// 创建客户请求
interface CreateCustomerBody {
  name: string
  type?: CustomerType
  source?: CustomerSource
  industry?: string
  companySize?: string
  address?: string
  notes?: string
  contacts?: {
    name: string
    position?: string
    department?: string
    phone?: string
    email?: string
    isMain?: boolean
  }[]
}

// 更新客户请求
interface UpdateCustomerBody {
  name?: string
  type?: CustomerType
  source?: CustomerSource
  industry?: string
  companySize?: string
  address?: string
  notes?: string
  status?: CustomerStatus
}

// 添加联系人请求
interface AddContactBody {
  name: string
  position?: string
  department?: string
  phone?: string
  email?: string
  isMain?: boolean
}

export const customerRoutes: FastifyPluginAsync = async (fastify) => {
  const { prisma } = fastify

  // 获取客户列表
  fastify.get('/customers', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const user = request.user!
    const {
      page = 1,
      pageSize = 10,
      search,
      type,
      source,
      status,
      ownerId,
    } = request.query as any

    // 数据权限过滤
    const scope = fastify.getDataScope(user)
    let ownerFilter: any = {}

    if (scope === 'mine') {
      ownerFilter = { ownerId: user.id }
    } else if (scope === 'team' && ownerId) {
      ownerFilter = { ownerId: parseInt(ownerId) }
    } else if (scope === 'all' && ownerId) {
      ownerFilter = { ownerId: parseInt(ownerId) }
    }

    // 构建查询条件
    const where: Prisma.CustomerWhereInput = {
      ...ownerFilter,
      status: status ? (status as CustomerStatus) : { not: CustomerStatus.DELETED },
    }

    if (type) {
      where.type = type as CustomerType
    }

    if (source) {
      where.source = source as CustomerSource
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { contacts: { some: { name: { contains: search } } } },
        { contacts: { some: { phone: { contains: search } } } },
      ]
    }

    // 查询客户列表
    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip: (parseInt(page) - 1) * parseInt(pageSize),
        take: parseInt(pageSize),
        orderBy: { createdAt: 'desc' },
        include: {
          owner: {
            select: { id: true, name: true },
          },
          contacts: {
            where: { isMain: true },
            take: 1,
            select: { name: true, phone: true },
          },
        },
      }),
      prisma.customer.count({ where }),
    ])

    const list = customers.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      source: c.source,
      industry: c.industry,
      owner: c.owner,
      mainContact: c.contacts[0] || null,
      lastFollowAt: c.lastFollowAt,
      status: c.status,
      createdAt: c.createdAt,
    }))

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

  // 获取客户详情
  fastify.get<{ Params: { id: string } }>('/customers/:id', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { id } = request.params
    const user = request.user!

    const customer = await prisma.customer.findUnique({
      where: { id: parseInt(id) },
      include: {
        owner: {
          select: { id: true, name: true, role: true },
        },
        contacts: {
          orderBy: { isMain: 'desc' },
        },
        opportunities: {
          where: { stage: { not: 'LOSS' } },
          select: {
            id: true,
            name: true,
            amount: true,
            stage: true,
            expectedDate: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!customer) {
      return reply.code(404).send({
        code: 10003,
        message: '客户不存在',
      })
    }

    // 数据权限检查
    if (customer.ownerId && customer.ownerId !== user.id) {
      const scope = fastify.getDataScope(user)
      if (scope === 'mine') {
        return reply.code(403).send({
          code: 20003,
          message: '无权访问该客户',
        })
      }
    }

    return {
      code: 0,
      data: customer,
    }
  })

  // 创建客户
  fastify.post<{ Body: CreateCustomerBody }>('/customers', {
    preHandler: [fastify.authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', minLength: 1 },
          type: { type: 'string', enum: ['KEY', 'POTENTIAL', 'NORMAL'] },
          source: { type: 'string', enum: ['PHONE_INQUIRY', 'EXHIBITION', 'CUSTOMER_REFERRAL', 'ONLINE_MARKETING', 'OTHER'] },
          industry: { type: 'string' },
          companySize: { type: 'string' },
          address: { type: 'string' },
          notes: { type: 'string' },
          contacts: {
            type: 'array',
            items: {
              type: 'object',
              required: ['name'],
              properties: {
                name: { type: 'string' },
                position: { type: 'string' },
                department: { type: 'string' },
                phone: { type: 'string' },
                email: { type: 'string' },
                isMain: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
  }, async (request, reply) => {
    const { name, type, source, industry, companySize, address, notes, contacts } = request.body
    const user = request.user!

    // 创建客户
    const customer = await prisma.customer.create({
      data: {
        name,
        type: type || CustomerType.POTENTIAL,
        source,
        industry,
        companySize,
        address,
        notes,
        ownerId: user.id,
        status: CustomerStatus.ACTIVE,
        contacts: contacts ? {
          create: contacts.map((c, index) => ({
            name: c.name,
            position: c.position,
            department: c.department,
            phone: c.phone,
            email: c.email,
            isMain: c.isMain || index === 0, // 默认第一个为主联系人
          })),
        } : undefined,
      },
      include: {
        contacts: true,
      },
    })

    return {
      code: 0,
      data: customer,
    }
  })

  // 更新客户
  fastify.put<{ Params: { id: string }; Body: UpdateCustomerBody }>('/customers/:id', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { id } = request.params
    const { name, type, source, industry, companySize, address, notes, status } = request.body
    const user = request.user!

    // 检查客户是否存在
    const existing = await prisma.customer.findUnique({
      where: { id: parseInt(id) },
    })

    if (!existing) {
      return reply.code(404).send({
        code: 10003,
        message: '客户不存在',
      })
    }

    // 权限检查
    if (existing.ownerId !== user.id) {
      return reply.code(403).send({
        code: 20003,
        message: '无权修改该客户',
      })
    }

    // 更新客户
    const customer = await prisma.customer.update({
      where: { id: parseInt(id) },
      data: {
        name,
        type,
        source,
        industry,
        companySize,
        address,
        notes,
        status,
      },
    })

    return {
      code: 0,
      data: customer,
    }
  })

  // 删除客户（软删除）
  fastify.delete<{ Params: { id: string } }>('/customers/:id', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { id } = request.params
    const user = request.user!

    // 检查客户是否存在
    const existing = await prisma.customer.findUnique({
      where: { id: parseInt(id) },
    })

    if (!existing) {
      return reply.code(404).send({
        code: 10003,
        message: '客户不存在',
      })
    }

    // 权限检查
    if (existing.ownerId !== user.id) {
      return reply.code(403).send({
        code: 20003,
        message: '无权删除该客户',
      })
    }

    // 软删除
    await prisma.customer.update({
      where: { id: parseInt(id) },
      data: {
        status: CustomerStatus.DELETED,
        ownerId: null,
      },
    })

    return {
      code: 0,
      message: '客户已删除',
    }
  })

  // 添加联系人
  fastify.post<{ Params: { customerId: string }; Body: AddContactBody }>('/customers/:customerId/contacts', {
    preHandler: [fastify.authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', minLength: 1 },
          position: { type: 'string' },
          department: { type: 'string' },
          phone: { type: 'string' },
          email: { type: 'string' },
          isMain: { type: 'boolean' },
        },
      },
    },
  }, async (request, reply) => {
    const { customerId } = request.params
    const { name, position, department, phone, email, isMain } = request.body
    const user = request.user!

    // 检查客户是否存在
    const customer = await prisma.customer.findUnique({
      where: { id: parseInt(customerId) },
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
        message: '无权操作该客户',
      })
    }

    // 如果设置为主联系人，先取消其他主联系人
    if (isMain) {
      await prisma.contact.updateMany({
        where: { customerId: parseInt(customerId), isMain: true },
        data: { isMain: false },
      })
    }

    // 创建联系人
    const contact = await prisma.contact.create({
      data: {
        customerId: parseInt(customerId),
        name,
        position,
        department,
        phone,
        email,
        isMain: isMain || false,
      },
    })

    return {
      code: 0,
      data: contact,
    }
  })

  // 更新联系人
  fastify.put<{ Params: { customerId: string; contactId: string }; Body: AddContactBody }>('/customers/:customerId/contacts/:contactId', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { customerId, contactId } = request.params
    const { name, position, department, phone, email, isMain } = request.body
    const user = request.user!

    // 检查客户权限
    const customer = await prisma.customer.findUnique({
      where: { id: parseInt(customerId) },
    })

    if (!customer || customer.ownerId !== user.id) {
      return reply.code(403).send({
        code: 20003,
        message: '无权操作',
      })
    }

    // 如果设置为主联系人，先取消其他主联系人
    if (isMain) {
      await prisma.contact.updateMany({
        where: { customerId: parseInt(customerId), isMain: true },
        data: { isMain: false },
      })
    }

    // 更新联系人
    const contact = await prisma.contact.update({
      where: { id: parseInt(contactId) },
      data: {
        name,
        position,
        department,
        phone,
        email,
        isMain,
      },
    })

    return {
      code: 0,
      data: contact,
    }
  })

  // 删除联系人
  fastify.delete<{ Params: { customerId: string; contactId: string } }>('/customers/:customerId/contacts/:contactId', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { customerId, contactId } = request.params
    const user = request.user!

    // 检查客户权限
    const customer = await prisma.customer.findUnique({
      where: { id: parseInt(customerId) },
    })

    if (!customer || customer.ownerId !== user.id) {
      return reply.code(403).send({
        code: 20003,
        message: '无权操作',
      })
    }

    // 删除联系人
    await prisma.contact.delete({
      where: { id: parseInt(contactId) },
    })

    return {
      code: 0,
      message: '联系人已删除',
    }
  })

  // 设置主联系人
  fastify.put<{ Params: { customerId: string; contactId: string } }>('/customers/:customerId/contacts/:contactId/main', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { customerId, contactId } = request.params
    const user = request.user!

    // 检查客户权限
    const customer = await prisma.customer.findUnique({
      where: { id: parseInt(customerId) },
    })

    if (!customer || customer.ownerId !== user.id) {
      return reply.code(403).send({
        code: 20003,
        message: '无权操作',
      })
    }

    // 取消其他主联系人
    await prisma.contact.updateMany({
      where: { customerId: parseInt(customerId), isMain: true },
      data: { isMain: false },
    })

    // 设置新的主联系人
    const contact = await prisma.contact.update({
      where: { id: parseInt(contactId) },
      data: { isMain: true },
    })

    return {
      code: 0,
      data: contact,
    }
  })

  // 申请释放客户到公海池
  fastify.post<{ Params: { id: string }; Body: { reason: string } }>('/customers/:id/release', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { id } = request.params
    const { reason } = request.body
    const user = request.user!

    // 检查客户是否存在
    const customer = await prisma.customer.findUnique({
      where: { id: parseInt(id) },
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
        message: '无权操作该客户',
      })
    }

    // 创建审批申请
    const approval = await prisma.approval.create({
      data: {
        customerId: parseInt(id),
        type: 'RELEASE',
        applicantId: user.id,
        reason,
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
}
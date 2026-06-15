import { FastifyPluginAsync } from 'fastify'
import bcrypt from 'bcrypt'
import { Prisma } from '@prisma/client'

// 登录请求
interface LoginBody {
  email: string
  password: string
}

// 注册请求
interface RegisterBody {
  email: string
  password: string
  name: string
  phone?: string
  role?: string
}

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  const { prisma } = fastify

  // 用户登录
  fastify.post<{ Body: LoginBody }>('/auth/login', {
    schema: {
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 6 },
        },
      },
    },
  }, async (request, reply) => {
    const { email, password } = request.body

    // 查找用户
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      return reply.code(401).send({
        code: 20001,
        message: '邮箱或密码错误',
      })
    }

    if (!user.isActive) {
      return reply.code(401).send({
        code: 20001,
        message: '账号已被禁用',
      })
    }

    // 验证密码
    const isValid = await bcrypt.compare(password, user.password)
    if (!isValid) {
      return reply.code(401).send({
        code: 20001,
        message: '邮箱或密码错误',
      })
    }

    // 生成 token
    const token = fastify.jwt.sign({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    })

    return {
      code: 0,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
        },
        token,
      },
    }
  })

  // 获取当前用户信息
  fastify.get('/auth/me', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    if (!request.user) {
      return reply.code(401).send({
        code: 20002,
        message: '请先登录',
      })
    }

    const user = await prisma.user.findUnique({
      where: { id: request.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        teamId: true,
        createdAt: true,
      },
    })

    if (!user) {
      return reply.code(404).send({
        code: 10003,
        message: '用户不存在',
      })
    }

    return {
      code: 0,
      data: user,
    }
  })

  // 用户注册（仅管理员可用）
  fastify.post<{ Body: RegisterBody }>('/auth/register', {
    preHandler: [fastify.authenticate, fastify.requireRole(['SALES_DIRECTOR'])],
    schema: {
      body: {
        type: 'object',
        required: ['email', 'password', 'name'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 6 },
          name: { type: 'string', minLength: 2 },
          phone: { type: 'string' },
          role: { type: 'string', enum: ['SALESMAN', 'SALES_MANAGER', 'SALES_DIRECTOR'] },
        },
      },
    },
  }, async (request, reply) => {
    const { email, password, name, phone, role } = request.body

    // 检查邮箱是否已存在
    const existing = await prisma.user.findUnique({
      where: { email },
    })

    if (existing) {
      return reply.code(400).send({
        code: 10004,
        message: '该邮箱已被注册',
      })
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10)

    // 创建用户
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone,
        role: (role as any) || 'SALESMAN',
      },
    })

    return {
      code: 0,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    }
  })

  // 获取用户列表（主管以上权限）
  fastify.get('/auth/users', {
    preHandler: [fastify.authenticate, fastify.requireRole(['SALES_MANAGER', 'SALES_DIRECTOR'])],
  }, async (request, reply) => {
    const { role, isActive } = request.query as any

    const where: Prisma.UserWhereInput = {}

    if (role) {
      where.role = role
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true'
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        teamId: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return {
      code: 0,
      data: users,
    }
  })
}
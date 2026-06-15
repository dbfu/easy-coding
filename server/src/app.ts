import Fastify from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import jwt from '@fastify/jwt'
import rateLimit from '@fastify/rate-limit'

import { healthRoutes } from './modules/health/routes.js'
import { authRoutes } from './modules/auth/routes.js'
import { customerRoutes } from './modules/customer/routes.js'
import { opportunityRoutes } from './modules/opportunity/routes.js'
import { approvalRoutes } from './modules/approval/routes.js'
import { poolRoutes } from './modules/pool/routes.js'
import { followRoutes } from './modules/follow/routes.js'
import { dashboardRoutes, reportRoutes } from './modules/dashboard/routes.js'
import { authenticate, requireRole, getDataScope } from './shared/middleware/auth.js'
import prisma from './lib/prisma.js'

async function buildApp() {
  const fastify = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
    },
  })

  // 注册插件
  await fastify.register(helmet)
  await fastify.register(cors, {
    origin: ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
  })
  await fastify.register(jwt, {
    secret: process.env.JWT_SECRET || 'dev-secret',
  })
  await fastify.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  })

  // 挂载 Prisma
  fastify.decorate('prisma', prisma)

  // 挂载认证中间件
  fastify.decorate('authenticate', authenticate)
  fastify.decorate('requireRole', requireRole)
  fastify.decorate('getDataScope', getDataScope)

  // 响应格式统一
  fastify.addHook('onSend', async (request, reply, payload) => {
    // 仅处理 API 路由
    if (!request.url.startsWith('/api')) {
      return payload
    }

    // 如果 payload 已经是标准格式，直接返回
    if (typeof payload === 'string') {
      try {
        const parsed = JSON.parse(payload)
        if (parsed.code !== undefined) {
          return payload
        }
      } catch {
        return payload
      }
    }

    return payload
  })

  // 注册路由
  await fastify.register(healthRoutes, { prefix: '/api' })
  await fastify.register(authRoutes, { prefix: '/api' })
  await fastify.register(customerRoutes, { prefix: '/api' })
  await fastify.register(opportunityRoutes, { prefix: '/api' })
  await fastify.register(approvalRoutes, { prefix: '/api' })
  await fastify.register(poolRoutes, { prefix: '/api' })
  await fastify.register(followRoutes, { prefix: '/api' })
  await fastify.register(dashboardRoutes, { prefix: '/api' })
  await fastify.register(reportRoutes, { prefix: '/api' })

  // 错误处理
  fastify.setErrorHandler((error, request, reply) => {
    if (error.validation) {
      return reply.code(400).send({
        code: 10001,
        message: '参数校验失败',
        errors: error.validation,
      })
    }

    fastify.log.error(error)

    return reply.code(500).send({
      code: 50000,
      message: '服务器内部错误',
    })
  })

  return fastify
}

export default buildApp
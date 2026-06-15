import { FastifyRequest, FastifyReply, HookHandlerDoneFunction } from 'fastify'

// JWT payload 类型
interface JwtUserPayload {
  id: number
  email: string
  name: string
  role: string
}

// JWT 认证中间件
export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    const authHeader = request.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return reply.code(401).send({
        code: 20002,
        message: '请先登录',
      })
    }

    const token = authHeader.substring(7)
    const decoded = request.server.jwt.verify(token) as JwtUserPayload

    request.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role,
    }
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      return reply.code(401).send({
        code: 20002,
        message: 'Token已过期，请重新登录',
      })
    }
    return reply.code(401).send({
      code: 20002,
      message: '无效的Token',
    })
  }
}

// 角色权限中间件
export function requireRole(roles: string[]) {
  return function (request: FastifyRequest, reply: FastifyReply, done: HookHandlerDoneFunction) {
    if (!request.user) {
      return reply.code(401).send({
        code: 20002,
        message: '请先登录',
      })
    }

    if (!roles.includes(request.user.role)) {
      return reply.code(403).send({
        code: 20003,
        message: '权限不足',
      })
    }

    done()
  }
}

// 数据权限范围
export type DataScope = 'mine' | 'team' | 'all'

// 获取用户数据权限范围
export function getDataScope(user: { id: number; role: string }): DataScope {
  if (user.role === 'SALES_DIRECTOR') {
    return 'all'
  }
  if (user.role === 'SALES_MANAGER') {
    return 'team'
  }
  return 'mine'
}

// 获取数据过滤条件
export function getOwnerFilter(userId: number, scope: DataScope, teamMembers?: number[]): any {
  switch (scope) {
    case 'mine':
      return { ownerId: userId }
    case 'team':
      return { ownerId: { in: teamMembers || [userId] } }
    case 'all':
      return {}
  }
}
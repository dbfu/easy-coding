import 'fastify'
import { PrismaClient } from '@prisma/client'
import '@fastify/jwt'

// JWT payload 类型
export interface JwtPayload {
  id: number
  email: string
  name: string
  role: string
}

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
    requireRole: (roles: string[]) => (request: FastifyRequest, reply: FastifyReply, done: HookHandlerDoneFunction) => void
    getDataScope: (user: { id: number; role: string }) => 'mine' | 'team' | 'all'
  }

  interface FastifyRequest {
    user?: JwtPayload
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload
  }
}

export {}
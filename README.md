# easy-coding

一个前后端分离的全栈开发模板。

## 技术栈

### 前端
- React 18 + Vite 5
- Tailwind CSS 3
- Zustand 4
- React Router DOM 6
- TypeScript 5

### 后端
- Fastify 4
- Prisma 5
- MySQL 8
- TypeScript 5

## 快速开始

### 1. 安装依赖
```bash
pnpm install
```

### 2. 配置数据库

修改 `server/.env` 文件中的数据库连接信息：

```bash
# MySQL 连接字符串格式：mysql://用户名:密码@主机:端口/数据库名
DATABASE_URL="mysql://root:password@localhost:3306/easy_coding"
```

确保 MySQL 已安装并创建数据库：
```bash
# 创建数据库
mysql -u root -p -e "CREATE DATABASE easy_coding CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 3. 初始化数据库

```bash
cd server
pnpm db:generate   # 生成 Prisma Client
pnpm db:push       # 推送 schema 到数据库
```

### 4. 启动开发服务器
```bash
pnpm dev
```

- 前端地址：http://localhost:5173
- 后端地址：http://localhost:3000

### 单独启动
```bash
# 前端
cd web && pnpm dev

# 后端（需先配置数据库）
cd server && pnpm db:generate && pnpm dev
```

### 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm dev` | 同时启动前后端 |
| `pnpm build` | 构建前后端 |
| `cd server && pnpm db:studio` | 打开 Prisma Studio |
| `cd server && pnpm db:migrate` | 创建迁移文件 |

## 项目结构

```
easy-coding/
├── web/                    # 前端项目
│   ├── src/
│   │   ├── modules/        # 业务模块
│   │   ├── shared/         # 共享资源
│   │   │   ├── components/ # 公共组件
│   │   │   ├── hooks/      # 公共 hooks
│   │   │   ├── services/   # API 服务
│   │   │   ├── store/      # 全局状态
│   │   │   └── utils/      # 工具函数
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   └── package.json
│
├── server/                 # 后端项目
│   ├── src/
│   │   ├── modules/        # 业务模块
│   │   ├── lib/            # 库文件
│   │   │   └── prisma.ts   # Prisma 客户端
│   │   ├── shared/         # 共享资源
│   │   │   ├── middleware/ # 中间件
│   │   │   └── utils/      # 工具函数
│   │   ├── app.ts
│   │   └── server.ts
│   ├── prisma/
│   │   └── schema.prisma
│   └── package.json
│
├── docs/                   # 文档目录
├── CLAUDE.md               # 项目约束
└── README.md
```

## 开发规范

详见 [CLAUDE.md](./CLAUDE.md)
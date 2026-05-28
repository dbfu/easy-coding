# 数据模型定义

## Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

## 模型定义

### User（用户）

```prisma
model User {
  id        Int      @id @default(autoincrement())
  username  String   @unique @db.VarChar(50)
  password  String   @db.VarChar(255)
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@map("users")
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键，自增 |
| username | String | 用户名，唯一，最大 50 字符 |
| password | String | 密码（bcrypt 加密），最大 255 字符 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

---

## 命名规范

| 规范 | 示例 |
|------|------|
| Model 命名 | PascalCase：`User`、`Record` |
| 字段命名 | camelCase：`createdAt`、`userName` |
| 数据库列名 | snake_case：`created_at`（使用 `@map`） |
| 表名 | snake_case：`users`（使用 `@@map`） |

---

## 新增模型模板

```prisma
model [ModelName] {
  id        Int      @id @default(autoincrement())
  // ... 其他字段
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@map("[table_name]")
}
```

---

## 常用字段类型

| Prisma 类型 | MySQL 类型 | 说明 |
|-------------|------------|------|
| String | VARCHAR | 字符串，使用 `@db.VarChar(n)` 指定长度 |
| Int | INT | 整数 |
| Float | DOUBLE | 浮点数 |
| Boolean | TINYINT(1) | 布尔值 |
| DateTime | DATETIME(3) | 日期时间 |
| Json | JSON | JSON 数据 |

---

## 关系定义示例

```prisma
model User {
  id      Int      @id @default(autoincrement())
  posts   Post[]
}

model Post {
  id      Int      @id @default(autoincrement())
  author  User     @relation(fields: [authorId], references: [id])
  authorId Int
}
```
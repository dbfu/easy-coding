# API 规格说明

## 基础信息

- **Base URL**: `/api`
- **认证方式**: JWT Bearer Token
- **响应格式**: JSON

## 统一响应格式

```typescript
interface ApiResponse<T> {
  code: number      // 错误码，0 表示成功
  data: T           // 响应数据
  message: string   // 提示信息
}
```

## 错误码定义

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 1001 | 参数错误 |
| 1002 | 认证失败（未登录或 token 过期） |
| 1003 | 权限不足 |
| 2001+ | 业务错误码（按模块分配） |

## 接口列表

### 健康检查

#### GET /api/health

服务健康检查

**响应示例**:
```json
{
  "code": 0,
  "data": {
    "status": "ok",
    "timestamp": "2024-01-01T00:00:00.000Z"
  },
  "message": "success"
}
```

#### GET /api/ready

服务就绪检查（包含数据库连接状态）

**响应示例**:
```json
{
  "code": 0,
  "data": {
    "status": "ready",
    "timestamp": "2024-01-01T00:00:00.000Z"
  },
  "message": "success"
}
```

---

## 认证相关（待实现）

### POST /api/auth/register

用户注册

**请求参数**:
```json
{
  "username": "string (必填, 3-50字符)",
  "password": "string (必填, 6-100字符)"
}
```

**响应示例**:
```json
{
  "code": 0,
  "data": {
    "id": 1,
    "username": "testuser"
  },
  "message": "注册成功"
}
```

### POST /api/auth/login

用户登录

**请求参数**:
```json
{
  "username": "string",
  "password": "string"
}
```

**响应示例**:
```json
{
  "code": 0,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": 1,
      "username": "testuser"
    }
  },
  "message": "登录成功"
}
```

---

## 请求规范

### 认证请求头

需要认证的接口必须在请求头携带 JWT Token：

```
Authorization: Bearer <token>
```

### Content-Type

POST/PUT 请求使用 JSON 格式：

```
Content-Type: application/json
```

---

## 错误响应示例

```json
{
  "code": 1001,
  "data": null,
  "message": "用户名不能为空"
}
```
# Walmart Workbench

这是一个用于聚合沃尔玛运营任务的工作台首版。当前已经包含第一个任务：按 SKU 拉取库存，结合日均销量、在途库存、补货周期和安全库存，计算库存可售天数与建议补货量。

## 项目结构

- `apps/web`: 前端工作台，适合部署到 GitHub + Vercel。
- `apps/api`: 后端代理，适合部署到宝塔面板中的 Node 服务，负责保存密钥并调用 Walmart API。
- `packages/inventory-core`: 库存管理公式和共享类型。

## 本地启动

1. 复制环境变量：

```bash
copy .env.example .env
```

2. 安装依赖：

```bash
npm install
```

3. 启动后端代理：

```bash
npm run dev:api
```

4. 启动前端：

```bash
npm run dev:web
```

前端默认地址是 `http://localhost:3000`，后端默认地址是 `http://localhost:8787`。

## Walmart API 配置

没有 Walmart 凭据时，保持 `WALMART_MOCK_MODE=true`，系统会返回演示库存。接入真实账号后：

```env
WALMART_MOCK_MODE=false
WALMART_CLIENT_ID=你的 Client ID
WALMART_CLIENT_SECRET=你的 Client Secret
WALMART_CHANNEL_TYPE=你的 Channel Type
WALMART_MARKET=us
```

后端代理会统一处理 token 获取和库存查询，前端不会接触 Walmart 密钥。

## 宝塔面板部署后端

1. 在宝塔安装 Node.js 项目管理器。
2. 上传或拉取本仓库。
3. 项目目录选择仓库根目录。
4. 启动命令使用：

```bash
npm --workspace apps/api run start
```

5. 环境变量按 `.env.example` 配置。
6. 用宝塔反向代理把你的 API 域名转发到后端端口，例如 `8787`。

## Vercel 部署前端

1. 将仓库推送到 GitHub。
2. 在 Vercel 导入仓库。
3. Root Directory 选择 `apps/web`。
4. `apps/web/vercel.json` 已经配置好安装和构建命令，会自动回到仓库根目录安装 workspace 依赖。
4. 设置环境变量：

```env
NEXT_PUBLIC_API_BASE_URL=https://你的后端代理域名
```

5. 部署即可。

# 部署指南

## 方式一：一键部署脚本

```bash
cd /Users/luweichow/Documents/议义Discussionary
bash deploy.sh
```

前提：已安装 GitHub CLI (`brew install gh`) 并登录 (`gh auth login`)

## 方式二：手动部署

### 1. 推送到 GitHub

```bash
cd /Users/luweichow/Documents/议义Discussionary

git init
git checkout -b main
git add .
git commit -m "🎉 议义 Discussionary - 开放议题讨论平台"

# 在 GitHub 新建仓库后执行
git remote add origin https://github.com/你的用户名/discussionary.git
git push -u origin main
```

### 2. 在 Vercel 部署

1. 打开 [vercel.com](https://vercel.com/new)
2. 导入刚推送的 `discussionary` 仓库
3. 框架自动识别为 Next.js
4. 添加环境变量 `JWT_SECRET`（用 `openssl rand -hex 32` 生成）
5. 部署

### 3. 配置数据库

推荐 **Vercel Postgres**：
- 在 Vercel 项目 → Storage → Create Database → Postgres
- 数据库创建后自动注入 `DATABASE_URL`
- 在 Vercel Terminal 执行：`npx prisma migrate deploy`

或者用 **Supabase**（免费）：
1. 在 [supabase.com](https://supabase.com) 创建项目
2. 获取 `DATABASE_URL`（含密码）
3. 在 Vercel 项目设置中添加此环境变量

### 4. 部署后

- 你的站点：`https://discussionary.vercel.app`
- 分享链接给任何人即可访问！

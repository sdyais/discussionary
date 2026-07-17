#!/bin/bash
# 议义 Discussionary — 一键部署脚本
# 用法: bash deploy.sh

set -e

echo "================================"
echo "  议义 Discussionary - 部署准备"
echo "================================"

# 检查 gh 是否安装
if ! command -v gh &> /dev/null; then
  echo "❌ 未安装 GitHub CLI (gh)"
  echo "请先安装: brew install gh"
  echo "然后执行: gh auth login"
  exit 1
fi

REPO_NAME="discussionary"
DIR="$(cd "$(dirname "$0")" && pwd)"

cd "$DIR"

# 1. 初始化 git
echo ""
echo "📦 初始化 git 仓库..."
git init
git checkout -b main

# 2. 创建 .gitignore
cat > .gitignore << 'GITIGNORE'
node_modules/
.next/
*.db
*.db-journal
.env
.env.local
.env.production
dist/
GITIGNORE

# 3. 提交代码
echo ""
echo "📝 提交代码..."
git add .
git commit -m "🎉 议义 Discussionary - 开放议题讨论平台"

# 4. 创建 GitHub 仓库并推送
echo ""
echo "🚀 创建 GitHub 仓库并推送..."
echo "（将新建公开仓库 $REPO_NAME）"
gh repo create "$REPO_NAME" --public --push --source=. --remote=origin

echo ""
echo "✅ 完成！"
echo "仓库地址: https://github.com/$(gh api user --jq .login)/$REPO_NAME"
echo ""
echo "下一步：前往 https://vercel.com 导入此仓库部署"

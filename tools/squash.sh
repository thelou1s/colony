#!/usr/bin/env bash
# 历史压缩: 只留最近 N 个提交, 更早的压成一条。
# colony.html 每次都整体变(1.5MB 的单文件系统), 历史涨得比代码快, 压掉老的不心疼。
#
# 用法:
#   tools/squash.sh                  # 留最近 30 个, 压完删远端旧对象
#   tools/squash.sh --keep 50        # 换保留条数
#   tools/squash.sh --dry-run        # 只看会做什么, 不动
#   tools/squash.sh --no-push        # 只压本地, 不推
#   tools/squash.sh --no-gc          # 不删旧对象(留着占盘但能找回)
#
# 安全措施:
#   - 工作区不干净、不在分支上、提交数不够, 直接不动
#   - 先压本地 → 核对结果 → 再 force-with-lease 推; 推送失败本地也留着
#   - 旧对象保留 7 天才回收, 这期间能找回
set -euo pipefail

KEEP=30
PUSH=1
GC=1
DRY=0

while [ $# -gt 0 ]; do
  case "$1" in
    --keep)     KEEP="${2:?--keep 要给数字}"; shift 2 ;;
    --no-push)  PUSH=0; shift ;;
    --no-gc)    GC=0; shift ;;
    --dry-run)  DRY=1; shift ;;
    -h|--help)  sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *)          echo "不认识的参数: $1"; exit 1 ;;
  esac
done

cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)" || { echo "不在 git 仓库里"; exit 1; }

BRANCH=$(git rev-parse --abbrev-ref HEAD)
[ "$BRANCH" = "HEAD" ] && { echo "现在是 detached HEAD, 先切回分支"; exit 1; }

TOTAL=$(git rev-list --count HEAD)
echo "当前分支 $BRANCH, 共 $TOTAL 个提交, 打算留最近 $KEEP 个"

if [ "$TOTAL" -le "$KEEP" ]; then
  echo "提交数不到 $KEEP, 不用压。"
  exit 0
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "工作区不干净, 先提交或 stash 掉:"
  git status --short
  exit 1
fi

# 要保留的第一条 = 倒数第 N 条; 它前面那些全压成一条
KEEP_FROM=$(git rev-list --reverse HEAD | sed -n "$((TOTAL - KEEP + 1))p")
LAST_OLD=$(git rev-parse "$KEEP_FROM^")
ROOT=$(git rev-list --max-parents=0 HEAD)
SQ=$(git rev-list --count "$ROOT..$LAST_OLD")

echo "要压掉的: $((SQ + 1)) 个提交(含最初那条) → 压成 1 条"
echo "要保留的: $KEEP 个 (从 $(git log -1 --format=%h "$KEEP_FROM") 起)"

if [ "$DRY" = 1 ]; then
  echo "[dry-run] 到此为止, 什么都没动。"
  exit 0
fi

BEFORE=$(du -sh .git 2>/dev/null | cut -f1)
BEFORE_TREE=$(git rev-parse "HEAD^{tree}")
echo "压之前 .git = $BEFORE"

# 压: 拿最后要压的那条的树, 改掉根提交本身(不是接在它后面), 早期那 N 条就真成一条了
ARCHIVE_MSG="历史归档: 早期 $((SQ + 1)) 个提交压成一条(截至 $(git log -1 --format='%h %s' "$LAST_OLD"))"
git checkout --quiet --detach "$LAST_OLD"
git reset --quiet --soft "$ROOT"
git commit --quiet --amend -m "$ARCHIVE_MSG"   # --amend: 连根提交一起收掉, 不留孤儿
NEW=$(git rev-parse HEAD)

# 把保留段接上去
git rebase --quiet --onto "$NEW" "$LAST_OLD" "$BRANCH"
git checkout --quiet "$BRANCH"

AFTER_N=$(git rev-list --count HEAD)
echo "压完了: $TOTAL → $AFTER_N 个提交"

# 核对: 工作区内容必须和压之前一模一样, 不一样就喊人
if [ "$(git rev-parse "HEAD^{tree}")" != "$BEFORE_TREE" ]; then
  echo "!! 内容指纹变了, 和压之前不一样, 别推, 先看 git log -p 找问题"
  exit 1
fi
echo "核对通过: 内容和压之前完全一致"

if [ "$PUSH" = 1 ] && git remote get-url origin >/dev/null 2>&1; then
  echo "推上去(会改写远端历史)..."
  if git push --force-with-lease origin "$BRANCH" 2>&1 | tail -3; then
    echo "推完了"
  else
    echo "推送失败, 本地已经压好了; 检查网络/权限后手动 git push --force-with-lease"
  fi
fi

if [ "$GC" = 1 ]; then
  echo "回收旧对象(保留 7 天, 这期间还能找回)..."
  git reflog expire --expire=7.days --all
  git gc --prune=7.days --quiet 2>/dev/null || git gc --quiet
  echo "压之后 .git = $(du -sh .git 2>/dev/null | cut -f1)"
fi

echo "好了。远端仓库里现在就 $AFTER_N 条历史。"

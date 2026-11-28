# Colony

单 HTML 系统：Stem 内核 + 块（petri，源码可改）+ 桌面小应用（miniapp，隔离窗）。

## 目录

| 路径 | 是什么 |
|---|---|
| `colony.html` | 系统本体快照，含 Stem 与全部块的源码。由 `stem.molt` 导出，**可运行** |
| `blocks/*.js` | 每个块的完整源码，一块一个文件，方便 diff 与 code review |
| `apps/*.html` | 桌面小应用（隔离窗里跑的单页），存量的备份 |
| `local/` | 本机守护进程与订阅网关，跑在 4130 / 4135 |
| `tools/squash.sh` | 历史压缩，`git squash` |

## 改了什么、怎么同步

`colony.html` 每次改动都会整体变一次（单文件系统），所以额外导出 `blocks/` 让改动看得清。

改完块之后，把文件同步回仓库：

```bash
# 从运行中的 Colony 导出（agent 里调 stem.molt，或界面上「导出 Stem」）
# 然后
git add -A && git commit -m "..." && git push
```

## 提交习惯

- `git rev-list --count HEAD` 超过 40 就顺手 `git squash` 再推
- `local/sub/.state/` 与 `local/sub/tokens/` 绝不入库（里面是 API Key 和登录 token）

## 小应用不在 colony.html 里

小应用存在浏览器存储（store）里，不进 HTML。清了浏览器数据就没了，从 `apps/*.html` 重新导入即可。

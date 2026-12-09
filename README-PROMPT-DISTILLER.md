# 追问局 · Prompt Distiller RTFC

独立入口：<https://zhenghuaxian-yyds.github.io/prompt-distiller/prompt-distiller/>

兼容旧书签：<https://zhenghuaxian-yyds.github.io/prompt-distiller/prompt-distiller.html?legacy=1>

把一句普通需求，通过 Context、Role、Task、Format 与验收线，提炼成可直接交给 WorkBuddy 执行的 RTFC 完整提示词。

## 使用

1. 输入原始需求。
2. 按 C 语境 → R 角色 → T 任务 → F 格式 → A 验收完成追问。
3. 复制生成的完整提示词，交给 WorkBuddy。

网页数据只保存在当前浏览器的 `localStorage` 中。独立入口拥有自己的 manifest 与 Service Worker，不会覆盖主站的离线缓存。

## V1.2

- 深度接入 RTFC：先补语境，再定义专业角色、核心任务和交付格式。
- 最终提示词按 R / T / F / C 分层组织，并增加 A 验收与逐层执行协议。
- 不同任务类型会给出不同的角色和格式建议。
- 保留历史记录、单项答案修改、完成态恢复和安装到桌面。
- 旧版历史会自动迁移；缺失的角色和格式会明确标记为待确认。

## 文件

- `prompt-distiller/index.html`：完整应用
- `prompt-distiller/manifest.webmanifest`：独立 PWA 配置
- `prompt-distiller/sw.js`：独立离线缓存
- `prompt-distiller/icon.svg`：应用图标

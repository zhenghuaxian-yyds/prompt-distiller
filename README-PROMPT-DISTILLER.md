# 追问局 · Prompt Distiller（保留项目）

> 主入口现已升级为“珠小科”校园问答助手。如需访问原项目，请打开 `prompt-distiller.html?legacy=1`。

把一句普通需求，通过四个关键问题提炼成可直接交给 WorkBuddy 执行的完整提示词。

## 使用

打开 GitHub Pages 地址后：

1. 输入你的原始需求。
2. 回答四个与任务类型匹配的问题。
3. 复制生成的完整提示词，交给 WorkBuddy。

网页数据只保存在当前浏览器的 `localStorage` 中。安装为 PWA 后，曾经访问过的界面和核心功能可以离线使用。

## V1.1

- 自动保存最近 8 份完整提示词，可重新打开或直接复制。
- 结果页四个关键字段均可单独返回修改。
- 刷新后可直接恢复到已完成的 Brief。
- 增加“安装到手机”入口与独立应用模式。

## 文件

- `prompt-distiller.html`：完整应用
- `manifest.webmanifest`：PWA 安装配置
- `sw.js`：离线缓存
- `icon.svg`：应用图标

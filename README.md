# 珠小科 · 珠海科技学院问答助手

一个适配手机与电脑的校园问答页面。输入学校概况、专业、招生、转专业、校园生活或交通相关问题，即可获得带官方出处的整理回答。

## 在线访问

在线访问：[珠小科 · 珠海科技学院问答助手](https://zhenghuaxian-yyds.github.io/prompt-distiller/index.html)

## 功能

- 手机优先的响应式聊天界面
- 带输入框、键入状态和消息入场动画
- 快捷问题、继续追问、复制回答与新建对话
- 最近两次问答保存在浏览器本机
- 可安装为 PWA，并缓存核心页面资源
- 招录与校园数据附学校官网、招生网链接

## 数据说明

学校简介数据截至 2026 年 9 月，招生信息以 2026 年学校官网、招生网公开内容为主要参考。本页面为非官方学习工具，不替代学校正式通知、招生章程或工作人员答复。

## 文件

- `index.html`：珠小科主页面
- `styles.css`：界面、响应式布局与动画
- `app.js`：本地问答知识库和交互逻辑
- `assistant.webmanifest`：手机安装配置
- `sw.js`：离线缓存与旧版本升级
- `assistant-icon.svg`：应用图标

原有“追问局 · Prompt Distiller”保留在 `prompt-distiller.html?legacy=1`，说明见 `README-PROMPT-DISTILLER.md`。

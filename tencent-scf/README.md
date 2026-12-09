# 腾讯云 SCF 部署

这个函数把前端的 `messages` 转发给 DeepSeek，返回完整 JSON。函数不使用 SSE，前端会显示“正在检索资料”，收到完整结果后一次性展示。

## 创建函数

1. 登录腾讯云，进入云函数 SCF。
2. 新建函数，运行环境选择 Node.js 18。
3. 选择空白函数，把 `index.js` 粘贴进去。
4. 执行入口填写 `index.main_handler`。
5. 将函数执行超时时间设置为 `30 秒`，避免默认短超时导致 DeepSeek 请求被中断。
6. 环境变量添加 `DEEPSEEK_API_KEY`，类型选择加密。
7. 可选环境变量：
   - `DEEPSEEK_MODEL=deepseek-chat`
   - `ALLOWED_ORIGINS=https://zhenghuaxian-yyds.github.io`
8. 在函数配置中开启“函数 URL”，请求方法允许 `POST` 和 `OPTIONS`。

## 修改前端

拿到函数 URL 后，把 `ai-config.js` 改成：

```js
window.ZCST_AI_CONFIG = {
  enabled: true,
  endpoint: "https://你的函数URL"
};
```

然后更新 `index.html` 中 `ai-config.js` 和 `app.js` 的版本参数，以及 `sw.js` 的 `CACHE_NAME`。

## 请求格式

```json
{
  "question": "当前问题，兼容 Cloudflare 版本",
  "messages": [
    { "role": "user", "content": "当前问题及近期上下文" }
  ]
}
```

函数始终使用自己的 system prompt，不接受前端传入的 system message。

## 测试

```powershell
curl.exe -X POST "https://你的函数URL" `
  -H "Origin: https://zhenghuaxian-yyds.github.io" `
  -H "Content-Type: application/json" `
  --data-binary '{"messages":[{"role":"user","content":"介绍珠海科技学院"}]}'
```

正常响应：

```json
{ "answer": "..." }
```

不要公开 `DEEPSEEK_API_KEY`，也不要把它写入 `ai-config.js`、GitHub 或前端日志。

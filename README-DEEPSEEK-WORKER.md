# 吉小珠 DeepSeek 代理

这个 Cloudflare Worker 只负责把站内无法命中的问题转发给 DeepSeek，并保证 API Key 不进入 GitHub Pages 前端代码。

## 部署

```powershell
npx wrangler login
npx wrangler deploy
npx wrangler secret put DEEPSEEK_API_KEY
```

执行最后一条命令后，Wrangler 会打开隐藏输入，把 Key 直接写入 Cloudflare 加密环境变量。不要将 Key 写入 `wrangler.toml` 或仓库文件。

可选环境变量：

- `DEEPSEEK_MODEL`：默认 `deepseek-chat`
- `ALLOWED_ORIGIN`：默认 `https://zhenghuaxian-yyds.github.io`

部署完成后，将返回的 `https://<worker-name>.<subdomain>.workers.dev` 填入站点 `ai-config.js` 的 `ZCST_AI_PROXY`，并将 `ZCST_AI_ENABLED` 设为 `true`。

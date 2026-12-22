# 高德地图接入

## 1. 创建 Web 端 Key

登录高德开放平台控制台，创建应用并添加 `Web端（JS API）` Key。

为该 Key 设置域名白名单：

```text
zhenghuaxian-yyds.github.io
```

同时在高德控制台生成对应的“安全密钥”。

高德控制台不接受 `localhost`、`127.0.0.1` 作为正式域名白名单，本地调试如需嵌入地图，应另建测试 Key 或通过正式站点验证。

## 2. 填写前端配置

修改 `amap-config.js`：

```js
window.ZCST_AMAP_CONFIG = {
  enabled: true,
  jsApiKey: "你的 Web端 JS API Key",
  securityJsCode: "你的安全密钥",
  campusKeyword: "珠海科技学院",
  campusAddress: "广东省珠海市金湾区三灶镇安基东路8号"
};
```

JS API Key 和安全密钥会出现在浏览器前端，这是高德 JS API 的使用方式。必须通过高德控制台的域名白名单限制，不能使用高德 Web 服务 REST API 的服务端 Key，也不要把 DeepSeek Key 填到这里。

## 3. 功能

- 首次打开地图时才加载高德 SDK，不拖慢首页
- “校园位置”：对学校地址做地理编码，显示校园标记
- “附近美食”：使用 `AMap.PlaceSearch` 搜索学校周边 3 公里餐饮
- 空间类问答会先查本地校园知识库；未知的“某地点在哪”会查询高德周边 3 公里 POI，并把迷你地图直接嵌入回答气泡
- 找到地点后显示名称、地址、类别、电话、与学校距离和地图标记
- 回答中的高德地图链接会优先打开站内地图
- Key 未配置、加载失败或域名未授权时，自动显示外部高德地图入口

## 4. 发布

修改 `amap-config.js` 后，更新 `index.html` 中的配置和资源版本参数，以及 `sw.js` 的 `CACHE_NAME`。

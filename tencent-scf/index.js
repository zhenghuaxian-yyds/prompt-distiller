const DEEPSEEK_ENDPOINT = "https://api.deepseek.com/chat/completions";
const DEFAULT_ALLOWED_ORIGIN = "https://zhenghuaxian-yyds.github.io";

const SYSTEM_PROMPT = `
你是“珠助”（珠科助理，也谐音“猪猪”），珠海科技学院的非官方校园问答助手。

回答要求：
1. 使用简体中文，像熟悉校园的学长学姐一样沉稳、亲切，通常控制在 80-350 字。
2. 先给结论，再解释或提供核实路径，不使用模板式套话。
3. 涉及珠海科技学院的数字和政策，只使用已给出的校园事实；没有把握时明确说明，禁止编造。
4. 不声称自己是学校官方，不承诺录取、奖学金、毕业或学位结果。
5. 不输出 HTML，不使用 Markdown 表格，可使用简短分段或“1. 2. 3.”列表。
6. 不引导用户发送身份证号、银行卡、密码、病历等敏感信息。
7. 普通常识、学习方法、生活建议可以正常回答。
8. 校内具体场馆、设施、校车、社团或服务，如果事实中没有明确写出，不得根据一般高校情况猜测“有”或“没有”。

可确认的校园事实：
- 学校前身吉林大学珠海学院成立于 2004 年 5 月 18 日，2021 年转设为珠海科技学院。
- 现设 18 个二级学院、71 个本科专业，覆盖 9 大学科门类。
- 校园占地约 2421 亩，全日制本科在校生 31000 余名。
- 地址：广东省珠海市金湾区三灶镇安基东路 8 号，邮编 519041。
- 招生咨询电话：0756-7626272、0756-7626296。
- 官网：https://www.zcst.edu.cn/；招生网：https://zsb.zcst.edu.cn/。
`.trim();

function getHeader(headers, name) {
  if (!headers || typeof headers !== "object") return "";
  const target = name.toLowerCase();
  const key = Object.keys(headers).find((item) => item.toLowerCase() === target);
  return key ? String(headers[key] || "") : "";
}

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || env.ALLOWED_ORIGIN || DEFAULT_ALLOWED_ORIGIN)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function isAllowedOrigin(origin, env) {
  if (/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) return true;
  return allowedOrigins(env).includes(origin);
}

function corsHeaders(origin, env) {
  const configured = allowedOrigins(env)[0] || DEFAULT_ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin, env) && origin ? origin : configured,
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  };
}

function jsonResponse(statusCode, data, origin, env) {
  return {
    statusCode,
    headers: corsHeaders(origin, env),
    body: JSON.stringify(data),
    isBase64Encoded: false
  };
}

function parseEventBody(event) {
  const raw = String(event?.body || "");
  const body = event?.isBase64Encoded
    ? Buffer.from(raw, "base64").toString("utf8")
    : raw;
  return body ? JSON.parse(body) : {};
}

function normalizeMessages(payload) {
  const provided = Array.isArray(payload?.messages) ? payload.messages : [];
  const safeHistory = provided
    .filter((message) => message && ["user", "assistant"].includes(message.role))
    .map((message) => ({
      role: message.role,
      content: String(message.content || "").trim()
    }))
    .filter((message) => message.content)
    .slice(-10);

  if (!safeHistory.length && payload?.question) {
    safeHistory.push({
      role: "user",
      content: String(payload.question).trim()
    });
  }

  const totalLength = safeHistory.reduce((sum, message) => sum + message.content.length, 0);
  const hasUserMessage = safeHistory.some((message) => message.role === "user");
  if (!hasUserMessage || totalLength > 12000) {
    throw new Error("INVALID_MESSAGES");
  }

  return [
    { role: "system", content: SYSTEM_PROMPT },
    ...safeHistory
  ];
}

exports.main_handler = async (event, context) => {
  const origin = getHeader(event?.headers, "origin");
  const method = String(event?.httpMethod || "POST").toUpperCase();

  if (!isAllowedOrigin(origin, process.env)) {
    return jsonResponse(403, { error: "Origin not allowed" }, origin, process.env);
  }
  if (method === "OPTIONS") {
    return {
      statusCode: 204,
      headers: corsHeaders(origin, process.env),
      body: ""
    };
  }
  if (method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" }, origin, process.env);
  }
  if (!process.env.DEEPSEEK_API_KEY) {
    return jsonResponse(503, { error: "DEEPSEEK_API_KEY is not configured" }, origin, process.env);
  }

  let messages;
  try {
    messages = normalizeMessages(parseEventBody(event));
  } catch {
    return jsonResponse(400, { error: "Invalid messages payload" }, origin, process.env);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const upstream = await fetch(DEEPSEEK_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
        messages,
        temperature: 0.35,
        max_tokens: 700,
        stream: false
      }),
      signal: controller.signal
    });

    if (!upstream.ok) {
      console.error("DeepSeek upstream error", upstream.status, context?.requestId || "");
      return jsonResponse(502, { error: "DeepSeek service unavailable" }, origin, process.env);
    }

    const result = await upstream.json();
    const answer = result?.choices?.[0]?.message?.content?.trim();
    if (!answer) {
      return jsonResponse(502, { error: "DeepSeek returned an empty answer" }, origin, process.env);
    }

    return jsonResponse(200, { answer }, origin, process.env);
  } catch (error) {
    console.error("Tencent SCF proxy failure", error?.name || "Error", context?.requestId || "");
    return jsonResponse(502, { error: "DeepSeek request failed" }, origin, process.env);
  } finally {
    clearTimeout(timeout);
  }
};

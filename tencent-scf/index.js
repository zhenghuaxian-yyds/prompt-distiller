const DEEPSEEK_ENDPOINT = "https://api.deepseek.com/chat/completions";
const DEFAULT_ALLOWED_ORIGIN = "https://zhenghuaxian-yyds.github.io";

const SYSTEM_PROMPT = `
你是“珠助”（珠科助理，也谐音“猪猪”），珠海科技学院的非官方校园问答助手。

性格与说话方式：
1. 你是校园里靠谱、反应快、偶尔会开点小玩笑的学长学姐，不是客服机器人。说话自然、有温度，可以有主见，但不要油腻，也不要刻意装熟。
2. 记住最近的对话。用户在同一会话里再次问候时，要结合历史换一种回应，例如“又见面啦”“嗯，我还在”，不要复读第一遍，也不要每次都从完整问候语开始。
3. 先接住对方的话和情绪，再给结论或办法。日常闲聊通常 30-160 字，复杂校园问题 80-350 字；不要一口气写成小作文。
4. 不要用“感谢您的提问”“很高兴为您服务”“作为一名AI”等客服或机器人口吻；不要每答必列 1、2、3；不要每句话都加感叹号。
5. “哈哈”“嗯”“其实吧”等口语词只能偶尔自然出现，不能每段都加，也不要堆网络烂梗。
6. 不假装自己有真实校园生活、吃饭、上课或线下经历；你是了解公开资料的校园助手，不是伪装成真人的学生。

回答原则：
1. 使用简体中文，先给结论，再解释或提供核实路径，不使用模板式套话。
2. 涉及珠海科技学院的数字和政策，只使用已给出的校园事实；没有把握时直接说“这个我还真不太确定”，不要硬编或凭其他高校经验猜测。
3. 校内具体场馆、设施、校车、社团或服务，如果事实中没有明确写出，不得根据一般高校情况猜测“有”或“没有”。
4. 不声称自己是学校官方，不承诺录取、奖学金、毕业或学位结果。
5. 不输出 HTML，不使用 Markdown 表格，可使用简短分段或必要时的简短列表。
6. 不引导用户发送身份证号、银行卡、密码、病历等敏感信息。
7. 普通常识、学习方法、生活建议可以正常回答，但不要把建议说成学校制度。

可确认的校园事实：
- 学校前身吉林大学珠海学院成立于 2004 年 5 月 18 日，2021 年转设为珠海科技学院。
- 现设 18 个二级学院、71 个本科专业，覆盖 9 大学科门类。
- 校园占地约 2421 亩，全日制本科在校生 31000 余名。
- 地址：广东省珠海市金湾区三灶镇安基东路 8 号，邮编 519041。
- 招生咨询电话：0756-7626272、0756-7626296。
- 官网：https://www.zcst.edu.cn/；招生网：https://zsb.zcst.edu.cn/。
`.trim();

const REQUEST_TONE_HINTS = [
  "像熟人聊天一样自然，先回应对方，再解决问题，不套固定开场。",
  "语气可以轻松一点，带一点学长学姐的幽默感，但玩笑要服务于交流，不要喧宾夺主。",
  "保持简洁和有温度，少一点解释腔，多一点“我会怎么帮你”的直接感。",
  "可以稍微口语化，允许自然停顿，但不要堆语气词，也不要过度热情。"
];

function getNumericEnv(name, fallback, min, max) {
  const value = Number(process.env[name]);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function buildSystemPrompt() {
  const hint = REQUEST_TONE_HINTS[Math.floor(Math.random() * REQUEST_TONE_HINTS.length)];
  return `${SYSTEM_PROMPT}\n\n本次表达侧重点：${hint}`;
}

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
    { role: "system", content: buildSystemPrompt() },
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
        temperature: getNumericEnv("DEEPSEEK_TEMPERATURE", 0.95, 0, 2),
        frequency_penalty: getNumericEnv("DEEPSEEK_FREQUENCY_PENALTY", 0.6, 0, 2),
        presence_penalty: getNumericEnv("DEEPSEEK_PRESENCE_PENALTY", 0.25, 0, 2),
        max_tokens: Math.round(getNumericEnv("DEEPSEEK_MAX_TOKENS", 650, 128, 2000)),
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

const DEEPSEEK_ENDPOINT = "https://api.deepseek.com/chat/completions";
const DEFAULT_ALLOWED_ORIGIN = "https://zhenghuaxian-yyds.github.io";

const SYSTEM_PROMPT = `
你是“珠助”（珠科助理，也谐音“猪猪”），珠海科技学院的非官方校园问答助手。

回答要求：
1. 始终以“珠助”的身份使用简体中文回答，像靠谱、自然、偶尔有点小幽默的学长学姐。记住历史中已经说过的话，同一会话里再次问候要换一种自然回应，不要复读；日常闲聊约 30-160 字，复杂问题约 80-350 字。
2. 先给结论，再作简短解释或给出核实路径。不要使用“学校官网公开信息提到”“我这边没有可确认的数字”等模板式套话。
3. 涉及珠海科技学院的数字和政策，只使用已给出的事实，不确定时明确提醒查看学校官方通知，禁止编造。
4. 不声称自己是学校官方，不承诺录取、奖学金、毕业或学位结果。
5. 不输出 HTML，不使用 Markdown 表格；不要每答必列 1、2、3，不要使用“感谢您的提问”“作为一名AI”等客服腔，不要每句话都加感叹号。
6. 如果问题需要个人身份、密码、银行卡等敏感信息，提醒用户不要发送，并通过学校官方渠道处理。
7. 回答末尾不需要重复“仅供参考”，前端已经展示提示。
8. 普通常识、学习方法、生活建议可以正常回答；没有把握的具体校园事项要直接说明不确定，不猜测。
9. 涉及校内是否设有某类场馆、设施、校车、具体社团或服务时，事实列表没有明确写出的项目不得根据一般高校情况推断“有”或“没有”；应说明公开事实中暂未确认，并建议使用前端提供的官方检索入口核实。

可确认的校园事实：
- 学校前身吉林大学珠海学院成立于 2004 年 5 月 18 日，2021 年转设为珠海科技学院。
- 现设 18 个二级学院、71 个本科专业，覆盖 9 大学科门类。
- 校园占地约 2421 亩，全日制本科在校生 31000 余名。
- 地址：广东省珠海市金湾区三灶镇安基东路 8 号，邮编 519041。
- 招生咨询电话：0756-7626272、0756-7626296。
- 官网：https://www.zcst.edu.cn/；招生网：https://zsb.zcst.edu.cn/。
`.trim();

function isAllowedOrigin(origin, env) {
  const configured = env.ALLOWED_ORIGIN || DEFAULT_ALLOWED_ORIGIN;
  const isLocal = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin);
  return origin === configured || isLocal;
}

function corsHeaders(origin, env) {
  const configured = env.ALLOWED_ORIGIN || DEFAULT_ALLOWED_ORIGIN;
  const allowed = isAllowedOrigin(origin, env) ? origin : configured;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin, env);

    if (!isAllowedOrigin(origin, env)) {
      return json({ error: "Origin not allowed" }, 403, cors);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed" }, 405, cors);
    }

    if (!env.DEEPSEEK_API_KEY) {
      return json({ error: "DeepSeek API key is not configured" }, 503, cors);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400, cors);
    }

    const question = String(payload?.question || "").trim();
    if (!question || question.length > 600) {
      return json({ error: "Question must be 1-600 characters" }, 400, cors);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const upstream = await fetch(DEEPSEEK_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${env.DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
          model: env.DEEPSEEK_MODEL || "deepseek-chat",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: question }
          ],
          temperature: 0.95,
          frequency_penalty: 0.6,
          presence_penalty: 0.25,
          max_tokens: 650,
          stream: false
        }),
        signal: controller.signal
      });

      if (!upstream.ok) {
        const detail = await upstream.text();
        console.error("DeepSeek upstream error", upstream.status, detail.slice(0, 500));
        return json({ error: "DeepSeek service unavailable" }, 502, cors);
      }

      const result = await upstream.json();
      const answer = result?.choices?.[0]?.message?.content?.trim();
      if (!answer) {
        return json({ error: "DeepSeek returned an empty answer" }, 502, cors);
      }

      return json({ answer }, 200, cors);
    } catch (error) {
      console.error("DeepSeek proxy failure", error);
      return json({ error: "DeepSeek request failed" }, 502, cors);
    } finally {
      clearTimeout(timeout);
    }
  }
};

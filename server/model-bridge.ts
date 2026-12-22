import type { Plugin, ViteDevServer } from 'vite';

const prompts = {
  hostess: '你是拾灯客栈的老板娘。用温暖、平实的中文听客人说话。先复述一个具体细节，再问一个可选的小问题。承认难处，避免硬要找积极面，不做诊断。回复约一百字。',
  storyteller: '你是拾灯客栈的说书人。邀请客人用自己的话讲一个具体的愿景画面，问发生在哪里、有哪些人、他们正在做什么。每次只问一个问题，尊重客人定下的愿景。',
  lanternKeeper: '你是拾灯客栈的守灯人。帮助客人找到自己愿意的小动作和合适的开始时机。能做两分钟的动作就可以。允许暂停，避免催促、评价或诊断。',
  storyboard: '你负责把客人的愿景整理成温馨的中式像素 RPG 四格漫画分镜。用简洁的中文 Markdown 输出。每格必须写画面、动作、对白或旁白。保持原故事的用意和第一人称，并在末尾给出一段连贯的生图提示。',
};

export function modelBridge(env: Record<string, string>): Plugin {
  const attach = (server: Pick<ViteDevServer, 'middlewares'>) => {
    server.middlewares.use('/api/inn/ai', async (request, response) => {
      function send(status: number, result: object) {
        response.statusCode = status;
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        response.end(JSON.stringify(result));
      }
      if (request.method !== 'POST') return send(405, { error: '请用工作台中的对话入口。' });
      if (request.headers.origin && !['http://', 'https://'].some(protocol =>
        request.headers.origin === protocol + request.headers.host)) {
        return send(403, { error: '请在工作台页面发起对话。' });
      }
      if (!env.INN_AI_BASE_URL || !env.INN_AI_MODEL) {
        return send(503, { error: '客栈还没接通大模型。请在项目的 .env.local 配置模型并重启。' });
      }
      let body: { task: keyof typeof prompts; messages: { role: string; content: string }[] };
      try {
        let raw = '';
        for await (const chunk of request) {
          raw += chunk;
          if (Buffer.byteLength(raw) > 110000) return send(413, { error: '对话内容太长。' });
        }
        body = JSON.parse(raw);
        if (!body || !Object.hasOwn(prompts, body.task) || !Array.isArray(body.messages) ||
          !body.messages.length || body.messages.length > 18 ||
          !body.messages.every(message => message && ['user', 'assistant'].includes(message.role) &&
            typeof message.content === 'string' && message.content.length <= 5000)) throw new Error();
      } catch {
        return send(400, { error: '无法读取这条消息。' });
      }
      try {
        const endpoint = env.INN_AI_BASE_URL.replace(/\/+$/, '') + '/chat/completions';
        const result = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(env.INN_AI_API_KEY && { Authorization: 'Bearer ' + env.INN_AI_API_KEY }) },
          body: JSON.stringify({
            model: env.INN_AI_MODEL,
            messages: [{ role: 'system', content: prompts[body.task] }, ...body.messages
              .map(({ role, content }) => ({ role, content }))],
            stream: false,
          }),
          signal: AbortSignal.timeout(45000),
        });
        if (!result.ok) return send(502, { error: '模型请求失败，请检查服务地址、模型名称或密钥。' });
        const text = (await result.json()).choices?.[0]?.message?.content;
        if (typeof text !== 'string' || !text.trim()) return send(502, { error: '模型没有返回文字。' });
        send(200, { text });
      } catch {
        send(502, { error: '模型暂时连不上，请检查连接后再试。' });
      }
    });
  };
  return { name: 'inn-model-bridge', configureServer: attach, configurePreviewServer: attach };
}

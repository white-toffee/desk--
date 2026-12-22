export const hosts = {
  hostess: { name: '老板娘', intro: '来坐一会儿。今天有什么想说的？' },
  storyteller: { name: '说书人', intro: '如果那件想做的事有了一个开头，会是什么样？' },
  lanternKeeper: { name: '守灯人', intro: '有件事一直没敢开始吗？我们可以一起找一个小开头。' },
};
export type Host = keyof typeof hosts;
export type Message = { role: 'user' | 'assistant'; content: string };

export async function askModel(task: Host | 'storyboard', messages: Message[], signal?: AbortSignal) {
  let response: Response;
  try {
    response = await fetch('./api/inn/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, messages: messages.slice(-18) }),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('连不上对话服务。');
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok || typeof result.text !== 'string') throw new Error(result.error || '对话服务暂时不可用。');
  return result.text as string;
}

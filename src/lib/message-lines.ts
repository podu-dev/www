export function messageLines(message: string): { title: string; sub: string | null } {
  const text = message.trim();
  const m = /^(.+?[.!?])\s+(\S[\s\S]*)$/.exec(text);
  return m ? { title: m[1], sub: m[2] } : { title: text, sub: null };
}

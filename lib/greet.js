/* Emails written by hand or by AI often already start with "Hi Sarah," (or the same in Bangla). The template then
   must not add its own greeting, or the customer sees it twice. */
const HAS_GREETING = /^\s*(?:(?:hi|hello|hey|dear|greetings|salam|assalamu|as-salamu|assalamualaikum|good\s+(?:morning|afternoon|evening|day))(?![\p{L}])|হাই|হ্যালো|হেলো|প্রিয়|প্রিয়|আসসালামু|সালাম|নমস্কার|শুভ\s)/iu;
export function withGreeting(name, body = '') {
  const text = String(body).replace(/^\s+/, '');
  if (HAS_GREETING.test(text)) return text;
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  return `Hi ${first},\n\n${text}`;
}

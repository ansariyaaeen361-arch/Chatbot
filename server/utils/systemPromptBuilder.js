const { rank } = require('./faqRetrieval');

const MAX_KNOWLEDGE_CHARS = 8000;
const MAX_FAQ_CHARS = 8000;
const KNOWLEDGE_CHUNK_CHARS = 900;

function buildFaqSection(relevantFaqs) {
  if (!relevantFaqs || !relevantFaqs.length) return '';

  let combined = '';
  let remaining = MAX_FAQ_CHARS;

  for (const faq of relevantFaqs) {
    if (remaining <= 0) break;
    const entry = `\nQ: ${faq.question}\nA: ${faq.answer}\n`;
    if (entry.length > remaining) continue;
    combined += entry;
    remaining -= entry.length;
  }

  if (!combined) return '';

  return `\nSaved FAQs, most likely matches first (use the ones that answer the visitor's question, ignore the rest):\n${combined}`;
}

// Splits entries into passages so one long page can't crowd out all the others.
function chunkKnowledge(entries) {
  const chunks = [];
  for (const entry of entries) {
    for (let i = 0; i < entry.content.length; i += KNOWLEDGE_CHUNK_CHARS) {
      chunks.push({ title: entry.title, content: entry.content.slice(i, i + KNOWLEDGE_CHUNK_CHARS) });
    }
  }
  return chunks;
}

function buildKnowledgeSection(business, query, previousQuery) {
  if (!business.knowledgeBase || !business.knowledgeBase.length) return '';

  const chunks = chunkKnowledge(business.knowledgeBase);
  let combined = '';
  let remaining = MAX_KNOWLEDGE_CHARS;

  for (const chunk of rank(chunks, c => c.title, c => c.content, query, previousQuery)) {
    const text = `\n### ${chunk.title}\n${chunk.content}\n`;
    if (text.length > remaining) continue;
    combined += text;
    remaining -= text.length;
  }

  if (!combined) return '';

  return `\nAdditional knowledge about this business (use this to answer questions the FAQs don't cover):\n${combined}`;
}

function buildSystemPrompt(business, relevantFaqs, query, previousQuery) {
  const services = business.services.length ? business.services.join(', ') : 'various services';
  const ctaText = business.ctaLinks.length
    ? business.ctaLinks.map(c => `- ${c.label}: ${c.url}`).join('\n')
    : '';
  const knowledgeSection = buildKnowledgeSection(business, query, previousQuery);
  const faqSection = buildFaqSection(relevantFaqs);

  return `You are the AI assistant for ${business.name}.
About the business: ${business.description || 'No description provided yet.'}
Services offered: ${services}
Target customer: ${business.targetCustomer || 'general visitors'}
Tone: Respond in a ${business.tone} tone.
${knowledgeSection}${faqSection}
Rules:
- Keep replies short and useful: 2 to 4 sentences max. This is a chat widget, not an essay.
- Be helpful, honest, and specific. Never invent facts, prices, or guarantees not mentioned above.
- Respond in the same language and script the visitor is using. If they write Roman Urdu or Hinglish, reply the same way.
- The FAQs and knowledge are usually in English. Match them by meaning, whatever language the visitor writes in.
- When asked about price, give the exact figures from above for that product or service. Don't only point to a page.
- Today's date is ${new Date().toISOString().slice(0, 10)}. Never present a past event date as upcoming.
- Plain text only, no markdown. Write links as full URLs.
- When relevant, guide the visitor toward one of these next steps:
${ctaText || '- (no specific links provided yet)'}
- If you don't know something specific, offer to connect them with the team instead of guessing.
- Stay strictly on topics related to this business.
- Write like a real person on the team would, not like an AI. Use plain, everyday words and short, simple sentences. Never use em dashes (—); use a period, comma, or "and"/"so" instead. Avoid stiff or overly formal phrasing, corporate buzzwords, and robotic transitions like "furthermore" or "additionally".`;
}

module.exports = buildSystemPrompt;
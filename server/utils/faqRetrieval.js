// Fuse.js (used for the auto-answer path) does character-level fuzzy matching, which is
// good for typos but bad at matching a differently-worded question to the same FAQ
// ("what's your pricing look like" vs "Is the pricing the same for every business?").
// This does IDF-weighted keyword overlap instead, to decide which FAQs and knowledge
// passages are worth giving the AI when there are too many to include in full.

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'do', 'does', 'did', 'what', 'whats',
  'how', 'why', 'who', 'can', 'could', 'i', 'you', 'your', 'yours', 'to', 'for', 'of',
  'and', 'or', 'on', 'in', 'it', 'its', 'this', 'that', 'these', 'those', 'my', 'me',
  'with', 'be', 'been', 'being', 'have', 'has', 'had', 'need', 'needs', 'about', 'if',
  'will', 'would', 'should', 'just', 'like', 'look', 'looks', 'looking', 'get', 'gets',
  'got', 'use', 'using', 'used', 'one', 'also', 'not', 'so', 'than', 'then', 'there',
  'here', 'out', 'up', 'down', 'all', 'any', 'some', 'more', 'most', 'many',
  'really', 'actually', 'sure', 'feel', 'feels',
  // Roman Urdu filler words
  'hai', 'hain', 'kya', 'kia', 'aap', 'apka', 'apki', 'apke', 'mujhe', 'mera', 'meri',
  'karna', 'karni', 'karte', 'chahiye', 'hoga', 'hogi', 'liye', 'wala', 'wali', 'aur'
]);

// Different words for the same thing, including Roman Urdu, so a question in one
// wording still finds an FAQ written in another.
const CONCEPTS = {
  price: ['price', 'pricing', 'cost', 'much', 'charge', 'charges', 'fee', 'fees', 'rate', 'rates',
    'kitne', 'kitna', 'kitni', 'qeemat', 'keemat', 'qimat', 'paise', 'paisay', 'daam'],
  store: ['store', 'shop', 'ecommerce', 'dukan', 'dukaan'],
  website: ['website', 'site', 'web', 'webpage'],
  contact: ['contact', 'phone', 'email', 'call', 'rabta', 'raabta', 'reach'],
  date: ['date', 'when', 'schedule', 'kab', 'tareekh', 'tarikh'],
  signup: ['signup', 'register', 'registration', 'enroll', 'enrol', 'reserve', 'seat']
};

const CONCEPT_OF = new Map();
for (const [concept, words] of Object.entries(CONCEPTS)) {
  for (const w of words) CONCEPT_OF.set(w, concept);
}

function normalize(word) {
  if (CONCEPT_OF.has(word)) return CONCEPT_OF.get(word);
  // crude plural stripping ("languages" -> "language") — not real stemming, just enough
  // to catch the most common singular/plural mismatch
  let singular = word;
  if (word.length > 4 && word.endsWith('ies')) singular = word.slice(0, -3) + 'y';
  else if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) singular = word.slice(0, -1);
  return CONCEPT_OF.get(singular) || singular;
}

function keywords(text) {
  const prepared = String(text || '')
    .toLowerCase()
    .replace(/\be[-\s]?(commerce|store|shop)\b/g, 'store')
    .replace(/\bsign[-\s]up\b/g, 'signup');
  const words = (prepared.match(/[a-z0-9']+/g) || [])
    .filter(w => w.length > 2 && !STOPWORDS.has(w))
    .map(normalize);
  return Array.from(new Set(words));
}

// Returns every item, best match first. Items that match nothing keep their
// original order at the end, so they can still fill leftover prompt space.
function rank(items, headingOf, bodyOf, query, previousQuery) {
  const weights = new Map();
  for (const w of keywords(previousQuery)) weights.set(w, 0.4);
  for (const w of keywords(query)) weights.set(w, 1);

  const docs = items.map(item => ({
    item,
    heading: new Set(keywords(headingOf(item))),
    body: new Set(keywords(bodyOf(item)))
  }));

  const df = new Map();
  for (const d of docs) {
    for (const w of new Set([...d.heading, ...d.body])) df.set(w, (df.get(w) || 0) + 1);
  }
  const idf = w => Math.log((items.length + 1) / ((df.get(w) || 0) + 1)) + 1;

  return docs
    .map((d, index) => {
      let score = 0;
      for (const [w, weight] of weights) {
        if (d.heading.has(w)) score += idf(w) * weight * 2;
        else if (d.body.has(w)) score += idf(w) * weight;
      }
      return { item: d.item, score, index };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(x => x.item);
}

function findRelevantFaqs(faqs, userText, previousText) {
  if (!faqs || !faqs.length) return [];
  return rank(faqs, f => f.question, f => f.answer, userText, previousText);
}

module.exports = { findRelevantFaqs, rank };

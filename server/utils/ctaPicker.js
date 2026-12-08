// Picks which of the business's CTA buttons fits a reply. Without this every reply got
// the first link, so "how do I contact you?" showed "View Packages".

// Order matters: the first intent found wins. `ask` is matched against what was said,
// `link` against a CTA's label and URL.
const INTENTS = [
  {
    name: 'contact',
    ask: /\bcontact|\bget in touch|\breach (you|out|your|the team)|\b(your|ur) (e-?mail|phone|number|address)|\b(phone number|email address)|\bcall (you|us|your)|\bwhatsapp|\bwhere (are you|r u) (located|based)|\bra?abta|\bnumber (do|den|dein|kya|chahiye)|\bbaat kar/i,
    link: /contact|call|phone|whatsapp|^tel:|mailto:|get in touch/i
  },
  {
    name: 'booking',
    ask: /\bbook(ing)?\b|\bappointment|\bschedule (a|an) (call|meeting|demo)|\bdemo\b|\bconsultation|\bdiscovery call/i,
    link: /book|appointment|schedule|demo|consult|calendly/i
  },
  {
    name: 'signup',
    ask: /\bsign(ing)?[\s-]?up|\bregist|\benrol|\breserve|\bworkshop|\bseat\b|\bfree trial/i,
    link: /sign[\s-]?up|regist|enrol|reserve|workshop|trial|get started/i
  },
  {
    name: 'portfolio',
    ask: /\bportfolio|\bprojects?\b|\bprevious work|\bpast work|\bexamples? of|\bcase stud/i,
    link: /portfolio|project|our work|case stud|gallery/i
  },
  {
    name: 'pricing',
    ask: /\bpric|\bcost|\bhow much|\bpackages?\b|\bplans?\b|\bquote\b|\bkitn[aei]\b|\b(q|k)(ee|i)mat|\bpais[ae]y?\b/i,
    link: /pric|package|plan|quote/i
  },
  {
    name: 'shop',
    ask: /\bbuy\b|\border\b|\bshop\b|\bpurchase/i,
    link: /shop|store|product|order|buy/i
  }
];

function pickCta(ctaLinks, userText, reply) {
  const links = (ctaLinks || []).filter(c => c && c.url);
  if (!links.length) return null;
  const toCta = c => ({ label: c.label, url: c.url });

  // What the visitor asked counts for more than what the reply mentions.
  for (const text of [userText, reply]) {
    for (const intent of INTENTS) {
      if (!intent.ask.test(text || '')) continue;
      const match = links.find(c => intent.link.test(c.label || '') || intent.link.test(c.url));
      if (match) return toCta(match);
      // Someone asking how to reach the team is better served by no button than a wrong one.
      if (intent.name === 'contact' && text === userText) return null;
    }
  }

  return toCta(links[0]);
}

module.exports = { pickCta };

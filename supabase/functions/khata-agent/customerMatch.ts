import type { Customer } from "../../utils/types.ts";

const HONORIFICS = new Set([
  "bhai", "bhaijan", "janab", "sahab", "sahib", "sir", "madam",
  "ne", "nay", "ko", "ka", "ki", "ke", "se",
]);
const BUSINESS_WORDS = new Set([
  "store", "general", "mart", "traders", "trading", "wholesale",
  "wholesaler", "kiryana", "shop", "enterprise", "enterprises",
]);

function words(value: string): string[] {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function coreWords(value: string): string[] {
  return words(value).filter(
    (word) => !HONORIFICS.has(word) && !BUSINESS_WORDS.has(word),
  );
}

/** Match casual mentions such as "Faisal bhai" to "Faisal Store". */
export function matchCustomerMention(
  mention: string,
  customers: Customer[],
): { customer: Customer | null; matches: Customer[] } {
  const mentionWords = coreWords(mention);
  if (!mentionWords.length) return { customer: null, matches: [] };

  const ranked = customers.map((customer) => {
    const full = words(customer.name).join(" ");
    const core = coreWords(customer.name);
    let score = 0;

    if (full === words(mention).join(" ")) score = 100;
    else if (core.join(" ") === mentionWords.join(" ")) score = 90;
    else if (
      mentionWords.every((word) => core.includes(word)) ||
      (mentionWords.length === 1 && core.some((word) => word.startsWith(mentionWords[0])))
    ) score = 70 + mentionWords.length;

    return { customer, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score);

  if (!ranked.length) return { customer: null, matches: [] };
  const best = ranked[0].score;
  const matches = ranked.filter(({ score }) => score === best).map(({ customer }) => customer);
  return { customer: matches.length === 1 ? matches[0] : null, matches };
}

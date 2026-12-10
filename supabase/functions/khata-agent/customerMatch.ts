import type { Customer } from "../../utils/types.ts";

const HONORIFICS = new Set([
  "bhai",
  "bhaijan",
  "janab",
  "sahab",
  "sahib",
  "sir",
  "madam",
  "baji",
  "chacha",
  "uncle",
  "ji",
  "ne",
  "nay",
  "ko",
  "ka",
  "ki",
  "ke",
  "se",
  "wala",
]);

const BUSINESS_WORDS = new Set([
  "store",
  "general",
  "mart",
  "traders",
  "trading",
  "wholesale",
  "wholesaler",
  "kiryana",
  "shop",
  "enterprise",
  "enterprises",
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
    (word) =>
      !HONORIFICS.has(word) &&
      !BUSINESS_WORDS.has(word),
  );
}

function editDistance(a: string, b: string): number {
  const previous = Array.from(
    { length: b.length + 1 },
    (_, i) => i,
  );

  for (let i = 1; i <= a.length; i++) {
    const current = [i];

    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }

    for (let j = 0; j <= b.length; j++) {
      previous[j] = current[j];
    }
  }

  return previous[b.length];
}

/**
 * Match casual mentions such as:
 * "Faisal bhai" -> "Faisal Store"
 * "Faysal" -> "Faisal Store"
 */
export function matchCustomerMention(
  mention: string,
  customers: Customer[],
): { customer: Customer | null; matches: Customer[] } {
  const mentionWords = coreWords(mention);

  if (!mentionWords.length) {
    return { customer: null, matches: [] };
  }

  const ranked = customers
    .map((customer) => {
      const fullWords = words(customer.name);
      const core = coreWords(customer.name);

      let score = 0;

      if (fullWords.join(" ") === words(mention).join(" ")) {
        score = 100;
      } else if (
        core.join(" ") === mentionWords.join(" ")
      ) {
        score = 95;
      } else {
        const allWordsExact = mentionWords.every((word) => core.includes(word));

        const allWordsMatch = mentionWords.every((word) =>
          core.some((candidate) =>
            candidate === word ||
            (word.length >= 4 && candidate.startsWith(word))
          )
        );

        if (allWordsExact) {
          score = core.length === mentionWords.length ? 95 : 85;
        } else if (allWordsMatch) {
          score = 80 + mentionWords.length;
        } else if (mentionWords.length === 1 && mentionWords[0].length >= 5) {
          const distances = core.map((candidate) =>
            editDistance(mentionWords[0], candidate)
          );

          const bestDistance = Math.min(...distances);

          // Permit only small spelling mistakes.
          if (bestDistance <= 1) {
            score = 70 - bestDistance;
          }
        }
      }

      return { customer, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) {
    return { customer: null, matches: [] };
  }

  const bestScore = ranked[0].score;

  const matches = ranked
    .filter(({ score }) => score === bestScore)
    .map(({ customer }) => customer);

  return {
    // Automatically select only an exact, unique match.
    // Partial and fuzzy matches must be confirmed by the shopkeeper.
    customer: matches.length === 1 && bestScore >= 95 ? matches[0] : null,
    matches,
  };
}

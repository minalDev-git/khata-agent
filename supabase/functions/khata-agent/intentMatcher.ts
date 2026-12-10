type FastIntent =
  | "customer_list"
  | "customer_outstanding"
  | "recent_payments";

type FastIntentResult = {
  intent: FastIntent;
  customer_name: null;
};

export function matchFastIntent(
  userInput: string,
): FastIntentResult | null {
  const normalizedInput = userInput
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[?!.,؟،۔]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Customer list: English, Roman Urdu, and Urdu script.
  const asksForCustomerList =
    /\b(all|every)\b.*\bcustomers\b/.test(normalizedInput) ||
    /\b(show|list|display|view)\b.*\bcustomers\b/.test(normalizedInput) ||
    /\bcustomer list\b/.test(normalizedInput) ||
    /\b(sab|tamam)\b.*\b(customers|customer|grahak|grahakon)\b/.test(
      normalizedInput,
    ) ||
    /\b(customers|customer)\b.*\bki list\b/.test(normalizedInput) ||
    /(?:تمام|سب)\s*(?:گاہکوں|گاہک|کسٹمرز|کسٹمر).*(?:فہرست|لسٹ)/u.test(
      normalizedInput,
    ) ||
    /(?:گاہکوں|گاہک|کسٹمرز|کسٹمر).*(?:دکھاؤ|دکھائیں|کی فہرست|کی لسٹ)/u.test(
      normalizedInput,
    );

  // Outstanding balances: only plural/group queries.
  const asksForOutstanding =
    /\bkin\b.*\blog(?:o|on)\b.*\b(udhaar|baqaya|baqi|qarz)\b/.test(
      normalizedInput,
    ) ||
    /\bkis kis\b.*\b(udhaar|baqaya|baqi|qarz)\b/.test(normalizedInput) ||
    /\bkin kin\b.*\b(udhaar|baqaya|baqi|qarz)\b/.test(normalizedInput) ||
    /\bkin\b.*\b(log|logo|logon)\b.*\b(paise|paisa|raqam)\b.*\b(dene|denay)\b/
      .test(
        normalizedInput,
      ) ||
    /کن\s*(?:لوگوں|لوگ|کے).*(?:ادھار|بقایا|باقی|قرض)/u.test(
      normalizedInput,
    ) ||
    /کس\s*کس.*(?:ادھار|بقایا|باقی|قرض)/u.test(normalizedInput) ||
    /کس\s*کس.*(?:پیسے|رقم).*(?:دینے|باقی)/u.test(normalizedInput);

  // Payments received: only plural/group queries.
  const asksForPayments =
    /\bkin\b.*\blog(?:o|on)\b.*\b(paise|paisa|adaigi|payment|payments)\b.*\b(wapas|wapis|diye|kiye|kar)\b/
      .test(
        normalizedInput,
      ) ||
    /\bkis kis\b.*\b(paise|paisa|adaigi|payment|payments)\b/.test(
      normalizedInput,
    ) ||
    /\bkin kin\b.*\b(paise|paisa|adaigi|payment|payments)\b/.test(
      normalizedInput,
    ) ||
    /کن\s*(?:لوگوں|لوگ).*(?:پیسے|رقم|ادائیگی).*(?:واپس|کیے|کروائی|جمع|کی)/u
      .test(
        normalizedInput,
      ) ||
    /کس\s*کس.*(?:پیسے|رقم|ادائیگی).*(?:واپس|کیے|کروائی|جمع|کی)/u.test(
      normalizedInput,
    );
  if (asksForCustomerList) {
    return { intent: "customer_list", customer_name: null };
  }

  if (asksForOutstanding) {
    return { intent: "customer_outstanding", customer_name: null };
  }

  if (asksForPayments) {
    return { intent: "recent_payments", customer_name: null };
  }

  return null;
}

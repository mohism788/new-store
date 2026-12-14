/**
 * Field errors from the API, keyed the way the page names its fields.
 *
 * ASP.NET sends validation problems as { errors: { "NameEn": [...], "Variants[0].Size": [...], "$.price": [...] } }.
 * We keep the first message per field and turn each key into the page's camelCase spelling:
 * "Variants[0].Size" becomes "variants[0].size", "$.price" becomes "price", "req.Email" becomes "email".
 */
export type FieldErrors = Record<string, string>;

const camel = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);

export function normaliseKey(key: string): string {
  let k = key.trim().replace(/^\$\.?/, "");
  k = k.replace(/^(req|request|body|dto)(\.|$)/i, "");
  return k
    .split(".")
    .map((part) => part.replace(/^([^[]+)/, (m) => camel(m)))
    .join(".");
}

/** Turns ASP.NET's wording into something short and plain. */
function friendly(message: string, key: string): string {
  if (/could not be converted|is not valid for|JSON value/i.test(message)) return "Enter a valid number";
  if (/field is required/i.test(message)) return "This is required";
  const len = message.match(/maximum length of '?(\d+)'?/i);
  if (len) return `Keep it under ${len[1]} characters`;
  const min = message.match(/minimum length of '?(\d+)'?/i);
  if (min) return `Use at least ${min[1]} characters`;
  const range = message.match(/must be between (\S+) and (\S+)/i);
  if (range) return Number(range[1]) > 0 && Number(range[1]) < 1 ? "Must be more than 0" : `Use a number from ${range[1]} to ${range[2]}`;
  if (/must match the regular expression/i.test(message)) {
    if (/slug$/i.test(key)) return "Use lowercase letters, numbers and dashes, e.g. cloud-plaid-set";
    if (/colorHex$/i.test(key)) return "Pick a colour";
    return "This doesn't look right";
  }
  if (/not a valid e-?mail/i.test(message)) return "Enter a valid email address";
  return message;
}

/** Reads the "errors" object of a problem response. Unknown or empty keys are dropped. */
export function parseFieldErrors(errors: unknown): FieldErrors {
  const out: FieldErrors = {};
  if (!errors || typeof errors !== "object") return out;
  for (const [rawKey, value] of Object.entries(errors as Record<string, unknown>)) {
    const key = normaliseKey(rawKey);
    const first = Array.isArray(value) ? value[0] : value;
    if (!key || typeof first !== "string" || out[key]) continue;
    out[key] = friendly(first, key);
  }
  return out;
}

/** Puts the cursor in the first field marked invalid and scrolls it into view. Call after the errors render. */
export function focusFirstInvalid(root: ParentNode = document) {
  requestAnimationFrame(() => {
    const el = root.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.focus({ preventScroll: true });
  });
}

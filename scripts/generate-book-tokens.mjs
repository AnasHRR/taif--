/**
 * مولّد رموز روابط الكتب — يحافظ على الرموز الموجودة ويضيف الناقصة فقط.
 *
 * الاستخدام:
 *   npm run tokens
 *
 * - يقرأ معرّفات الكتب من src/data/books.ts
 * - يقرأ الرموز الحالية من src/data/book-tokens.json (إن وُجد)
 * - يولّد رمزاً عشوائياً من 16 حرفاً (‏~95 بت) لكل كتاب بلا رمز
 * - يرفض أي قيمة مكررة أو غير مطابقة للنمط [0-9A-Za-z]{16}
 * - لا يحذف أي رمز موجود ولا يغيّر قيمته
 */
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const booksFile = resolve(root, "src/data/books.ts");
const tokensFile = resolve(root, "src/data/book-tokens.json");

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const TOKEN_LENGTH = 16;
const TOKEN_PATTERN = /^[0-9A-Za-z]{16}$/;
// 256 % 62 = 8 → نرفض القيم >= 248 لضمان توزيع متساوٍ تماماً
const MAX_UNBIASED = 256 - (256 % ALPHABET.length);

/** توليد رمز عشوائي آمن من 16 حرفاً بأخذ عينات رافضة */
function generateToken() {
  let token = "";
  while (token.length < TOKEN_LENGTH) {
    for (const byte of randomBytes(32)) {
      if (byte >= MAX_UNBIASED) continue;
      token += ALPHABET[byte % ALPHABET.length];
      if (token.length === TOKEN_LENGTH) break;
    }
  }
  return token;
}

function readBookIds() {
  const source = readFileSync(booksFile, "utf8");
  const ids = [...source.matchAll(/^\s*id:\s*'([^']+)'/gm)].map((match) => match[1]);
  if (ids.length === 0) throw new Error("No book ids found in src/data/books.ts");
  if (new Set(ids).size !== ids.length) {
    const seen = new Set();
    const duplicates = ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
    throw new Error(`Duplicate book ids in src/data/books.ts: ${duplicates.join(", ")}`);
  }
  return ids;
}

function readExistingTokens() {
  try {
    const parsed = JSON.parse(readFileSync(tokensFile, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

const bookIds = readBookIds();
const existing = readExistingTokens();

// نتحقق من الرموز الموجودة: الصيغة وعدم التكرار
const usedTokens = new Set();
const nextTokens = {};

for (const id of bookIds) {
  const token = existing[id];
  if (typeof token !== "string") continue;
  if (!TOKEN_PATTERN.test(token)) {
    console.warn(`[tokens] Ignoring invalid token for ${id}: ${token}`);
    continue;
  }
  if (usedTokens.has(token)) {
    console.warn(`[tokens] Ignoring duplicated token for ${id}: ${token}`);
    continue;
  }
  usedTokens.add(token);
  nextTokens[id] = token;
}

let generated = 0;
for (const id of bookIds) {
  if (nextTokens[id]) continue;
  let token;
  do {
    token = generateToken();
  } while (usedTokens.has(token));
  usedTokens.add(token);
  nextTokens[id] = token;
  generated += 1;
  console.log(`[tokens] + ${id} → ${token}`);
}

const removed = Object.keys(existing).filter((id) => !bookIds.includes(id));
if (removed.length > 0) {
  console.warn(`[tokens] Tokens kept out (no matching book): ${removed.join(", ")}`);
}

writeFileSync(tokensFile, `${JSON.stringify(nextTokens, null, 2)}\n`, "utf8");
console.log(
  `[tokens] Done: ${bookIds.length} books, ${Object.keys(nextTokens).length} tokens, ${generated} generated, ${bookIds.length - Object.keys(nextTokens).length} missing.`,
);

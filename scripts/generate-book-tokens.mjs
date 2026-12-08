/**
 * يولّد رموزاً عشوائية آمنة لكل كتاب ويخزّنها في src/data/book-tokens.json
 * ------------------------------------------------------------------------
 * - الرمز من 16 حرفاً (A-Z a-z 0-9) = ‏~95 بت من العشوائية، مولّد بـ
 *   crypto.randomBytes() مع رفض القيم خارج المدى لضمان توزيع متساوٍ تماماً.
 * - الرموز تُحفظ ولا تُعاد توليدها: أي رابط سبق مشاركته يبقى صالحاً.
 * - الملف الناتج هو «جدول الرموز» الدائم الذي يحل محل مجموعة MongoDB في
 *   هذا المشروع الثابت (100% بدون قاعدة بيانات).
 *
 * التشغيل:  npm run tokens
 */
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const booksFile = path.join(root, "src/data/books.ts");
const storeFile = path.join(root, "src/data/book-tokens.json");

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const TOKEN_LENGTH = 16;
/** 248 = 4 × 62 — كل بايت فوقه يُرفض لتفادي انحياز التوزيع */
const REJECTION_LIMIT = 248;

function randomToken() {
  let token = "";
  while (token.length < TOKEN_LENGTH) {
    const bytes = randomBytes(TOKEN_LENGTH);
    for (const byte of bytes) {
      if (byte >= REJECTION_LIMIT) continue;
      token += ALPHABET[byte % ALPHABET.length];
      if (token.length === TOKEN_LENGTH) break;
    }
  }
  return token;
}

const source = await readFile(booksFile, "utf8");
const pairs = [...source.matchAll(/id:\s*'([^']+)',\s*slug:\s*'([^']+)'/g)].map(
  ([, id, slug]) => ({ id, slug }),
);

if (pairs.length === 0) {
  throw new Error("لم يُعثر على أي كتاب في src/data/books.ts");
}

const declaredIds = [...source.matchAll(/\bid:\s*'([^']+)'/g)].length;
if (declaredIds !== pairs.length) {
  throw new Error(
    `عدد المعرّفات (${declaredIds}) لا يطابق عدد الكتب المقروءة (${pairs.length}) — تحقق من بنية books.ts`,
  );
}

let existing = {};
try {
  existing = JSON.parse(await readFile(storeFile, "utf8"));
} catch {
  existing = {};
}

const reserved = new Set([
  ...pairs.flatMap(({ id, slug }) => [id, slug]),
  ...Object.values(existing),
]);
const next = {};
const created = [];
const reused = [];

for (const { id } of pairs) {
  if (typeof existing[id] === "string") {
    next[id] = existing[id];
    reused.push(id);
    continue;
  }

  let token;
  do {
    token = randomToken();
  } while (reserved.has(token));

  reserved.add(token);
  next[id] = token;
  created.push(id);
}

const ordered = Object.fromEntries(
  Object.keys(next)
    .sort()
    .map((id) => [id, next[id]]),
);

const duplicates = new Set(Object.values(ordered));
if (duplicates.size !== Object.keys(ordered).length) {
  throw new Error("تعارض في الرموز — لا يمكن المتابعة");
}

await writeFile(storeFile, `${JSON.stringify(ordered, null, 2)}\n`, "utf8");

console.log(
  `✔ ${Object.keys(ordered).length} كتاباً — رموز جديدة: ${created.length}، محفوظة: ${reused.length}`,
);
console.log(`  الملف: ${path.relative(root, storeFile)}`);

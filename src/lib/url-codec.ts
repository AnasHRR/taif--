/**
 * أدوات ترميز آمنة لعناوين URL — الطبقة التي تُحوَّل بها البيانات المشفّرة
 * إلى نص لا يكسر الرابط: Base64 آمن للعناوين (بدون + و / و =) ثم ترميز
 * نسبي (percent-encoding) عند وضعه في الاستعلام.
 */

/** يحوّل بايتات إلى Base64 آمن لعنوان URL: - و _ بدل + و /، وبلا حشو = */
export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  // تتم المعالجة على دفعات حتى لا تتجاوز fromCharCode حدود الوسائط
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** يعكس base64UrlEncode ويعيد البايتات الأصلية، ويرفض أي ترميز غير صالح */
export function base64UrlDecode(value: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]*$/.test(value)) {
    throw new Error("ترميز Base64 غير صالح.");
  }

  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const remainder = normalized.length % 4;
  if (remainder === 1) {
    throw new Error("ترميز Base64 غير صالح.");
  }

  let binary: string;
  try {
    binary = atob(normalized + "=".repeat(remainder === 0 ? 0 : 4 - remainder));
  } catch {
    throw new Error("ترميز Base64 غير صالح.");
  }

  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** ترميز نسبي لمكوّن رابط (مسافة ← %20، العربية ← %D8… إلخ) */
export function encodeUrlComponent(value: string): string {
  return encodeURIComponent(value);
}

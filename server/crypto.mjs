import {
  randomBytes,
  createHash,
  createHmac,
  createCipheriv,
  createDecipheriv,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
export const random = (size = 32) => randomBytes(size).toString("hex");
export const sha = (v) => createHash("sha256").update(v).digest("hex");
export const mac = (key, value) =>
  createHmac("sha256", key).update(value).digest("hex");
export async function hash(password, salt = random(16)) {
  const out = await derive(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return salt + ":" + out.toString("hex");
}
export async function verify(password, stored) {
  const result = await hash(password, stored?.split(":")[0]);
  return Boolean(
    stored &&
    stored.length === result.length &&
    timingSafeEqual(Buffer.from(result), Buffer.from(stored)),
  );
}
export function encrypt(key, value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(value), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}
export function decrypt(key, value) {
  const raw = Buffer.from(value, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]);
}

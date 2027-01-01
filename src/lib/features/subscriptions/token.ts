import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

function sign(id: string) {
  const secret = process.env.TOKEN_SECRET;
  if (!secret) throw new Error("TOKEN_SECRET is not set");
  return createHmac("sha256", secret)
    .update(`unsubscribe:${id}`)
    .digest("base64url");
}

export const unsubscribeToken = (id: string) => `${id}.${sign(id)}`;

export function readUnsubscribeToken(token: string) {
  const [id, signature = ""] = token.split(".");
  const expected = Buffer.from(sign(id));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected)
    ? id
    : null;
}

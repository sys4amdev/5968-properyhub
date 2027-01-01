import assert from "node:assert/strict";
import { test } from "node:test";
import { detectMimeType } from "../src/lib/storage/detect";

const hex = (value: string) => Buffer.from(value, "hex");

test("detects allowed file types from content", () => {
  assert.equal(detectMimeType(hex("89504e470d0a1a0a00")), "image/png");
  assert.equal(detectMimeType(hex("ffd8ffe0")), "image/jpeg");
  assert.equal(detectMimeType(Buffer.from("RIFF0000WEBP")), "image/webp");
  assert.equal(detectMimeType(Buffer.from("%PDF-1.7")), "application/pdf");
  assert.equal(detectMimeType(hex("d0cf11e0a1b11ae1")), "application/msword");
  assert.match(
    detectMimeType(
      Buffer.concat([hex("504b0304"), Buffer.from("word/document.xml")]),
    ) ?? "",
    /wordprocessingml/,
  );
});

test("rejects other content", () => {
  assert.equal(detectMimeType(Buffer.from("<script>alert(1)</script>")), null);
  assert.equal(
    detectMimeType(Buffer.concat([hex("504b0304"), Buffer.from("evil.exe")])),
    null,
  );
  assert.equal(detectMimeType(Buffer.alloc(0)), null);
});

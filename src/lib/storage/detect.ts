const startsWith = (file: Buffer, hex: string) =>
  file.subarray(0, hex.length / 2).toString("hex") === hex;

// The type comes from the file content; the browser's claim is not trusted.
export function detectMimeType(file: Buffer) {
  if (startsWith(file, "89504e470d0a1a0a")) return "image/png";
  if (startsWith(file, "ffd8ff")) return "image/jpeg";
  if (startsWith(file, "52494646") && file.toString("ascii", 8, 12) === "WEBP")
    return "image/webp";
  if (startsWith(file, "255044462d")) return "application/pdf";
  if (startsWith(file, "d0cf11e0a1b11ae1")) return "application/msword";
  if (startsWith(file, "504b0304") && file.includes("word/document.xml")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  return null;
}

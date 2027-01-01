export const PAGE_SIZE = 20;

export function listParams(
  params: Record<string, string | string[] | undefined>,
) {
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const page = Math.min(
    Math.max(Math.trunc(Number(params.page)) || 1, 1),
    10000,
  );
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : undefined;
  return { q, page, like, offset: (page - 1) * PAGE_SIZE };
}

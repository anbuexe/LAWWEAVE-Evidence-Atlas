export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const TEXT_MIME = ["text/plain", "text/markdown", "text/html", "application/json", "text/csv", "application/xml", "text/xml"];
export const isTextual = (mime: string, name: string) => TEXT_MIME.includes(mime) || /\.(txt|md|html?|json|csv|xml)$/i.test(name);

export type DiffLine = { kind: "same" | "added" | "removed"; text: string };
/** Line-level LCS diff between two versions of extracted text. */
export function diffLines(a: string, b: string): DiffLine[] {
  const A = a.split(/\r?\n/), B = b.split(/\r?\n/);
  const n = A.length, m = B.length;
  if (n * m > 4_000_000) return [{ kind: "removed", text: "(document too large for inline comparison)" }];
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i]![j] = A[i] === B[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out: DiffLine[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { out.push({ kind: "same", text: A[i]! }); i++; j++; }
    else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) out.push({ kind: "removed", text: A[i++]! });
    else out.push({ kind: "added", text: B[j++]! });
  }
  while (i < n) out.push({ kind: "removed", text: A[i++]! });
  while (j < m) out.push({ kind: "added", text: B[j++]! });
  return out;
}

/** Temporal status of a provision relative to a reference date (ISO yyyy-mm-dd). */
export function temporalStatus(effective: string | null | undefined, asOf: string): "in_force" | "future" | "unknown" {
  if (!effective) return "unknown";
  return effective > asOf ? "future" : "in_force";
}
export const today = () => new Date().toISOString().slice(0, 10);

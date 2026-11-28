import type { ProductFile } from "./types";

const MAX_BYTES = 900_000;

export const DOCUMENT_ACCEPT =
  ".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.rtf,.odt,.ods,.odp";

export function fileKind(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return "PDF";
  if (["doc", "docx", "rtf", "odt"].includes(ext)) return "Word";
  if (["xls", "xlsx", "csv", "ods"].includes(ext)) return "Excel";
  if (["ppt", "pptx", "odp"].includes(ext)) return "PowerPoint";
  if (ext === "txt") return "Text";
  return "File";
}

export function readDocument(file: File): Promise<ProductFile | { error: string }> {
  if (file.size > MAX_BYTES) {
    return Promise.resolve({ error: "That file is too large to keep in this demo (max 900 KB)." });
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        id: `file-${Date.now()}-${file.name}`,
        name: file.name,
        kind: fileKind(file.name),
        source: "device",
        href: String(reader.result),
        size: file.size,
      });
    reader.onerror = () => resolve({ error: "Could not read that file." });
    reader.readAsDataURL(file);
  });
}

export function githubDocument(url: string): ProductFile | { error: string } {
  const trimmed = url.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { error: "Enter a valid GitHub link." };
  }
  const host = parsed.hostname.toLowerCase();
  const github = host === "github.com" || host.endsWith(".github.com") || host === "raw.githubusercontent.com";
  if (!github) return { error: "Use a github.com link." };
  const name = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "GitHub file");
  return {
    id: `gh-${Date.now()}`,
    name,
    kind: fileKind(name),
    source: "github",
    href: trimmed,
  };
}

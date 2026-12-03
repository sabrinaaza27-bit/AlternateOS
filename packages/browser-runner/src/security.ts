import { readdir, lstat, rm } from 'node:fs/promises';
import { join } from 'node:path';

export function loopbackOrigin(value: string): string {
  const url = new URL(value);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || url.username || url.password || url.pathname !== '/' || url.search || url.hash)
    throw new Error('Only an explicit numeric loopback HTTP origin is authorized.');
  return url.origin;
}
export function redact(value: string): string {
  return value.replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9+/=._-]+/gi, '[redacted credential]')
    .replace(/((?:password|token|authorization|api[_-]?key|secret)\s*[:=]\s*)[^\s,;"'}]+/gi, '$1[redacted]')
    .replace(/\b[A-Z]:[\\/][^\s"'<>]+/gi, '[local path]').slice(0, 1000);
}
export const artifactName = /^(?:screenshot\.png|trace\.zip|step-\d{2}\.png)$/;
export const timelineIdPattern = /^[a-f0-9-]{36}-t\d{2}$/;
export interface ArtifactPolicy { maxBytes: number; retentionMs: number }
export const defaultArtifactPolicy: ArtifactPolicy = { maxBytes: 256 * 1024 * 1024, retentionMs: 7 * 86400000 };

/** Generated direct-child directories only; never follow links or delete outside the artifact root. */
export async function maintainArtifacts(root: string, policy: ArtifactPolicy, protectedIds: string[] = []): Promise<{ bytes: number; removed: string[] }> {
  const entries = await readdir(root, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => { if (error.code === 'ENOENT') return []; throw error; });
  const directories: { id: string; bytes: number; modified: number }[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.isSymbolicLink() || !timelineIdPattern.test(entry.name)) continue;
    const directory = join(root, entry.name);
    let bytes = 0;
    for (const file of await readdir(directory, { withFileTypes: true })) {
      if (file.isSymbolicLink()) continue;
      if (file.isFile()) bytes += (await lstat(join(directory, file.name))).size;
    }
    directories.push({ id: entry.name, bytes, modified: (await lstat(directory)).mtimeMs });
  }
  let bytes = directories.reduce((sum, d) => sum + d.bytes, 0);
  const removed: string[] = [];
  for (const directory of directories.sort((a, b) => a.modified - b.modified)) {
    if (protectedIds.includes(directory.id)) continue;
    if (Date.now() - directory.modified <= policy.retentionMs && bytes <= policy.maxBytes) continue;
    await rm(join(root, directory.id), { recursive: true, force: true });
    bytes -= directory.bytes; removed.push(directory.id);
  }
  if (bytes > policy.maxBytes) throw new Error('Artifact quota exceeded by protected execution evidence.');
  return { bytes, removed };
}

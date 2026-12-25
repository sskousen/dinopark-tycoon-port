/** Storage and file handling: everything stays on the device (IndexedDB). */
import { isGameFile } from './data/files.ts';
export class Store {
  private db!: IDBDatabase; private mem = new Map<string, Uint8Array>(); onError = (_: unknown) => {};
  async open() {
    this.db = await new Promise((ok, no) => { const r = indexedDB.open('dinopark', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    await new Promise<void>((ok, no) => { const r = this.db.transaction('kv').objectStore('kv').openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(); this.mem.set(String(c.key), new Uint8Array(c.value)); c.continue(); }; r.onerror = () => no(r.error); });
    // ask the browser not to evict saved games when space runs low
    void navigator.storage?.persist?.().catch(() => {});
  }
  view(prefix: string) {
    const { mem } = this;
    return {
      get: (n: string) => mem.get(prefix + n.toUpperCase()), names: () => [...mem.keys()].filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length)),
      put: (n: string, d: Uint8Array) => { const k = prefix + n.toUpperCase(), c = d.slice(); mem.set(k, c); this.write(o => o.put(c, k)); },
      remove: (n: string) => { const k = prefix + n.toUpperCase(); mem.delete(k); this.write(o => o.delete(k)); },
    };
  }
  private write(f: (o: IDBObjectStore) => void) { try { const t = this.db.transaction('kv', 'readwrite'); t.onabort = t.onerror = () => this.onError(t.error); f(t.objectStore('kv')); } catch (e) { this.onError(e); } }
}
/** Game files found in the picked files; zip archives are unpacked. */
export async function readPicked(list: Iterable<File>): Promise<Map<string, Uint8Array>> {
  const out = new Map<string, Uint8Array>();
  for (const f of list) {
    const n = f.name.toUpperCase(); if (n.endsWith('.ZIP')) { for (const [k, v] of await unzip(new Uint8Array(await f.arrayBuffer()))) out.set(k, v); continue; }
    if (isGameFile(n) && f.size < 8 << 20) out.set(n, new Uint8Array(await f.arrayBuffer()));
  }
  return out;
}
export async function unzip(b: Uint8Array): Promise<Map<string, Uint8Array>> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Map<string, Uint8Array>(); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('This is not a readable zip file.');
  let p = v.getUint32(e + 16, true); const dec = new TextDecoder('latin1');
  for (let i = v.getUint16(e + 10, true); i > 0 && v.getUint32(p, true) === 0x02014b50; i--) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = dec.decode(b.subarray(p + 46, p + 46 + nl)).split(/[\\/]/).pop()!.toUpperCase();
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); if (!isGameFile(name) || full > 8 << 20) continue;
    const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = b.slice(s, s + size);
    if (method === 0) out.set(name, raw); else if (method === 8) out.set(name, new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())); else throw new Error(`${name} uses a zip method that is not supported.`);
  }
  return out;
}
export async function shareFile(name: string, d: Uint8Array) {
  const shell = (globalThis as { AndroidShell?: { share(n: string, b64: string): void } }).AndroidShell; if (shell) { let b = ''; for (const x of d) b += String.fromCharCode(x); shell.share(name, btoa(b)); return; }
  const f = new File([d.slice()], name, { type: 'application/octet-stream' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/**
 * SHA-256 hashing in a Web Worker, entirely on the device. The file is streamed so progress
 * reflects bytes actually read; the digest itself is computed by Web Crypto. Nothing is sent,
 * stored or logged. Each job can be cancelled (the worker is terminated).
 */

const workerSource = `
self.onmessage = async (e) => {
  const file = e.data;
  try {
    const total = file.size || 1;
    const reader = file.stream().getReader();
    const chunks = [];
    let got = 0, last = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      const p = got / total;
      if (p - last >= 0.02) { last = p; self.postMessage({ type: "progress", p }); }
    }
    const buf = new Uint8Array(got);
    let o = 0;
    for (const c of chunks) { buf.set(c, o); o += c.length; }
    self.postMessage({ type: "progress", p: 1 });
    const d = await crypto.subtle.digest("SHA-256", buf);
    const hex = Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
    self.postMessage({ type: "done", hash: hex });
  } catch (_) {
    self.postMessage({ type: "error" });
  }
};
`;

export const MAX_BYTES = 300 * 1024 * 1024;

export function hashingSupported(): boolean {
  return typeof window !== "undefined" && typeof Worker !== "undefined" && !!window.crypto?.subtle && typeof Blob !== "undefined" && "stream" in Blob.prototype;
}

export type HashJob = { cancel: () => void; promise: Promise<string> };

/** Start hashing one file. `onProgress` gets 0..1 from real bytes read. */
export function hashFile(file: File, onProgress: (p: number) => void): HashJob {
  const url = URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
  const worker = new Worker(url);
  URL.revokeObjectURL(url);
  let settle: { res: (h: string) => void; rej: (e: Error) => void } | null = null;
  const promise = new Promise<string>((res, rej) => (settle = { res, rej }));
  worker.onmessage = (e: MessageEvent<{ type: string; p?: number; hash?: string }>) => {
    if (e.data.type === "progress") onProgress(e.data.p ?? 0);
    else if (e.data.type === "done") {
      settle?.res(e.data.hash ?? "");
      worker.terminate();
    } else {
      settle?.rej(new Error("read"));
      worker.terminate();
    }
  };
  worker.onerror = () => {
    settle?.rej(new Error("read"));
    worker.terminate();
  };
  worker.postMessage(file);
  return {
    promise,
    cancel: () => {
      worker.terminate();
      settle?.rej(new Error("cancelled"));
    },
  };
}

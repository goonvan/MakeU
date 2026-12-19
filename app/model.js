let model;
let progress = 0;
const listeners = new Set();
function update(n) {
  progress = n;
  for (const fn of listeners) fn(n);
}
export function watch(fn) {
  listeners.add(fn);
  fn(progress);
  return () => listeners.delete(fn);
}
async function piece([path, size], signal, report) {
  const url = new URL(path, document.baseURI).href;
  let cache;
  try {
    cache = await window.caches?.open("makeu-model-v1");
  } catch {}
  const hit = await cache?.match(url).catch(() => null);
  if (hit) {
    const data = await hit.arrayBuffer();
    if (data.byteLength === size) {
      report(size);
      return data;
    }
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const stop = () => controller.abort();
    if (signal.aborted) throw Error("network");
    signal.addEventListener("abort", stop);
    let timer = setTimeout(stop, 75000);
    try {
      const r = await fetch(url, {
        signal: controller.signal,
        cache: attempt ? "reload" : "default",
      });
      if (!r.ok) throw Error();
      const reader = r.body.getReader();
      const data = new Uint8Array(size);
      let offset = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        clearTimeout(timer);
        timer = setTimeout(stop, 75000);
        data.set(value, offset);
        offset += value.length;
        report(offset);
      }
      if (offset !== size) throw Error();
      cache?.put(url, new Response(data)).catch(() => {});
      return data;
    } catch {
      if (attempt || signal.aborted) throw Error("network");
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
    }
  }
}
async function unpack(parts) {
  const stream = new Blob(parts)
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).arrayBuffer();
}
async function load(signal) {
  const { FilesetResolver, FaceLandmarker } =
    await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(
    new URL("./wasm", document.baseURI).href,
  );
  let blobURL;
  try {
    let baseOptions = {
      modelAssetPath: new URL("./face.task", document.baseURI).href,
    };
    if (
      window.DecompressionStream &&
      files.wasmBinaryPath.endsWith("/vision_wasm_internal.wasm")
    ) {
      const { vision, face } = __ASSETS__;
      const jobs = [...vision, ...face];
      const total = jobs.reduce((sum, j) => sum + j[1], 0);
      const received = jobs.map(() => 0);
      let done = 0,
        next = 0;
      const data = [];
      async function worker() {
        while (next < jobs.length) {
          const i = next++;
          data[i] = await piece(jobs[i], signal, (bytes) => {
            done += bytes - received[i];
            received[i] = bytes;
            if (!signal.aborted) update(Math.round((95 * done) / total));
          });
        }
      }
      await Promise.all(Array.from({ length: 2 }, worker));
      const [wasm, task] = await Promise.all([
        unpack(data.slice(0, vision.length)),
        unpack(data.slice(vision.length)),
      ]);
      blobURL = URL.createObjectURL(
        new Blob([wasm], { type: "application/wasm" }),
      );
      files.wasmBinaryPath = blobURL;
      baseOptions = { modelAssetBuffer: new Uint8Array(task) };
    }
    if (signal.aborted) throw Error("network");
    update(96);
    const detector = await FaceLandmarker.createFromOptions(files, {
      baseOptions,
      numFaces: 2,
    });
    if (signal.aborted) {
      detector.close();
      throw Error("network");
    }
    update(100);
    return detector;
  } finally {
    if (blobURL) URL.revokeObjectURL(blobURL);
  }
}
export function prepare() {
  if (model) return model;
  update(0);
  const controller = new AbortController();
  let timer;
  model = Promise.race([
    load(controller.signal),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error("network")), 240000);
    }),
  ])
    .catch((e) => {
      controller.abort();
      model = null;
      update(-1);
      throw e;
    })
    .finally(() => clearTimeout(timer));
  return model;
}

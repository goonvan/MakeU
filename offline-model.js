async function load(signal) {
  const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
  const decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const unzip = (s) =>
    new Response(
      new Blob([decode(s)])
        .stream()
        .pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
  update(15);
  const [wasm, face] = await Promise.all([
    unzip(packed.vision),
    unzip(packed.face),
  ]);
  update(72);
  const files = {
    wasmLoaderPath: URL.createObjectURL(
      new Blob([decode(packed.loader)], { type: "text/javascript" }),
    ),
    wasmBinaryPath: URL.createObjectURL(
      new Blob([wasm], { type: "application/wasm" }),
    ),
  };
  try {
    const detector = await FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetBuffer: new Uint8Array(face) },
      numFaces: 2,
    });
    if (signal.aborted) {
      detector.close();
      throw Error("timeout");
    }
    update(100);
    return detector;
  } finally {
    Object.values(files).forEach((url) => URL.revokeObjectURL(url));
  }
}

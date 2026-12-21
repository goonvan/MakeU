import {readFile,writeFile,mkdir,copyFile} from "node:fs/promises";
import {createHash} from "node:crypto";

const url="https://huggingface.co/senty-au/selfie_multiclass_256x256-ONNX/resolve/6db8421a7150ac20558f2c24675078eb3a1a04d0/onnx/model.onnx";
const path="hair-runtime/selfie.onnx";
await mkdir("hair-runtime",{recursive:true});
let bytes=await readFile(path).catch(()=>null);
if(!bytes){
  const response=await fetch(url);
  if(!response.ok) throw Error("Unable to download segmentation model");
  bytes=Buffer.from(await response.arrayBuffer());
}
if(createHash("sha256").update(bytes).digest("hex")!=="35ec1ecd9ee7f85073c99c00020b7f6751b69506eeacf683bc8665f6117f85b0")
  throw Error("Unexpected segmentation model");
await writeFile(path,bytes);
for(const file of ["ort.wasm.min.mjs","ort-wasm-simd-threaded.mjs","ort-wasm-simd-threaded.wasm"])
  await copyFile("node_modules/onnxruntime-web/dist/"+file,"hair-runtime/"+file);
await copyFile("public/mediapipe-license.txt","hair-runtime/Apache-2.0.txt");
await copyFile("node_modules/jpeg-js/LICENSE","hair-runtime/jpeg-license.txt");
await writeFile("hair-runtime/NOTICE.txt","Google MediaPipe Multiclass Selfie Segmentation (Apache 2.0), converted to ONNX by senty-au. "+url+"\nONNX Runtime Web by Microsoft (MIT). https://github.com/microsoft/onnxruntime\n");

await copyFile("ort-LICENSE.txt","hair-runtime/ort-LICENSE.txt");

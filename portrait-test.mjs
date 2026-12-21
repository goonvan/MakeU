import assert from "node:assert/strict";
import {dimensions,composite} from "./portrait.mjs";
assert.deepEqual(dimensions({width:900,height:1200}),[1080,1440]);
assert.deepEqual(dimensions({width:1920,height:1080}),[1920,1080]);
assert.deepEqual(dimensions({width:4096,height:4096}),[1080,1080]);
assert.throws(()=>dimensions({width:512,height:2048}));
const width=1080,height=1080;
const solid=v=>({width,height,data:Buffer.alloc(width*height*4,v)});
const mask={cx:128,cy:128,hair:new Float32Array(65536),face:new Float32Array(65536),lum:new Float32Array(65536)};
for(let i=0;i<65536;i++){
  const x=i%256,y=i>>8;
  if(y<64)mask.hair[i]=1;
  else if(x>64&&x<192&&y<200)mask.face[i]=1;
  mask.lum[i]=(x*101+y*31)%253;
}
const output=composite(solid(111),mask,solid(222),mask);
const at=(x,y)=>output.data[(y*width+x)*4];
assert.equal(at(540,540),111);
assert.equal(at(30,1000),111);
assert.equal(at(540,60),222);
assert.throws(()=>composite(solid(111),mask,solid(222),{...mask,lum:new Float32Array(65536)}),/alignment/);
console.log("portrait aspect, face, background, hair and alignment rejection passed");

import jpeg from "jpeg-js";
import {readFile} from "node:fs/promises";

let runtime;
async function load() {
  const ort=await import("./hair-runtime/ort.wasm.min.mjs");
  ort.env.wasm.numThreads=1;
  const bytes=await readFile(new URL("./hair-runtime/selfie.onnx",import.meta.url));
  const session=await ort.InferenceSession.create(bytes,{logSeverityLevel:3});
  return {session,ort};
}
const N=256, clamp=x=>Math.min(1,Math.max(0,x));
function check(ok){if(!ok)throw Error("alignment")}

export function decode(photo){
  const bytes=Buffer.from(photo.split(",")[1],"base64");
  return jpeg.decode(bytes,{useTArray:true,maxResolutionInMP:4,maxMemoryUsageInMB:128});
}
export function dimensions({width,height}){
  if(Math.min(width,height)<128 || Math.max(width,height)>3*Math.min(width,height)) throw Error("invalid");
  const scale=1080/Math.min(width,height);
  return [Math.round(width*scale),Math.round(height*scale)];
}

// All segmentation and registration stay on the server. The browser never fetches model weights.
export async function segment(image,requireHair=true){
  const {session,ort}=await (runtime??=load());
  const {width,height,data}=image;
  const rgb=new Float32Array(N*N*3), lum=new Float32Array(N*N);
  for(let i=0;i<N*N;i++){
    const x=Math.floor((i%N+.5)*width/N), y=Math.floor(((i>>8)+.5)*height/N);
    const p=(y*width+x)*4;
    for(let c=0;c<3;c++)rgb[3*i+c]=data[p+c]/255;
    lum[i]=(data[p]+2*data[p+1]+data[p+2])/4;
  }
  const input=new ort.Tensor("float32",rgb,[1,N,N,3]);
  const output=(await session.run({input_29:input})).Identity;
  const logits=output.data,hair=new Float32Array(N*N),face=new Float32Array(N*N);
  let n=0,cx=0,cy=0,area=0;
  for(let i=0;i<N*N;i++){
    const p=i*6;
    let max=-Infinity,sum=0;
    for(let j=0;j<6;j++)max=Math.max(max,logits[p+j]);
    for(let j=0;j<6;j++)sum+=Math.exp(logits[p+j]-max);
    hair[i]=Math.exp(logits[p+1]-max)/sum;
    face[i]=Math.exp(logits[p+3]-max)/sum;
    area+=hair[i];
    if(face[i]>.65){cx+=i%N;cy+=i>>8;n++}
  }
  input.dispose();output.dispose();
  check(n>500 && (!requireHair || area>120));
  return {hair,face,lum,cx:cx/n,cy:cy/n,n};
}

// Match local facial contrast, never warp the source portrait. Only the candidate hair moves.
function align(a,b){
  const samples=[];
  for(let y=4;y<252;y+=2)for(let x=4;x<252;x+=2){
    const i=y*N+x;
    if(a.face[i]>.8) samples.push([x-a.cx,y-a.cy,a.lum[i]]);
  }
  let best={score:-1};
  function score(scale,dx,dy){
    let count=0,ab=0,aa=0,bb=0,sa=0,sb=0;
    for(const [x,y,v] of samples){
      const u=Math.round(x*scale+dx),w=Math.round(y*scale+dy);
      if(u<0||u>=N||w<0||w>=N||b.face[w*N+u]<.65)continue;
      const z=b.lum[w*N+u];
      ab+=v*z;aa+=v*v;bb+=z*z;sa+=v;sb+=z;count++;
    }
    if(!count || count<samples.length*.58)return;
    const corr=(count*ab-sa*sb)/Math.sqrt((count*aa-sa*sa)*(count*bb-sb*sb));
    const value=corr-.1*(1-count/samples.length)-.16*Math.abs(1-scale);
    if(value>best.score)best={score:value,scale,dx,dy};
  }
  for(const scale of [1,.95,1.05,.9,1.1])
    for(let y=-18;y<=18;y+=3)for(let x=-18;x<=18;x+=3)score(scale,a.cx+x,a.cy+y);
  // The editor may add headroom around a close-up. Search at the new face scale
  // and crop the hair back into the original frame rather than shrinking the face.
  if(best.score<.78 && b.n && a.n){
    const ratio=Math.sqrt(b.n/a.n);
    for(let k=-4;k<=4;k++){
      const scale=ratio+k*.05;
      if(scale<.34||scale>1.32)continue;
      for(let y=-20;y<=20;y+=4)for(let x=-16;x<=16;x+=4)
        score(scale,b.cx+x,b.cy+y);
    }
  }
  const base=best;
  for(let j=-2;j<=2;j++)for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)
    score(base.scale+j*.01,base.dx+x,base.dy+y);
  check(best.score>.55);
  return best;
}
function sample(arr,x,y,width,stride=1){
  const i=(Math.floor(y)*width+Math.floor(x))*stride;
  const u=x%1,v=y%1,j=i+width*stride;
  return (arr[i]*(1-u)+arr[i+stride]*u)*(1-v)+(arr[j]*(1-u)+arr[j+stride]*u)*v;
}
export function composite(source,a,edited,b,cleanEdges=false){
  const [width,height]=dimensions(source);
  check(Math.abs(edited.width/edited.height*height/width-1)<.025);
  const {scale,dx,dy}=align(a,b);
  const alpha=new Float32Array(N*N);
  let usable=0;
  for(let i=0;i<N*N;i++){
    const x=(i%N-a.cx)*scale+dx, y=((i>>8)-a.cy)*scale+dy;
    if(x<0||y<0||x>=255||y>=255)continue;
    const added=sample(b.hair,x,y,N);
    // Include the old silhouette for removed hair. Only confident new strands can cover skin.
    let coverage=Math.max(a.hair[i],added);
    // A narrow band around the old silhouette and fringe needs the replacement
    // background/forehead too, otherwise the old flyaways remain as a shadow.
    const fringe=cleanEdges && (i>>8)<a.cy-.23*Math.sqrt(a.n)
      && i%N>=2 && i%N<N-2 && i>=2*N && i<N*(N-2);
    if(fringe){
      for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
        coverage=Math.max(coverage,a.hair[i+j*N+k]*(1-.09*(j*j+k*k)));
      }
    }
    // Allow a small contact transition only along hair on the upper forehead.
    let roots=0;
    if((i>>8)<a.cy-.3*Math.sqrt(a.n) && a.face[i]>.5){
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
        const hx=x+k,hy=y+j;
        if(hx>=0&&hy>=0&&hx<255&&hy<255)roots=Math.max(roots,sample(b.hair,hx,hy,N));
      }
    }
    const contact=clamp((roots-.8)*5)*.18;
    coverage=Math.max(coverage,contact*.55+.15*(contact>0));
    const protect=fringe?0:clamp((a.face[i]-.12)*2)*clamp((.96-added)*5)*(1-contact);
    alpha[i]=clamp((coverage-.15)/.55)*(1-protect);
    usable+=alpha[i]*added;
  }
  check(usable>100);
  const data=Buffer.alloc(width*height*4,255);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=(x+.5)/width,v=(y+.5)/height;
    const sx=Math.min(source.width-1.001,Math.max(0,u*source.width-.5));
    const sy=Math.min(source.height-1.001,Math.max(0,v*source.height-.5));
    const ex=Math.round(((u*N-.5-a.cx)*scale+dx+.5)*edited.width/N-.5);
    const ey=Math.round(((v*N-.5-a.cy)*scale+dy+.5)*edited.height/N-.5);
    let mask=ex<0||ey<0||ex>=edited.width||ey>=edited.height?0:
      sample(alpha,Math.min(254.999,Math.max(0,u*N-.5)),Math.min(254.999,Math.max(0,v*N-.5)),N);
    // Refine uncertain hair boundaries using full-resolution color edges.
    // Weight nearby matte samples by the edited hair's actual color continuity.
    if(mask>.01 && mask<.99 && v*N<a.cy-.3*Math.sqrt(a.n)){
      const center=(ey*edited.width+ex)*4;
      let sum=0,weight=0;
      for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
        const mx=Math.round(u*N-.5)+ox,my=Math.round(v*N-.5)+oy;
        if(mx<0||my<0||mx>=N||my>=N)continue;
        const px=Math.round(((mx-a.cx)*scale+dx+.5)*edited.width/N-.5);
        const py=Math.round(((my-a.cy)*scale+dy+.5)*edited.height/N-.5);
        if(px<0||py<0||px>=edited.width||py>=edited.height)continue;
        const pos=(py*edited.width+px)*4;
        let difference=0;
        for(let c=0;c<3;c++)difference+=(edited.data[pos+c]-edited.data[center+c])**2;
        const w=Math.exp(-difference/1800-(ox*ox+oy*oy)/2);
        sum+=alpha[my*N+mx]*w;weight+=w;
      }
      if(weight>1e-6)mask=.25*mask+.75*sum/weight;
    }
    const p=(y*width+x)*4,q=(ey*edited.width+ex)*4;
    const j=(Math.floor(sy)*source.width+Math.floor(sx))*4,k=j+source.width*4;
    const fx=sx%1,fy=sy%1;
    for(let c=0;c<3;c++){
      const s=source.data;
      const orig=((1-fx)*s[j+c]+fx*s[j+4+c])*(1-fy)+((1-fx)*s[k+c]+fx*s[k+4+c])*fy;
      data[p+c]=Math.round(mask?orig*(1-mask)+mask*edited.data[q+c]:orig);
    }
  }
  return {width,height,data};
}
export function encode(image){
  return "data:image/jpeg;base64,"+jpeg.encode(image,92).data.toString("base64");
}

// Transfer low-frequency tone only. Never replace facial geometry or fine texture.
export function naturalFinish(source,a,edited,b){
  const [width,height]=dimensions(source);
  const {scale,dx,dy,score}=align(a,b);
  check(score>.68);
  const rgb=new Float32Array(N*N*3), smooth=new Float32Array(rgb.length);
  const channels=[0,1,2].map(c=>edited.data.subarray(c));
  const limit=(x,max)=>Math.max(-max,Math.min(max,x));
  for(let i=0;i<N*N;i++){
    const x=i%N,y=i>>8;
    const u=(x-a.cx)*scale+dx,v=(y-a.cy)*scale+dy;
    if(a.face[i]<.6||u<0||v<0||u>=255||v>=255||sample(b.face,u,v,N)<.65)continue;
    const src=4*(Math.floor((y+.5)*source.height/N)*source.width+Math.floor((x+.5)*source.width/N));
    const ex=Math.min(edited.width-1.001,Math.max(0,(u+.5)*edited.width/N-.5));
    const ey=Math.min(edited.height-1.001,Math.max(0,(v+.5)*edited.height/N-.5));
    const delta=c=>sample(channels[c],ex,ey,edited.width,4)-source.data[src+c];
    const r=delta(0),g=delta(1),blue=delta(2);
    const lum=(r+2*g+blue)/4;
    // Reject large changes such as shifted catchlights, painted lashes and new shadows.
    const weight=clamp((75-Math.abs(lum))/45);
    const tone=limit(lum*.65,10);
    rgb[3*i]=weight*(tone+limit((r-lum)*.38,3));
    rgb[3*i+1]=weight*(tone+limit((g-lum)*.38,3));
    rgb[3*i+2]=weight*(tone+limit((blue-lum)*.38,3));
  }
  for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){
    const i=y*N+x;
    if(a.face[i]<.6)continue;
    for(let c=0;c<3;c++){
      let sum=0;
      for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++)
        sum+=rgb[3*(i+j*N+k)+c]*(3-Math.abs(j))*(3-Math.abs(k));
      smooth[3*i+c]=sum/81*clamp((a.face[i]-.6)*3);
    }
  }
  const data=Buffer.alloc(width*height*4,255);
  const orig=[0,1,2].map(c=>source.data.subarray(c)),tint=[0,1,2].map(c=>smooth.subarray(c));
  const coord=(u,n)=>Math.min(n-1.001,Math.max(0,u*n-.5));
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=(x+.5)/width,v=(y+.5)/height;
    for(let c=0;c<3;c++){
      const base=sample(orig[c],coord(u,source.width),coord(v,source.height),source.width,4);
      const shift=sample(tint[c],coord(u,N),coord(v,N),N,3);
      data[(y*width+x)*4+c]=Math.round(Math.max(0,Math.min(255,base+shift)));
    }
  }
  return {width,height,data};
}

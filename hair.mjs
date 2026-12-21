// One vocabulary for the UI and server. Only validated indices reach the prompts.
export const fields = {
  length: [["长度","Length"],["保留原长","Keep length"],["精灵短发","Pixie"],["齐耳","Ear length"],["齐下巴","Chin length"],["锁骨","Collarbone"],["过肩","Below shoulders"],["及胸","Chest length"],["及腰","Waist length"]],
  texture: [["直卷","Texture"],["保留原状","Keep texture"],["自然直","Natural straight"],["柔顺直","Sleek straight"],["卷发","Curly"]],
  curl: [["卷度","Curl pattern"],["发尾微弯","Soft C ends"],["松弛大卷","Loose waves"],["水波纹","S waves"],["中卷","Medium curls"],["羊毛卷","Tight curls"]],
  layers: [["层次","Layers"],["保持原样","Keep layers"],["一刀切","Blunt cut"],["低层次","Low layers"],["中层次","Medium layers"],["高层次","High layers"],["羽毛层次","Feathered layers"]],
  bangs: [["刘海","Fringe"],["保持原样","Keep fringe"],["无刘海","No bangs"],["八字刘海","Curtain bangs"],["齐刘海","Blunt bangs"],["空气刘海","Wispy bangs"],["法式刘海","French bangs"],["斜刘海","Side bangs"],["眉上刘海","Micro bangs"]],
  color: [["底色","Base color"],["原发色","Original hue"],["黑茶","Black tea","#2f2424"],["可可棕","Cocoa brown","#684538"],["奶茶","Milk tea","#b38d6e"],["亚麻","Flaxen","#baaa84"],["金色","Blonde","#e3bd80"],["铜橘","Copper","#b46136"],["莓果红","Berry red","#81394a"],["雾紫","Muted violet","#77627e"],["灰蓝","Slate blue","#526479"]],
  depth: [["深浅","Depth"],["保持","Unchanged"],["深","Dark"],["中深","Medium dark"],["中浅","Medium light"],["浅","Light"]],
  tone: [["冷暖","Tone"],["保持","Unchanged"],["冷调","Cool"],["中性","Neutral"],["暖调","Warm"]],
  highlights: [["挑染","Highlights"],["保持","Keep highlights"],["无挑染","No highlights"],["细丝挑染","Babylights"],["挂耳染","Behind the ears"],["面部轮廓染","Face framing"],["渐变扫染","Balayage"]],
  accent: [["挑染色","Highlight shade"],["浅金","Champagne","#e2c79b"],["焦糖","Caramel","#b4784a"],["银灰","Silver","#acaeb7"],["玫瑰粉","Rose","#ce8187"],["薰衣草","Lavender","#a491bd"],["海蓝","Blue","#40799e"]]
};
export const defaults = Object.fromEntries(Object.keys(fields).map(k=>[k,0]));
export function visible(k, values) {
  if(k==="curl") return values.texture===3;
  if(k==="accent") return values.highlights>=2;
  return true;
}
export function brief(hair) {
  if(hair?.mode==="auto") return "Recommend ONE coherent hairstyle and color suited to the visible face framing, proportions, features and visual style.";
  if(hair?.mode!=="custom") throw Error("invalid");
  const choices=[];
  for(const [k, [title,...options]] of Object.entries(fields)){
    const i=hair[k];
    if(!Number.isInteger(i)||i<0||i>=options.length) throw Error("invalid");
    if(visible(k,hair)) choices.push(title[1]+" = "+options[i][1]);
  }
  if(!Object.keys(fields).some(k=>visible(k,hair)&&hair[k]>0)) throw Error("invalid");
  return "Follow this exact custom design, preserving unspecified details. Explicit changes take precedence over retained details. "+choices.join("; ");
}

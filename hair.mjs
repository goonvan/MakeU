// One vocabulary for the UI and server. Only validated indices reach the prompts.
export const fields = {
  length: [["长度","Length"],["保留原长","Keep length"],["精灵短发","Pixie"],["齐耳","Ear length"],["齐下巴","Chin length"],["锁骨","Collarbone"],["过肩","Below shoulders"],["及胸","Chest length"],["及腰","Waist length"]],
  texture: [["直卷","Texture"],["保持原状","Keep texture"],["直发","Straight"],["卷发","Curly"]],
  ends: [["发尾形态","Ends"],["自然垂落","Natural fall"],["内扣","Turned in"],["外翻","Flipped out"]],
  size: [["卷度大小","Curl size"],["大","Large"],["中","Medium"],["小","Small"]],
  strength: [["卷度强弱","Curl definition"],["自然","Natural"],["明显","Defined"],["紧密","Tight"]],
  position: [["卷曲位置","Curl placement"],["发尾","Ends"],["中段","Mid-lengths down"],["全头","Root to tip"]],
  part: [["分缝","Part"],["保持原样","Keep part"],["中分","Center"],["偏分","Side"],["无明显发缝","No visible part"]],
  layers: [["层次","Layers"],["保持原样","Keep layers"],["一刀切","Blunt cut"],["低层次","Low layers"],["中层次","Medium layers"],["高层次","High layers"],["羽毛层次","Feathered layers"]],
  bangs: [["刘海","Fringe"],["保持原样","Keep fringe"],["无刘海","No bangs"],["八字刘海","Curtain bangs"],["齐刘海","Blunt bangs"],["空气刘海","Wispy bangs"],["法式刘海","French bangs"],["斜刘海","Side bangs"],["眉上刘海","Micro bangs"]],
  color: [["色系","Color family"],["原发色","Original hue"],["黑茶","Black tea","#2f2424"],["可可棕","Cocoa brown","#684538"],["奶茶","Milk tea","#b38d6e"],["亚麻","Flaxen","#baaa84"],["金色","Blonde","#e3bd80"],["铜橘","Copper","#b46136"],["莓果红","Berry red","#81394a"],["雾紫","Muted violet","#77627e"],["灰蓝","Slate blue","#526479"]],
  depth: [["深浅","Depth"],["保持","Unchanged"],["深","Dark"],["中深","Medium dark"],["中浅","Medium light"],["浅","Light"]],
  tone: [["冷暖","Tone"],["保持","Unchanged"],["冷调","Cool"],["中性","Neutral"],["暖调","Warm"]],
  highlights: [["染色形式","Color technique"],["保持","Unchanged"],["全头染","All-over color"],["细丝挑染","Babylights"],["挂耳染","Behind the ears"],["面部轮廓染","Face framing"],["渐变扫染","Balayage"],["发尾染","Dip dye"],["渐变染","Ombre"]],
  accent: [["挑染色","Highlight shade"],["浅金","Champagne","#e2c79b"],["焦糖","Caramel","#b4784a"],["银灰","Silver","#acaeb7"],["玫瑰粉","Rose","#ce8187"],["薰衣草","Lavender","#a491bd"],["海蓝","Blue","#40799e"]]
};
export const defaults = Object.fromEntries(Object.keys(fields).map(k=>[k,0]));
export function visible(k, values) {
  if(k==="ends") return values.texture===1;
  if(["size","strength","position"].includes(k)) return values.texture===2;
  if(k==="accent") return values.highlights>=2;
  return true;
}
export function brief(hair,men=false) {
  const choicesByField=men?mensFields:fields;
  if(hair?.mode==="auto") return "Recommend ONE coherent hairstyle and color suited to the visible face framing, proportions, features and visual style.";
  if(hair?.mode!=="custom") throw Error("invalid");
  const choices=[];
  for(const [k, [title,...options]] of Object.entries(choicesByField)){
    const i=hair[k];
    if(!Number.isInteger(i)||i<0||i>=options.length) throw Error("invalid");
    if(visible(k,hair)) choices.push(title[1]+" = "+options[i][1]);
  }
  if(!Object.keys(fields).some(k=>visible(k,hair)&&hair[k]>0)) throw Error("invalid");
  return "Follow this exact custom design, preserving unspecified details. Explicit changes take precedence over retained details. "+choices.join("; ");
}

// IDs are shared by gallery favorites and the diagnostic recommendation.
export const hairstyles=[
  ["层次精灵短发","Layered pixie",{length:1,texture:1,layers:4,bangs:6,part:2,color:1}],
  ["齐颌一刀切","Blunt bob",{length:3,texture:1,layers:1,bangs:1,part:1,color:1}],
  ["空气感锁骨发","Airy lob",{length:4,texture:1,ends:1,layers:2,bangs:4,color:2}],
  ["羽毛外翻发","Feathered flip",{length:5,texture:1,ends:2,layers:5,bangs:2,part:1,color:2,tone:3}],
  ["冷棕长直发","Ash straight",{length:6,texture:1,layers:2,bangs:1,part:1,color:2,tone:1}],
  ["焦糖大波浪","Caramel waves",{length:6,texture:2,position:1,part:1,bangs:2,layers:3,color:2,tone:3,highlights:5,accent:1}],
  ["法式短卷","French curls",{length:3,texture:2,size:1,strength:1,position:2,bangs:5,part:3,color:2}],
  ["蓬松羊毛卷","Curly shag",{length:4,texture:2,size:2,strength:2,position:2,bangs:4,part:3,layers:4,color:2}],
  ["铜橘偏分卷","Copper waves",{length:6,texture:2,position:0,part:2,layers:3,bangs:1,color:6,tone:3,highlights:1}],
  ["银灰轮廓染","Silver framing",{length:6,texture:1,part:1,bangs:1,color:1,tone:1,highlights:4,accent:2}]
];
export const preset=(id,men=false)=>({...defaults,...hairCatalog(men)[id]?.[2],mode:"custom"});

export const mensFields={...fields,
 length:[fields.length[0],fields.length[1],["寸头","Buzz cut"],["短发","Short crop"],["中短发","Medium short"],["齐耳","Ear length"],["齐下巴","Chin length"],["齐肩","Shoulder length"],["长发","Long"]],
 bangs:[fields.bangs[0],fields.bangs[1],["露额","Open forehead"],["前刺","Spiky quiff"],["碎盖","Textured fringe"],["逗号刘海","Comma fringe"],["微分刘海","Curtains"],["侧梳","Side swept"],["背梳","Brushed back"],["凯撒短刘海","Caesar short straight blunt fringe"],["微分碎盖","Slightly parted textured fringe"]],
 layers:[...fields.layers,["低渐变","Low fade"],["中渐变","Mid fade"],["高渐变","High fade"],["狼尾层次","Wolf mullet"]],
 color:[...fields.color,["银灰","Silver grey","#a5abb1"]]};
const mensHair=[
 ["利落寸头","Buzz cut",{length:1,part:3,color:1}],
 ["渐变前刺","Spiky fade",{length:2,bangs:2,layers:7,color:1}],
 ["栗棕碎盖","Textured crop",{length:3,bangs:3,layers:3,color:2}],
 ["三七侧分","Side part",{length:3,bangs:6,part:2,color:1}],
 ["复古背头","Pompadour",{length:3,bangs:7,layers:6,color:1}],
 ["韩式微分","Curtains",{length:4,part:1,bangs:5,layers:2,color:1}],
 ["蓬松纹理烫","Soft perm",{length:4,texture:2,size:1,strength:1,position:2,color:2}],
 ["层次狼尾","Wolf mullet",{length:4,layers:9,bangs:5,color:1}],
 ["银灰短碎","Silver crop",{length:2,layers:4,bangs:3,color:10}],
 ["中长自然卷","Wavy flow",{length:5,part:2,layers:3,texture:2,color:1}],
 ["凯撒短寸","Caesar crop",{length:2,bangs:8,part:3,layers:7,texture:1,color:1}],
 ["法式短碎","French crop",{length:2,bangs:3,layers:6,part:3,color:1}],
 ["微分碎盖","Split fringe",{length:3,bangs:9,part:2,layers:3,texture:2,size:0,strength:0,position:0,color:1}],
 ["中分鲍勃头","Center-part bob",{length:5,part:1,texture:1,ends:1,layers:1,color:1}],
 ["后梳流动发","Bro flow",{length:5,texture:2,bangs:7,layers:3,position:1,color:1}]
];
export const hairCatalog=men=>men?mensHair:hairstyles;

export const mensHotHair=[12,11,10,5,6,7,13,14,9,0];
export const mensOtherHair=mensHair.map((_,i)=>i).filter(i=>!mensHotHair.includes(i));

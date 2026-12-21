// Stable IDs 0–5 keep previously saved favorites and older clients working.
export const classics = [
  ["清透裸妆","Rose Veil","dewy rose blush and nude lips"],
  ["复古红唇","Vintage Rouge","retro deep red lip and subtle cat eye"],
  ["摩卡烟熏","Mocha Smoke","mocha smoky eyes and caramel lips"],
  ["冰透微光","Frosted Lilac","icy lilac shimmer eyes and glossy pink lips"],
  ["暖阳珊瑚","Coral Sun","warm coral blush and satin lips"],
  ["上扬猫眼","Cat Eye","lifted black cat eye and sheer pink lips"]
];
// The order is editorial, not an estimate of cross-platform market share.
export const featured = [
  ["可可妆","Cocoa","warm cocoa satin complexion, softly blended chestnut lids, roasted cinnamon cheeks, glossy cocoa-brown lips","栗棕眼影 · 肉桂腮红 · 可可缎光唇","Chestnut eyes, cinnamon blush, satin cocoa lips"],
  ["粉彩妆","Pastel","pastel lilac and baby blue eyeshadow washed softly across lids, soft pink cheeks and translucent candy-pink gloss","粉蓝淡紫眼影 · 轻雾粉颊 · 水亮唇","Lilac and blue eyes, soft pink blush, gloss"],
  ["淡颜清冷妆","Cool Minimal","sheer luminous skin, feathered ash brows, subtle cool taupe shading, restrained cool pink cheeks and muted mauve lips","灰调毛流眉 · 冷粉薄腮红 · 雾玫瑰唇","Ash brows, cool pink blush, mauve lips"],
  ["轻烟熏妆","Soft Smoke","soft diffused graphite shadow tight to upper and lower lash lines, softly elongated outer corners, understated blush and muted rose nude lips","炭灰晕染 · 柔焦眼尾 · 低饱和裸唇","Diffused charcoal eyes and a rose nude lip"],
  ["千金妆","Golden Glam","polished satin skin, champagne gold eyelid shimmer, clean fine eyeliner, subtle sculpted cheeks and a precise velvet red lip","香槟金眼妆 · 细眼线 · 丝绒红唇","Champagne gold lids, fine liner, velvet red lips"],
  ["伪素颜妆","Barely There","skin-matched spot concealing only, retain pores and freckles, naturally groomed brows, subtle brown tightlining and barely tinted balm, no obvious contour","局部遮瑕 · 自然毛流 · 润色唇膏","Spot concealer, natural brows, tinted balm"],
  ["狼系亚裔妆","Wolf Wing","bold elongated upward graphic black wings, angular charcoal brows, defined cool contour and outlined nude brown lips. Preserve eye anatomy and skin tone","上挑长眼线 · 冷调修容 · 棕调唇线","Graphic wings, cool contour, brown lip liner"],
  ["兔系妆","Bunny Blush","fluffy curled lashes, soft rounded rosy eyeshadow, bright strawberry blush below eyes sweeping across nose and a glossy berry gradient lip","卷翘睫毛 · 草莓眼下腮红 · 莓果唇","Curled lashes, strawberry blush, berry tint"],
  ["洛可可妆","Rococo","romantic powder pink lids, delicate pearl dots around outer eyes, petal pink blush and a satin rosebud lip; no wardrobe changes","珍珠点缀 · 花瓣粉腮红 · 玫瑰唇","Pearl accents, petal blush, rosebud lips"],
  ["十二花神妆","Flower Goddess","Chinese peony-inspired makeup with delicate red petal shapes painted at outer eyes, a small red floral huadian between the brows and a vermilion lip. No hair ornaments","花瓣眼尾 · 眉心花钿 · 朱红唇","Petal liner, floral huadian, vermilion lips"]
];
export const looks = [...classics,...featured];
export const trendingIds = featured.map((_,i)=>classics.length+i);
export const classicIds = classics.map((_,i)=>i);

export const cosmetics={
  finish:[["底妆","Base"],["轻透水光","Dewy"],["柔焦半哑光","Soft satin"],["丝绒雾面","Velvet matte"]],
  brow:[["眉形","Brows"],["自然毛流","Feathered"],["柔和弯眉","Soft arch"],["平直眉","Straight"],["上挑眉","Lifted"]],
  shadow:[["眼影","Eyeshadow"],["大地棕","Earthy brown","#94694b"],["玫瑰粉","Rose","#d78295"],["冷灰紫","Mauve","#927994"],["香槟金","Champagne","#d3ac73"],["烟熏灰","Smoke","#61565f"]],
  liner:[["眼线","Eyeliner"],["内眼线","Tightline"],["自然延长","Soft extension"],["上挑猫眼","Cat eye"],["微垂眼线","Downturned"]],
  blush:[["腮红","Blush"],["蜜桃橘","Peach","#f39d7a"],["草莓粉","Strawberry","#ed859b"],["杏仁棕","Almond","#b67762"],["淡紫","Lilac","#c696ca"]],
  lips:[["唇色","Lips"],["裸杏","Apricot","#d49382"],["豆沙","Dusty rose","#ae6472"],["番茄红","Tomato red","#c94233"],["莓果","Berry","#972f57"],["红棕","Brick","#943c30"]],
  gloss:[["唇妆质地","Lip finish"],["水光","Glossy"],["缎光","Satin"],["哑光","Matte"]],
  contour:[["修容","Contour"],["轻柔","Soft"],["立体","Sculpted"],["不修容","None"]],
  intensity:[["妆感","Intensity"],["清淡","Sheer"],["日常","Everyday"],["浓郁","Bold"]]
};
export function makeupBrief(values,men=false){
  const options=men?mensCosmetics:cosmetics;
  if(!values || typeof values!=="object" || Array.isArray(values))throw Error("invalid");
  const entries=Object.entries(values);
  if(!entries.length)throw Error("invalid");
  return entries.map(([k,i])=>{
    if(!Object.hasOwn(options,k)||!Number.isInteger(i)||i<1||i>=options[k].length)throw Error("invalid");
    return options[k][0][1]+" = "+options[k][i][1];
  }).join("; ");
}

const mensLooks=[
 ["清透伪素颜","Bare skin","Invisible spot concealer, natural brushed brows, clear lip balm","局部遮瑕 · 原生眉 · 透明润唇"],
 ["利落通勤妆","Office polish","Soft matte T-zone, defined straight brows, muted lip balm","柔雾控油 · 平直眉 · 裸色润唇"],
 ["阳光运动妆","Sunlit bronze","Warm bronze cheek tint, healthy satin glow, textured brows","暖棕颊彩 · 自然光泽 · 毛流眉"],
 ["正装轮廓妆","Black tie","Velvet matte skin, sculpted cheek shadows, crisp brow tails","丝绒底妆 · 颧下修容 · 利落眉尾"],
 ["炭黑烟熏妆","Charcoal smoke","Smudged charcoal liner, smoky lids, muted nude lips","炭黑眼线 · 雾感眼窝 · 裸唇"],
 ["蜜桃清透妆","Soft peach","Sheer peach blush, diffused brown brows, fresh rose lip tint","蜜桃腮红 · 柔棕眉 · 透粉唇"],
 ["冷感骨相妆","Cool definition","Cool taupe contour, matte lids, low saturation lips","灰棕修容 · 哑光眼窝 · 低饱和唇"],
 ["舞台微闪妆","Stage glow","Champagne shimmer lids, precise liner, glossy rose lips","香槟微闪 · 精细眼线 · 玫瑰唇"],
 ["暖棕晒伤妆","Copper flush","Copper lids, warm sun-kissed blush, subtle faux freckles","赤陶眼影 · 暖橘颊彩 · 雀斑点缀"],
 ["莓紫氛围妆","Plum editorial","Plum shadow, elongated liner, soft matte berry lips","莓紫眼影 · 拉长眼线 · 雾面莓唇"],
 ["原生毛流眉妆","Groomed brows","Brush brows upward with clear gel, feather sparse areas only, keep bare skin texture, no blush or eye makeup","眉头上梳 · 填补眉隙 · 裸肤"],
 ["柔雾遮瑕妆","Soft matte skin","Spot correct redness and beard shadow, keep stubble and pores, powder the T-zone only, no color cosmetics","局部校色 · 胡青修饰 · T 区控油"],
 ["米杏裸唇妆","Muted beige","Thin semi-matte base, soft taupe eye shading, moisturized muted beige lips close to natural lip depth","半哑底妆 · 灰褐眼窝 · 米杏裸唇"],
 ["清透润色唇妆","Sheer balm","Bare skin with subtle correction, natural brows and a transparent rose balm, no lined lips or blush","原生皮 · 自然眉 · 透色润唇"],
 ["红棕晕染眼妆","Burgundy eyes","Editorial red-brown haze tight to the upper and lower lash lines, diffuse edges, matte complexion, muted lips","红棕眼尾 · 柔化边缘 · 低饱和唇"]
].map(([cn,en,details,summary])=>[cn,en,en+": "+details,summary,details]);
const menCatalog={looks:mensLooks,trendingIds:[10,0,11,1,13,6,12,7,4,14],classicIds:[0,1,2,3,4],otherIds:[2,3,5,8,9]};
const womenCatalog={looks,trendingIds,classicIds};
export const catalog=men=>men?menCatalog:womenCatalog;
export const mensCosmetics={...cosmetics,
 finish:[...cosmetics.finish,["局部遮瑕","Spot concealment"],["T 区控油","Matte T-zone"]],
 brow:[...cosmetics.brow,["英挺剑眉","Angled bold brows"],["自然粗眉","Full natural brows"]],
 lips:[...cosmetics.lips,["透明润唇","Clear balm"],["自然血色","Natural flush"]],
 complexion:[["胡青修饰","Beard shadow"],["保留原貌","Preserve natural shadow"],["轻度校色","Subtle peach correction on visible beard shadow"],["自然遮盖","Conceal visible beard shadow without removing hair"]]};

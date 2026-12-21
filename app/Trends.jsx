import {classics,catalog} from "../looks.mjs";

export function LookArt({id,men}) {
  if(men && id>=10)return <div className="trend-photo men26" aria-hidden="true" style={{backgroundPosition:(id%5*25)+"% 0%"}}/>;
  if(men)return <div className="trend-photo mens-art" aria-hidden="true" style={{backgroundPosition:(id%5*25)+"% "+(Math.floor(id/5)*100/3)+"%"}}/>;
  const tile=id-classics.length;
  return tile<0 ?
    <img loading="lazy" decoding="async" src={"./"+id+".webp"} alt=""/> :
    <span className="trend-photo" aria-hidden="true" style={{backgroundPosition:(tile%5*25)+"% "+(Math.floor(tile/5)*100)+"%"}}/>;
}

export function LookDetail({id,en,men}) {
  const {looks}=catalog(men);
  return <div className="look-detail">
    <div><LookArt men={men} id={id}/></div>
    <span><strong>{looks[id][+en]}</strong>{looks[id][3+Number(en)]}</span>
  </div>;
}

const sources=[
  ["https://d.youth.cn/newtech/202611/t20261119_16974338.htm","可可妆","Cocoa","中国青年网 · 抖音秋冬跟拍","Douyin autumn recreations"],
  ["https://city.sina.cn/news/2026-05-08/detail-inhxemqf2259251.d.html","粉彩妆","Pastel","新浪 · 抖音春夏话题曝光","Douyin spring campaign reach"],
  ["https://www.sohu.com/a/1049815643_121672279","淡颜清冷妆、轻烟熏妆、狼系亚裔妆、兔系妆","Cool Minimal, Soft Smoke, Wolf Wing, Bunny Blush","千瓜 · 小红书 1–5 月热搜样本","QianGua · RedNote search sample, Jan–May"],
  ["https://wap.qian-gua.com/Home/ArticleDetail?id=3346","千金妆、洛可可妆、十二花神妆","Golden Glam, Rococo, Flower Goddess","千瓜 · 小红书上半年趋势","QianGua · RedNote first-half trends"],
  ["https://pdf.dfcfw.com/pdf/H3_AP202606201823699271_1.pdf#page=47","伪素颜妆、粉彩妆","Barely There, Pastel","魔镜洞察 · 第一季度趋势报告 PDF","Moojing · Q1 trends (PDF)"]
];

export function TrendNotes({t}) {
  return <details className="trend-notes">
    <summary>{t("2026 妆容精选依据与来源","How we selected these 2026 looks")}</summary>
    <p>{t("MakeU 参考小红书热搜、抖音跟拍和话题曝光等公开资料，精选 10 款妆容。各平台统计周期和指标不同，展示顺序不代表全网视频出镜率排名。配图为 AI 妆效示意。","MakeU selected 10 looks using RedNote searches, Douyin recreations and campaign reach. Metrics and dates differ. Display order does not rank video appearances. Portraits are AI illustrations.")}</p>
    <ul>{sources.map(([url,cn,en,source,label])=><li key={url}>{t(cn,en)}<a href={url} target="_blank" rel="noreferrer">{t(source,label)} ↗</a></li>)}</ul>
  </details>
}

const mensSources = {
  makeup: [
    ["什么值得买 · 小红书男妆笔记观察","SMZDM · RedNote makeup coverage","自然感与伪素颜","Bare skin","https://post.smzdm.com/p/ae654q6m/"],
    ["都市快报 · 2026 年 618","Dushi Express · June 2026","定妆、遮瑕与眉唇修饰","Concealer, brows and lips","https://www.dskb.cn/articles/2026-06-10/QjQVAnoofdp"],
    ["抖音 · 男士造型示范","Douyin · Grooming tutorial","局部提亮与轮廓","Subtle definition","https://www.douyin.com/video/7716553852471900066"],
    ["资生堂 · 巴黎男装周","Shiseido · Paris menswear","半哑底妆、米杏唇与烟熏眼","Semi-matte skin, beige lips and smoky eyes","https://hma.shiseido.com/en/info/p20260203_22232/"],
    ["GQ · 2026 Met Gala","GQ · 2026 Met Gala","舞台与红毯眼妆","Expressive eye makeup","https://www.gq.com/story/eye-makeup-was-the-2026-met-galas-best-accessory"]
  ],
  hair: [
    ["小红书 · 潮流话题页","RedNote · Topic page","男士发型话题参考","Men’s hair topics","https://pages.xiaohongshu.com/picasso_pages/eevee/chaoliuhottopic?fullscreen=true&naviHidden=yes&source=share"],
    ["什么值得买 · 男发观察","SMZDM · Men’s hair","微分碎盖与发根蓬松感","Split fringe and root lift","https://post.smzdm.com/p/anvq0m52/"],
    ["GQ · 2026 男士短发","GQ · 2026 short cuts","短寸、凯撒头与纹理短发","Buzz, Caesar and textured crops","https://www.gq.com.tw/article/best-short-haircuts-for-men"],
    ["GQ · 2026 秋冬秀场","GQ · Fall/Winter 2026","中分、鲍勃头、狼尾与蓬松卷发","Curtains, bobs, mullets and curls","https://www.gq.com.tw/article/2026-mens-hairstyle-trends"],
    ["GQ · 2026 发型趋势","GQ · 2026 hair trends","中长自然卷与后梳发流","Waves and bro flow","https://www.gq.com.tw/article/2026-hair-style"]
  ]
};

export function MensNotes({hair,t}){
  return <details className="trend-notes">
    <summary>{hair?t("2026 热门男发 · 入选依据","2026 hair picks · Sources"):t("2026 热门男妆 · 入选依据","2026 makeup picks · Sources")}</summary>
    <p>{t("MakeU 参考公开话题、媒体报道与造型示范，将 2026 年流行元素整理成 10 款可试造型。名称和配图由 MakeU 制作，图片为 AI 示意，顺序不代表平台热度排名。","MakeU interpreted public discussions, reporting and styling references as 10 looks for 2026. Names and AI previews are our own. The order is editorial, not a platform ranking.")}</p>
    <ul>{mensSources[hair?"hair":"makeup"].map(([cn,en,tag,label,url])=><li key={url}>{t(tag,label)}<a href={url} target="_blank" rel="noreferrer">{t(cn,en)} ↗</a></li>)}</ul>
  </details>;
}

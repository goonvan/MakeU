import {classics,catalog} from "../looks.mjs";

export function LookArt({id,men}) {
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

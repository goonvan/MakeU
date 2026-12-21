import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { fields, visible, defaults, mensFields, hairCatalog } from "../hair.mjs";

export function HairControls({men,t, en, value, change, disabled, photo}) {
  return <fieldset className="hair-options" disabled={disabled}>
      {[[t("造型","Cut & texture"),["length","texture","ends","size","strength","position","part","layers","bangs"]],[t("发色","Color"),["color","depth","tone","highlights","accent"]]].map(([name,keys],group)=>
        <section key={name}>
          <h3><small>0{group+1}</small>{name}</h3>
          {keys.filter(k=>visible(k,value)).map(k=>{
            const [title,...options]=(men?mensFields:fields)[k];
            return <div key={k} role="group" aria-label={title[+en]} className="hair-group">
              <strong>{title[+en]}</strong>
              <div>{options.map((item,i)=><button key={i} aria-pressed={value[k]===i} onClick={()=>change({...value,[k]:i})}>
                {item[2] && <i style={{background:item[2]}}/>}{item[+en]}{value[k]===i && <Check size={13}/>}
              </button>)}</div>
            </div>;
          })}
        </section>)}
      <button className="hair-reset" onClick={()=>change({...defaults,mode:"custom"})}><RotateCcw size={14}/>{t("重置选项","Reset")}</button>
      {!photo && <button className="hair-pick" onClick={()=>document.getElementById("photo-picker")?.click()}>{t("选择照片","Choose photo")}</button>}
  </fieldset>
}

export function HairResult({result,photo,t}) {
  const [before,compare]=useState(false);
  return <div className="hair-result">
    {result.image ? <>
      <img src={before?photo:result.image} alt={before?t("原发型","Before"):t("新发型","After")}/>
      <div className="hair-mode">
        <button aria-pressed={before} onClick={()=>compare(true)}>{t("原发型","Before")}</button>
        <button aria-pressed={!before} onClick={()=>compare(false)}>{t("新发型","After")}</button>
      </div>
    </> : <aside>{t("效果图未生成，以下是根据原照给出的设计建议。","Preview unavailable. Here are suggestions based on your original photo.")}</aside>}
    <blockquote>{result.praise}</blockquote>
    <h4>{t("原发型优化建议","Refining your current cut")}</h4>
    <p>{result.advice}</p>
    <h4>{t("你的发型方案","Your new look")}</h4>
    <p>{result.plan}</p>
    {result.image && <><h4>{t("新发型效果分析","Preview analysis")}</h4>
    <p>{result.review || t("暂时无法分析生成图，已为你保留效果图和设计方案。","Image analysis unavailable. Your preview and plan are still available.")}</p></>}
  </div>;
}

export function HairArt({id,men}){
  if(men && id>=10)return <div className="trend-photo hair-photo men26" aria-hidden="true" style={{backgroundPosition:(id%5*25)+"% 100%"}}/>;
  if(men)return <div aria-hidden="true" className="trend-photo hair-photo mens-art" style={{backgroundPosition:(id%5*25)+"% "+((2+Math.floor(id/5))*100/3)+"%"}}/>;
  return <div aria-hidden="true" className="trend-photo hair-photo" style={{backgroundPosition:(id%5*25)+"% "+(Math.floor(id/5)*100)+"%"}}/>;
}
export function HairCard({id,en,men,children}){
  const hairstyles=hairCatalog(men);
  return <div className="look-detail"><div><HairArt men={men} id={id}/></div><span><strong>{hairstyles[id][+en]}</strong>{children}</span></div>
}
export function HairReport({men,result,t,en,tryOn,unlimited}){
  return <div className="hair-result hair-report">
    <h3>{t("发型诊断","Hair analysis")}</h3>
    <p>{result.advice}</p>
    <h4>{t("为你推荐","Recommended for you")}</h4>
    <HairCard men={men} id={result.recommendation} en={en}>{result.explanation}</HairCard>
    <button className="black" onClick={tryOn}>{t("试试推荐发型","Try this hairstyle")} →</button>
    <small>{unlimited ? t("沿用当前照片和推荐设置，确认后才生成。","Review the photo and settings before generating.") : t("将沿用这张照片和推荐设置。进入试发不扣次数，确认生成后另计一次。","Your photo and settings carry over. Generating a preview uses a separate trial.")}</small>
  </div>
}

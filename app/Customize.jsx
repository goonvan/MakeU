import { Check, RotateCcw } from "lucide-react";
import { cosmetics, mensCosmetics } from "../looks.mjs";

export function MakeupControls({value,change,disabled,t,en,men,photo}) {
  function pick(k,i){
    const next={...value};
    if(i===0)delete next[k];
    else next[k]=i;
    change(next);
  }
  return <fieldset className="hair-options makeup-options" disabled={disabled}>
      <p>{t("选择想调整的细节，其余部分由 AI 协调搭配。","Choose details and let AI balance the rest.")}</p>
      {Object.entries(men?mensCosmetics:cosmetics).map(([k,options])=>
        <div key={k} role="group" aria-label={options[0][+en]} className="hair-group">
          <strong>{options[0][+en]}</strong>
          <div>{options.map((item,i)=>{
            const selected=(value[k]||0)===i;
            return <button key={i} aria-pressed={selected} onClick={()=>pick(k,i)}>
              {item[2]&&<i style={{background:item[2]}}/>}
              {i===0?t("智能搭配","Auto"):item[+en]}
              {selected&&<Check size={13}/>}
            </button>
          })}</div>
        </div>)}
      <button className="hair-reset" onClick={()=>change({})}><RotateCcw size={14}/>{t("重置选项","Reset")}</button>
      {!photo && <button className="hair-pick" onClick={()=>document.getElementById("photo-picker")?.click()}>{t("选择照片","Choose photo")}</button>}
  </fieldset>
}

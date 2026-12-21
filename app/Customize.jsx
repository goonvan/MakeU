import { Check, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import { cosmetics } from "../looks.mjs";

export function MakeupControls({value,change,disabled,t,en,photo}) {
  const custom=value!==null;
  function pick(k,i){
    const next={...value};
    if(i===0)delete next[k];
    else next[k]=i;
    change(next);
  }
  return <fieldset className="hair-options makeup-options" disabled={disabled}>
    <div className="hair-mode">
      <button aria-pressed={!custom} onClick={()=>change(null)}><Sparkles size={17}/>{t("预设妆容","Preset")}</button>
      <button aria-pressed={custom} onClick={()=>change(value||{})}><SlidersHorizontal size={17}/>{t("自定义","Customize")}</button>
    </div>
    {custom && <>
      <p>{t("在所选妆容上调整细节，未修改的部分沿用原方案。","Customize your selected look. Other details follow the preset.")}</p>
      {Object.entries(cosmetics).map(([k,options])=>
        <div key={k} role="group" aria-label={options[0][+en]} className="hair-group">
          <strong>{options[0][+en]}</strong>
          <div>{options.map((item,i)=>{
            const selected=(value[k]||0)===i;
            return <button key={i} aria-pressed={selected} onClick={()=>pick(k,i)}>
              {item[2]&&<i style={{background:item[2]}}/>}
              {i===0?t("随妆容","Default"):item[+en]}
              {selected&&<Check size={13}/>}
            </button>
          })}</div>
        </div>)}
      <button className="hair-reset" onClick={()=>change({})}><RotateCcw size={14}/>{t("重置选项","Reset")}</button>
      {!photo && <button className="hair-pick" onClick={()=>document.getElementById("photo-picker")?.click()}>{t("选择照片","Choose photo")}</button>}
    </>}
  </fieldset>
}

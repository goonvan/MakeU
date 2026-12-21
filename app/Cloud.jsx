import { useEffect, useState, useRef } from "react";
import { readPhoto } from "./engine";
import { looks, classicIds, trendingIds } from "../looks.mjs";
import { LookDetail } from "./Trends";
import { HairControls, HairResult } from "./Hair";
import { defaults, visible } from "../hair.mjs";
import { Download } from "lucide-react";
const endpoint = "/api/makeup";

export function Direct({ en, diagnosis, index, expired, hair }) {
  const [design,change]=useState({...defaults,mode:"auto"});
  const untouched=hair && design.mode==="custom" && !Object.keys(defaults).some(k=>visible(k,design)&&design[k]>0);
  const [photo, set] = useState("");
  const [look, choose] = useState(looks[index] ? index : hair || diagnosis ? 0 : trendingIds[0]);
  const [error, fail] = useState(false);
  const [reading, load] = useState(false);
  const [working, lock] = useState(false);
  const preview = useRef(null);
  useEffect(() => {
    if(photo) preview.current?.scrollIntoView({block:"start"});
  },[photo]);
  const t = (a,b)=>en?b:a;
  const [quota, update] = useState(null);
  useEffect(() => {

    let active = true;
    const refresh = () => fetch(endpoint,{cache:"no-store",redirect:"error"})
      .then(r=>r.ok?r.json():Promise.reject())
      .then(q=>{if(active) update(q)})
      .catch(()=>{if(active) update(null)});
    refresh();
    const midnight = setTimeout(refresh, 86400000 - ((Date.now()+28800000)%86400000)+1000);
    window.addEventListener("focus",refresh);
    return ()=>{active=false;clearTimeout(midnight);window.removeEventListener("focus",refresh)};
  },[]);
  return <div className="direct">
    <div className="allowance" aria-live="polite">
      <strong>{quota?.unlimited ? t("发型、试妆与诊断 · 不限次数","Unlimited hair and makeup") : quota ? t("今日还可免费使用 "+quota.remaining+" 次",quota.remaining+" free uses left today") : t("正在查询额度…","Checking access…")}</strong>
      <small>{quota?.unlimited ? t("两次提交请间隔至少 30 秒。","Please wait 30 seconds between submissions.") : t("发型、试妆与诊断共用 3 次，北京时间零点刷新。","3 shared uses for hair and makeup. Resets at midnight Beijing time.")}</small>
    </div>
    {!photo && <p>{t("选图后先在本机预览，确认后才发送给 MakeU 后端和 MiniMax。","Photos stay on your device until you confirm sending to MakeU and MiniMax.")}</p>}

    {hair && !photo && <p>{t("请选择光线均匀、能看清发顶和发尾的正面照。","Use a well-lit front photo showing your hair from roots to ends.")}</p>}
    <label className={photo ? "picked-cloud" : ""} ref={preview}>
      {photo && <img src={photo} alt={t("原图","Original")} />}
      {reading ? t("正在读取照片…","Reading photo…") : photo ? t("更换照片","Change photo") : hair?t("选择发型照片","Choose portrait"):diagnosis?t("选择带妆照","Makeup photo"):t("选择素颜照","Bare-face photo")}
      <input id="photo-picker" type="file" disabled={reading || working} accept="image/jpeg,image/png,image/webp" onChange={async e=>{
        const file=e.target.files[0]; if(!file)return; e.target.value="";
        set(""); fail(false); load(true);
        try { set((await readPhoto(file)).toDataURL("image/jpeg",.9)); }
        catch {fail(true)} finally {load(false)}
      }}/>
    </label>
    {error && <aside>{t("请选择 15 MB 以内、短边至少 128 像素、长宽比不超过 3:1 的照片","Use an image under 15 MB, at least 128 px on both sides and at most 3:1")}</aside>}
    {hair && <HairControls t={t} en={en} disabled={working} value={design} change={change} photo={photo}/>}
    {untouched && <p>{t("至少调整一项造型或发色，再生成效果图。","Change at least one cut or color setting.")}</p>}
    {!hair && !diagnosis && <label>{t("试妆风格","Look")}
      <select disabled={working} value={look} onChange={e=>choose(Number(e.target.value))}>
        {[trendingIds,classicIds].map((ids,group)=><optgroup key={group} label={group?t("经典妆容","Classics"):t("2026 热门妆容精选","2026 Makeup Picks")}>
          {ids.map(i=><option key={i} value={i}>{looks[i][+en]}</option>)}
        </optgroup>)}
      </select>
    </label>}
    {!hair && !diagnosis && <LookDetail id={look} en={en}/>}
    {photo && !untouched && <>
      <Cloud key={hair?JSON.stringify(design):look} hair={hair?design:undefined} photo={photo} index={look} en={en} diagnosis={diagnosis} quota={quota} update={update} lock={lock} expired={expired}/>
    </>}
    <small>{t("确认后，照片经中国香港服务器发送给 MiniMax。","After confirmation, photos go to MiniMax via Hong Kong.")}</small>
  </div>
}

function CloudProgress({ label, phase, en }) {
  const [seconds, tick] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => tick(Math.floor((performance.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  // MiniMax returns complete responses. Reserve the last few points for actual delivery.
  const percent = phase === "done" ? 100 : phase === "receiving" ? 98 :
    phase === "checking" ? Math.min(5, 1 + seconds) :
    Math.min(95, Math.floor(96 - 90 * Math.exp(-seconds / 34)));
  const value = (phase === "done" ? "" : en ? "Est. " : "预计 ") + percent + "%";
  return <div className="cloud-progress">
    <div><span role="status">{label}</span><b>{value}</b></div>
    <div className="cloud-track" role="progressbar" aria-label={label}
      aria-valuenow={percent} aria-valuetext={value} aria-valuemin={0} aria-valuemax={100}>
      <div style={{width:percent+"%"}} />
    </div>
    <div className="elapsed">{en ? "Elapsed " : "已用时 "}{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</div>
  </div>;
}

export default function Cloud({ photo, en, index, diagnosis, quota, update, lock, expired, hair }) {

  const ready = "MiniMax",
    [result, set] = useState(null),
    [state, status] = useState("");
  const t = (a, b) => (en ? b : a);
  const action = useRef(null);
  useEffect(() => {
    if(!hair || result) action.current?.scrollIntoView({block:result?"start":"center"});
  },[result]);
  const messages = {
    daily:t("今日 3 次已用完，明天再来。","Daily limit reached. Try tomorrow."),
    network:t("当前网络试用次数已达上限。","Network trial limit reached."),
    capacity:t("云端今日试用名额已满。","All cloud trials are taken today."),
    busy:t("云端正在处理请求，请稍等 30 秒再试。","Cloud busy. Try again in 30 seconds."),
    cookie:t("请允许本站使用 Cookie 后刷新页面。","Allow cookies and reload."),
    auth:t("云端模型认证失败，请联系站点管理员。","Model authentication failed. Contact the site owner."),
    denied:t("模型服务拒绝了请求，请联系站点管理员。","The model service denied this request."),
    balance:t("模型额度不足，请稍后再试。","Model credits exhausted. Please retry later."),
    rate:t("模型服务繁忙，请稍后再试。","Model service busy. Try again later."),
    timeout:t("分析超时，请稍后重试。","Analysis timed out. Try again later."),
    connection:t("云端暂时无法连接模型，请稍后再试。","Cannot reach the model service."),
    alignment:t("无法可靠对齐原图，未使用个人额度。请换一张头发和五官清晰的单人照。","Could not align the portrait. No personal use charged. Try a clear solo portrait."),
    empty:t("未获得分析结果，请换一张清晰的正脸照。","No analysis returned. Try a clear, front-facing photo."),
    provider:t("模型暂时无法完成分析，请稍后重试。","The model could not complete this analysis."),
    error:t("云端请求失败，请检查网络或稍后再试。","Cloud unavailable. Check your network or retry later."),
  };
  const limit = quota?.remaining === 0;
  const progress = {
    checking: t("正在检查剩余次数", "Checking free uses"),
    generating: hair ? t("正在设计发型并分析效果","Styling and reviewing hair") : t("正在分析并生成效果图", "Analyzing and generating preview"),
    done: t("分析完成", "Analysis complete"),
    receiving: t("正在接收结果", "Receiving results"),
  }[state];
  async function run() {
    if (!confirm(quota?.unlimited ? t("同意将这张照片发送给 MiniMax？本账号不限次数。","Send this photo to MiniMax? Unlimited uses.") : t("同意将这张照片发送给 MiniMax？获得分析建议将使用 1 次免费额度。","Send this photo to MiniMax? Receiving advice uses one free trial."))) return;
    lock?.(true);
    try {
      {
        status("checking");
        const check = await fetch(endpoint,{cache:"no-store",redirect:"error"});
        if(check.status===401) return expired();
        if (!check.ok) throw Error();
        const q = await check.json();
        update(q);
        if (q.reason) return status(q.reason);
      }
      status("generating");
      const r = await fetch(endpoint, {
        redirect: "error", signal: globalThis.AbortSignal?.timeout?.(480000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo, en, index, diagnosis, hair, provider: ready }),
      });
      if(r.status===401) return expired();
      if (r.ok) status("receiving");
      const data = await r.json();
      if (data.unlimited || Number.isInteger(data.remaining)) update({remaining:data.remaining,unlimited:data.unlimited});
      if (!r.ok) return status(data.reason || "error");
      if (!data.advice) return status("empty");
      status("done");
      await new Promise(resolve=>setTimeout(resolve,550));
      set(data);
      status("");
    } catch {
      status("error");
    } finally { lock?.(false); }
  }
  return (
    <section className="cloud" ref={action}>
      {result && !hair && <>
      <h3>{t("云端精修", "Cloud refinement")}</h3>
      <small>
        {t(
          "使用原图和当前妆容方向独立生成，可能改变细节。仅在确认后发送原图。",
          "Generated from the original and chosen style. Details may vary. Sent only after confirmation.",
        )}
      </small></>}
      {result ? (
        <>
          {hair ? <HairResult result={result} photo={photo} t={t}/> : result.image ? (
            <img width="100%" src={result.image} alt="MakeU" />
          ) : (
            <aside>
              {t(
                "分析已完成，效果图未生成。以下是本次建议。",
                "Analysis complete. Image generation failed. Check access and billing.",
              )}
            </aside>
          )}
          {!hair && <p style={{ whiteSpace: "pre-wrap" }}>{result.advice.replaceAll("**", "")}</p>}
          {result.image && (
            <a className="black" href={result.image} download={result.image.startsWith("data:image/jpeg")?"MakeU-AI.jpg":"MakeU-AI.png"}>
              <Download />
              {hair ? t("保存发型图","Save hairstyle") : t("保存精修图", "Save refinement")}
            </a>
          )}
          {hair && <button className="hair-retry" onClick={()=>{set(null);document.querySelector(".hair-options")?.scrollIntoView({block:"start"})}}>{t("重新设计","Design again")}</button>}
        </>
      ) : progress ? <CloudProgress label={progress} phase={state} en={en} /> : (
        <button className="black start-makeup" onClick={run} disabled={limit}>
          {hair ? t("生成发型效果图","Preview hairstyle") : diagnosis ? t("开始诊断","Start analysis") : t("开始试妆","Start try-on")}
        </button>
      )}
      {!result && !progress && <aside role="status">{messages[limit ? "daily" : state] || ""}</aside>}
    </section>
  );
}

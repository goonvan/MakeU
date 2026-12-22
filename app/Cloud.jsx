import { useEffect, useState, useRef } from "react";
import { readPhoto } from "./engine";
import { catalog } from "../looks.mjs";
import { LookDetail } from "./Trends";
import { MakeupStrength } from "./MakeupStrength";
import { MakeupControls } from "./Customize";
import { HairControls, HairResult, HairCard, HairReport } from "./Hair";
import { defaults, visible, preset, hairCatalog, mensHotHair, mensOtherHair } from "../hair.mjs";
import { Download, ShieldCheck, Sparkles, LayoutGrid, SlidersHorizontal, Plus } from "lucide-react";
const endpoint = "/api/makeup";
const streamType="application/x-ndjson";
async function readResult(response,stage){
  if(!response.headers.get("content-type")?.includes(streamType))return response.json();
  const reader=response.body.getReader(), decoder=new TextDecoder();
  let pending="";
  for(;;){
    const {done,value}=await reader.read();
    if(done)throw Error("incomplete");
    pending+=decoder.decode(value,{stream:true});
    let end;
    while((end=pending.indexOf("\n"))>=0){
      const line=pending.slice(0,end);
      pending=pending.slice(end+1);
      if(!line.trim())continue;
      const frame=JSON.parse(line);
      if(frame.data)return frame.data;
      if(["planning","rendering","aligning","reviewing"].includes(frame.stage))stage(frame.stage);
    }
  }
}
function httpError(code){
  return ({400:"invalid",403:"forbidden",408:"gateway",413:"size",429:"busy",502:"gateway",503:"offline",504:"gateway"})[code];
}

export function Direct(props){
  const [photo,set]=useState(props.initialPhoto||"");
  return <Studio key={String(props.men)} {...props} photo={photo} set={set}/>;
}
function Studio({ men, setBusy:lock, photo, set, en, diagnosis, index, expired, hair, initialPhoto,tryRecommendation }) {
  const {looks,trendingIds,classicIds,otherIds}=catalog(men);
  const hairstyles=hairCatalog(men);
  const [working,workingState]=useState(false);
  function setWorking(value){workingState(value);lock(value)}
  const [mode,switchMode]=useState((hair?hairstyles:looks)[index]?"preset":"auto");
  const [custom,adjust]=useState({});
  const [cut,setCut]=useState(hairstyles[index]?index:men?mensHotHair[0]:0);
  const [draft,change]=useState({...defaults,mode:"custom"});
  const design=diagnosis ? {mode:"diagnosis"} : mode==="auto" ? {mode:"auto"} : mode==="preset" ? preset(cut,men) : draft;
  const settings=!diagnosis && !hair && mode==="custom" ? custom : undefined;
  const autoMakeup=!diagnosis && !hair && mode==="auto";
  const untouched=!diagnosis && mode==="custom" && (hair
    ? !Object.keys(defaults).some(k=>visible(k,draft)&&draft[k]>0)
    : !Object.keys(custom).length);

  const [look, choose] = useState(hair || diagnosis ? 0 : looks[index] ? index : trendingIds[0]);
  const [error, fail] = useState(false);
  const [reading, load] = useState(false);

  const preview = useRef(null);
  useEffect(() => {
    if(photo && photo!==initialPhoto) preview.current?.scrollIntoView({block:"start"});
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
      <strong>{quota?.unlimited ? t("发型、试妆与诊断 · 不限次数","Unlimited hair and makeup") : quota ? quota.remaining === 0 ? t("三次额度已用光","All three free uses have been used.") : t("今日还可免费使用 "+quota.remaining+" 次",quota.remaining+" free uses left today") : t("正在查询额度…","Checking access…")}</strong>
      <small>{quota?.unlimited ? t("两次提交请间隔至少 30 秒。","Please wait 30 seconds between submissions.") : t("发型、试妆与诊断共用 3 次，北京时间零点刷新。","3 shared uses for hair and makeup. Resets at midnight Beijing time.")}</small>
    </div>

    {hair && !photo && <p>{t("请选择光线均匀、能看清发顶和发尾的正面照。","Use a well-lit front photo showing your hair from roots to ends.")}</p>}
    <label className={photo ? "picked-cloud" : "photo-upload"} ref={preview} aria-busy={reading}>
      {!photo && !reading && <span className="upload-plus"><Plus size={36} strokeWidth={1.6} aria-hidden="true"/></span>}
      {photo && <img src={photo} alt={t("原图","Original")} />}
      {reading ? t("正在读取照片…","Reading photo…") : photo ? t("更换照片","Change photo") : hair?t("选择照片","Choose portrait"):diagnosis?t("选择带妆照","Makeup photo"):t("选择素颜照","Bare-face photo")}
      <input id="photo-picker" type="file" disabled={reading || working} accept="image/jpeg,image/png,image/webp" onChange={async e=>{
        const file=e.target.files[0]; if(!file)return; e.target.value="";
        set(""); fail(false); load(true); lock(true);
        try { set((await readPhoto(file)).toDataURL("image/jpeg",.9)); }
        catch {fail(true)} finally {load(false);lock(false)}
      }}/>
    </label>
    {error && <aside>{t("请选择 15 MB 以内、短边至少 128 像素、长宽比不超过 3:1 的照片","Use an image under 15 MB, at least 128 px on both sides and at most 3:1")}</aside>}
    {hair && diagnosis && <p>{t("分析当前造型与面部轮廓的搭配，给出打理建议和一款推荐发型。","Get styling advice for your current hair and a recommended look.")}</p>}
    {!diagnosis && <div className="hair-mode trial-mode" role="group" aria-label={t("设计方式","Design mode")}>
      {[
        ["auto",Sparkles,t("智能推荐","Smart")],
        ["preset",LayoutGrid,hair?t("预设发型","Styles"):t("预设妆容","Looks")],
        ["custom",SlidersHorizontal,t("自定义","Custom")]
      ].map(([id,Icon,title])=><button key={id} disabled={working} aria-pressed={mode===id} onClick={()=>switchMode(id)}><Icon size={16}/>{title}</button>)}
    </div>}
    {!diagnosis && mode==="auto" && <p>{hair
      ? t("根据脸型、五官比例和整体气质，搭配适合你的剪裁与发色。","Get a cut and color tailored to your features and style.")
      : men?t("自然清爽的日常妆感，轻调局部肤色和明暗，保留五官与皮肤纹理。","Subtle everyday grooming with local tone corrections that retain your features and skin texture.")
      : t("根据你的五官、肤色和照片光线，推荐一款适合你的妆容，生成效果图并说明搭配理由。","Get a makeup preview and styling tips tailored to your features, skin tone and lighting.")}</p>}
    {!diagnosis && mode==="preset" && (hair ? <>
      <label>{t("试发风格","Hairstyle")}
        <select disabled={working} value={cut} onChange={e=>setCut(Number(e.target.value))}>
          {men?[mensHotHair,mensOtherHair].map((ids,g)=><optgroup key={g} label={g?t("其他发型","Other styles"):t("2026 热门","2026 Picks")}>{ids.map(i=><option key={i} value={i}>{hairstyles[i][+en]}</option>)}</optgroup>):hairstyles.map((item,i)=><option key={i} value={i}>{item[+en]}</option>)}
        </select>
      </label>
      <HairCard men={men} id={cut} en={en}/>
    </> : <>
      <label>{t("试妆风格","Look")}
        <select disabled={working} value={look} onChange={e=>choose(Number(e.target.value))}>
        {[trendingIds,otherIds||classicIds].map((ids,group)=><optgroup key={group} label={group?(men?t("其他妆容","Other looks"):t("经典妆容","Classics")):men?t("2026 热门","2026 Picks"):t("2026 热门妆容精选","2026 Makeup Picks")}>
          {ids.map(i=><option key={i} value={i}>{looks[i][+en]}</option>)}
        </optgroup>)}
      </select>
      </label>
      <LookDetail men={men} id={look} en={en}/>
    </>)}
    {!diagnosis && mode==="custom" && (hair
      ? <HairControls men={men} t={t} en={en} disabled={working} value={draft} change={change} photo={photo}/>
      : <MakeupControls men={men} value={custom} change={adjust} disabled={working} t={t} en={en} photo={photo}/>)}
    {untouched && <p>{hair?t("至少调整一项造型或发色，再生成效果图。","Change at least one cut or color setting."):t("请至少选择一项妆容细节。","Choose at least one makeup detail.")}</p>}
    {photo && !untouched && <>
      <Cloud men={men} key={JSON.stringify([mode,look,design,custom])} autoMakeup={autoMakeup} custom={settings} tryRecommendation={tryRecommendation} hair={hair?design:undefined} photo={photo} index={mode==="preset"?look:0} en={en} diagnosis={diagnosis} quota={quota} update={update} lock={setWorking} expired={expired}/>
    </>}
    <small className="privacy-note"><ShieldCheck size={17}/>{t("你的照片仅用于本次分析与生成。MakeU 不保存原照或效果图，也不会公开展示。","MakeU uses photos for this request only. We do not store or publish your photos or results.")}</small>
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

export default function Cloud({ men, photo, en, index, diagnosis, quota, update, lock, expired, hair, custom, autoMakeup, tryRecommendation }) {

  const ready = "MiniMax",
    [result, set] = useState(null),
    [state, status] = useState("");
  const t = (a, b) => (en ? b : a);
  const action = useRef(null);
  useEffect(() => {
    if(result || diagnosis) action.current?.scrollIntoView({block:result?"start":"center"});
  },[result]);
  const messages = {
    daily:t("三次额度已用光","All three free uses have been used."),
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
    mismatch:t("生成的发型与推荐方案不符，本次不计入个人额度。请稍后重试。","The preview did not match the cut. No personal trial used. Please try again later."),
    empty:t("未获得完整结果，本次不计入个人额度。请稍后重试。","No complete result. No personal trial used. Please try again later."),
    provider:t("模型暂时无法完成分析，请稍后重试。","The model could not complete this analysis."),
    offline:t("账号或额度服务暂时不可用，请稍后再试。","Account service unavailable. Try later."),
    gateway:t("网关超时或未收到有效响应，请稍后再试。","Gateway timed out or returned an invalid response."),
    invalid:t("请求格式有误，请刷新页面后重新选照片。","Invalid request. Reload and select a photo again."),
    size:t("照片过大，请缩小后重试。","Please use a smaller image."),
    forbidden:t("请求被拒绝，请在浏览器打开 makeu.top 后重试。","Open makeu.top in your browser and retry."),
    checkingFailed:t("查询次数失败，照片尚未发送，请检查网络后重试。","Could not check access. Photo not sent."),
    interrupted:t("连接中断或响应不完整，请保持页面打开，稍后再试。","Connection interrupted or incomplete response. Keep this page open and retry later."),
  };
  const [detail,describe]=useState("");
  const limit = quota?.remaining === 0;
  const phases = {
    uploading:t("正在提交照片","Submitting photo"),
    planning:t("正在分析照片并设计发型","Planning hairstyle"),
    rendering:t("正在生成发型效果图","Generating hair preview"),
    aligning:t("正在对齐原图","Aligning portrait"),
    reviewing:t("正在复核发型效果","Reviewing hairstyle"),
    checking: t("正在检查剩余次数", "Checking free uses"),
    generating: hair && diagnosis ? t("正在分析发型并匹配推荐","Analyzing your hairstyle") : hair ? t("正在设计发型并分析效果","Styling and reviewing hair") : t("正在分析并生成效果图", "Analyzing and generating preview"),
    done: t("分析完成", "Analysis complete"),
    receiving: t("正在接收结果", "Receiving results"),
  };
  const progress=phases[state];
  async function run() {
    if (!(hair && !diagnosis) && !confirm(quota?.unlimited ? t("同意将这张照片发送给 MiniMax？本账号不限次数。","Send this photo to MiniMax? Unlimited uses.") : t("同意将这张照片发送给 MiniMax？获得分析建议将使用 1 次免费额度。","Send this photo to MiniMax? Receiving advice uses one free trial."))) return;
    lock?.(true);
    describe("");
    let phase="checking",code;
    const stage=name=>{phase=name;status(name)};
    try {
      {
        status("checking");
        const check = await fetch(endpoint,{cache:"no-store",redirect:"error",signal:globalThis.AbortSignal?.timeout?.(20000)});
        if(check.status===401) return expired();
        if (!check.ok) return status(httpError(check.status)||"checkingFailed");
        const q = await check.json();
        update(q);
        if (q.reason) return status(q.reason);
      }
      const stream=hair&&!diagnosis&&globalThis.ReadableStream&&globalThis.TextDecoder&&"body" in Response.prototype;
      stage(stream?"uploading":"generating");
      const r = await fetch(endpoint, {
        redirect: "error", signal: globalThis.AbortSignal?.timeout?.(480000),
        method: "POST",
        headers: { "Content-Type": "application/json",Accept:stream?streamType:"application/json" },
        body: JSON.stringify({ photo, en, index, diagnosis, hair, custom, autoMakeup, men, provider: ready }),
      });
      if(r.status===401) return expired();
      code=r.status;
      if (r.ok&&!r.headers.get("content-type")?.includes(streamType)) stage("receiving");
      const data = await readResult(r,stage);
      if (data.unlimited || Number.isInteger(data.remaining)) update({remaining:data.remaining,unlimited:data.unlimited});
      if (!r.ok || data.reason) {
        if(["planning","rendering","aligning","reviewing"].includes(phase))describe(phases[phase]);
        return status(Object.prototype.hasOwnProperty.call(messages,data.reason)?data.reason:httpError(code)||"interrupted");
      }
      if (!data.advice) return status("empty");
      status("done");
      await new Promise(resolve=>setTimeout(resolve,550));
      set({...data, originalPhoto:photo});
      status("");
    } catch(err) {
      if(phase!=="checking")describe(phases[phase]);
      status(phase==="checking"?"checkingFailed":httpError(code)||(err.name==="TimeoutError"?"timeout":"interrupted"));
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
          {hair && diagnosis ? <HairReport men={men} unlimited={quota?.unlimited} result={result} t={t} en={en} tryOn={()=>tryRecommendation(photo,result.recommendation)}/> : hair ? <HairResult result={result} photo={photo} t={t}/> : result.image ? (
            <MakeupStrength photo={result.originalPhoto} image={result.image} t={t}/>
          ) : (
            <aside>
              {t(
                "分析已完成，效果图未生成。以下是本次建议。",
                "Analysis complete. Image generation failed. Check access and billing.",
              )}
            </aside>
          )}
          {!hair && <p style={{ whiteSpace: "pre-wrap" }}>{result.advice.replaceAll("**", "")}</p>}
          {hair && result.image && (
            <a className="black" href={result.image} download={result.image.startsWith("data:image/jpeg")?"MakeU-AI.jpg":"MakeU-AI.png"}>
              <Download />
              {hair ? t("保存发型图","Save hairstyle") : t("保存精修图", "Save refinement")}
            </a>
          )}
          {hair && !diagnosis && <button className="hair-retry" onClick={()=>{set(null);document.querySelector(".hair-options")?.scrollIntoView({block:"start"})}}>{t("重新设计","Design again")}</button>}
        </>
      ) : progress ? <CloudProgress label={progress} phase={state} en={en} /> : (
        <button className="black start-makeup" onClick={run} disabled={limit}>
          {hair && diagnosis ? t("开始发型诊断","Analyze hairstyle") : hair ? t("生成发型效果图","Preview hairstyle") : diagnosis ? t("开始诊断","Start analysis") : t("开始试妆","Start try-on")}
        </button>
      )}
      {!result && !progress && !(limit && state === "daily") && <aside role="status">{detail && detail+" · "}{messages[state] || ""}</aside>}
    </section>
  );
}

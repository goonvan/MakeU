import { useEffect, useState, useRef } from "react";
import { looks, readPhoto } from "./engine";
import { Download } from "lucide-react";
const local = ["127.0.0.1","localhost"].includes(location.hostname);
export const endpoint = local ? "/api/makeup" : location.hostname === "makeu.top" ? __API__ : "";

export function Direct({ en, diagnosis, index }) {
  const [photo, set] = useState("");
  const [look, choose] = useState(Math.max(0,index));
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
    if (local) return;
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
    {!local && <div className="allowance" aria-live="polite">
      <strong>{quota ? t("今日还可免费使用 "+quota.remaining+" 次",quota.remaining+" free uses left today") : t("每天免费 3 次","3 free uses a day")}</strong>
      <small>{t("试妆与诊断共用 3 次，北京时间零点刷新。本机模式不限次。","3 shared uses for try-on and analysis. Resets at midnight Beijing time. Unlimited on device.")}</small>
    </div>}
    {!photo && <p>{t("无需下载人脸模型。选图后先在本机预览，确认后才发送给 MakeU 后端和 MiniMax。","Skip the model download. Photos stay on your device until you confirm sending to MakeU and MiniMax.")}</p>}

    <label className={photo ? "picked-cloud" : ""} ref={preview}>
      {photo && <img src={photo} alt={t("原图","Original")} />}
      {reading ? t("正在读取照片…","Reading photo…") : photo ? t("更换照片","Change photo") : diagnosis?t("选择带妆照","Makeup photo"):t("选择素颜照","Bare-face photo")}
      <input type="file" disabled={reading || working} accept="image/jpeg,image/png,image/webp" onChange={async e=>{
        const file=e.target.files[0]; if(!file)return; e.target.value="";
        set(""); fail(false); load(true);
        try { set((await readPhoto(file)).toDataURL("image/jpeg",.9)); }
        catch {fail(true)} finally {load(false)}
      }}/>
    </label>
    {error && <aside>{t("请选择 15 MB 以内的有效图片","Choose an image under 15 MB")}</aside>}
    {!diagnosis && <label>{t("试妆风格","Look")}
      <select disabled={working} value={look} onChange={e=>choose(Number(e.target.value))}>
        {looks.map((l,i)=><option key={i} value={i}>{l[+en]}</option>)}
      </select>
    </label>}
    {photo && <>
      <Cloud key={look} photo={photo} index={look} en={en} diagnosis={diagnosis} quota={quota} update={update} lock={lock} direct/>
    </>}
    {!local && <small>{t("确认后，照片经中国香港服务器发送给 MiniMax。使用 Cookie 计次，同一网络有防刷限制。","After confirmation, photos go to MiniMax via Hong Kong. Cookies count uses. Network limits apply.")}</small>}
  </div>
}

function CloudProgress({ label }) {
  const [seconds, tick] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => tick(Math.floor((performance.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  return <div className="cloud-progress">
    <div><span role="status">{label}</span>
      <span>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span>
    </div>
    <div className="cloud-track" role="progressbar" aria-label={label} />
  </div>;
}

export default function Cloud({ photo, en, index, diagnosis, quota, update, lock, direct }) {

  const [ready, enable] = useState(false),
    [result, set] = useState(null),
    [state, status] = useState("");
  const t = (a, b) => (en ? b : a);
  useEffect(() => {
    if (!local) { if (endpoint && direct) enable("MiniMax"); return; }
    fetch("/api/makeup")
      .then((r) => r.json())
      .then((v) => enable(v.enabled && v.provider))
      .catch(() => {});
  }, []);
  const action = useRef(null);
  useEffect(() => {
    if (direct && ready) action.current?.scrollIntoView({block:"center"});
  },[direct,ready,result]);
  if (!ready) return direct ? <p>{t("未连接云端服务，可以切换至本机模式。","Cloud unavailable. Switch to on-device mode.")}</p> : null;
  const messages = {
    daily:t("今日 3 次已用完，明天再来，或切换到本机模式。","Daily limit reached. Try tomorrow or switch to on-device mode."),
    network:t("当前网络试用次数已达上限，可切换到本机模式。","Network trial limit reached. Use on-device mode."),
    capacity:t("云端今日试用名额已满，本机模式仍可使用。","All cloud trials are taken today. On-device mode is available."),
    busy:t("云端正在处理请求，请稍等 30 秒再试。","Cloud busy. Try again in 30 seconds."),
    cookie:t("请允许本站使用 Cookie 后刷新页面。","Allow cookies and reload."),
    auth:t("云端模型认证失败，请联系站点管理员。","Model authentication failed. Contact the site owner."),
    denied:t("模型服务拒绝了请求，请联系站点管理员。","The model service denied this request."),
    balance:t("模型额度不足，请先使用本机模式。","Model credits exhausted. Try on-device mode."),
    rate:t("模型服务繁忙，请稍后再试。","Model service busy. Try again later."),
    timeout:t("分析超时，请稍后重试。","Analysis timed out. Try again later."),
    connection:t("云端暂时无法连接模型，请稍后再试。","Cannot reach the model service."),
    empty:t("未获得分析结果，请换一张清晰的正脸照。","No analysis returned. Try a clear, front-facing photo."),
    provider:t("模型暂时无法完成分析，请稍后重试。","The model could not complete this analysis."),
    error:t("云端请求失败，请检查网络或稍后再试。","Cloud unavailable. Check your network or retry later."),
  };
  const limit = !local && quota?.remaining === 0;
  const progress = {
    checking: t("正在检查剩余次数", "Checking free uses"),
    generating: t("正在分析并生成效果图", "Analyzing and generating preview"),
    receiving: t("正在接收结果", "Receiving results"),
  }[state];
  async function run() {
    if (
      !confirm(!local ? t("同意将这张照片发送给 MiniMax？获得分析建议将使用 1 次免费额度。","Send this photo to MiniMax? Receiving advice uses one free trial.") : t(
          "将原图发送至 " +
            ready +
            " 进行分析和生成，可能产生 API 费用。继续吗？",
          "Send your original image to " +
            ready +
            " for analysis and generation? API charges may apply.",
        ),
      )
    )
      return;
    lock?.(true);
    try {
      if (!local) {
        status("checking");
        const check = await fetch(endpoint,{cache:"no-store",redirect:"error"});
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
        body: JSON.stringify({ photo, en, index, diagnosis, provider: ready }),
      });
      if (r.ok) status("receiving");
      const data = await r.json();
      if (!local && Number.isInteger(data.remaining)) update(data);
      if (!r.ok) return status(data.reason || "error");
      set(data);
      status("");
    } catch {
      status("error");
    } finally { lock?.(false); }
  }
  return (
    <section className="cloud" ref={action}>
      {(!direct || result) && <>
      <h3>{t("云端精修", "Cloud refinement")}</h3>
      <small>
        {t(
          "使用原图和当前妆容方向独立生成，可能改变细节。仅在确认后发送原图。",
          "Generated from the original and chosen style. Details may vary. Sent only after confirmation.",
        )}
      </small></>}
      {result ? (
        <>
          {result.image ? (
            <img width="100%" src={result.image} alt="MakeU" />
          ) : (
            <aside>
              {t(
                "分析已完成，效果图未生成。以下是本次建议。",
                "Analysis complete. Image generation failed. Check access and billing.",
              )}
            </aside>
          )}
          <p style={{ whiteSpace: "pre-wrap" }}>{result.advice.replaceAll("**", "")}</p>
          {result.image && (
            <a className="black" href={result.image} download={result.image.startsWith("data:image/jpeg")?"MakeU-AI.jpg":"MakeU-AI.png"}>
              <Download />
              {t("保存精修图", "Save refinement")}
            </a>
          )}
        </>
      ) : progress ? <CloudProgress label={progress} /> : (
        <button className="black start-makeup" onClick={run} disabled={limit}>
          {direct ? (diagnosis ? t("开始诊断","Start analysis") : t("开始试妆","Start try-on"))
            : t("用 " + ready + " 分析并生成", "Refine with " + ready + "")}
        </button>
      )}
      {!result && !progress && <aside role="status">{messages[limit ? "daily" : state] || ""}</aside>}
    </section>
  );
}

import { useEffect, useState } from "react";
import { looks, readPhoto } from "./engine";
import { Download } from "lucide-react";
const local = ["127.0.0.1","localhost"].includes(location.hostname);
export const endpoint = local ? "/api/makeup" : location.hostname === "makeu.top" ? __API__ : "";

export function Direct({ en, diagnosis, index }) {
  const [photo, set] = useState("");
  const [look, choose] = useState(Math.max(0,index));
  const [error, fail] = useState(false);
  const [reading, load] = useState(false);
  const t = (a,b)=>en?b:a;
  return <div className="direct">
    <p>{t("无需下载人脸模型。选图后先在本机预览，确认后才发送给 MakeU 后端和 MiniMax。","Skip the model download. Photos stay on your device until you confirm sending to MakeU and MiniMax.")}</p>
    {!local && <p>{t("云端试用需要访问码，照片将经中国香港服务器转发。不想上传可选本机模式。","Access code required. Photos transit Hong Kong. Choose on-device mode to keep photos local.")}</p>}
    <label>{diagnosis?t("选择带妆照","Makeup photo"):t("选择素颜照","Bare-face photo")}
      <input type="file" disabled={reading} accept="image/jpeg,image/png,image/webp" onChange={async e=>{
        const file=e.target.files[0]; if(!file)return;
        set(""); fail(false); load(true);
        try { set((await readPhoto(file)).toDataURL("image/jpeg",.9)); }
        catch {fail(true)} finally {load(false)}
      }}/>
    </label>
    {error && <aside>{t("请选择 15 MB 以内的有效图片","Choose an image under 15 MB")}</aside>}
    {!diagnosis && <label>{t("试妆风格","Look")}
      <select value={look} onChange={e=>choose(Number(e.target.value))}>
        {looks.map((l,i)=><option key={i} value={i}>{l[+en]}</option>)}
      </select>
    </label>}
    {photo && <><img src={photo} alt={t("原图","Original")}/>
      <Cloud key={look} photo={photo} index={look} en={en} diagnosis={diagnosis} direct/>
    </>}
  </div>
}

export default function Cloud({ photo, en, index, diagnosis, direct }) {
  const [code, change] = useState("");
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
  if (!ready) return direct ? <p>{t("未连接云端服务，可以切换至本机模式。","Cloud unavailable. Switch to on-device mode.")}</p> : null;
  async function run() {
    if (
      !confirm(
        t(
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
    status("busy");
    try {
      const r = await fetch(endpoint, {
        redirect: "error", signal: AbortSignal.timeout(480000),
        method: "POST",
        headers: { "Content-Type": "application/json", ...(!local && {"X-MakeU-Code":code}) },
        body: JSON.stringify({ photo, en, index, diagnosis, provider: ready }),
      });
      if (r.status === 401) return status("code");
      if (r.status === 429) return status("limit");
      if (!r.ok) throw Error();
      set(await r.json());
      status("");
    } catch {
      status("error");
    }
  }
  return (
    <section className="cloud">
      <h3>{t("云端精修", "Cloud refinement")}</h3>
      <small>
        {t(
          "使用原图和当前妆容方向独立生成，可能改变细节。仅在确认后发送原图。",
          "Generated from the original and chosen style. Details may vary. Sent only after confirmation.",
        )}
      </small>
      {result ? (
        <>
          {result.image ? (
            <img width="100%" src={result.image} alt="MakeU" />
          ) : (
            <aside>
              {t(
                "分析已完成，图片生成失败。请检查图像模型权限和余额。",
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
      ) : (
        <>
        {!local && <input type="password" aria-label="MakeU" autoComplete="off"
          placeholder={t("MakeU 访问码（请勿填写 API 密钥）","MakeU access code, never an API key")}
          value={code} onChange={e=>change(e.target.value.trim())}/>}
        <button className="black" onClick={run} disabled={state === "busy" || (!local && (!code || code.startsWith("sk-")))}>
          {state === "busy"
            ? t("正在分析并生成，可能需要几分钟…", "Generating…")
            : t("用 " + ready + " 分析并生成", "Refine with " + ready + "")}
        </button></>
      )}
      {state==="limit" && <aside>{t("正在处理其他请求或已到限额，请稍后再试。","Busy or quota reached. Try later.")}</aside>}
      {state==="code" && <aside>{t("访问码不正确","Invalid access code")}</aside>}
      {state === "error" && (
        <aside>
          {t(
            "生成失败，请检查模型权限、余额与网络。",
            "Failed. Check model access, billing and connection.",
          )}
        </aside>
      )}
    </section>
  );
}

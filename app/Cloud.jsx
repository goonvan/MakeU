import { useEffect, useState } from "react";
import { Download } from "lucide-react";
export default function Cloud({ photo, en, index, diagnosis }) {
  const [ready, enable] = useState(false),
    [result, set] = useState(null),
    [state, status] = useState("");
  const t = (a, b) => (en ? b : a);
  useEffect(() => {
    if (!["127.0.0.1", "localhost"].includes(location.hostname)) return;
    fetch("/api/makeup")
      .then((r) => r.json())
      .then((v) => enable(v.enabled && v.provider))
      .catch(() => {});
  }, []);
  if (!ready) return null;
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
      const r = await fetch("/api/makeup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo, en, index, diagnosis, provider: ready }),
      });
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
          <p style={{ whiteSpace: "pre-wrap" }}>{result.advice}</p>
          {result.image && (
            <a className="black" href={result.image} download="MakeU-AI.png">
              <Download />
              {t("保存精修图", "Save refinement")}
            </a>
          )}
        </>
      ) : (
        <button className="black" onClick={run} disabled={state === "busy"}>
          {state === "busy"
            ? t("正在生成…", "Generating…")
            : t("用 " + ready + " 分析并生成", "Refine with " + ready + "")}
        </button>
      )}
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

"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  Heart,
  ArrowUpRight,
  ScanFace,
  Sparkles,
  Globe2,
  ChevronRight,
  Upload,
  ArrowLeft,
  Download,
  ChevronsLeftRight,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
  House,
  Compass,
  Check,
  RefreshCw,
} from "lucide-react";
import { looks, scan, paint, readPhoto } from "./engine";
import { prepare, watch } from "./model";
import Cloud, { Direct, endpoint } from "./Cloud";
import { tips, reasons } from "./tips";

const all = Array(6).fill(true);
const trends = [0, 3, 4];
export default function MakeU() {
  const [en, lang] = useState(false),
    [page, visit] = useState(0),
    [saved, save] = useState([]),
    [filter, setFilter] = useState(0);
  const [face, setFace] = useState(null),
    [index, choose] = useState(-1),
    [busy, loading] = useState(false),
    [error, fail] = useState(""),
    [parts, setParts] = useState(all),
    [strength, setStrength] = useState(80),
    [split, slide] = useState(45),
    [zoom, focus] = useState(-1);
  const [online, mode] = useState(Boolean(endpoint && endpoint !== "/api/makeup"));
  const [slow, setSlow] = useState(false);
  const [percent, progress] = useState(0);
  const retry = useRef(null);
  const [preview, previewPhoto] = useState("");
  const [reading, readingPhoto] = useState(false);
  const start = useRef(null);
  useEffect(() => {
    if (preview) start.current?.scrollIntoView({block: "center"});
  }, [preview]);
  async function selectPhoto(file) {
    if (!file || busy || reading) return;
    const id = ++ticket.current;
    retry.current = null;
    previewPhoto("");
    fail("");
    readingPhoto(true);
    try {
      const canvas = await readPhoto(file);
      if (id !== ticket.current) return;
      retry.current = file;
      previewPhoto(canvas.toDataURL("image/jpeg",0.86));
    } catch (e) {
      if (id === ticket.current) fail(e.message === "size" ? "size" : "file");
    } finally {
      if (id === ticket.current) readingPhoto(false);
    }
  }
  const input = useRef(),
    ticket = useRef(0);
  const t = (a, b) => (en ? b : a),
    name = (i) => looks[i][+en],
    diagnosis = page === 2,
    studio = page === 1 || diagnosis;
  const nav = t(
    ["首页", "智能试妆", "妆容诊断", "妆容灵感", "我的收藏"],
    ["Home", "Try on", "Analysis", "Explore", "Favorites"],
  );
  const regions = t(
    ["底妆", "眉妆", "眼妆", "腮红", "唇妆", "修容"],
    ["Base", "Brows", "Eyes", "Blush", "Lips", "Contour"],
  );
  useEffect(() => {
    try {
      lang(localStorage.lang === "en");
      save(JSON.parse(localStorage.likes || "[]"));
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "zh-CN";
  }, [en]);
  useEffect(() => {
    if (!studio || online || (endpoint && !busy && !face && percent===0)) return;
    const off = watch(progress);
    prepare().catch(() => {});
    return off;
  }, [studio, online, busy, !!face]);
  useEffect(() => {
    setSlow(false);
    if (!studio || online || (endpoint && !busy && percent===0) || percent === 100) return;
    const timer = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(timer);
  }, [studio, online, busy, percent === 100]);
  function go(n, i = -1) {
    retry.current = null;
    ticket.current++;
    previewPhoto("");
    readingPhoto(false);
    loading(false);
    visit(n);
    choose(i);
    setFace(null);
    fail("");
    setFilter(0);
    setParts(all);
    setStrength(80);
    slide(45);
    focus(-1);
    window.scrollTo(0, 0);
  }
  function like(i) {
    const list = saved.includes(i)
      ? saved.filter((x) => x !== i)
      : [...saved, i];
    save(list);
    try {
      localStorage.likes = JSON.stringify(list);
    } catch {}
  }
  async function upload(file) {
    if (!file || busy) return;
    retry.current = file;
    let id = ++ticket.current;
    loading(true);
    fail("");
    try {
      const result = await scan(file);
      if (id !== ticket.current) return;
      retry.current = null;
      previewPhoto("");
      setFace(result);
      window.scrollTo(0,0);
      if (index < 0 || diagnosis) choose(result.rec);
    } catch (e) {
      if (id === ticket.current) fail(e.message);
    } finally {
      if (id === ticket.current) loading(false);
    }
  }
  const before = useMemo(
    () => face?.canvas.toDataURL("image/jpeg", 0.95),
    [face],
  );
  const after = useMemo(
    () => face && paint(face, index, diagnosis, parts, strength),
    [face, index, diagnosis, parts, strength],
  );
  const ids = [0, 1, 3, 2, 4, 5].filter((i) =>
    page === 4
      ? saved.includes(i)
      : filter === 0 || trends.includes(i) === (filter === 1),
  );
  const home = page === 0;
  const icons = [House, Sparkles, ScanFace, Compass, Heart];
  const tabs = nav.map((item, i) => {
    const Icon = icons[i];
    return (
      <button
        key={i}
        className={page === i ? "active" : ""}
        onClick={() => go(i)}
      >
        <Icon size={19} />
        {item}
      </button>
    );
  });
  const point =
    face && zoom >= 0 ? face.p[[151, 105, 159, 116, 13, 6][zoom]] : null;
  return (
    <div className={home ? "night" : "day"}>
      <header>
        <div className="wrap bar">
          <button className="logo" onClick={() => go(0)}>
            MakeU
          </button>
          <nav>{tabs.slice(0, 4)}</nav>
          <div className="tools">
            <button
              onClick={() => {
                lang(!en);
                try {
                  localStorage.lang = en ? "zh" : "en";
                } catch {}
              }}
            >
              <Globe2 size={17} />
              {t("EN", "中文")}
            </button>
            <span />
            <button aria-label={nav[4]} onClick={() => go(4)}>
              <Heart size={20} fill={page === 4 ? "currentColor" : "none"} />
            </button>
          </div>
        </div>
      </header>
      {home && (
        <section className="hero">
          <div className="visual">
            <img src="./hero.webp" alt="" />
            <svg viewBox="0 0 1536 1024" aria-hidden="true">
              <path d="M732 313 Q850 153 1006 207 M760 380 Q855 462 997 371 M767 409 Q830 542 1031 560 M752 414 Q812 613 982 656" />
              {[
                [732, 313],
                [853, 221],
                [1006, 207],
                [760, 380],
                [886, 416],
                [997, 371],
                [767, 409],
                [1031, 560],
                [982, 656],
              ].map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r="4" />
              ))}
            </svg>
          </div>
          <div className="wrap intro">
            <div className="kicker">
              <i /> AI MAKEUP STUDIO
            </div>
            <h1>
              {t(
                <>
                  探索属于
                  <br />
                  你的美<em>。</em>
                </>,
                <>
                  Beauty,
                  <br />
                  <em>uniquely you.</em>
                </>,
              )}
            </h1>
            <p>
              {t(
                "上传一张照片，找到适合你的妆容。",
                "Find your signature look with a single photo.",
              )}
            </p>
            <div className="actions">
              <button onClick={() => go(1)}>
                <Sparkles />
                {t("AI 智能试妆", "AI Try-on")}
                <ArrowUpRight />
              </button>
              <button onClick={() => go(2)}>
                <ScanFace />
                {t("AI 妆容诊断", "AI Analysis")}
                <ArrowUpRight />
              </button>
            </div>
          </div>
        </section>
      )}
      {!studio ? (
        <main className="wrap gallery">
          <div className="title">
            <h2>{home ? t("热门妆容", "Featured looks") : nav[page]}</h2>
            {home && (
              <button onClick={() => go(3)}>
                {t("查看全部", "View all")}
                <ChevronRight size={17} />
              </button>
            )}
          </div>
          {page === 3 && (
            <div className="chips">
              {t(
                ["全部", "流行趋势", "经典妆容"],
                ["All", "Trending", "Classics"],
              ).map((v, i) => (
                <button
                  key={v}
                  className={filter === i ? "selected" : ""}
                  onClick={() => setFilter(i)}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
          <div className="grid">
            {(home ? ids.slice(0, 4) : ids).map((i) => (
              <article key={i}>
                <button className="look" onClick={() => go(1, i)}>
                  <img loading="lazy" decoding="async" fetchPriority="low" src={"./" + i + ".webp"} alt="" />
                  <b>
                    {name(i)}
                    <ArrowUpRight size={19} />
                  </b>
                </button>
                <button
                  className="heart"
                  aria-label={nav[4] + " " + name(i)}
                  aria-pressed={saved.includes(i)}
                  onClick={() => like(i)}
                >
                  <Heart
                    size={18}
                    fill={saved.includes(i) ? "#ffc7ca" : "none"}
                  />
                </button>
              </article>
            ))}
          </div>
          {!ids.length && (
            <center>
              <Heart />
              <p>
                {t(
                  "点亮妆容上的爱心，即可收藏到这台设备。",
                  "Tap a heart to save looks on this device.",
                )}
              </p>
              <button className="black" onClick={() => go(3)}>
                {nav[3]}
              </button>
            </center>
          )}
          {page === 3 && (
            <small>
              2026.12 · {t("本季趋势参考", "Seasonal inspiration")} · Who What
              Wear　
              <a href="https://www.whowhatwear.com/beauty/makeup/winter-eyeshadow-trends-2026">
                {regions[2]}
              </a>{" "}
              /{" "}
              <a href="https://www.whowhatwear.com/beauty/makeup/winter-2026-blush-trends">
                {regions[3]}
              </a>
            </small>
          )}
        </main>
      ) : (
        <main className="wrap studio">
          <button className="back" onClick={() => go(0)}>
            <ArrowLeft size={17} />
            {nav[0]}
          </button>
          <h2>AI {nav[page]}</h2>
          {endpoint && !face && <div className="methods">
            {[true,false].map(v=><button key={String(v)} disabled={busy || reading}
              aria-pressed={online===v} onClick={()=>mode(v)}>
              {v?t("MiniMax 云端","MiniMax Cloud"):t("本机试妆","On device")}
            </button>)}
          </div>}
          {online ? <Direct key={page+"-"+index} {...{en,diagnosis,index}} /> : <>
          <input
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp"
            ref={input}
            onChange={(e) => {
              selectPhoto(e.target.files[0]);
              e.target.value = "";
            }}
          />
          {!face ? (
            <div className="columns">
              <div className="upload-box">
                <button
                  disabled={busy || reading}
                  className={preview ? "drop picked" : "drop"}
                  onClick={() => input.current.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    selectPhoto(e.dataTransfer.files[0]);
                  }}
                >
                  {preview && <img src={preview} alt={t("原图","Original")} />}
                  {busy || reading ? <RefreshCw className="spin" /> : <Upload size={preview ? 18 : 34} />}
                  <strong>
                    {reading ? t("正在读取照片…","Reading photo…") : preview && !busy ? t("更换照片","Change photo") : busy
                      ? percent < 100
                        ? t("正在准备人脸模型…", "Preparing model…")
                        : t("正在定位面部特征…", "Mapping your face…")
                      : diagnosis
                        ? t("上传带妆照", "Upload a makeup photo")
                        : t("上传素颜照", "Upload a bare-face photo")}
                  </strong>
                  {!preview && <span>JPG / PNG / WebP · 15 MB</span>}
                  {(!endpoint || busy || percent > 0) && percent >= 0 && percent < 100 && (
                    <>
                      <progress value={percent} max="100" />
                      <span aria-live="polite">
                        {percent >= 96
                          ? t("正在启动模型", "Starting model")
                          : t("加载人脸模型", "Loading model")}{" "}
                        · {percent}%
                      </span>
                      <span>
                        {t(
                          "首次约 7 MB，加载时可以选照片",
                          "About 7 MB initially. Choose a photo anytime.",
                        )}
                      </span>
                    </>
                  )}
                  {error && percent >= 0 && (
                    <aside role="alert">
                      {{
                        file: t("无法读取图片", "Unreadable image"),
                        size: t("图片超过 15 MB", "Image exceeds 15 MB"),
                        face: t(
                          "请确保照片中有且仅有一张清晰人脸。",
                          "Use a photo with one clear face.",
                        ),
                        front: t(
                          "请靠近镜头并正视前方",
                          "Move closer and face the camera",
                        ),
                      }[error] ||
                        t(
                          "模型加载失败，请刷新重试。",
                          "Model unavailable. Refresh and retry.",
                        )}
                    </aside>
                  )}
                </button>
                {preview && <button ref={start} className="black start-makeup" disabled={busy}
                  onClick={() => upload(retry.current)}>
                  <Sparkles size={19} />
                  {busy ? t("正在分析…","Analyzing…") : diagnosis ? t("开始诊断","Start analysis") : t("开始试妆","Start try-on")}
                </button>}
                {["makeu.top", "goonvan.github.io"].includes(location.hostname) &&
                  (slow || percent < 0) &&
                  percent !== 100 && (
                    <aside>
                      <a
                        className="black"
                        href="https://makeu-studio.workspace-957326.chatgpt.site/?v=3"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t(
                          "加载慢？打开备用站",
                          "Slow connection? Open alternate site",
                        )}
                      </a>
                      <p>
                        {t(
                          "照片不会自动转移，请在新页面重新选择。",
                          "Choose your photo again on the new site.",
                        )}
                      </p>
                    </aside>
                  )}
                {percent < 0 && (
                  <aside role="alert">
                    {t(
                      "人脸模型加载失败，请检查网络。",
                      "Model unavailable. Check your network.",
                    )}
                    <button
                      className="black"
                      onClick={() => {
                        fail("");
                        if (retry.current) upload(retry.current);
                        else prepare().catch(() => {});
                      }}
                    >
                      {t("继续加载", "Retry")}
                    </button>
                  </aside>
                )}
              </div>
              <section className="guide">
                {index >= 0 ? (
                  <>
                    <img src={"./" + index + ".webp"} alt="" />
                    <h3>{name(index)}</h3>
                    <button className="back" onClick={() => go(3)}>
                      {t("更换妆容", "Change look")} →
                    </button>
                  </>
                ) : (
                  <h3>
                    {diagnosis
                      ? t("从六个区域看妆容", "Six areas of your makeup")
                      : t("为你匹配妆容", "Find your match")}
                  </h3>
                )}
                <p>
                  {diagnosis
                    ? t(
                        "根据局部色彩和明暗对比，查看分区建议与调整预览。",
                        "See localized tips and a retouch preview based on color and contrast.",
                      )
                    : t(
                        "根据照片中的唇色、眉眼对比和脸颊色彩推荐妆容，可逐款试用。",
                        "Explore looks matched to your lip color, eye contrast and cheek tones.",
                      )}
                </p>
                <p>
                  {t(
                    "请使用自然光下的单人正脸照，避免遮挡、滤镜和强阴影。",
                    "Use an unobstructed front-facing portrait in daylight without filters or harsh shadows.",
                  )}
                </p>
                <small>
                  <ShieldCheck size={18} />
                  {t(
                    "默认本机处理，离开此页即清除预览。",
                    "On-device by default. Leaving clears the preview.",
                  )}
                </small>
              </section>
            </div>
          ) : (
            <div className="columns">
              <section className="preview">
                <div
                  className="compare"
                  style={{
                    aspectRatio: face.canvas.width + "/" + face.canvas.height,
                    maxWidth:
                      (70 * face.canvas.width) / face.canvas.height + "vh",
                  }}
                >
                  <div
                    style={{
                      transform: point ? "scale(2)" : "none",
                      transformOrigin: point
                        ? (point[0] / face.canvas.width) * 100 +
                          "% " +
                          (point[1] / face.canvas.height) * 100 +
                          "%"
                        : "center",
                    }}
                  >
                    <img src={after} alt={nav[page]} />
                  </div>
                  <div
                    style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}
                  >
                    <img
                      src={before}
                      style={{
                        transform: point ? "scale(2)" : "none",
                        transformOrigin: point
                          ? (point[0] / face.canvas.width) * 100 +
                            "% " +
                            (point[1] / face.canvas.height) * 100 +
                            "%"
                          : "center",
                      }}
                      alt={t("原图", "Before")}
                    />
                  </div>
                  {point && (
                    <button className="unzoom" onClick={() => focus(-1)}>
                      <ZoomOut size={17} />
                      {regions[zoom]}
                    </button>
                  )}
                  <b>{t("原图", "Before")}</b>
                  <b>{t("效果", "After")}</b>
                  <i style={{ left: split + "%" }}>
                    <ChevronsLeftRight />
                  </i>
                  <input
                    aria-label={t("对比", "Compare")}
                    type="range"
                    value={split}
                    onChange={(e) => slide(+e.target.value)}
                  />
                </div>
                <div className="title">
                  <button onClick={() => go(page)}>
                    <Upload size={17} />
                    {t("重新上传", "Replace")}
                  </button>
                  <a className="black" href={after} download="MakeU.jpg">
                    <Download size={18} />
                    {t("保存效果图", "Save image")}
                  </a>
                </div>
              </section>
              <section>
                <h3>
                  {diagnosis ? t("分区调整", "Your adjustments") : name(index)}
                </h3>
                {!diagnosis && (
                  <>
                    <p>
                      {t("推荐", "Suggested")} · {name(face.rec)} —{" "}
                      {reasons[face.rec][+en]}
                    </p>
                    <div className="choices">
                      {looks.map((l, i) => (
                        <button
                          key={i}
                          className={i === index ? "chosen" : ""}
                          onClick={() => {
                            choose(i);
                            if (innerWidth <= 740)
                              document
                                .querySelector(".compare")
                                .scrollIntoView({ block: "center" });
                          }}
                        >
                          <img src={"./" + i + ".webp"} alt="" />
                          {name(i)}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <label>
                  {t("妆效浓度", "Intensity")}{" "}
                  <input
                    type="range"
                    value={strength}
                    onChange={(e) => setStrength(+e.target.value)}
                  />
                  {strength}%
                </label>
                <small>
                  {diagnosis
                    ? t(
                        "光线会影响判断。勾选区域预览叠妆，点击放大镜查看细节。",
                        "Lighting affects readings. Toggle layers or zoom into details.",
                      )
                    : t(
                        "按区域调整，点击放大镜查看细节。",
                        "Toggle regions or zoom in for detail.",
                      )}
                </small>
                {regions.map((v, i) => (
                  <div className="region" key={i}>
                    <button
                      aria-pressed={parts[i]}
                      onClick={() =>
                        setParts(parts.map((b, j) => (i === j ? !b : b)))
                      }
                    >
                      <span>{parts[i] && <Check size={15} />}</span>
                      {v}
                    </button>
                    <button
                      aria-label={v + " zoom"}
                      onClick={() => {
                        focus(zoom === i ? -1 : i);
                        if (innerWidth <= 740)
                          document
                            .querySelector(".compare")
                            .scrollIntoView({ block: "center" });
                      }}
                    >
                      {zoom === i ? <ZoomOut /> : <ZoomIn />}
                    </button>
                    {diagnosis && <p>{tips[i][+face.values[i]][+en]}</p>}
                  </div>
                ))}
                <Cloud
                  key={index}
                  photo={before}
                  en={en}
                  index={index}
                  diagnosis={diagnosis}
                />
              </section>
            </div>
          )}
          </>}
        </main>
      )}
      <footer className="wrap">MakeU　·　AI MAKEUP STUDIO</footer>
      <div className="mobile">{tabs}</div>
    </div>
  );
}

"use client";
import { useState, useEffect } from "react";
import { Scissors, Heart, ArrowUpRight, ScanFace, Sparkles, Globe2, ChevronRight, ArrowLeft, House, Compass, UserRound } from "lucide-react";
import { looks } from "./engine";
import Account, { session } from "./Account";
import { Direct } from "./Cloud";

const trends = [0, 3, 4];
export default function MakeU() {
  const [en, lang] = useState(false),
    [page, visit] = useState(0),
    [saved, save] = useState([]),
    [filter, setFilter] = useState(0);
  const [user,identify] = useState(undefined);
  const [index, choose] = useState(-1);
  const t = (a, b) => (en ? b : a),
    name = (i) => looks[i][+en],
    diagnosis = page === 2,
    hair = page === 6,
    studio = page === 1 || diagnosis || page === 5 || hair;
  const nav = t(
    ["首页", "智能试妆", "妆容诊断", "妆容灵感", "我的","妆容设计","发型设计"],
    ["Home", "Try on", "Analysis", "Explore", "Me","Makeup design","Hair design"],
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
    let active=true;
    if(page===5 || (!studio && page!==4)) return;
    session().then(name=>{if(active) identify(name)}).catch(()=>{if(active) identify(null)});
    return ()=>{active=false};
  },[page]);
  function display(n,i=-1) {
    identify(undefined);
    visit(n);
    choose(i);
    setFilter(0);
    window.scrollTo(0,0);
  }
  function go(n,i=-1) {
    if(n===page) return;
    if([1,2,5,6].includes(n)) {
      if((n===1||n===2) && page!==5) history.pushState({studio:5}, "",location.href);
      history.pushState({studio:n,index:i},"",location.href);
    }
    display(n,i);
  }
  useEffect(() => {
    const back=()=>display(history.state?.studio || 0,history.state?.index ?? -1);
    if(history.state?.studio) back();
    window.addEventListener("popstate",back);
    return ()=>window.removeEventListener("popstate",back);
  },[]);
  function like(i) {
    const list = saved.includes(i)
      ? saved.filter((x) => x !== i)
      : [...saved, i];
    save(list);
    try {
      localStorage.likes = JSON.stringify(list);
    } catch {}
  }
  const ids = [0, 1, 3, 2, 4, 5].filter((i) =>
    page === 4
      ? saved.includes(i)
      : filter === 0 || trends.includes(i) === (filter === 1),
  );
  const home = page === 0;
  const tabs = [0,3,4].map(i => {
    const Icon = {0:House,3:Compass,4:UserRound}[i];
    const item = nav[i];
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
  return (
    <div className={home ? "night" : "day"}>
      <header>
        <div className="wrap bar">
          <button className="logo" onClick={() => studio && history.state?.studio ? history.go(page===1||page===2?-2:-1) : go(0)}>
            MakeU
          </button>
          {!studio && <nav>{tabs}</nav>}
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
              <i /> AI BEAUTY STUDIO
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
                "上传一张照片，试试新发型和新妆容。",
                "Explore new hairstyles and makeup with one photo.",
              )}
            </p>
            <div className="actions">
              <button onClick={() => go(6)}>
                <Scissors />
                {nav[6]}
                <ArrowUpRight />
              </button>
              <button onClick={() => go(5)}>
                <Sparkles />
                {nav[5]}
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
          {page === 4 && <>
            {user===undefined ? <p>…</p> : <Account t={t} user={user} onChange={identify}/>}
            <h3 className="favorites">{t("我的收藏","My favorites")}</h3>
          </>}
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
                  aria-label={t("收藏 ","Favorite ") + name(i)}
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
          <button className="back" onClick={() => history.state?.studio ? history.back() : go(0)}>
            <ArrowLeft size={17} />
            {t("返回","Back")}
          </button>
          <h2>{nav[page]}</h2>
          {page===5 ? <div className="makeup-menu">
            {[1,2].map(n=><button key={n} onClick={()=>go(n)}>
              <img src={n===1?"./0.webp":"./1.webp"} alt="" />
              <span>{n===1?<Sparkles/>:<ScanFace/>}<strong>{nav[n]}</strong>
              <small>{n===1?t("上传素颜照，预览不同妆容","Preview a look on your bare face"):t("上传带妆照，获取调整建议和效果图","Refine your makeup with tailored tips")}</small></span>
              <ArrowUpRight/>
            </button>)}
          </div> : <>
          {user===undefined ? <p>…</p> : user ? <Direct key={page+"-"+index+user} {...{en,diagnosis,index,hair}} expired={()=>identify(null)} />
            : <Account t={t} user={null} intent={nav[page]} onChange={identify}/>}</>}
        </main>
      )}
      <footer className="wrap">MakeU　·　AI BEAUTY STUDIO</footer>
      {!studio && <div className="mobile">{tabs}</div>}
    </div>
  );
}

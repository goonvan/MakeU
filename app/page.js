"use client";
import { useState, useEffect } from "react";
import { Scissors, Heart, ArrowUpRight, ScanFace, Sparkles, Globe2, ChevronRight, ArrowLeft, House, Compass, UserRound, Venus, Mars } from "lucide-react";
import { catalog } from "../looks.mjs";
import { LookArt, TrendNotes, MensNotes } from "./Trends";
import Account, { session } from "./Account";
import { hairCatalog, mensHotHair, mensOtherHair } from "../hair.mjs";
import { HairArt } from "./Hair";
import { Direct } from "./Cloud";


export default function MakeU() {
  const [men,setMen]=useState(()=>{try{return localStorage.edition==="men"}catch{return false}});
  const [busy,setBusy]=useState(false);
  const {looks,trendingIds,classicIds,otherIds}=catalog(men);
  const hairstyles=hairCatalog(men);
  const allIds=[...trendingIds,...(otherIds||classicIds)];
  const [en, lang] = useState(false),
    [page, visit] = useState(0),
    [saved, save] = useState([]),
    [filter, setFilter] = useState(0);
  const [hairGallery,showHair]=useState(false);
  const [handoff,transfer]=useState(null);
  const [user,identify] = useState(undefined);
  const [index, choose] = useState(-1);
  const t = (a, b) => (en ? b : a),
    name = (i) => (i>=100 ? hairstyles[i-100] : looks[i])[+en],
    diagnosis = page === 2 || page === 8,
    hair = page === 7 || page === 8,
    menu = page === 5 || page === 6,
    studio = page === 1 || diagnosis || menu || hair;
  const nav = t(
    ["首页", "智能试妆", "妆容诊断", "灵感", "我的","妆容设计","发型设计","智能试发","发型诊断"],
    ["Home", "Try on", "Analysis", "Inspiration", "Me","Makeup design","Hair design","Try hairstyles","Hair analysis"],
  );
  useEffect(() => {
    try {
      lang(localStorage.lang === "en");


      save(JSON.parse(localStorage[men?"mensLikes":"likes"] || "[]"));
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "zh-CN";
  }, [en]);
  useEffect(() => {
    let active=true;
    if(menu || (!studio && page!==4)) return;
    session().then(name=>{if(active) identify(name)}).catch(()=>{if(active) identify(null)});
    return ()=>{active=false};
  },[page]);
  function display(n,i=-1) {
    setBusy(false);
    transfer(null);
    identify(undefined);
    visit(n);
    choose(i);
    setFilter(0);
    window.scrollTo(0,0);
  }
  function go(n,i=-1) {
    if(n===page) return;
    if(n===3)showHair(false);
    if([1,2,5,6,7,8].includes(n)) {
      const parent=(n===1||n===2)?5:(n===7||n===8)?6:null;
      if(parent && page!==parent) history.pushState({studio:parent}, "",location.href);
      history.pushState({studio:n,index:i},"",location.href);
    }
    display(n,i);
  }
  function tryRecommendation(photo,id){
    history.replaceState({studio:7,index:id},"",location.href);
    transfer({photo,user});
    visit(7);
    choose(id);
    window.scrollTo(0,0);
  }
  useEffect(() => {
    const back=()=>display(history.state?.studio || 0,history.state?.index ?? -1);
    if(history.state?.studio) back();
    window.addEventListener("popstate",back);
    return ()=>window.removeEventListener("popstate",back);
  },[]);
  function edition(next){
    if(next===men || busy)return;
    setMen(next);
    setFilter(0);
    choose(-1);
    if(studio)history.replaceState({...history.state,index:-1},"",location.href);
    save([]);
    try{
      localStorage.edition=next?"men":"women";
      save(JSON.parse(localStorage[next?"mensLikes":"likes"]||"[]"));
    }catch{}
  }
  function like(i) {
    const list = saved.includes(i)
      ? saved.filter((x) => x !== i)
      : [...saved, i];
    save(list);
    try {
      localStorage[men?"mensLikes":"likes"] = JSON.stringify(list);
    } catch {}
  }
  const hairIds=hairstyles.map((_,i)=>100+i);
  const hairPicks=men?(filter===1?mensHotHair:filter===2?mensOtherHair:[...mensHotHair,...mensOtherHair]).map(i=>100+i):hairIds;
  const ids = page===4 ? [...hairIds,...allIds].filter(i=>saved.includes(i)) :
    page===3 && hairGallery ? hairPicks :
    page===0 || filter===1 ? trendingIds : filter===2 ? classicIds : allIds;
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
    <div className={home ? "night" : "day"} data-edition={men?"men":"women"}>
      <header>
        <div className="wrap bar">
          <button className="logo" onClick={() => studio && history.state?.studio ? history.go(menu?-1:-2) : go(0)}>
            MakeU
          </button>
          {!studio && <nav>{tabs}</nav>}
          <div className="tools">
            <div className="edition" role="group" aria-label={t("风格版本","Style edition")}>
              <button disabled={busy} aria-label={t("女版","Women")} title={t("女版","Women")} aria-pressed={!men} onClick={()=>edition(false)}><Venus size={21} aria-hidden="true"/></button>
              <button disabled={busy} aria-label={t("男版","Men")} title={t("男版","Men")} aria-pressed={men} onClick={()=>edition(true)}><Mars size={21} aria-hidden="true"/></button>
            </div>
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
            <img src={men?"./men-hero.webp":"./hero.webp"} alt="" />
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
                  {men?"找到你的":"探索属于"}
                  <br />
                  {men?"风格":"你的美"}<em>。</em>
                </>,
                <>
                  {men?"Style,":"Beauty,"}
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
            <h2>{home ? men?t("2026 热门男妆","2026 Men’s Makeup Picks"):t("2026 热门妆容精选", "2026 Makeup Picks") : nav[page]}</h2>
            {home && (
              <button onClick={() => go(3)}>
                {t("更多灵感", "Explore")}
                <ChevronRight size={17} />
              </button>
            )}
          </div>
          {page === 4 && <>
            {user===undefined ? <p>…</p> : <Account t={t} user={user} onChange={identify}/>}
            <h3 className="favorites">{t("我的收藏","My favorites")}</h3>
          </>}
          {page===3 && <div className="hair-mode inspiration-mode">
            <button aria-pressed={!hairGallery} onClick={()=>showHair(false)}><Sparkles size={17}/>{t("妆容灵感","Makeup")}</button>
            <button aria-pressed={hairGallery} onClick={()=>showHair(true)}><Scissors size={17}/>{t("发型灵感","Hair")}</button>
          </div>}
          {page === 3 && (men || !hairGallery) && (
            <div className="chips">
              {t(
                ["全部", "2026 热门", hairGallery?"其他发型":"经典妆容"],
                ["All", "2026 Picks", hairGallery?"Other styles":"Classics"],
              ).map((v, i) => (
                <button
                  key={v}
                  aria-pressed={filter===i} className={filter === i ? "selected" : ""}
                  onClick={() => setFilter(i)}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
          <div className="grid">
            {ids.map((i) => (
              <article key={i}>
                <button className="look" onClick={() => i>=100 ? go(7,i-100) : go(1,i)}>
                  {i>=100?<HairArt men={men} id={i-100}/>:<LookArt men={men} id={i}/>}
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
                  "点亮妆容或发型上的爱心，即可收藏到这台设备。",
                  "Tap a heart to save looks on this device.",
                )}
              </p>
              <button className="black" onClick={() => go(3)}>
                {nav[3]}
              </button>
            </center>
          )}
          {men && (home || (page===3 && filter!==2)) && <MensNotes hair={!home && hairGallery} t={t}/>}
          {!men && (home || (page===3 && !hairGallery && filter!==2)) && <TrendNotes t={t}/>}
        </main>
      ) : (
        <main className="wrap studio">
          <button className="back" onClick={() => history.state?.studio ? history.back() : go(0)}>
            <ArrowLeft size={17} />
            {t("返回","Back")}
          </button>
          <h2>{nav[page]}</h2>
          {menu ? <div className="makeup-menu">
            {(page===6?[7,8]:[1,2]).map(n=><button key={n} onClick={()=>go(n)}>
              {page===6 ? <HairArt men={men} id={n===7?3:1}/> : men?<LookArt men id={n===1?5:1}/> : <img src={n===1?"./0.webp":"./1.webp"} alt="" />}
              <span>{n===7?<Scissors/>:n===1?<Sparkles/>:<ScanFace/>}<strong>{nav[n]}</strong>
              <small>{n===7?t("智能推荐、预设发型或自定义造型与发色","Get a recommendation, try a preset or customize your hair"):n===8?t("分析当前发型，推荐适合你的造型","Review your hair and find a new style"):n===1?t("上传素颜照，预览不同妆容","Preview a look on your bare face"):t("上传带妆照，获取调整建议和效果图","Refine your makeup with tailored tips")}</small></span>
              <ArrowUpRight/>
            </button>)}
          </div> : <>
          {user===undefined ? <p>…</p> : user ? <Direct key={page+"-"+user} {...{men,setBusy,en,diagnosis,index,hair,tryRecommendation}} initialPhoto={handoff?.user===user ? handoff.photo : ""} expired={()=>{transfer(null);identify(null)}} />
            : <Account t={t} user={null} intent={nav[page]} onChange={identify}/>}</>}
        </main>
      )}
      <footer className="wrap">MakeU　·　AI BEAUTY STUDIO</footer>
      {!studio && <div className="mobile">{tabs}</div>}
    </div>
  );
}

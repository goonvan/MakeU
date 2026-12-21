import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";

export function MakeupStrength({ photo, image, t }) {
  const canvas = useRef(null);
  const [pair, setPair] = useState(null);
  const [strength, setStrength] = useState(40);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load(url) {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    }
    Promise.all([load(photo), load(image)]).then(images => {
      if (active) setPair(images);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [photo, image]);

  useEffect(() => {
    if (!pair) return;
    const surface = canvas.current;
    const context = surface.getContext("2d");
    const [original, edited] = pair;
    context.globalAlpha = 1;
    context.drawImage(original, 0, 0, surface.width, surface.height);
    context.globalAlpha = strength / 100;
    context.drawImage(edited, 0, 0, surface.width, surface.height);
    context.globalAlpha = 1;
  }, [pair, strength]);

  function save(event) {
    if (pair) event.currentTarget.href = canvas.current.toDataURL("image/jpeg", 0.94);
  }
  return <>
    {pair ? <canvas ref={canvas} width={pair[1].naturalWidth} height={pair[1].naturalHeight}
      style={{width:"100%",height:"auto"}} role="img" aria-label={t("当前显色效果","Makeup preview")}/>
      : <img width="100%" src={image} alt={t("试妆效果","Makeup preview")}/>}
    {pair && <label>{t("妆容显色程度","Makeup intensity")} · {strength}%
      <input type="range" min="0" max="100" step="1" value={strength}
        style={{width:"100%",accentColor:"#713452"}} onChange={event=>setStrength(Number(event.target.value))}/>
    </label>}
    {(pair || failed) && <a className="black" href={image} download="MakeU-makeup.jpg" onClick={save}>
      <Download/>{t("保存试妆图","Save makeup preview")}
    </a>}
  </>;
}

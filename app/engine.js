export const looks = [
  ["清透裸妆", "Rose Veil", "#ce5972", "#ff7995", "#bc786e", 0.3],
  ["复古红唇", "Vintage Rouge", "#940c28", "#d78577", "#834c42", 0.8],
  ["摩卡烟熏", "Mocha Smoke", "#984633", "#cb724f", "#653728", 0.65],
  ["冰透微光", "Frosted Lilac", "#bf5179", "#eb88a2", "#c6a4ef", 0.48],
  ["暖阳珊瑚", "Coral Sun", "#e45137", "#ff6237", "#bc6834", 0.35],
  ["上扬猫眼", "Cat Eye", "#bc6473", "#ea9388", "#724845", 1],
];
import { prepare } from "./model";
export async function readPhoto(file) {
  if (file.size > 15 * 1024 * 1024) throw Error("size");
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) throw Error("file");
  const short=Math.min(img.width,img.height),long=Math.max(img.width,img.height);
  if (short<128 || long>3*short) {img.close();throw Error("file")}
  const canvas = document.createElement("canvas"), scale = Math.min(1,1080/short);
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return canvas;
}
export async function scan(file) {
  const canvas = await readPhoto(file);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const detector = await prepare();
  const input = document.createElement("canvas");
  const ratio = Math.min(1, 720 / Math.max(canvas.width, canvas.height));
  input.width = canvas.width * ratio;
  input.height = canvas.height * ratio;
  input.getContext("2d").drawImage(canvas, 0, 0, input.width, input.height);
  const faces = detector.detect(input).faceLandmarks;
  if (faces.length !== 1) throw Error("face");
  const p = faces[0].map((v) => [v.x * canvas.width, v.y * canvas.height]);
  const d = (a, b) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1]);
  const w = d(234, 454);
  if (w < 115 || Math.min(d(1, 234), d(1, 454)) < w * 0.26)
    throw Error("front");
  function sample(i) {
    const r = Math.max(1, Math.round(w * 0.009)),
      data = ctx.getImageData(p[i][0] - r, p[i][1] - r, 2 * r, 2 * r).data;
    let light = 0,
      red = 0;
    for (let j = 0; j < data.length; j += 4) {
      light += 0.3 * data[j] + 0.6 * data[j + 1] + 0.1 * data[j + 2];
      red += data[j] - data[j + 1];
    }
    return [light / (4 * r * r), red / (4 * r * r)];
  }
  const avg = (ids, k = 0) =>
    ids.reduce((a, i) => a + sample(i)[k], 0) / ids.length;
  const skin = avg([101, 330, 151]),
    lip = avg([15, 16, 11], 1) - avg([101, 330], 1);
  const brow = skin - avg([66, 296, 105, 334]),
    eye = skin - avg([27, 257]),
    blush = avg([116, 345], 1) - avg([151, 199], 1);
  const uneven = Math.abs(sample(116)[0] - sample(345)[0]) > 25;
  const rec =
    lip > 34
      ? 1
      : eye > 42
        ? 2
        : brow > 55
          ? 5
          : blush > 10
            ? 0
            : avg([101, 330], 1) > 28
              ? 4
              : 3;
  return {
    canvas,
    p,
    w,
    rec,
    values: [
      uneven,
      brow > 42,
      eye > 30,
      blush > 9,
      lip > 26,
      d(10, 152) > w * 1.38,
    ],
  };
}
export function paint(face, index, diagnosis, enabled, strength) {
  const { canvas, p, w, values } = face,
    out = canvas.cloneNode(),
    ctx = out.getContext("2d");
  ctx.drawImage(canvas, 0, 0);
  const [, , lips, cheek, shadow, wing] = diagnosis
    ? [
        "",
        "",
        values[4] ? "#d28b83" : "#c05365",
        values[3] ? "#e5b5a4" : "#ec8071",
        values[2] ? "#deae9e" : "#9d6554",
        values[2] ? 0.14 : 0.42,
      ]
    : looks[index];
  const gain = (i) =>
    enabled[i] ? (strength / 100) * (diagnosis && values[i] ? 0.45 : 1) : 0;
  function path(ids) {
    ids.forEach((id, i) => (i ? ctx.lineTo(...p[id]) : ctx.moveTo(...p[id])));
    ctx.closePath();
  }
  function fill(ids, color, alpha, blur, hole) {
    ctx.save();
    ctx.beginPath();
    path(ids);
    if (hole) path(hole);
    ctx.filter = "blur(" + blur * w + "px)";
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.fill("evenodd");
    ctx.restore();
  }
  function glow(i, color, a, x, y, rotation = 0) {
    ctx.save();
    ctx.translate(...p[i]);
    ctx.rotate(rotation);
    ctx.scale(x * w, y * w);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color + "00");
    ctx.fillStyle = g;
    ctx.globalAlpha = a;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  path([
    10, 109, 67, 103, 54, 21, 162, 127, 234, 93, 132, 58, 172, 136, 150, 149,
    176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454, 356, 389,
    251, 284, 332, 297, 338,
  ]);
  ctx.clip();
  glow(151, "#fff1dd", 0.19 * gain(0), 0.31, 0.21);
  glow(6, "#fff3de", 0.24 * gain(5), 0.045, 0.2);
  for (const right of [false, true]) {
    const s = right ? 1 : -1;
    glow(
      right ? 345 : 116,
      cheek,
      (!diagnosis && index === 4 ? 0.6 : 0.44) * gain(3),
      0.21,
      0.12,
      s * 0.3,
    );
    glow(right ? 280 : 50, "#ffeedf", 0.22 * gain(0), 0.17, 0.15);
    glow(right ? 366 : 137, "#703e31", 0.27 * gain(5), 0.14, 0.085, -s * 0.52);
    fill(
      right
        ? [336, 296, 334, 293, 300, 276, 283, 282, 295, 285]
        : [107, 66, 105, 63, 70, 46, 53, 52, 65, 55],
      diagnosis && values[1] ? "#be9580" : "#422120",
      0.36 * gain(1),
      0.008,
    );
    const lid = right
      ? [362, 398, 384, 385, 386, 387, 388, 466, 263]
      : [133, 173, 157, 158, 159, 160, 161, 246, 33];
    fill(
      [...lid, ...(right ? [260, 259, 257, 258, 286] : [30, 29, 27, 28, 56])],
      shadow,
      0.68 * gain(2),
      0.013,
    );
    const corner = p[lid[8]];
    ctx.beginPath();
    lid.forEach((id) => ctx.lineTo(...p[id]));
    ctx.lineTo(corner[0] + s * w * 0.083 * wing, corner[1] - w * 0.052 * wing);
    ctx.strokeStyle = "#29141b";
    ctx.lineWidth = w * 0.009 * wing;
    ctx.globalAlpha = gain(2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...corner);
    ctx.lineTo(corner[0] + s * w * 0.083 * wing, corner[1] - w * 0.052 * wing);
    ctx.lineTo(...p[lid[6]]);
    ctx.fillStyle = "#261820";
    ctx.fill();
    if (!diagnosis && index === 3)
      glow(right ? 257 : 27, "#fffaff", 0.8 * gain(2), 0.066, 0.027);
  }
  ctx.restore();
  fill(
    [
      61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17,
      84, 181, 91, 146,
    ],
    lips,
    (!diagnosis && index === 1 ? 0.88 : 0.65) * gain(4),
    0.004,
    [
      78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14,
      87, 178, 88, 95,
    ],
  );
  return out.toDataURL("image/jpeg", 0.95);
}

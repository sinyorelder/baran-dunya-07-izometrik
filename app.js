// İzometrik şehir: harita SVG olarak üretilir, kaydırdıkça binalar kurulur.
(() => {
  "use strict";

  const AZ = matchMedia("(prefers-reduced-motion: reduce)");
  const SVGNS = 'xmlns="http://www.w3.org/2000/svg"';

  /* ---------- izometrik yardımcılar ---------- */
  const T = 32, HT = 16;
  const P = (x, y, z = 0) => [(x - y) * T, (x + y) * HT - z];
  const f = (n) => Math.round(n * 10) / 10;
  const pts = (a) => a.map((p) => f(p[0]) + "," + f(p[1])).join(" ");
  const poly = (a, c) => `<polygon points="${pts(a)}" fill="${c}"/>`;

  function karis(hex, t) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const [tr, tg, tb] = t > 0 ? [255, 255, 255] : [24, 20, 52];
    const a = Math.abs(t);
    r = Math.round(r + (tr - r) * a); g = Math.round(g + (tg - g) * a); b = Math.round(b + (tb - b) * a);
    return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  const ton = (h) => [karis(h, 0.3), h, karis(h, -0.26)];

  function kutu(x, y, z, w, d, h, c) {
    return (
      poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[1]) +
      poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], c[2]) +
      poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[0])
    );
  }
  // sol yüz (y+d düzlemi) ve sağ yüz (x+w düzlemi) üstüne çizim
  const solY = (x, y, z, w, d, uv, c) => poly(uv.map(([u, v]) => P(x + u, y + d, z + v)), c);
  const sagY = (x, y, z, w, d, uv, c) => poly(uv.map(([u, v]) => P(x + w, y + u, z + v)), c);
  const dik = (u1, u2, v1, v2) => [[u1, v1], [u2, v1], [u2, v2], [u1, v2]];
  function pencereSol(x, y, z, w, d, v1, v2, n, c) {
    let s = ""; const adim = w / n, g = adim * 0.48;
    for (let i = 0; i < n; i++) { const u = i * adim + (adim - g) / 2; s += solY(x, y, z, w, d, dik(u, u + g, v1, v2), c); }
    return s;
  }
  function pencereSag(x, y, z, w, d, v1, v2, n, c) {
    let s = ""; const adim = d / n, g = adim * 0.48;
    for (let i = 0; i < n; i++) { const u = i * adim + (adim - g) / 2; s += sagY(x, y, z, w, d, dik(u, u + g, v1, v2), c); }
    return s;
  }
  function silindir(cx, cy, z, r, h, c) {
    const [sx, sy] = P(cx, cy, z); const rx = r * 45.25, ry = r * 22.63, t = sy - h;
    return (
      `<path d="M${f(sx - rx)},${f(t)}V${f(sy)}A${f(rx)},${f(ry)} 0 0 0 ${f(sx + rx)},${f(sy)}V${f(t)}Z" fill="${c[1]}"/>` +
      `<path d="M${f(sx)},${f(t)}H${f(sx + rx)}V${f(sy)}A${f(rx)},${f(ry)} 0 0 1 ${f(sx)},${f(sy + ry)}Z" fill="${c[2]}"/>` +
      `<ellipse cx="${f(sx)}" cy="${f(t)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c[0]}"/>`
    );
  }
  function koni(cx, cy, z, r, h, c) {
    const [sx, sy] = P(cx, cy, z); const rx = r * 45.25, ry = r * 22.63;
    return (
      `<path d="M${f(sx - rx)},${f(sy)}L${f(sx)},${f(sy - h)}V${f(sy + ry)}A${f(rx)},${f(ry)} 0 0 1 ${f(sx - rx)},${f(sy)}Z" fill="${c[1]}"/>` +
      `<path d="M${f(sx)},${f(sy - h)}L${f(sx + rx)},${f(sy)}A${f(rx)},${f(ry)} 0 0 1 ${f(sx)},${f(sy + ry)}Z" fill="${c[2]}"/>`
    );
  }
  function top(cx, cy, z, r, c) {
    const [sx, sy] = P(cx, cy, z); const R = r * 45;
    return (
      `<circle cx="${f(sx)}" cy="${f(sy - R)}" r="${f(R)}" fill="${c[1]}"/>` +
      `<path d="M${f(sx)},${f(sy - 2 * R)}A${f(R)},${f(R)} 0 0 1 ${f(sx)},${f(sy)}A${f(R * 0.55)},${f(R)} 0 0 0 ${f(sx)},${f(sy - 2 * R)}Z" fill="${c[2]}" opacity=".6"/>` +
      `<circle cx="${f(sx - R * 0.35)}" cy="${f(sy - R * 1.35)}" r="${f(R * 0.3)}" fill="${c[0]}"/>`
    );
  }
  function catiX(x, y, z, w, d, rh, c) {
    return (
      poly([P(x, y, z), P(x + w, y, z), P(x + w, y + d / 2, z + rh), P(x, y + d / 2, z + rh)], c[1]) +
      poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d / 2, z + rh), P(x, y + d / 2, z + rh)], c[0]) +
      poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d / 2, z + rh)], c[2])
    );
  }
  function catiY(x, y, z, w, d, rh, c) {
    return (
      poly([P(x, y, z), P(x, y + d, z), P(x + w / 2, y + d, z + rh), P(x + w / 2, y, z + rh)], c[0]) +
      poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w / 2, y + d, z + rh), P(x + w / 2, y, z + rh)], c[2]) +
      poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w / 2, y + d, z + rh)], c[1])
    );
  }
  const cizgi = (a, b, renk, k = 1.5, ek = "") =>
    `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${renk}" stroke-width="${k}" stroke-linecap="round"${ek}/>`;
  function bayrak(x, y, z, boy, renk) {
    const [sx, sy] = P(x, y, z);
    return cizgi([sx, sy], [sx, sy - boy], "#1d2340", 2) +
      `<path d="M${f(sx)},${f(sy - boy)}l18,6l-18,6z" fill="${renk}" stroke="#1d2340" stroke-width="1"/>`;
  }
  const agac = (x, y, k = 0) =>
    kutu(x - 0.07, y - 0.07, 0, 0.14, 0.14, 10, ton("#9a6233")) +
    (k % 2 ? koni(x, y, 8, 0.36, 42, ton("#2fbf71")) : top(x, y, 8, 0.36, ton("#5fd35a")));

  /* ---------- binalar (parsel 4×4) ---------- */
  const PARSEL = { 1: [0, 0], 2: [5, 0], 3: [10, 0], 4: [10, 5], 5: [5, 5], 6: [0, 5], 7: [0, 10], 8: [5, 10], 9: [10, 10], 10: [5, 15] };
  const LACI = "#1d2340";

  function b1(o, p) { // filament fabrikası
    const O = ton("#ff8a3d"), Y = ton("#ffd166"), G = ton("#8e9aaf");
    const x = o + 0.4, y = p + 0.7, w = 2.6, d = 2.4, h = 44;
    let s = kutu(x, y, 0, w, d, h, O);
    s += pencereSol(x, y, 0, w, d, 24, 36, 4, "#cfeeff") + pencereSag(x, y, 0, w, d, 24, 36, 3, "#cfeeff");
    s += solY(x, y, 0, w, d, dik(1.05, 1.55, 0, 19), "#5a3418");
    s += silindir(o + 0.9, p + 1.1, 44, 0.2, 62, G) + silindir(o + 0.9, p + 1.1, 96, 0.22, 8, ton("#ff5470"));
    s += `<g class="duman">${top(o + 0.9, p + 1.1, 118, 0.16, ton("#ffffff"))}${top(o + 0.8, p + 1.0, 140, 0.12, ton("#ffffff"))}</g>`;
    s += catiX(x, y, h, w, 1.2, 20, Y) + catiX(x, y + 1.2, h, w, 1.2, 20, Y);
    const M = ["#ffe0c7", "#e06a1f", "#b4521a"];
    s += silindir(o + 3.4, p + 3.35, 0, 0.55, 6, M) + silindir(o + 3.4, p + 3.35, 6, 0.42, 26, O) +
      silindir(o + 3.4, p + 3.35, 32, 0.55, 6, M) + silindir(o + 3.4, p + 3.35, 38, 0.16, 1, ["#3b2a20", "#3b2a20", "#3b2a20"]);
    return s;
  }
  function b2(o, p) { // voksel arena
    const GR = ton("#6bdc4a"), PU = ton("#9b6bff"), YE = ton("#ffd23f");
    const kule = (x, y, n) => { let s = ""; for (let k = 0; k < n; k++) s += kutu(x, y, 10 + k * 22, 0.8, 0.8, 22, k % 2 ? PU : GR); return s; };
    let s = kutu(o + 0.2, p + 0.2, 0, 3.6, 3.6, 10, ton("#a7b0c0"));
    s += poly([P(o + 0.8, p + 0.8, 10), P(o + 3.2, p + 0.8, 10), P(o + 3.2, p + 3.2, 10), P(o + 0.8, p + 3.2, 10)], "#f2d38a");
    s += kule(o + 0.2, p + 0.2, 3);
    s += kutu(o + 1.0, p + 0.2, 10, 2.0, 0.55, 26, GR) + kutu(o + 0.2, p + 1.0, 10, 0.55, 2.0, 26, GR);
    s += kule(o + 3.0, p + 0.2, 2) + kule(o + 0.2, p + 3.0, 2);
    s += kutu(o + 1.7, p + 1.7, 10, 0.6, 0.6, 20, PU) + kutu(o + 1.75, p + 1.75, 30, 0.5, 0.5, 16, YE) + kutu(o + 1.55, p + 1.85, 46, 0.9, 0.3, 12, YE);
    s += kutu(o + 3.25, p + 1.0, 10, 0.55, 2.0, 12, GR) + kutu(o + 1.0, p + 3.25, 10, 2.0, 0.55, 12, GR);
    s += kule(o + 3.0, p + 3.0, 3) + bayrak(o + 3.4, p + 3.4, 76, 30, "#ff5470") + bayrak(o + 0.6, p + 0.6, 76, 26, "#ffd23f");
    return s;
  }
  function b3(o, p) { // sur
    const S = ton("#f2b66d");
    const dis = (x, y, z, w, d) =>
      kutu(x, y, z, 0.28, 0.28, 10, S) + kutu(x + w - 0.28, y, z, 0.28, 0.28, 10, S) +
      kutu(x, y + d - 0.28, z, 0.28, 0.28, 10, S) + kutu(x + w - 0.28, y + d - 0.28, z, 0.28, 0.28, 10, S);
    const kule = (x, y) => kutu(x, y, 0, 1.0, 1.2, 66, S) +
      solY(x, y, 0, 1.0, 1.2, dik(0.42, 0.56, 34, 50), "#5a3418") + sagY(x, y, 0, 1.0, 1.2, dik(0.52, 0.68, 34, 50), "#5a3418") +
      dis(x, y, 66, 1.0, 1.2);
    let s = kule(o + 0.2, p + 1.2);
    const x = o + 1.2, y = p + 1.5, w = 1.6, d = 0.7;
    s += kutu(x, y, 0, w, d, 44, S);
    s += solY(x, y, 0, w, d, [[0.55, 0], [1.05, 0], [1.05, 18], [0.95, 24], [0.8, 26], [0.65, 24], [0.55, 18]], "#4a2f1d");
    for (let i = 0; i < 4; i++) s += kutu(x + 0.05 + i * 0.42, y + 0.4, 44, 0.24, 0.3, 9, S);
    s += kule(o + 2.8, p + 1.2) + bayrak(o + 3.3, p + 1.8, 76, 34, "#e8413b");
    s += marul(o + 2.1, p + 3.0, 0, 0.22);
    return s;
  }
  function marul(cx, cy, z, r) {
    const [sx, sy] = P(cx, cy, z); const R = r * 45;
    return `<circle cx="${f(sx - R * 0.45)}" cy="${f(sy - R * 0.8)}" r="${f(R * 0.75)}" fill="#55b83a"/>` +
      `<circle cx="${f(sx + R * 0.45)}" cy="${f(sy - R * 0.8)}" r="${f(R * 0.75)}" fill="#3e9a2b"/>` +
      `<circle cx="${f(sx)}" cy="${f(sy - R * 1.2)}" r="${f(R * 0.78)}" fill="#9be15d"/>` +
      `<circle cx="${f(sx - R * 0.2)}" cy="${f(sy - R * 1.45)}" r="${f(R * 0.25)}" fill="#d7f7b0"/>`;
  }
  function b4(o, p) { // marul bostanı
    let s = kutu(o + 0.3, p + 0.3, 0, 3.4, 2.5, 8, ton("#a0663a"));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) s += marul(o + 0.75 + i * 0.8, p + 0.7 + j * 0.8, 8, 0.24);
    s += kutu(o + 0.4, p + 3.0, 0, 1.3, 0.85, 26, ton("#fff3d6")) + solY(o + 0.4, p + 3.0, 0, 1.3, 0.85, dik(0.5, 0.8, 0, 17), "#8a5a33") +
      catiX(o + 0.4, p + 3.0, 26, 1.3, 0.85, 14, ton("#ff5470"));
    // bıyıklı dev marul
    const [sx, sy] = P(o + 2.9, p + 3.3, 0); const R = 26;
    s += `<circle cx="${f(sx - 11)}" cy="${f(sy - 24)}" r="20" fill="#55b83a"/><circle cx="${f(sx + 11)}" cy="${f(sy - 24)}" r="20" fill="#3e9a2b"/>` +
      `<circle cx="${f(sx)}" cy="${f(sy - 36)}" r="${R}" fill="#9be15d"/>` +
      `<circle cx="${f(sx - 8)}" cy="${f(sy - 44)}" r="3" fill="${LACI}"/><circle cx="${f(sx + 8)}" cy="${f(sy - 44)}" r="3" fill="${LACI}"/>` +
      `<rect x="${f(sx - 4)}" y="${f(sy - 41)}" width="8" height="7" rx="1.5" fill="#6cc644" stroke="${LACI}" stroke-width="1"/>` +
      `<path d="M${f(sx - 15)},${f(sy - 30)}q7,-7 15,-2q8,-5 15,2q-8,4 -15,0q-7,4 -15,0z" fill="#3b2a20"/>`;
    return s;
  }
  function b5(o, p) { // film stüdyosu
    const C = ton("#ff6b4a");
    const x = o + 0.4, y = p + 0.5, w = 3.0, d = 2.6, h = 58;
    let s = kutu(x, y, 0, w, d, h, C);
    s += solY(x, y, 0, w, d, dik(0.3, 1.5, 0, 34), "#e8edf5");
    for (let k = 1; k < 5; k++) s += solY(x, y, 0, w, d, dik(0.3, 1.5, k * 7, k * 7 + 1.5), "#b8c2d4");
    s += pencereSol(x + 1.6, y, 0, 1.4, d, 30, 44, 2, "#cfeeff") + pencereSag(x, y, 0, w, d, 36, 48, 3, "#cfeeff");
    const bx = o + 0.9, by = p + 1.3, bw = 1.9, bd = 0.25;
    s += kutu(bx, by, h, bw, bd, 30, [LACI, "#2a3157", "#141a33"]);
    for (let k = 0; k < 3; k++) s += solY(bx, by, h, bw, bd, dik(0.2, 1.7, 8 + k * 7, 10 + k * 7), "#ffffff");
    s += kutu(bx, by, h + 32, bw, bd, 10, ["#ffffff", "#ffffff", "#c9d2e3"]);
    for (let k = 0; k < 5; k++) s += solY(bx, by, h + 32, bw, bd, [[k * 0.38, 0], [k * 0.38 + 0.19, 0], [k * 0.38 + 0.29, 10], [k * 0.38 + 0.1, 10]], LACI);
    s += silindir(o + 3.0, p + 2.6, h, 0.18, 12, ton("#ffd23f"));
    const [lx, ly] = P(x + w, y + 2.0, 50);
    s += `<circle class="yanson" cx="${f(lx)}" cy="${f(ly)}" r="5" fill="#ff2d55" stroke="#fff" stroke-width="1.5"/>`;
    return s;
  }
  function b6(o, p) { // atölye
    const TE = ton("#48c9b0"), W = ton("#c98b4f");
    const x = o + 0.5, y = p + 0.8, w = 2.4, d = 2.0, h = 36;
    let s = kutu(x, y, 0, w, d, h, TE);
    s += solY(x, y, 0, w, d, dik(0.3, 1.2, 0, 26), "#8a5a33") + cizgi(P(x + 0.75, y + d, 0), P(x + 0.75, y + d, 26), "#5a3418", 1.5);
    s += pencereSag(x, y, 0, w, d, 14, 28, 2, "#fff1a8") + pencereSol(x + 1.3, y, 0, 1.1, d, 14, 28, 1, "#fff1a8");
    s += catiX(x, y, h, w, d, 24, ton("#3a4a78"));
    const [gx, gy] = P(x + w, y + 1.0, 46);
    s += `<circle cx="${f(gx)}" cy="${f(gy)}" r="8" fill="#ffd23f" stroke="#ffd23f" stroke-width="6" stroke-dasharray="3.2 3"/><circle cx="${f(gx)}" cy="${f(gy)}" r="3" fill="${LACI}"/>`;
    s += kutu(o + 3.15, p + 2.3, 0, 0.5, 0.5, 16, W) + kutu(o + 3.1, p + 3.05, 0, 0.55, 0.55, 18, W) + kutu(o + 3.17, p + 3.12, 18, 0.4, 0.4, 14, W);
    return s;
  }
  function vapur(x, y, z, yon) { // yon: "x" ya da "y" boyunca
    const N = ton("#1f3a68"), B = ton("#ffffff");
    const k = (a, b, zz, w, d, h, c) => (yon === "x" ? kutu(x + a, y + b, zz, w, d, h, c) : kutu(x + b, y + a, zz, d, w, h, c));
    let s = k(-0.9, -0.3, z, 1.8, 0.6, 6, N) + k(-0.9, -0.3, z + 6, 1.8, 0.6, 6, B) + k(-0.6, -0.22, z + 12, 1.15, 0.44, 9, B);
    s += silindir(x + (yon === "x" ? 0.25 : 0), y + (yon === "x" ? 0 : 0.25), z + 21, 0.11, 14, ["#ffffff", "#1f3a68", "#14284a"]);
    s += silindir(x + (yon === "x" ? 0.25 : 0), y + (yon === "x" ? 0 : 0.25), z + 35, 0.11, 4, ["#ffd23f", "#e8413b", "#b52e2a"]);
    return s;
  }
  function b7(o, p) { // vapur iskelesi
    const N = ton("#1f3a68"), GO = ton("#f4d58d"), WO = ton("#b9824a");
    let s = "";
    for (let i = 0; i < 5; i++) s += kutu(o - 3.5 + i * 0.85, p + 1.45, -26, 0.14, 0.14, 26, ton("#6b4423")) + kutu(o - 3.5 + i * 0.85, p + 2.45, -26, 0.14, 0.14, 26, ton("#6b4423"));
    s += kutu(o - 3.6, p + 1.4, 0, 4.5, 1.2, 5, WO);
    const x = o + 0.9, y = p + 0.6, w = 2.4, d = 2.0;
    s += kutu(x, y, 0, w, d, 40, N) + pencereSol(x, y, 0, w, d, 14, 30, 4, "#f4d58d") + pencereSag(x, y, 0, w, d, 14, 30, 3, "#f4d58d");
    s += solY(x, y, 0, w, d, dik(0.15, 2.25, 4, 8), "#f4d58d");
    s += kutu(x - 0.05, y - 0.05, 40, w + 0.1, d + 0.1, 6, GO) + catiX(x, y, 46, w, d, 20, ton("#e8413b"));
    s += kutu(o + 1.8, p + 1.3, 46, 0.6, 0.6, 44, N) + kutu(o + 1.75, p + 1.25, 90, 0.7, 0.7, 4, GO) + koni(o + 2.1, p + 1.6, 94, 0.36, 22, GO);
    const [cx, cy] = P(o + 2.1, p + 1.9, 74);
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="7" fill="#fff" stroke="#f4d58d" stroke-width="2"/>` + cizgi([cx, cy], [cx, cy - 5], LACI, 1.5) + cizgi([cx, cy], [cx + 4, cy + 1], LACI, 1.5);
    return s;
  }
  function b8(o, p) { // beyin kulesi
    const PK = ton("#ff6fd8"), PU = ton("#7b5cff");
    let s = kutu(o + 0.7, p + 0.7, 0, 2.6, 2.6, 22, PU);
    const oct = []; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 + Math.PI / 8; oct.push([1.3 + 0.42 * Math.cos(a), 11 + 8.5 * Math.sin(a)]); }
    s += solY(o + 0.7, p + 0.7, 0, 2.6, 2.6, oct, "#d7dbe6") + solY(o + 0.7, p + 0.7, 0, 2.6, 2.6, oct.map(([u, v]) => [1.3 + (u - 1.3) * 0.5, 11 + (v - 11) * 0.5]), "#8e95a8");
    const x = o + 1.2, y = p + 1.2, w = 1.6, d = 1.6;
    s += kutu(x, y, 22, w, d, 118, PK);
    for (let v = 14; v < 110; v += 18) s += pencereSol(x, y, 22, w, d, v, v + 9, 3, "#fff1a8") + pencereSag(x, y, 22, w, d, v, v + 9, 3, "#fff1a8");
    s += kutu(o + 1.1, p + 1.1, 140, 1.8, 1.8, 8, PU);
    const [bx, by] = P(o + 2, p + 2, 148);
    s += `<g><circle cx="${f(bx - 13)}" cy="${f(by - 14)}" r="15" fill="#ff8fe2"/><circle cx="${f(bx + 13)}" cy="${f(by - 14)}" r="15" fill="#e054bf"/>` +
      `<circle cx="${f(bx)}" cy="${f(by - 26)}" r="17" fill="#ffb3ee"/>` +
      `<path d="M${f(bx - 16)},${f(by - 20)}q6,-8 12,0t12,0" fill="none" stroke="#c23aa3" stroke-width="2.5" stroke-linecap="round"/>` +
      `<path d="M${f(bx)},${f(by - 42)}v10" stroke="#c23aa3" stroke-width="2.5" stroke-linecap="round"/></g>`;
    s += cizgi([bx + 6, by - 40], [bx + 6, by - 70], LACI, 2) + `<circle class="yanson" cx="${f(bx + 6)}" cy="${f(by - 72)}" r="4" fill="#ffd23f"/>`;
    return s;
  }
  function b9(o, p) { // baskı kulesi
    const FR = ton("#55607a"), GN = ton("#3ddc97"), GN2 = ton("#2fbf83");
    let s = kutu(o + 0.4, p + 0.4, 0, 3.2, 3.2, 16, FR) + kutu(o + 0.65, p + 0.65, 16, 2.7, 2.7, 5, ton("#e9eef5"));
    for (let k = 1; k < 6; k++) {
      s += cizgi(P(o + 0.65, p + 0.65 + k * 0.45, 21), P(o + 3.35, p + 0.65 + k * 0.45, 21), "#b9c3d3", 1);
      s += cizgi(P(o + 0.65 + k * 0.45, p + 0.65, 21), P(o + 0.65 + k * 0.45, p + 3.35, 21), "#b9c3d3", 1);
    }
    const dir = (x, y) => kutu(x, y, 16, 0.22, 0.22, 140, FR);
    s += dir(o + 0.4, p + 0.4) + kutu(o + 0.4, p + 0.4, 156, 3.2, 0.22, 8, FR) + kutu(o + 0.4, p + 0.62, 156, 0.22, 2.98, 8, FR);
    s += dir(o + 3.38, p + 0.4) + dir(o + 0.4, p + 3.38);
    const R = [0.5, 0.6, 0.66, 0.66, 0.62, 0.54, 0.44, 0.5, 0.54, 0.52, 0.44];
    R.forEach((r, i) => { s += silindir(o + 2, p + 2, 21 + i * 7, r, 7, i % 2 ? GN2 : GN); });
    const [hx, hy] = P(o + 2, p + 2, 21 + R.length * 7);
    s += `<circle cx="${f(hx - 9)}" cy="${f(hy + 2)}" r="3.2" fill="${LACI}"/><circle cx="${f(hx + 9)}" cy="${f(hy + 2)}" r="3.2" fill="${LACI}"/>`;
    s += kutu(o + 0.62, p + 1.9, 150, 2.76, 0.2, 7, ton("#ffd23f"));
    s += `<g class="kafa">${kutu(o + 1.8, p + 1.82, 128, 0.4, 0.34, 22, ton("#ff5470"))}${koni(o + 2, p + 2, 116, 0.08, -10, ton("#c9d2e3"))}</g>`;
    s += dir(o + 3.38, p + 3.38) + kutu(o + 3.38, p + 0.62, 156, 0.22, 2.76, 8, FR) + kutu(o + 0.62, p + 3.38, 156, 2.98, 0.22, 8, FR);
    return s;
  }
  function b10(o, p) { // belediye ve postane
    const CR = ton("#fff3d6"), BL = ton("#4d7cff");
    let s = kutu(o + 0.3, p + 0.3, 0, 3.4, 3.4, 6, ton("#e6dcc7")) + kutu(o + 0.5, p + 0.5, 6, 3.0, 3.0, 6, ton("#efe6d2"));
    const x = o + 0.8, y = p + 0.7, w = 2.4, d = 2.2;
    s += kutu(x, y, 12, w, d, 46, CR) + pencereSol(x, y, 12, w, d, 12, 30, 4, "#7fa6ff") + pencereSag(x, y, 12, w, d, 12, 30, 3, "#7fa6ff");
    s += solY(x, y, 12, w, d, dik(1.0, 1.4, 0, 22), "#4d7cff");
    for (let i = 0; i < 5; i++) s += kutu(x + 0.12 + i * 0.5, y + d + 0.06, 12, 0.16, 0.16, 42, ton("#ffffff"));
    s += kutu(x - 0.05, y, 54, w + 0.1, d + 0.4, 6, ton("#ffffff"));
    s += catiY(x - 0.05, y, 60, w + 0.1, d + 0.4, 22, BL);
    s += silindir(o + 2, p + 1.6, 74, 0.42, 16, CR) + top(o + 2, p + 1.6, 88, 0.4, ton("#ffd23f"));
    const [fx, fy] = P(o + 2, p + 1.6, 124);
    s += cizgi([fx, fy], [fx, fy - 30], LACI, 2) + `<path d="M${f(fx)},${f(fy - 30)}l20,6l-20,6z" fill="#ff5470" stroke="${LACI}" stroke-width="1"/>`;
    s += kutu(o + 3.3, p + 3.35, 0, 0.32, 0.32, 18, ton("#ff5470")) + kutu(o + 3.28, p + 3.33, 18, 0.36, 0.36, 4, ton("#ff8a9e"));
    return s;
  }
  const BINA = { 1: b1, 2: b2, 3: b3, 4: b4, 5: b5, 6: b6, 7: b7, 8: b8, 9: b9, 10: b10 };

  function toz(o, p) {
    let s = "";
    [[0, 0.4], [4, 0.6], [0.6, 4], [4, 4]].forEach(([a, b]) => { const [x, y] = P(o + a, p + b, 0); s += `<circle cx="${f(x)}" cy="${f(y)}" r="16" fill="#fff"/>`; });
    return s;
  }
  const binaG = (n, ic) => { const [o, p] = PARSEL[n]; return `<g class="bina" data-bina="${n}"><g class="dus">${ic}</g><g class="toz">${toz(o, p)}</g></g>`; };

  /* ---------- ada ---------- */
  function park(o, p) {
    let s = "";
    [[0.6, 0.6, 0], [2.2, 0.5, 1], [3.4, 1.4, 0], [0.7, 2.4, 1], [3.3, 3.2, 1], [1.6, 3.4, 0]].forEach(([a, b, k]) => { s += agac(o + a, p + b, k); });
    s += kutu(o + 1.4, p + 1.6, 0, 1.0, 0.25, 6, ton("#c98b4f")) + kutu(o + 1.4, p + 1.6, 6, 1.0, 0.08, 8, ton("#c98b4f"));
    return s;
  }
  function havuz(o, p) {
    const q = (a, b) => P(o + a, p + b, 0);
    let s = poly([q(0.4, 1.0), q(1.0, 0.4), q(3.0, 0.4), q(3.6, 1.0), q(3.6, 3.0), q(3.0, 3.6), q(1.0, 3.6), q(0.4, 3.0)], "#d9f2ff");
    s += poly([q(0.6, 1.1), q(1.1, 0.6), q(2.9, 0.6), q(3.4, 1.1), q(3.4, 2.9), q(2.9, 3.4), q(1.1, 3.4), q(0.6, 2.9)], "#47b8ff");
    const [dx, dy] = q(2.2, 2.0);
    s += `<g class="ordek"><ellipse cx="${f(dx)}" cy="${f(dy)}" rx="7" ry="4.5" fill="#ffd23f" stroke="${LACI}" stroke-width="1"/><circle cx="${f(dx + 5)}" cy="${f(dy - 5)}" r="3.5" fill="#ffd23f" stroke="${LACI}" stroke-width="1"/><path d="M${f(dx + 8)},${f(dy - 5)}l4,1l-4,1z" fill="#ff8a3d"/></g>`;
    s += agac(o + 3.6, p + 0.2, 0) + agac(o + 0.3, p + 3.7, 1);
    return s;
  }
  function araba(renk, x0, y0, x1, y1, sure, gec) {
    const a = P(x0, y0, 0), b = P(x1, y1, 0);
    const ic = kutu(-0.32, -0.17, 1, 0.64, 0.34, 9, ton(renk)) + kutu(-0.12, -0.15, 10, 0.34, 0.3, 7, ton("#dff4ff"));
    return `<g class="araba" style="--x0:${f(a[0])}px;--y0:${f(a[1])}px;--x1:${f(b[0])}px;--y1:${f(b[1])}px;--sure:${sure}s;--gec:${gec}s"><g>${ic}</g></g>`;
  }
  function harfler() {
    const H = {
      B: ["###.", "#..#", "###.", "#..#", "###."], A: [".##.", "#..#", "####", "#..#", "#..#"],
      R: ["###.", "#..#", "###.", "#.#.", "#..#"], N: ["#..#", "##.#", "#.##", "#..#", "#..#"],
    };
    const s = 0.62, hz = 25, renk = ["#ff5470", "#ffb020", "#4d7cff", "#3ddc97", "#b05cff"]; const k = [];
    "BARAN".split("").forEach((ch, li) => H[ch].forEach((row, ri) => [...row].forEach((c, ci) => {
      if (c === "#") k.push({ x: -0.9 + (li * 5 + ci) * s, z: (4 - ri) * hz, c: renk[li] });
    })));
    k.sort((a, b) => a.x - b.x || a.z - b.z);
    return `<g class="harfler">${k.map((q) => kutu(q.x, 8.3, q.z, s, 0.34, hz, ton(q.c))).join("")}</g>`;
  }
  function dalgalar() {
    let s = "", t = 7;
    const r = () => ((t = (t * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 70; i++) {
      const x = -9 + r() * 32, y = -7 + r() * 35;
      if (x > -2.6 && x < 16.6 && y > -2.6 && y < 21.6) continue;
      const [sx, sy] = P(x, y, -30);
      if (sx < -860 || sx > 740 || sy < -260 || sy > 720) continue;
      s += `<path d="M${f(sx)},${f(sy)}q6,-5 12,0t12,0" fill="none" stroke="#e6f7ff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`;
    }
    return s;
  }
  const KUTU_HARITA = [-870, -270, 1620, 1000];

  function haritaSVG(binali) {
    let s = `<svg ${SVGNS} viewBox="${KUTU_HARITA.join(" ")}" width="${KUTU_HARITA[2]}" height="${KUTU_HARITA[3]}" focusable="false">`;
    s += dalgalar();
    if (binali) s += `<g class="bina" data-bina="7"><g class="dus">${vapur(-3.1, 10.55, -28, "x")}</g></g>`;
    // ada: kum kenar + çim
    s += kutu(-1.5, -1.5, -34, 17, 22, 34, ["#f6d98b", "#d79a52", "#b97a3a"]);
    s += poly([P(-1.5, 20.5, -34), P(15.5, 20.5, -34), P(15.5, -1.5, -34), P(16.3, -1.5, -38), P(16.3, 21.3, -38), P(-1.5, 21.3, -38)], "#9fdcff");
    s += poly([P(-0.9, -0.9), P(14.9, -0.9), P(14.9, 19.9), P(-0.9, 19.9)], "#7fd957");
    // parseller
    for (let n = 1; n <= 10; n++) {
      const [o, p] = PARSEL[n];
      s += `<polygon class="temel" points="${pts([P(o, p), P(o + 4, p), P(o + 4, p + 4), P(o, p + 4)])}" fill="#93e26a" stroke="#ffffff" stroke-width="2" stroke-dasharray="7 6"/>`;
    }
    s += poly([P(0, 15), P(4, 15), P(4, 19), P(0, 19)], "#93e26a") + poly([P(10, 15), P(14, 15), P(14, 19), P(10, 19)], "#93e26a");
    // yollar
    let y = "";
    [4, 9, 14].forEach((v) => { y += poly([P(-0.9, v), P(14.9, v), P(14.9, v + 1), P(-0.9, v + 1)], "#5b6378"); });
    [4, 9].forEach((v) => { y += poly([P(v, -0.9), P(v + 1, -0.9), P(v + 1, 19.9), P(v, 19.9)], "#5b6378"); });
    [4.5, 9.5, 14.5].forEach((v) => { y += cizgi(P(-0.9, v), P(14.9, v), "#ffe066", 2, ' stroke-dasharray="9 9"'); });
    [4.5, 9.5].forEach((v) => { y += cizgi(P(v, -0.9), P(v, 19.9), "#ffe066", 2, ' stroke-dasharray="9 9"'); });
    s += `<g class="yollar">${y}</g>`;
    const sira = [[1, 2, 3], [6, 5, 4], [7, 8, 9]];
    const kenarSol = [[2, 0], [7.5, 1], [12.5, 0], [17, 1]], kenarSag = [[2, 1], [7.5, 0], [12.5, 1], [17.2, 0]];
    const arabalar = [
      [araba("#ff5470", -0.6, 4.3, 14.6, 4.3, 11, -2) + araba("#4d7cff", 14.6, 4.7, -0.6, 4.7, 13, -7)],
      [araba("#ffd23f", -0.6, 9.3, 14.6, 9.3, 12, -5) + araba("#3ddc97", 14.6, 9.7, -0.6, 9.7, 10, -1)],
      [araba("#b05cff", -0.6, 14.3, 14.6, 14.3, 14, -9) + araba("#ff8a3d", 14.6, 14.7, -0.6, 14.7, 12, -4)],
    ];
    for (let r = 0; r < 4; r++) {
      const [ky0, kt0] = kenarSol[r]; s += agac(-0.5, ky0, kt0);
      if (r < 3) sira[r].forEach((n) => { if (binali) s += binaG(n, BINA[n](...PARSEL[n])); });
      else { s += park(0, 15); if (binali) s += binaG(10, b10(5, 15)); s += havuz(10, 15); }
      const [ky1, kt1] = kenarSag[r]; s += agac(14.5, ky1, kt1);
      if (r < 3 && binali) s += arabalar[r].join("");
    }
    [[2.2, 0], [7.4, 1], [12.4, 0]].forEach(([a, k]) => { s += agac(a, 19.6, k); });
    s += harfler();
    s += `<g class="vapur-yol" style="--x0:${f(P(-4, 22.8, 0)[0])}px;--y0:${f(P(-4, 22.8, 0)[1])}px;--x1:${f(P(19, 22.8, 0)[0])}px;--y1:${f(P(19, 22.8, 0)[1])}px;--sure:46s;--gec:-12s"><g>${vapur(0, 0, -28, "x")}</g></g>`;
    s += `<g class="vapur-yol" style="--x0:${f(P(17.6, 24, 0)[0])}px;--y0:${f(P(17.6, 24, 0)[1])}px;--x1:${f(P(17.6, -4, 0)[0])}px;--y1:${f(P(17.6, -4, 0)[1])}px;--sure:52s;--gec:-30s"><g>${vapur(0, 0, -28, "y")}</g></g>`;
    return s + "</svg>";
  }

  function afisSVG(n) {
    const [o, p] = PARSEL[n];
    let x0 = P(o - 0.6, p + 4.6)[0] - 6, x1 = P(o + 4.6, p - 0.6)[0] + 6;
    const UST = { 1: 150, 2: 95, 3: 100, 4: 60, 5: 115, 6: 80, 7: 120, 8: 190, 9: 175, 10: 140 };
    const y0 = P(o - 0.6, p - 0.6)[1] - UST[n], y1 = P(o + 4.6, p + 4.6)[1] + 26;
    if (n === 7) x0 -= 150;
    let s = `<svg ${SVGNS} viewBox="${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(y1 - y0)}" preserveAspectRatio="xMidYMid meet" focusable="false">`;
    if (n === 7) s += `<g class="bina" data-bina="7"><g class="dus">${vapur(o - 3.1, p + 0.55, -28, "x")}</g></g>`;
    s += kutu(o - 0.4, p - 0.4, -18, 4.8, 4.8, 18, ["#f6d98b", "#d79a52", "#b97a3a"]);
    s += poly([P(o - 0.1, p - 0.1), P(o + 4.1, p - 0.1), P(o + 4.1, p + 4.1), P(o - 0.1, p + 4.1)], "#7fd957");
    s += `<polygon class="temel" points="${pts([P(o, p), P(o + 4, p), P(o + 4, p + 4), P(o, p + 4)])}" fill="#93e26a" stroke="#ffffff" stroke-width="2" stroke-dasharray="7 6"/>`;
    s += binaG(n, BINA[n](o, p));
    return s + "</svg>";
  }
  function adaAfisSVG() {
    const vb = [-760, -120, 1340, 760];
    return haritaSVG(false).replace(/viewBox="[^"]*" width="\d+" height="\d+"/, `viewBox="${vb.join(" ")}" preserveAspectRatio="xMidYMid meet"`);
  }

  /* ---------- DOM ---------- */
  const dunya = document.querySelector("[data-dunya]");
  const harita = document.querySelector(".harita");
  if (dunya) dunya.innerHTML = haritaSVG(true);
  document.querySelectorAll("[data-afis]").forEach((el) => {
    const n = +el.dataset.afis;
    el.innerHTML = n === 0 ? adaAfisSVG() : afisSVG(n);
  });

  const bolumler = [...document.querySelectorAll("[data-n]")];
  const nufusEl = document.querySelector("[data-nufus]");
  const mahalleEl = document.querySelector("[data-mahalle]");
  const kurulu = new Set();
  let aktif = -1;

  function insa(n) {
    const son = Math.min(n, 10);
    let gecikme = 0;
    for (let i = 1; i <= son; i++) {
      if (kurulu.has(i)) continue;
      kurulu.add(i);
      const els = dunya ? dunya.querySelectorAll(`[data-bina="${i}"]`) : [];
      const yap = () => els.forEach((e) => e.classList.add("kuruldu"));
      if (AZ.matches || gecikme === 0) yap(); else setTimeout(yap, gecikme);
      gecikme += 160;
    }
    if (nufusEl) nufusEl.textContent = [...kurulu].filter((i) => i <= 9).length;
  }

  /* ---------- kamera: tek rAF döngüsü ---------- */
  const kam = { x: 0, y: 0, k: 1 }, hedef = { x: 0, y: 0, k: 1 };
  let calisiyor = false, onceki = 0, sigdir = 1, cw = 0, ch = 0;
  function olc() {
    if (!harita) return;
    cw = harita.clientWidth; ch = harita.clientHeight;
    sigdir = Math.min(cw / 1300, ch / 880) * 0.98;
  }
  function uygula() {
    if (!dunya) return;
    const s = kam.k * sigdir;
    const tx = cw / 2 - (kam.x - KUTU_HARITA[0]) * s, ty = ch * 0.54 - (kam.y - KUTU_HARITA[1]) * s;
    dunya.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
  }
  function kare(t) {
    const dt = Math.min(64, t - (onceki || t)); onceki = t;
    const a = 1 - Math.exp(-dt / 260);
    kam.x += (hedef.x - kam.x) * a; kam.y += (hedef.y - kam.y) * a; kam.k += (hedef.k - kam.k) * a;
    uygula();
    if (Math.abs(hedef.x - kam.x) < 0.3 && Math.abs(hedef.y - kam.y) < 0.3 && Math.abs(hedef.k - kam.k) < 0.002) {
      Object.assign(kam, hedef); uygula(); calisiyor = false; onceki = 0; return;
    }
    requestAnimationFrame(kare);
  }
  function kameraHedef(n, ani) {
    if (n === 0) Object.assign(hedef, { x: -100, y: 225, k: 1.2 });
    else if (n === 10) Object.assign(hedef, { x: -80, y: 230, k: 1.12 });
    else { const [o, p] = PARSEL[n]; const [x, y] = P(o + 2, p + 2, 58); Object.assign(hedef, { x, y, k: 2.05 }); }
    if (ani || AZ.matches || !harita || harita.offsetParent === null) { Object.assign(kam, hedef); uygula(); return; }
    if (!calisiyor) { calisiyor = true; requestAnimationFrame(kare); }
  }

  function etkinlestir(n, ilk) {
    if (n === aktif) return;
    aktif = n;
    if (n > 0) insa(n);
    harita && harita.classList.toggle("basladi", n > 0);
    document.querySelectorAll(".harfler").forEach((h) => h.classList.toggle("gitti", n > 0));
    const b = bolumler.find((el) => +el.dataset.n === n);
    if (mahalleEl && b) mahalleEl.textContent = b.dataset.ad;
    kameraHedef(n, ilk);
  }

  olc();
  const gozcu = new IntersectionObserver((girdiler) => {
    girdiler.forEach((g) => { if (g.isIntersecting) etkinlestir(+g.target.dataset.n); });
  }, { rootMargin: "-48% 0px -48% 0px" });
  bolumler.forEach((b) => gozcu.observe(b));
  etkinlestir(0, true);

  // telefon: her bölümün afişindeki bina görünür olunca düşer
  const afisGozcu = new IntersectionObserver((girdiler) => {
    girdiler.forEach((g) => {
      if (!g.isIntersecting) return;
      g.target.querySelectorAll(".bina").forEach((e) => e.classList.add("kuruldu"));
      afisGozcu.unobserve(g.target);
    });
  }, { threshold: 0.45 });
  document.querySelectorAll("[data-afis]").forEach((el) => { if (el.dataset.afis !== "0") afisGozcu.observe(el); });

  addEventListener("resize", () => { olc(); Object.assign(kam, hedef); uygula(); });

  /* ---------- video ---------- */
  document.querySelectorAll("[data-video-dugme]").forEach((d) => {
    const v = d.parentElement.querySelector("video"), etiket = d.querySelector("[data-video-etiket]");
    d.addEventListener("click", () => {
      if (v.paused) { v.play(); d.dataset.durum = "oynuyor"; etiket.textContent = "Durdur"; }
      else { v.pause(); d.dataset.durum = "durdu"; etiket.textContent = "Oynat"; }
    });
  });
})();

/* Prueba completa en Chromium. Necesita Node, Playwright y ffmpeg:
   node pruebas/prueba.cjs            (CAPTURAS=carpeta guarda capturas) */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), os = require("os"), path = require("path");
const { execFileSync } = require("child_process");
const RAIZ = path.join(__dirname, ".."), TMP = fs.mkdtempSync(path.join(os.tmpdir(), "cinta-"));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
let fallos = 0;
const ok = (c, que, extra = "") => { if (!c) fallos++; console.log(c ? "  bien " : "  MAL  ", que, extra); };
const ff = (...a) => execFileSync("ffmpeg", ["-nostdin", "-loglevel", "error", "-y", ...a]);
const probe = f => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", f]));

const servidor = http.createServer((q, r) => {
  const u = new URL(q.url, "http://x").pathname, f = path.join(RAIZ, u === "/" ? "index.html" : u);
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(d); });
});

async function abrir(nav, { sw = "block", antes, html } = {}) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 760 }, serviceWorkers: sw });
  const p = await ctx.newPage(); p.errores = []; p.fuera = [];
  p.on("pageerror", e => p.errores.push(e.message));
  p.on("request", r => { if (!/^(blob:|data:|http:\/\/localhost)/.test(r.url())) p.fuera.push(r.url()); });
  if (antes) await p.addInitScript(antes);
  if (html) await p.route(BASE, r => r.fulfill({ contentType: "text/html", body: html(fs.readFileSync(path.join(RAIZ, "index.html"), "utf8")) }));
  await p.goto(BASE);
  return p;
}
const rango = (p, id, v) => p.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); }, [id, v]);
const cargar = async (p, f) => { await p.setInputFiles("#file", f); await p.waitForSelector("#exp:not([hidden])", { timeout: 20000 }); };
const estado = p => p.evaluate(() => JSON.parse(localStorage.cinta));
const luz = p => p.evaluate(() => { const x = document.createElement("canvas"); x.width = x.height = 16; const g = x.getContext("2d"); g.drawImage(document.getElementById("view"), 0, 0, 16, 16); return [...g.getImageData(0, 0, 16, 16).data].filter((_, i) => i % 4 < 3).reduce((a, b) => a + b) / 768; });
const enDisco = p => p.evaluate(async () => { const n = []; for await (const k of (await navigator.storage.getDirectory()).keys()) n.push(k); return n; });
async function exportar(p, nombre) {
  await p.click("#exp"); await p.waitForFunction(() => !document.getElementById("save").hidden || document.getElementById("shut").textContent === "Cerrar", null, { timeout: 90000 });
  const h = await p.textContent("#sh"); if (h !== "Vídeo listo") throw Error(h + ": " + await p.textContent("#sp"));
  const b = await p.evaluate(async () => { const u = new Uint8Array(await (await fetch(document.getElementById("out").src)).arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); });
  const f = path.join(TMP, nombre); fs.writeFileSync(f, Buffer.from(b, "base64"));
  const i = probe(f), v = i.streams.find(s => s.codec_type === "video"), a = i.streams.find(s => s.codec_type === "audio");
  ff("-i", f, "-f", "null", "-"); // se decodifica entero sin errores
  return { v, a, dur: +i.format.duration, fps: v.nb_frames / v.duration };
}

const pruebas = {
  async "exportar en memoria (girado, 60 fps, recortado)"(nav, l) {
    const p = await abrir(nav); await cargar(p, l.girado);
    await rango(p, "t1", 750); await rango(p, "t0", 250);
    await p.click("[data-p=fmt]"); await p.click("#q [data-v='720']");
    const r = await exportar(p, "a.mp4");
    ok(r.v.codec_name === "h264" && r.v.width === 720 && r.v.height === 1280, "H.264 de 720×1280", `${r.v.codec_name} ${r.v.width}×${r.v.height}`);
    ok(Math.abs(r.fps - 30) < 1, "30 fps", r.fps.toFixed(2)); ok(Math.abs(r.dur - 2) < .15, "dura 2 s", r.dur);
    ok(r.a && Math.abs(r.a.duration - r.v.duration) < .15, "audio igual de largo", r.a?.duration);
    ok(!(await enDisco(p)).length, "no toca el disco");
    await p.click("#shut"); ok(await p.isHidden("#sheet") && !await p.evaluate(() => document.getElementById("app").inert), "vuelve al editor");
    ok(!p.errores.length, "sin errores", p.errores.join()); ok(!p.fuera.length, "sin peticiones externas", p.fuera.join());
  },
  async "exportar en disco a 1080p y cancelar"(nav, l) {
    const p = await abrir(nav, { html: h => { if (!h.includes("LONG=100e6")) throw Error("LONG ha cambiado"); return h.replace("LONG=100e6", "LONG=1"); } });
    await cargar(p, l.girado); await rango(p, "t1", 250);
    await p.click("#exp"); await p.waitForFunction(() => /\d/.test(document.getElementById("sh").textContent)); await p.click("#shut");
    await p.waitForSelector("#sheet", { state: "hidden" }); await p.waitForTimeout(300);
    ok(!(await enDisco(p)).length, "cancelar borra el temporal");
    const r = await exportar(p, "b.mp4");
    ok(r.v.width === 1080 && r.v.height === 1920, "1080×1920", `${r.v.width}×${r.v.height}`); ok(Math.abs(r.dur - 1) < .15, "dura 1 s", r.dur);
    ok((await enDisco(p)).includes("cinta-export.mp4"), "escrito en disco");
    await p.click("#shut"); await p.waitForTimeout(300); ok(!(await enDisco(p)).length, "al cerrar se borra");
    ok(!p.errores.length, "sin errores", p.errores.join());
  },
  async "interfaz, looks propios y WebGL"(nav, l) {
    // estado de la versión anterior: look guardado por posición
    const p = await abrir(nav, { antes: () => { if (!localStorage.cinta) localStorage.cinta = JSON.stringify({ look: 2, p: { grain: .75 } }); } });
    ok((await estado(p)).look === "VHS", "migra el look antiguo", (await estado(p)).look);
    await p.setInputFiles("#file", { name: "roto.mp4", mimeType: "video/mp4", buffer: Buffer.from("no es un vídeo") });
    await p.waitForFunction(() => /No se puede/.test(document.getElementById("note").textContent));
    ok(await p.isVisible("#note") && await p.isHidden("#exp"), "avisa con un archivo roto");
    await cargar(p, l.ancho);
    const c = await p.locator("#view").boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 40, y, { steps: 4 }); await p.mouse.up();
    const esp = .5 + 40 / (c.height * 16 / 9 - c.width), ox = (await estado(p)).ox; ok(Math.abs(ox - esp) < .01, "arrastrar reencuadra", `${ox.toFixed(3)} / ${esp.toFixed(3)}`);
    await p.click("[data-p=adj]"); await rango(p, "s-grain", 1.2);
    await p.fill("#name", "<b>Boda"); await p.click("#add");
    ok(await p.locator("#looks button").count() === 9 && await p.locator("#looks b").count() === 0, "guarda un look propio y trata el nombre como texto");
    if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, "propio.png") });
    await p.click("#looks button >> nth=0"); await p.reload();
    await p.locator("#looks button").last().click(); ok((await estado(p)).p.grain === 1.2, "sobrevive a recargar");
    await p.click("[data-p=adj]"); await p.click("#del"); if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, "ajustes.png") });
    ok(await p.locator("#looks button").count() === 9, "borrar pide confirmar"); await p.click("#del"); ok(await p.locator("#looks button").count() === 8, "y luego borra");
    await p.evaluate(() => { const e = document.getElementById("view").getContext("webgl2").getExtension("WEBGL_lose_context"); e.loseContext(); setTimeout(() => e.restoreContext(), 300); });
    await p.waitForTimeout(1500); const lz = await luz(p); ok(lz > 30, "se recupera al perder WebGL", lz.toFixed(0));
    ok(!p.errores.length, "sin errores", p.errores.join());
  },
  async "sin conexión"(nav) {
    const p = await abrir(nav, { sw: "allow" });
    await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
    await p.context().setOffline(true); await p.reload({ timeout: 10000 }); await p.waitForTimeout(800);
    ok(await p.evaluate(() => !!self.Mediabunny), "carga con el exportador");
    ok(await p.evaluate(async () => { await document.fonts.ready; return ["16px Saira", "40px VT323"].every(f => document.fonts.check(f)); }) , "fuentes propias");
    ok(await luz(p) > 30, "dibuja la escena"); ok(!p.errores.length, "sin errores", p.errores.join());
    if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, "inicio.png") });
  },
};

let BASE;
servidor.listen(0, async () => {
  BASE = `http://localhost:${servidor.address().port}/`;
  const l = { ancho: path.join(TMP, "ancho.mp4"), girado: path.join(TMP, "girado.mp4") };
  ff("-f", "lavfi", "-i", "testsrc2=s=1920x1080:r=60:d=4", "-f", "lavfi", "-i", "sine=440:d=4", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", l.ancho);
  ff("-display_rotation", "90", "-i", l.ancho, "-c", "copy", l.girado);
  const nav = await chromium.launch();
  for (const [n, f] of Object.entries(pruebas)) if (!process.argv[2] || n.includes(process.argv[2])) {
    console.log(n); try { await f(nav, l); } catch (e) { ok(false, "excepción:", e.message.slice(0, 600)); }
    for (const c of nav.contexts()) await c.close();
  }
  await nav.close(); servidor.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(fallos ? `\n${fallos} fallos` : "\nTodo bien"); process.exit(fallos ? 1 : 0);
});

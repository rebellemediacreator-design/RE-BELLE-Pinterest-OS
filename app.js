(() => {
  "use strict";

  const STORAGE_KEY = "rebelle_pin_generator_shopcode_v1";
  const SHOP_URL = "https://www.newwomanintheshop.com/products/pinterest-blueprint%E2%84%A2-the-asset-workbook";
  const CODE = "Blueprint";
  const BRAND = "🖤 RE:BELLE™ Media";

  const DEFAULT = {
    hook: "Pinterest ist keine Spielerei. Es ist eine Suchmaschine mit Kasse.",
    benefit: "10 Nischen, die wirklich verkaufen • inkl. 48h Setup.",
    cta: "Hol dir den Blueprint",
    subline: "Self-Study • Offline PWA • Export",
    style: "bold",
    overlay: 55,
    logoPos: "bottom",
    bgDataUrl: ""
  };

  const $ = (s, r=document) => r.querySelector(s);

  const state = load();
  const el = {
    hook: $("#hook"),
    benefit: $("#benefit"),
    cta: $("#cta"),
    subline: $("#subline"),
    style: $("#style"),
    overlay: $("#overlay"),
    overlayVal: $("#overlayVal"),
    logoPos: $("#logoPos"),
    bgFile: $("#bgFile"),
    removeBg: $("#btnRemoveBg"),
    outTitle: $("#outTitle"),
    outDesc: $("#outDesc"),
    outBoard: $("#outBoard"),
    hookCount: $("#hookCount"),
    benefitCount: $("#benefitCount"),
    ctaCount: $("#ctaCount"),
    sublineCount: $("#sublineCount"),
    btnDownload: $("#btnDownload"),
    btnReset: $("#btnReset"),
    btnAiPrompt: $("#btnAiPrompt"),
    aiDialog: $("#aiDialog"),
    aiPromptBox: $("#aiPromptBox"),
    btnCopyPrompt: $("#btnCopyPrompt"),
    btnClosePrompt: $("#btnClosePrompt"),
    aiOutput: $("#aiOutput"),
    btnApplyAi: $("#btnApplyAi"),
    btnClearAi: $("#btnClearAi")
  };

  const canvas = $("#pinCanvas");
  const ctx = canvas.getContext("2d");

  // init fields
  syncFromState();
  updateCounts();
  updateOutputs();
  render();
  refreshPrompt();

  // bind basic inputs
  bindText(el.hook, "hook", 120);
  bindText(el.benefit, "benefit", 140);
  bindText(el.cta, "cta", 32);
  bindText(el.subline, "subline", 48);

  el.style.addEventListener("change", () => { state.style = el.style.value; save(); updateOutputs(); render(); refreshPrompt(); });
  el.logoPos.addEventListener("change", () => { state.logoPos = el.logoPos.value; save(); render(); });

  el.overlay.addEventListener("input", () => {
    state.overlay = Number(el.overlay.value);
    el.overlayVal.textContent = String(state.overlay);
    save(); render();
  });

  el.bgFile.addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { state.bgDataUrl = String(r.result || ""); save(); render(); };
    r.readAsDataURL(f);
    e.target.value = "";
  });

  el.removeBg.addEventListener("click", () => { state.bgDataUrl = ""; save(); render(); });

  el.btnDownload.addEventListener("click", downloadPng);
  el.btnReset.addEventListener("click", () => {
    if (!confirm("Alles zurücksetzen?")) return;
    localStorage.removeItem(STORAGE_KEY);
    Object.assign(state, structuredClone(DEFAULT));
    syncFromState(); updateCounts(); updateOutputs(); save(); render(); refreshPrompt();
  });

  // copy any element
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const id = btn.getAttribute("data-copy");
    const node = document.getElementById(id);
    if (!node) return;
    const t = (node.textContent || "").trim();
    navigator.clipboard?.writeText(t);
    const old = btn.textContent;
    btn.textContent = "Kopiert";
    setTimeout(() => (btn.textContent = old), 900);
  });

  // AI prompt dialog
  el.btnAiPrompt.addEventListener("click", () => { refreshPrompt(); el.aiDialog.showModal(); });
  el.btnClosePrompt.addEventListener("click", () => el.aiDialog.close());
  el.btnCopyPrompt.addEventListener("click", async () => {
    if (navigator.clipboard) await navigator.clipboard.writeText(el.aiPromptBox.value);
    const old = el.btnCopyPrompt.textContent;
    el.btnCopyPrompt.textContent = "Kopiert";
    setTimeout(() => (el.btnCopyPrompt.textContent = old), 900);
  });

  el.btnApplyAi.addEventListener("click", () => {
    const p = parseAi(el.aiOutput.value || "");
    if (!p) return alert("Format nicht erkannt. Nutze:\nHOOK:\nBENEFIT:\nCTA:\nSUBLINE:");
    if (p.hook) el.hook.value = p.hook;
    if (p.benefit) el.benefit.value = p.benefit;
    if (p.cta) el.cta.value = p.cta;
    if (p.subline) el.subline.value = p.subline;
    ["hook","benefit","cta","subline"].forEach(k => el[k].dispatchEvent(new Event("input")));
  });

  el.btnClearAi.addEventListener("click", () => { el.aiOutput.value = ""; });

  function bindText(input, key, max){
    const on = () => {
      const v = String(input.value || "");
      if (v.length > max) input.value = v.slice(0, max);
      state[key] = input.value;
      updateCounts();
      save();
      updateOutputs();
      render();
      refreshPrompt();
    };
    input.addEventListener("input", on);
    on();
  }

  function updateCounts(){
    el.hookCount.textContent = String((el.hook.value||"").length);
    el.benefitCount.textContent = String((el.benefit.value||"").length);
    el.ctaCount.textContent = String((el.cta.value||"").length);
    el.sublineCount.textContent = String((el.subline.value||"").length);
  }

  function updateOutputs(){
    const hook = tidy(state.hook);
    const benefit = tidy(state.benefit);
    const cta = tidy(state.cta);

    el.outTitle.textContent = (hook || "Pinterest Blueprint™").replace(/[.!?]+$/g,"").slice(0,70);
    el.outDesc.textContent =
`${hook || "Pinterest ist Suchmaschine – nicht Social Media."}

${benefit || "Evergreen Traffic + klare Schritte."}

➡️ ${cta || "Jetzt starten"}

Code: ${CODE} • ${BRAND}`;
    el.outBoard.textContent = guessBoard(hook, benefit);
  }

  function guessBoard(h, b){
    const t = (h + " " + b).toLowerCase();
    if (t.includes("nische")) return "Pinterest Nischen & Keywords";
    if (t.includes("funnel") || t.includes("lead")) return "Pinterest Funnel & Conversion";
    if (t.includes("passiv") || t.includes("einkommen")) return "Pinterest Passives Einkommen";
    return "Pinterest Business Blueprint";
  }

  async function render(){
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0,0,W,H);

    // base gradient
    const g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,"#003049");
    g.addColorStop(0.55,"#071a25");
    g.addColorStop(1,"#04121a");
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H);

    // bg image (optional)
    if (state.bgDataUrl){
      try{
        const img = await loadImage(state.bgDataUrl);
        drawCover(img, 0,0,W,H);
      }catch{}
    }

    // overlay
    const a = clamp(state.overlay,0,100)/100;
    const og = ctx.createLinearGradient(0,0,0,H);
    og.addColorStop(0,`rgba(0,0,0,${0.12 + a*0.28})`);
    og.addColorStop(0.6,`rgba(0,0,0,${0.25 + a*0.45})`);
    og.addColorStop(1,`rgba(0,0,0,${0.34 + a*0.50})`);
    ctx.fillStyle = og; ctx.fillRect(0,0,W,H);

    // accent haze
    ctx.save();
    ctx.globalAlpha = 0.22 + a*0.10;
    const hg = ctx.createLinearGradient(0,0,W,0);
    hg.addColorStop(0,"rgba(193,18,31,.55)");
    hg.addColorStop(1,"rgba(102,155,188,.40)");
    ctx.fillStyle = hg; ctx.fillRect(0,0,W,180);
    ctx.restore();

    // content by style
    if (state.style === "clean") drawClean();
    else if (state.style === "soft") drawSoft();
    else drawBold();

    // brand
    drawBrand();
  }

  function drawBold(){
    const pad = 84;
    const hookBox = {x:pad,y:250,w:canvas.width-pad*2,h:560};
    const benBox  = {x:pad,y:860,w:canvas.width-pad*2,h:220};
    const pillBox = {x:pad,y:1140,w:canvas.width-pad*2,h:130};

    ctx.fillStyle="#FDF0D5";
    fitText(tidy(state.hook), hookBox, 54, 92, 900, 1.05);

    ctx.fillStyle="rgba(253,240,213,.86)";
    fitText(tidy(state.benefit), benBox, 28, 42, 800, 1.2);

    drawPill(pillBox, tidy(state.cta) || "Jetzt starten");
  }

  function drawClean(){
    const W=canvas.width, H=canvas.height;

    ctx.save();
    ctx.fillStyle="rgba(193,18,31,.92)";
    rr(60,190,W-120,250,42); ctx.fill();
    ctx.restore();

    ctx.fillStyle="#FDF0D5";
    fitText(tidy(state.hook), {x:100,y:225,w:W-200,h:190}, 44, 70, 900, 1.06);

    ctx.save();
    ctx.fillStyle="rgba(253,240,213,.10)";
    ctx.strokeStyle="rgba(253,240,213,.16)";
    ctx.lineWidth=2;
    rr(60,510,W-120,480,42); ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.fillStyle="rgba(253,240,213,.88)";
    fitText(tidy(state.benefit), {x:100,y:560,w:W-200,h:340}, 30, 46, 800, 1.2);

    drawBadge({x:60,y:1040,w:W-120,h:140}, tidy(state.cta)||"Jetzt starten", tidy(state.subline));
  }

  function drawSoft(){
    const W=canvas.width;
    const pad=92;

    ctx.save();
    const lg = ctx.createLinearGradient(pad,220,W-pad,220);
    lg.addColorStop(0,"rgba(102,155,188,.95)");
    lg.addColorStop(1,"rgba(193,18,31,.85)");
    ctx.strokeStyle=lg; ctx.lineWidth=8; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(pad,220); ctx.lineTo(W-pad,220); ctx.stroke();
    ctx.restore();

    ctx.fillStyle="#FDF0D5";
    fitText(tidy(state.hook), {x:pad,y:300,w:W-pad*2,h:520}, 46, 80, 900, 1.08);

    ctx.fillStyle="rgba(253,240,213,.82)";
    fitText(tidy(state.benefit), {x:pad,y:860,w:W-pad*2,h:240}, 26, 40, 700, 1.25);

    drawChip({x:pad,y:1140,w:W-pad*2,h:120}, tidy(state.cta)||"Jetzt starten");
  }

  function drawBrand(){
    ctx.save();
    ctx.font="900 30px Montserrat";
    ctx.fillStyle="rgba(253,240,213,.86)";
    ctx.textAlign="left";
    ctx.textBaseline="alphabetic";
    ctx.shadowColor="rgba(0,0,0,.55)";
    ctx.shadowBlur=14;
    ctx.shadowOffsetY=6;
    const y = (state.logoPos === "top") ? 120 : (canvas.height - 70);
    ctx.fillText(BRAND, 70, y);
    ctx.restore();
  }

  function drawPill(box, text){
    ctx.save();
    const g = ctx.createLinearGradient(box.x, box.y, box.x+box.w, box.y);
    g.addColorStop(0,"#C1121F"); g.addColorStop(1,"#780000");
    ctx.fillStyle=g; rr(box.x,box.y,box.w,box.h,60); ctx.fill();
    ctx.fillStyle="#FDF0D5";
    ctx.textAlign="center"; ctx.textBaseline="middle";
    fitOneLine(text, {x:box.x+50,y:box.y+18,w:box.w-100,h:box.h-36}, 34, 54, 900);
    ctx.restore();
  }

  function drawChip(box, text){
    ctx.save();
    ctx.fillStyle="rgba(253,240,213,.10)";
    ctx.strokeStyle="rgba(253,240,213,.18)";
    ctx.lineWidth=2;
    rr(box.x,box.y,box.w,box.h,52); ctx.fill(); ctx.stroke();
    ctx.fillStyle="#FDF0D5";
    ctx.textAlign="center"; ctx.textBaseline="middle";
    fitOneLine(text, {x:box.x+50,y:box.y+18,w:box.w-100,h:box.h-36}, 30, 46, 900);
    ctx.restore();
  }

  function drawBadge(box, cta, sub){
    ctx.save();
    ctx.fillStyle="rgba(0,48,73,.82)";
    ctx.strokeStyle="rgba(253,240,213,.18)";
    ctx.lineWidth=2;
    rr(box.x,box.y,box.w,box.h,42); ctx.fill(); ctx.stroke();

    const g=ctx.createLinearGradient(box.x,box.y,box.x+box.w,box.y);
    g.addColorStop(0,"rgba(102,155,188,.85)");
    g.addColorStop(1,"rgba(193,18,31,.70)");
    ctx.fillStyle=g; rr(box.x+18,box.y+18,box.w-36,16,12); ctx.fill();

    ctx.fillStyle="#FDF0D5";
    ctx.textAlign="left"; ctx.textBaseline="top";
    fitText(cta, {x:box.x+44,y:box.y+50,w:box.w-88,h:56}, 34, 52, 900, 1.05);

    const s = tidy(sub);
    if (s){
      ctx.fillStyle="rgba(253,240,213,.78)";
      ctx.font="800 26px Montserrat";
      ctx.fillText(s, box.x+44, box.y+110);
    }
    ctx.restore();
  }

  // fitting
  function fitText(text, box, min, max, weight, lh){
    const t = tidy(text);
    if (!t){ ctx.font=`${weight} ${min}px Montserrat`; ctx.fillText("…", box.x, box.y); return; }
    let lo=min, hi=max, best=min;
    while(lo<=hi){
      const mid = (lo+hi)>>1;
      ctx.font = `${weight} ${mid}px Montserrat`;
      const lines = wrap(t, box.w);
      const h = lines.length * mid * lh;
      const ok = h <= box.h;
      if (ok){ best=mid; lo=mid+1; } else { hi=mid-1; }
    }
    ctx.font = `${weight} ${best}px Montserrat`;
    const lines = wrap(t, box.w);
    let y = box.y, step = best*lh;
    for (const line of lines){
      ctx.fillText(line, box.x, y);
      y += step;
      if (y > box.y + box.h) break;
    }
  }

  function fitOneLine(text, box, min, max, weight){
    const t = tidy(text);
    let lo=min, hi=max, best=min;
    while(lo<=hi){
      const mid=(lo+hi)>>1;
      ctx.font = `${weight} ${mid}px Montserrat`;
      const w = ctx.measureText(t).width;
      if (w <= box.w){ best=mid; lo=mid+1; } else { hi=mid-1; }
    }
    ctx.font = `${weight} ${best}px Montserrat`;
    ctx.fillText(t, box.x + box.w/2, box.y + box.h/2);
  }

  function wrap(text, maxWidth){
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const w of words){
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width <= maxWidth) line = test;
      else { if (line) lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    return lines.length ? lines : ["…"];
  }

  // rounded rect
  function rr(x,y,w,h,r){
    const rr = Math.min(r, w/2, h/2);
    ctx.beginPath();
    ctx.moveTo(x+rr, y);
    ctx.arcTo(x+w, y, x+w, y+h, rr);
    ctx.arcTo(x+w, y+h, x, y+h, rr);
    ctx.arcTo(x, y+h, x, y, rr);
    ctx.arcTo(x, y, x+w, y, rr);
    ctx.closePath();
  }

  // image cover
  function loadImage(src){
    return new Promise((resolve,reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }
  function drawCover(img, x,y,w,h){
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const ir = iw/ih, r = w/h;
    let sw,sh,sx,sy;
    if (ir > r){ sh=ih; sw=sh*r; sx=(iw-sw)/2; sy=0; }
    else { sw=iw; sh=sw/r; sx=0; sy=(ih-sh)/2; }
    ctx.drawImage(img, sx,sy,sw,sh, x,y,w,h);
  }

  // AI prompt
  function refreshPrompt(){
    el.aiPromptBox.value =
`Du bist ein gnadenlos klarer Performance-Copywriter für Pinterest Pins (DE).
Ziel: Hook, Benefit, CTA so formulieren, dass sie als Textoverlay in einem 2:3 Pin funktionieren.

Brand: ${BRAND}
Blueprint gratis Code: ${CODE}
Ton: rebellisch, hochwertig, direkt, kein Bullshit.
Ziel: Anfänger (ohne Produkt) sollen in 48h starten können.

Gib mir 3 Varianten im exakt folgenden Format (ohne Erklärungen):
VARIANTE A
HOOK: ...
BENEFIT: ...
CTA: ...
SUBLINE: ...

VARIANTE B
HOOK: ...
BENEFIT: ...
CTA: ...
SUBLINE: ...

VARIANTE C
HOOK: ...
BENEFIT: ...
CTA: ...
SUBLINE: ...

Regeln:
- Hook max. 12 Wörter
- Benefit max. 16 Wörter
- CTA max. 4 Wörter
- Subline max. 6 Wörter
- Keine Emojis außer 🖤

Input:
HOOK: ${tidy(state.hook)}
BENEFIT: ${tidy(state.benefit)}
CTA: ${tidy(state.cta)}
SUBLINE: ${tidy(state.subline)}`;
  }

  function parseAi(text){
    const t = String(text||"");
    const hook = pick(t, "HOOK:");
    const benefit = pick(t, "BENEFIT:");
    const cta = pick(t, "CTA:");
    const subline = pick(t, "SUBLINE:");
    if (!(hook||benefit||cta||subline)) return null;
    return {hook, benefit, cta, subline};
  }
  function pick(t, label){
    const re = new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g,"\\$&") + "\\s*(.+)", "i");
    const m = t.match(re);
    return m ? tidy(m[1]) : "";
  }

  function downloadPng(){
    const ts = new Date().toISOString().slice(0,19).replace(/[:T]/g,"-");
    const a = document.createElement("a");
    a.download = `rebelle-pinterest-pin-${state.style}-${ts}.png`;
    a.href = canvas.toDataURL("image/png");
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // storage
  function load(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT);
      const parsed = JSON.parse(raw);
      return { ...structuredClone(DEFAULT), ...(parsed||{}) };
    }catch{
      return structuredClone(DEFAULT);
    }
  }
  function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  function syncFromState(){
    el.hook.value = state.hook;
    el.benefit.value = state.benefit;
    el.cta.value = state.cta;
    el.subline.value = state.subline;
    el.style.value = state.style;
    el.overlay.value = String(state.overlay);
    el.overlayVal.textContent = String(state.overlay);
    el.logoPos.value = state.logoPos;
  }

  function tidy(s){ return String(s||"").replace(/\s+/g," ").trim(); }
  function clamp(n,a,b){ return Math.max(a, Math.min(b,n)); }
})();
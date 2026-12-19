// Ruta de estudio por aula: 1 Entender → 2 Explicar sin mirar (Feynman) → 3 Hacer → 4 Flashcards,
// + «Responde en 3 capas» + repetición espaciada (+1, +3, +7, +21 días) en localStorage.
// Contenido: L.ruta (tools/ruta.py). Usa window.AP (app.js): go, isStatic, lesson.
// La portada de la PWA (estudo-flashcards/index.html) lee la misma clave para «Hoy te toca repasar».
(() => {
  const KEY = "estudo-ruta-v1", GAPS = [1, 3, 7, 21];
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const get = lid => { const d = all(); return d[lid] || { steps: {} }; };
  const put = (lid, r) => { const d = all(); d[lid] = r; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
  const iso = d => { const z = new Date(d); z.setMinutes(z.getMinutes() - z.getTimezoneOffset()); return z.toISOString().slice(0, 10); };
  const today = () => iso(new Date());
  const addDays = (s, n) => { const [y, m, d] = s.split("-").map(Number); return iso(new Date(y, m - 1, d + n)); };
  const fmt = s => { const [y, m, d] = s.split("-"); return `${d}/${m}`; };
  const PASOS = [["entender", "1 · Entender", "15 min"], ["explicar", "2 · Explicar sin mirar", "10 min"], ["hacer", "3 · Hacer", "15 min"], ["flash", "4 · Flashcards", "5–10 min"]];
  const SITE = "https://efrainguerrero.dev/estudo-flashcards/";

  // próximo repaso pendiente: {n, date, estado: 'atrasado'|'hoy'|'futuro'} o null
  function next(r) {
    if (!r || !r.rev) return null;
    const h = r.hechos || [], k = r.rev.findIndex((_, i) => !h[i]); if (k < 0) return null;
    const d = r.rev[k], t = today();
    return { n: k + 1, date: d, estado: d < t ? "atrasado" : d === t ? "hoy" : "futuro" };
  }
  // lista de aulas con repaso hoy o atrasado (para la portada)
  function pendientes(list) {
    const d = all();
    return (list || []).map(l => ({ l, nx: next(d[l.id]) })).filter(x => x.nx && x.nx.estado !== "futuro")
      .sort((a, b) => a.nx.date.localeCompare(b.nx.date));
  }

  function check(lid, paso, on) {
    const r = get(lid); r.steps = r.steps || {};
    if (on) r.steps[paso] = today(); else delete r.steps[paso];
    if (!r.done && PASOS.every(([k]) => r.steps[k])) { r.done = today(); r.rev = GAPS.map(g => addDays(r.done, g)); r.hechos = []; }
    put(lid, r); return r;
  }

  let rec = null, recChunks = [], recStream = null;
  function stopRec() { try { if (rec && rec.state !== "inactive") rec.stop(); } catch {} if (recStream) recStream.getTracks().forEach(t => t.stop()); rec = null; recStream = null; }

  function open(L) {
    L = L || (window.AP && AP.lesson); if (!L || !L.ruta) return;
    const R = L.ruta, AP = window.AP, r = get(L.id), st = r.steps || {}, nx = next(r);
    if (AP && AP.stopVoice) AP.stopVoice();
    const isStatic = AP && AP.isStatic && AP.isStatic();
    const fcUrl = R.flashcards ? (isStatic ? "../" + R.flashcards : SITE + R.flashcards) : null;
    const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    const chk = k => `<label class="rchk"><input type="checkbox" data-paso="${k}" ${st[k] ? "checked" : ""}> <span>${st[k] ? "Hecho el " + fmt(st[k]) : "Marcar hecho"}</span></label>`;
    const head = (k, cls, ico) => { const [, t, m] = PASOS.find(p => p[0] === k); return `<div class="rsh"><b>${esc(ico)} ${t}</b><span class="rmin">⏱ ${m}</span></div>`; };
    const repasoHtml = () => {
      const r2 = get(L.id); if (!r2.rev) return `<p class="src">Marca los 4 pasos y se agendan repasos a +1, +3, +7 y +21 días (aparecen en el inicio: «Hoy te toca repasar»).</p>`;
      const h = r2.hechos || [], nx2 = next(r2);
      return `<p>Ruta completada el <b>${fmt(r2.done)}</b>. Repasos:</p><ol class="rrev">${r2.rev.map((d, i) => {
        const e = h[i] ? "hecho" : d < today() ? "atrasado" : d === today() ? "hoy" : "futuro";
        return `<li class="rv-${e}">+${GAPS[i]} d · ${fmt(d)} · ${h[i] ? "✔ hecho " + fmt(h[i]) : e === "atrasado" ? "⚠ atrasado" : e === "hoy" ? "📌 hoy" : "pendiente"}</li>`; }).join("")}</ol>
        ${nx2 && nx2.estado !== "futuro" ? `<button class="marker wide" id="rRevDone" type="button">✔ Hice el repaso ${nx2.n}/4 (pasos 2 + 4 otra vez)</button>` : nx2 ? "" : `<p>🏆 Ciclo completo: esta aula ya está en memoria de largo plazo.</p>`}`;
    };
    const o = $("#rutaov");
    o.innerHTML = `<div class="rbox ruta" role="document">
      <div class="rhead"><h2>🎯 Ruta de estudio</h2><button class="ghost small" id="rtClose" aria-label="Cerrar">✕</button></div>
      <p class="rsub">${esc(L.titulo)} · ~50 min en 4 pasos. Marca cada paso al terminarlo.</p>
      ${nx && nx.estado !== "futuro" ? `<div class="rbanner ${nx.estado}">${nx.estado === "atrasado" ? "⚠ Repaso atrasado" : "📌 Hoy te toca repasar"} (${nx.n}/4, ${fmt(nx.date)}): repite los pasos 2 y 4 y márcalo abajo.</div>` : ""}
      <section class="rstep tb t-conceito">${head("entender", "", "📖")}
        <p>Mira la pizarra <b>una vez con voz</b>. En cada bloque pregúntate: <i>«¿qué problema resuelve?»</i>. No tomes apuntes todavía.</p>
        <button class="marker" id="rtVer" type="button">▶ Abrir la pizarra 1 con voz</button>${chk("entender")}</section>
      <section class="rstep tb t-defesa">${head("explicar", "", "🗣️")}
        <p><b>Técnica Feynman:</b> cierra la pizarra y explícalo <b>en voz alta en portugués</b>, como en una entrevista. Después toca para ver los puntos que no pueden faltar.</p>
        <ol class="rexp">${R.explica.map(e => `<li><details><summary><b>Explica:</b> ${esc(e.prompt)}<span class="rpz">Pizarra ${e.p} · ${esc(e.titulo)}</span></summary>
          <ul>${e.claves.map(c => `<li>${esc(c)}</li>`).join("")}</ul></details></li>`).join("")}</ol>
        ${canRec ? `<div class="rrec"><button class="ghost small" id="rtRec" type="button">🎙 Grabarme</button><span class="src">Se queda solo en este dispositivo (no se sube).</span><audio id="rtAudio" controls class="hidden"></audio></div>` : ""}
        ${chk("explicar")}</section>
      <section class="rstep tb t-codigo">${head("hacer", "", "</>")}
        <p><b>Mini reto:</b> ${esc(R.reto.texto)}</p>
        <details><summary>💡 Pista</summary><p>${esc(R.reto.pista)}</p></details>
        <button class="ghost small" id="rtReto" type="button">Ver pizarra ${R.reto.p} · ${esc(R.reto.titulo)}</button>${chk("hacer")}</section>
      <section class="rstep tb t-pega">${head("flash", "", "🧠")}
        ${fcUrl ? `<p>Repasa el mazo de esta aula: toca la tarjeta, responde en voz alta y marca ✅ Sabia / 😕 Errei.</p><a class="marker rlink" href="${esc(fcUrl)}" target="${isStatic ? "_self" : "_blank"}" rel="noopener">🧠 Abrir flashcards</a>`
          : `<p>Flashcards de esta aula: <b>próximamente</b>. Mientras tanto haz el <b>Mini quiz</b> del final de la aula.</p><button class="ghost small" id="rtQuiz" type="button">Ir al Mini quiz</button>`}
        ${chk("flash")}</section>
      <section class="rstep tb t-passo capas"><div class="rsh"><b>🧩 Responde en 3 capas</b></div>
        <p class="src">Para cualquier pregunta de entrevista: 1) qué es · 2) qué problema resuelve · 3) ejemplo o trade-off.</p>
        <details><summary>Ejemplo: ${esc(R.capas.pregunta)}</summary><ol class="r3">
          <li><b>Qué es:</b> ${esc(R.capas.que_es)}</li><li><b>Qué problema resuelve:</b> ${esc(R.capas.problema)}</li><li><b>Ejemplo / trade-off:</b> ${esc(R.capas.ejemplo)}</li></ol></details></section>
      <section class="rstep rrep"><div class="rsh"><b>🔁 Repetición espaciada</b></div><div id="rtRep">${repasoHtml()}</div></section>
      <p class="rtips">⏱ Bloques de 25 min + 5 de pausa · ☀ lo pesado por la mañana · 😴 dormir consolida lo aprendido.</p></div>`;
    o.classList.remove("hidden"); document.body.classList.add("rutaOpen"); $(".rbox", o).scrollTop = 0; o.scrollTop = 0;
    const close = () => { stopRec(); o.classList.add("hidden"); o.innerHTML = ""; document.body.classList.remove("rutaOpen"); };
    $("#rtClose").onclick = close; o.onclick = e => { if (e.target === o) close(); };
    const goTo = k => { close(); if (AP && AP.go) AP.go(k); };
    $("#rtVer").onclick = () => { goTo(1); const v = $("#chkVoice"); if (v) v.checked = true; const b = $("#btnPlay"); if (b) b.click(); };
    $("#rtReto").onclick = () => goTo(R.reto.p);
    if ($("#rtQuiz")) $("#rtQuiz").onclick = () => goTo(AP.steps.findIndex(s => s.kind === "quiz"));
    o.querySelectorAll("[data-paso]").forEach(c => c.onchange = () => {
      const r2 = check(L.id, c.dataset.paso, c.checked);
      c.nextElementSibling.textContent = c.checked ? "Hecho el " + fmt(r2.steps[c.dataset.paso]) : "Marcar hecho";
      $("#rtRep").innerHTML = repasoHtml(); wireRev();
    });
    function wireRev() {
      const b = $("#rRevDone"); if (!b) return;
      b.onclick = () => { const r2 = get(L.id), nx2 = next(r2); if (!nx2) return; r2.hechos = r2.hechos || []; r2.hechos[nx2.n - 1] = today(); put(L.id, r2); $("#rtRep").innerHTML = repasoHtml(); wireRev(); $(".rbanner", o)?.remove(); };
    }
    wireRev();
    const rb = $("#rtRec");
    if (rb) rb.onclick = async () => {
      if (rec) { stopRec(); return; }
      try {
        recStream = await navigator.mediaDevices.getUserMedia({ audio: true }); recChunks = [];
        rec = new MediaRecorder(recStream);
        rec.ondataavailable = e => e.data.size && recChunks.push(e.data);
        rec.onstop = () => { const a = $("#rtAudio"); if (a) { a.src = URL.createObjectURL(new Blob(recChunks, { type: recChunks[0]?.type || "audio/webm" })); a.classList.remove("hidden"); }
          if ($("#rtRec")) $("#rtRec").textContent = "🎙 Grabar otra vez"; };
        rec.start(); rb.textContent = "■ Parar grabación";
      } catch { rb.textContent = "🎙 Micrófono no disponible"; rb.disabled = true; }
    };
  }
  // se abre sola la primera vez que se entra en un aula
  function maybeFirst(L) { if (!L || !L.ruta) return; const r = get(L.id); if (r.seen) return; r.seen = today(); put(L.id, r); open(L); }

  // portada local: «Hoy te toca repasar»
  function homeHtml(list) {
    const p = pendientes(list);
    if (!p.length) return "";
    return `<section class="hoyrep"><h2>📌 Hoy te toca repasar</h2>${p.map(({ l, nx }) => `<button class="hrep ${nx.estado}" data-ruta="${esc(l.id)}"><b>${esc(l.titulo.split(" — ")[0])}</b> · repaso ${nx.n}/4 · ${nx.estado === "atrasado" ? "⚠ atrasado desde " + fmt(nx.date) : "hoy"}</button>`).join("")}</section>`;
  }
  window.Ruta = { open, maybeFirst, homeHtml, pendientes, next, KEY };
})();

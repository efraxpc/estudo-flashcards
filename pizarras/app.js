// Aula Pizarra – vanilla JS. Contenido en /api/lesson/<id>; progreso en localStorage.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const KEY = "aula-pizarra-v1";
  const store = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const prog = lid => { const d = store(); d[lid] = d[lid] || { pos: 0, p: {} }; return d[lid]; };
  const setProg = (lid, p) => { const d = store(); d[lid] = p; save(d); };

  // ------------------------------------------------------------------ tema «Pizarra Estudo» (por defecto) / «Clásico» (localStorage)
  // Código de colores semántico, siempre con el mismo significado: conceito (qué es) · passo (cómo / flujo) · codigo (código, ejemplos)
  // · pega (pegadinha / atención / lo que preguntan) · defesa (frase para decir). Cada tipo lleva además un icono (daltonismo).
  const TEMA_KEY = "aula-pizarra-tema";
  const TIPOS = [["conceito", "💡", "Concepto", "qué es / definición"], ["passo", "➜", "Paso / flujo", "cómo funciona, flechas y nodos"],
    ["codigo", "</>", "Código / ejemplo", "código y ejemplos concretos"], ["pega", "⚠️", "Pegadinha / atención", "error típico, lo que preguntan"],
    ["defesa", "🗣️", "Defensa", "frase para decir en la entrevista"]];
  function setTema(t) {
    const estudo = t !== "clasico";
    document.body.classList.toggle("tema-estudo", estudo);
    const b = $("#btnTema"); if (b) { b.innerHTML = `🎨<span class="tl"> ${estudo ? "Estudo" : "Clásico"}</span>`; b.title = estudo ? "Tema Pizarra Estudo (colores con significado). Clic: volver al estilo clásico" : "Estilo clásico (pizarra blanca). Clic: tema Pizarra Estudo"; b.setAttribute("aria-pressed", estudo); }
  }
  const temaGuardado = () => { try { return localStorage.getItem(TEMA_KEY) || "estudo"; } catch { return "estudo"; } };
  setTema(temaGuardado());
  // tipo de un trozo del «paso a paso» por palabras clave (no se edita el contenido de las lecciones)
  function tChunk(t) {
    if (/^(ojo|cuidado|atenci[oó]n|error|trampa|regla)\b|pegadinha|no confund|error t[ií]pico|entrevistador|en la entrevista|te van a preguntar/i.test(t)) return "pega";
    if (/\b(di|dile|menciona|responde)\b[:«]|frase para decir|en primera persona/i.test(t)) return "defesa";
    if (/\bc[oó]digo\b|\w+\([^)]*\)|\.py\b|`/i.test(t)) return "codigo";
    return "passo";
  }
  const leyenda = () => `<details id="leyenda" class="leyenda"><summary title="Qué significa cada color">🎨 Colores</summary><ul>${TIPOS.map(([k, i, n, d]) => `<li class="t-${k}"><i aria-hidden="true">${esc(i)}</i><b>${n}</b><span>${d}</span></li>`).join("")}</ul></details>`;

  const S = { lesson: null, steps: [], i: 0, chunk: -1, playing: false, audio: null, tok: 0, cacheA: {} };
  window.AP = S;  // para tests

  // ------------------------------------------------------------------ datos: /api (servidor local) o JSON estático (tools/export_static.py)
  // window.STATIC_MODE = true -> lessons/index.json + lessons/<id>.json, voz del navegador, sin PDF/chat. Si /api falla, cae a estático.
  let STATIC = !!window.STATIC_MODE;
  const markStatic = () => { STATIC = true; document.body.classList.add("static-mode"); };
  if (STATIC) markStatic();
  async function getJSON(apiUrl, staticUrl) {
    if (!STATIC) {
      try { const r = await fetch(apiUrl); if (r.ok && (r.headers.get("content-type") || "").includes("json")) return await r.json(); } catch {}
      markStatic();
    }
    const r = await fetch(staticUrl); if (!r.ok) throw new Error(staticUrl + " " + r.status); return r.json();
  }
  const apiList = () => getJSON("/api/lessons", "lessons/index.json");
  const apiLesson = lid => getJSON("/api/lesson/" + encodeURIComponent(lid), "lessons/" + encodeURIComponent(lid) + ".json");
  S.isStatic = () => STATIC;

  // ------------------------------------------------------------------ pizarra SVG (static/board.js)
  const svg = d => Board.svg(d), fitLabels = () => Board.fitLabels($("#board"));
  addEventListener("resize", () => fitLabels());
  function highlight(ids) {
    ids = ids || [];
    document.querySelectorAll("#board .nd").forEach(g => {
      g.classList.toggle("hot", ids.includes(g.dataset.id));
      g.classList.toggle("dim", ids.length > 0 && !ids.includes(g.dataset.id));
    });
    document.querySelectorAll("#board .ed").forEach(g => g.classList.toggle("hot", ids.includes(g.dataset.a) && ids.includes(g.dataset.b)));
    document.querySelectorAll("pre.code .ln.hl").forEach(l => l.classList.toggle("hot", ids.includes(l.dataset.node)));
  }

  // ------------------------------------------------------------------ voz
  function stopVoice() {
    S.tok++; S.playing = false; document.body.classList.remove("leyendo");
    if (S.audio) { S.audio.pause(); S.audio = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    $("#btnPlay").textContent = "▶ Explícame";
  }
  // Modo estático: audios pre-generados (tools/pregen_tts.py) en lessons/audio/<sha16(texto)>.mp3 + manifest.json.
  // fetch() completo (no Range) para que el service worker los guarde al reproducirlos y funcionen offline.
  let audioMan = null;
  const getAudioMan = () => audioMan || (audioMan = fetch("lessons/audio/manifest.json").then(r => r.ok ? r.json() : { files: {} }).catch(() => ({ files: {} })));
  async function sha16(t) {
    if (!(window.crypto && crypto.subtle)) throw "no-subtle";
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
  }
  async function staticAudio(text) {
    const m = await getAudioMan(), e = m.files && m.files[await sha16(text.trim().slice(0, 2600))];
    if (!e) throw "sin-audio";
    const r = await fetch("lessons/audio/" + e.file); if (!r.ok) throw r.status;
    return URL.createObjectURL(await r.blob());
  }
  function fetchTTS(text) {
    if (STATIC) {  // archivo pre-generado; si falta -> speechSynthesis
      if (!S.cacheA[text]) S.cacheA[text] = staticAudio(text).catch(e => { delete S.cacheA[text]; throw e; });
      return S.cacheA[text];
    }
    if (!S.cacheA[text]) S.cacheA[text] = fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) })
      .then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => URL.createObjectURL(b)).catch(e => { delete S.cacheA[text]; throw e; });
    return S.cacheA[text];
  }
  function pickVoice(lang) {  // mejor voz del sistema para el idioma (es-* para las pizarras, pt-BR para defensas)
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [], l = lang.toLowerCase(), base = l.split("-")[0];
    return vs.find(v => v.lang.toLowerCase().replace("_", "-") === l) || vs.find(v => v.lang.toLowerCase().startsWith(base)) || null;
  }
  if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }
  const exact = l => ((window.speechSynthesis && speechSynthesis.getVoices()) || []).find(v => v.lang.toLowerCase().replace("_", "-") === l.toLowerCase()) || null;
  function speakBrowser(text, tok, lang = "es-VE") {  // voz venezolana si existe; luego es-US / es-419 / es-MX
    return new Promise(res => {
      if (!window.speechSynthesis) return setTimeout(res, 2500);
      const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 1.02; u.onend = u.onerror = res;
      const v = lang.startsWith("es") ? (["es-VE", "es-US", "es-419", "es-MX"].map(exact).find(Boolean) || pickVoice(lang)) : pickVoice(lang); if (v) { u.voice = v; u.lang = v.lang; }
      speechSynthesis.speak(u);
    });
  }
  async function sayChunk(text, tok) {
    if (!$("#chkVoice").checked) return new Promise(r => setTimeout(r, Math.max(2500, text.length * 55)));
    try {
      const url = await fetchTTS(text); if (tok !== S.tok) return;
      await new Promise(res => { const a = new Audio(url); S.audio = a; a.onended = a.onerror = res; a.play().catch(res); });
    } catch { if (tok === S.tok) await speakBrowser(text, tok); }
  }
  async function playFrom(k, withIntro) {
    const chunks = cur().chunks || []; stopVoice(); const tok = S.tok; S.playing = true; document.body.classList.add("leyendo");
    $("#btnPlay").textContent = "■ Parar";
    const ap = cur().aprende;
    if (ap && withIntro) {  // primero: en una frase + analogía
      if (cur().kind === "piz" && S.tab !== "aprende") setTab("aprende");
      for (const [sel, t] of [["#apFrase", "En una frase: " + ap.frase], ["#apAnalogia", "Piénsalo así: " + ap.analogia]]) {
        if (tok !== S.tok) return;
        document.querySelectorAll(".apv").forEach(e => e.classList.toggle("on", e.matches(sel))); highlight([]);
        await sayChunk(t, tok);
      }
      document.querySelectorAll(".apv").forEach(e => e.classList.remove("on"));
      if (chunks[0] && $("#chkVoice").checked) fetchTTS(chunks[0].t).catch(() => {});
    }
    for (let j = k; j < chunks.length; j++) {
      if (tok !== S.tok) return;
      setChunk(j);
      if (chunks[j + 1] && $("#chkVoice").checked) fetchTTS(chunks[j + 1].t).catch(() => {});
      await sayChunk(chunks[j].t, tok);
    }
    if (tok === S.tok) { stopVoice(); markRead(); }
  }
  function setChunk(j) {
    const chunks = cur().chunks || []; S.chunk = j;
    document.querySelectorAll(".chunk").forEach((c, x) => { c.classList.toggle("on", x === j); if (x < j) c.classList.add("done"); });
    const el = document.querySelectorAll(".chunk")[j]; if (el && innerWidth > 760) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    highlight(chunks[j] ? chunks[j].nodes : []);
    if (j === chunks.length - 1) markRead();
  }

  // ------------------------------------------------------------------ pasos de la lección
  const cur = () => S.steps[S.i];
  function buildSteps(L) {
    const st = L.pizarras.map((p, k) => ({ ...p, kind: "piz", label: `Pizarra ${k + 1}/${L.pizarras.length}` }));
    if (L.intro) st.unshift({ id: L.id + "_intro", kind: "intro", label: "Inicio", titulo: "🎯 Qué vas a aprender hoy", diagrama: L.mapa.diagrama, chunks: [], bullets: L.intro.bullets });
    st.push({ ...L.mapa, id: L.id + "_mapa", kind: "mapa", label: "Mapa" });
    st.push({ id: L.id + "_quiz", kind: "quiz", titulo: "Mini quiz", label: "Quiz", preguntas: L.quiz, diagrama: L.mapa.diagrama, chunks: [] });
    if (L.puente) st.push({ ...L.puente, id: L.id + "_puente", kind: "puente", label: "Puente" });
    return st;
  }
  function stars(p, step) {  // 1 por leer/escuchar + 1 por pregunta acertada al primer intento
    const s = p.p[step.id] || {}; if (step.kind === "intro") return 0; if (step.kind === "quiz") return s.score != null ? Math.round(s.score / 5 * 3) : 0;
    return (s.read ? 1 : 0) + (s.q || []).filter(Boolean).length;
  }
  const maxStars = st => st.kind === "piz" ? 3 : st.kind === "quiz" ? 3 : st.kind === "intro" ? 0 : 1;
  function totals(lid, steps) { const p = prog(lid); let a = 0, b = 0; steps.forEach(s => { a += stars(p, s); b += maxStars(s); }); return [a, b]; }
  function markRead() { const p = prog(S.lesson.id); const s = p.p[cur().id] = p.p[cur().id] || {}; if (!s.read) { s.read = true; setProg(S.lesson.id, p); refreshTop(); } unlock(); }
  const isRead = () => !!(prog(S.lesson.id).p[cur().id] || {}).read;
  function unlock() { const t = $("#tabs [data-tab=comprueba]"); if (t) { t.classList.remove("locked"); t.title = ""; t.querySelector("b").textContent = "✅"; } }
  function setTab(t) {
    if (t === "comprueba" && !isRead()) { const n = $("#lockMsg"); if (n) { n.classList.remove("hidden"); n.scrollIntoView({ block: "nearest" }); } return; }
    S.tab = t;
    document.querySelectorAll("#tabs button").forEach(b => { b.classList.toggle("on", b.dataset.tab === t); b.setAttribute("aria-selected", b.dataset.tab === t); });
    document.querySelectorAll(".tabpane").forEach(p => p.classList.toggle("hidden", p.dataset.pane !== t));
    $("#lockMsg")?.classList.add("hidden");
    if (innerWidth <= 760) { const tb = $("#tabs"); if (tb && tb.getBoundingClientRect().top < 0) tb.scrollIntoView(); } else $("#panelBody").scrollTop = 0;
  }
  function refreshTop() {
    const [a, b] = totals(S.lesson.id, S.steps);
    $("#starsTotal").textContent = `★ ${a}/${b}`;
    $("#progBar").style.width = `${(S.i + 1) / S.steps.length * 100}%`;
    const st = $("#stepStars"); if (st) st.textContent = "★".repeat(stars(prog(S.lesson.id), cur())) + "☆".repeat(maxStars(cur()) - stars(prog(S.lesson.id), cur()));
  }

  function codeBlock(c) {
    const hl = Object.fromEntries((c.hl || []).map(h => [h.line, h.node]));
    const nodes = Object.fromEntries((cur().diagrama.nodes || []).map(n => [n.id, n]));
    const lines = c.src.split("\n").map((l, k) => {
      const nd = hl[k + 1];
      return `<span class="ln${nd ? " hl" : ""}" data-n="${k + 1}"${nd ? ` data-node="${nd}"` : ""}>${esc(l) || " "}${nd ? `<span class="tag">→ ${nodes[nd] ? nodes[nd].n : ""}</span>` : ""}</span>`;
    }).join("");
    return `<pre class="code t-codigo">${lines}</pre>${c.nota ? `<div class="cnote">${esc(c.nota)}</div>` : ""}`;
  }
  function question(q, k, stepId, kindQuiz) {
    const id = `q${k}`;
    if (q.type === "mc") return `<div class="q t-pega" data-k="${k}" data-type="mc"><p>${k + 1}. ${esc(q.q)}</p>${q.options.map((o, j) => `<button class="opt" data-j="${j}">${esc(o)}</button>`).join("")}<div class="fb"></div></div>`;
    const sh = q.items.map((t, j) => [t, j]).sort(() => Math.random() - .5);
    return `<div class="q ord t-pega" data-k="${k}" data-type="order"><p>${k + 1}. ${esc(q.q)} <span class="src">(toca en orden)</span></p><div class="picked"></div><div class="pool">${sh.map(([t, j]) => `<button class="chip" data-j="${j}">${esc(t)}</button>`).join("")}</div><button class="ghost small reset">Reiniciar</button> <div class="fb"></div></div>`;
  }
  function answer(k, ok) {
    const step = cur(), p = prog(S.lesson.id), s = p.p[step.id] = p.p[step.id] || {};
    s.q = s.q || []; s.tried = s.tried || [];
    if (!s.tried[k]) { s.tried[k] = true; s.q[k] = ok; }
    if (step.kind === "quiz") { const n = step.preguntas.length; if (s.tried.filter(Boolean).length === n) { s.score = s.q.filter(Boolean).length; showQuizEnd(s.score, n); } }
    setProg(S.lesson.id, p); refreshTop();
  }
  function wireQuestions(step) {
    document.querySelectorAll(".q").forEach(box => {
      const k = +box.dataset.k, q = step.preguntas[k], fb = $(".fb", box);
      if (box.dataset.type === "mc") {
        box.querySelectorAll(".opt").forEach(b => b.onclick = () => {
          const ok = +b.dataset.j === q.answer; b.classList.add(ok ? "ok" : "bad");
          if (ok) box.querySelectorAll(".opt").forEach(x => x.disabled = true);
          fb.className = "fb " + (ok ? "ok" : "bad"); fb.textContent = (ok ? "¡Correcto! " : "No es esa. Prueba otra. ") + (ok ? q.why : "");
          answer(k, ok);
        });
      } else {
        const picked = $(".picked", box), pool = $(".pool", box); let seq = [];
        const check = () => {
          if (seq.length < q.items.length) return;
          const ok = seq.every((j, x) => j === x);
          fb.className = "fb " + (ok ? "ok" : "bad");
          fb.textContent = ok ? "¡Orden correcto! " + q.why : "Orden incorrecto. Correcto: " + q.items.join(" → ") + ". " + q.why;
          answer(k, ok);
        };
        pool.querySelectorAll(".chip").forEach(c => c.onclick = () => { seq.push(+c.dataset.j); c.innerHTML = `<i>${seq.length}</i>` + c.innerHTML; picked.appendChild(c); c.disabled = true; check(); });
        $(".reset", box).onclick = () => { seq = []; fb.textContent = ""; picked.querySelectorAll(".chip").forEach(c => { c.disabled = false; $("i", c)?.remove(); pool.appendChild(c); }); };
      }
    });
  }
  function showQuizEnd(score, n) {
    const el = $("#quizEnd"); if (!el) return;
    el.innerHTML = `<div class="final"><div class="big">${score}/${n}</div><div class="starrow">${"★".repeat(Math.round(score / n * 3))}${"☆".repeat(3 - Math.round(score / n * 3))}</div><p>${score === n ? "¡Perfecto! Dominas esta aula." : score >= 3 ? "Bien. Repasa las pizarras de las preguntas falladas." : "Vuelve a las pizarras y repite el quiz."}</p></div>`;
  }

  function render() {
    stopVoice(); S.chunk = -1;
    const st = cur(), L = S.lesson;
    $("#boardStep").textContent = st.label; $("#boardTitle").textContent = st.titulo;
    if (!$("#leyenda")) $("#boardHead").insertAdjacentHTML("beforeend", leyenda());
    $("#board").innerHTML = svg(st.diagrama); fitLabels();
    document.querySelectorAll("#board .nd").forEach(g => g.onclick = () => {
      const j = (st.chunks || []).findIndex(c => c.nodes.includes(g.dataset.id));
      if (j >= 0) { stopVoice(); setChunk(j); } else highlight([g.dataset.id]);
    });
    $("#player").classList.toggle("hidden", !(st.chunks || []).length);
    const repBtn = `<button class="ghost small repasoBtn" type="button">📋 Modo repaso</button>`;
    const pk = st.kind === "piz" ? String(L.pizarras.findIndex(x => x.id === st.id)) : st.kind, pq = `aula=${encodeURIComponent(L.id)}`;
    const pdfA = q => STATIC ? "" : `<a class="ghost small" href="/api/pdf?${q}" download>⬇ PDF</a>`;  // PDF por Edge: solo con servidor
    const prBtns = `<div class="sec printrow"><a class="ghost small" target="_blank" href="print.html?${pq}&p=${pk}&auto=1">🖨 Imprimir esta pizarra</a>${pdfA(`${pq}&p=${pk}`)}
      <a class="ghost small" target="_blank" href="print.html?${pq}&modo=general&auto=1">🖨 Imprimir visión general detallada</a>${pdfA(`${pq}&modo=general`)}</div>`;
    const rutaBtn = L.ruta && window.Ruta ? `<button class="ghost small rutaBtn" type="button">🎯 Ruta de estudio</button>` : "";
    let h = `<div class="sec toprow"><span class="starrow" id="stepStars"></span><span class="tbtns">${rutaBtn}${repBtn}</span></div>${prBtns}`;
    const ap = st.aprende, vids = L.videos || {};
    if (st.kind === "intro") {
      if (rutaBtn) h += `<div class="sec rutacta"><button class="marker wide rutaBtn" type="button">🎯 Ruta de estudio · Entender → Explicar → Hacer → Flashcards</button></div>`;
      h += `<div class="sec introcard"><h4>🎯 Qué vas a aprender hoy</h4><ul>${st.bullets.map(b => `<li>${esc(b)}</li>`).join("")}</ul>
        <p class="src">A la izquierda, el mini mapa de la aula. Cada pizarra va en 3 pasos: <b>📖 Aprende</b> → <b>💻 Código</b> → <b>✅ Comprueba</b>.</p>
        <ol class="toc">${S.lesson.pizarras.map((p, k) => `<li><a data-go="${k + 1}">${esc(p.titulo)}</a></li>`).join("")}</ol>
        ${vids.completa ? `<button class="marker wide vidBtn" data-src="${esc(vids.completa)}" data-t="${esc(L.titulo)} · completa">🎬 Ver la aula completa en video</button>` : ""}</div>`;
    } else if (st.kind === "piz" && ap) {
      const read = isRead(), nodes = Object.fromEntries(st.diagrama.nodes.map(n => [n.id, n]));
      h += `<div id="tabs" role="tablist">
        <button data-tab="aprende" role="tab"><b>📖</b> 1 · Aprende</button>
        <button data-tab="codigo" role="tab"><b>💻</b> 2 · Código</button>
        <button data-tab="comprueba" role="tab" class="${read ? "" : "locked"}" title="${read ? "" : "Primero pasa por Aprende"}"><b>${read ? "✅" : "🔒"}</b> 3 · Comprueba</button></div>
        <div id="lockMsg" class="lockmsg hidden">🔒 Primero pasa por <b>Aprende</b>: escucha «Explícame» o pulsa «Ya entendí».</div>`;
      h += `<div class="tabpane" data-pane="aprende">
        ${vids[st.id] ? `<button class="ghost small vidBtn" data-src="${esc(vids[st.id])}" data-t="${esc(st.label + " · " + st.titulo)}">🎬 Ver video de esta pizarra</button>` : ""}
        <div class="sec apv frase tb t-conceito" id="apFrase"><span class="lbl">En una frase</span><b>${esc(ap.frase)}</b></div>
        <div class="sec apv analog tb t-conceito" id="apAnalogia"><span class="lbl">💡 Analogía de la vida real</span>${esc(ap.analogia)}</div>
        <div class="sec"><h4>Paso a paso <span class="hint">toca un paso: se enciende en la pizarra</span></h4><ol class="pasos">${st.chunks.map((c, j) => `<li class="chunk t-${tChunk(c.t)}" data-j="${j}"><span class="num">${c.nodes.length ? c.nodes.map(id => nodes[id] ? nodes[id].n : "").join("·") : "»"}</span><span>${esc(c.t)}</span></li>`).join("")}</ol></div>
        <div class="sec ej tb t-codigo"><h4>${esc(L.ejemplo_titulo || "Ejemplo concreto: soporte de tu e-commerce")}</h4>
          <div class="ejrow"><span class="tagi">Entrada</span><div>${esc(ap.ejemplo.entrada)}</div></div>
          <div class="ejrow"><span class="tagp">Qué pasa</span><div>${esc(ap.ejemplo.que_pasa)}</div></div>
          <div class="ejrow"><span class="tago">Salida</span><div>${esc(ap.ejemplo.salida)}</div></div></div>
        <div class="sec"><h4>Palabras clave</h4><dl class="glos tb t-conceito">${ap.glosario.map(g => `<dt>${esc(g.term)}</dt><dd>${esc(g.es)}</dd>`).join("")}</dl></div>
        ${st.conexion ? `<div class="sec"><h4>¿Cómo se conecta?</h4><div class="conn tb t-passo">${esc(st.conexion)}</div></div>` : ""}
        <div class="sec errt tb t-pega"><b>⚠ Error típico:</b> ${esc(ap.error)}</div>
        ${st.defensa ? `<div class="sec defensa tb t-defesa"><h4>🎤 Defensa en la entrevista (pt-BR)</h4>
          <div class="dq"><b>Pergunta provável:</b> ${esc(st.defensa.pregunta)}</div>
          <div class="sec apv dr" id="apDefensa"><span class="lbl">Resposta modelo (60–90 s, primeira pessoa)</span>${esc(st.defensa.respuesta)}</div>
          <button class="ghost small" id="btnDefensa" type="button">🔊 Escuchar respuesta (pt-BR) para shadowing</button>
          <div class="da t-pega"><b>🔥 Se apertarem:</b> ${esc(st.defensa.aprieta)}</div>
          <div class="dn t-pega"><b>🚫 O que NÃO dizer:</b> ${esc(st.defensa.no_decir)}</div></div>` : ""}
        <div class="sec src">Fuente: ${esc(ap.cita)}</div>
        <button class="marker wide" id="btnGotIt">✔ Ya entendí → ver el código</button></div>`;
      h += `<div class="tabpane hidden" data-pane="codigo">
        ${st.codigo ? `<div class="sec"><h4>Código del profesor</h4>${codeBlock(st.codigo)}<p class="src">Toca una línea marcada: se enciende su nodo.</p></div>` : ""}
        ${st.practica ? `<div class="sec extra tb t-codigo"><b>En la práctica (extra):</b> ${esc(st.practica.replace(/^Extra[^:]*:\s*/, ""))}</div>` : ""}
        <button class="marker wide" id="btnToQuiz">✅ Comprobar lo aprendido</button></div>`;
      h += `<div class="tabpane hidden" data-pane="comprueba"><div class="sec"><h4>Comprueba</h4>${st.preguntas.map((q, k) => question(q, k)).join("")}<div id="quizEnd"></div></div>
        <div class="sec src">Fuentes: ${st.fuentes.map(esc).join(" · ")}<br>${esc(L.fuente_archivo)}</div></div>`;
    } else {
    if ((st.chunks || []).length) h += `<div class="sec"><h4>Explicación</h4>${st.chunks.map((c, j) => `<div class="chunk t-${tChunk(c.t)}" data-j="${j}">${esc(c.t)}</div>`).join("")}</div>`;
    if (st.conexion) h += `<div class="sec"><h4>Cómo se conecta con lo anterior</h4><div class="conn tb t-passo">${esc(st.conexion)}</div></div>`;
    if (st.codigo) h += `<div class="sec"><h4>Código del profesor</h4>${codeBlock(st.codigo)}</div>`;
    if (st.practica) h += `<div class="sec extra tb t-codigo"><b>En la práctica (extra):</b> ${esc(st.practica.replace(/^Extra[^:]*:\s*/, ""))}</div>`;
    if (st.kind === "puente") {
      const tit = Object.fromEntries(S.steps.map((s, x) => [s.id, [x, s.titulo]]));
      h += `<div class="sec"><h4>Tu entrega: qué aula cubre cada requisito</h4><table class="ent"><tr><th>Requisito</th><th>Dónde se ve</th><th>Pizarras</th></tr>${st.entrega.map(r => `<tr><td>${esc(r.req)}</td><td>${esc(r.aula)}</td><td>${r.pizarras.map(id => { const m = /^a(\d+)p(\d+)$/.exec(id), t = (st.titulos || {})[id] || (tit[id] || [])[1] || id, lab = m ? `Aula ${m[1]} · ${m[2]}. ${t}` : t; return tit[id] ? `<a data-go="${tit[id][0]}">${esc(lab)}</a>` : m ? `<a data-open="aula${m[1]}" data-at="${+m[2]}">${esc(lab)}</a>` : esc(lab); }).join("<br>") || "—"}</td></tr>`).join("")}</table><p class="src">${esc(st.nota)}</p></div>`;
    }
    if ((st.preguntas || []).length) h += `<div class="sec"><h4>${st.kind === "quiz" ? "Mini quiz (5 preguntas)" : "Comprueba"}</h4>${st.preguntas.map((q, k) => question(q, k)).join("")}<div id="quizEnd"></div></div>`;
    if (st.fuentes) h += `<div class="sec src">Fuentes: ${st.fuentes.map(esc).join(" · ")}<br>${esc(L.fuente_archivo)}</div>`;
    }
    if (S.i === S.steps.length - 1) h += `<div class="sec final"><div class="big">¡Fin de ${esc(L.titulo.split(" — ")[0])}!</div><p>${nextLesson() ? "Sigue con " + esc(nextLesson().titulo.split(" — ")[0]) + "." : "Ya recorriste todas las aulas: revisa el puente a tu entrega."}</p></div>`;
    $("#panelBody").innerHTML = h; $("#panelBody").scrollTop = 0; if (innerWidth <= 760) scrollTo(0, 0);
    document.querySelectorAll(".chunk").forEach(c => c.onclick = () => { stopVoice(); setChunk(+c.dataset.j); if ($("#chkVoice").checked) playFrom(+c.dataset.j, false); });
    document.querySelectorAll("pre.code .ln.hl").forEach(l => l.onclick = () => highlight([l.dataset.node]));
    document.querySelectorAll(".chunk").forEach(c => c.onmouseenter = () => { if (!S.playing) highlight(st.chunks[+c.dataset.j].nodes); });
    document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => setTab(b.dataset.tab));
    document.querySelectorAll(".repasoBtn").forEach(b => b.onclick = repaso);
    document.querySelectorAll(".rutaBtn").forEach(b => b.onclick = () => window.Ruta.open(S.lesson));
    document.querySelectorAll(".vidBtn").forEach(b => b.onclick = () => video(b.dataset.src, b.dataset.t));
    if ($("#btnDefensa")) $("#btnDefensa").onclick = async () => {
      if (S.playing) return stopVoice();
      stopVoice(); const tok = S.tok; S.playing = true; document.body.classList.add("leyendo"); $("#btnDefensa").textContent = "■ Parar"; $("#apDefensa").classList.add("on");
      const was = $("#chkVoice").checked; $("#chkVoice").checked = true;
      try { const url = await fetchTTS(st.defensa.respuesta); if (tok === S.tok) await new Promise(res => { const a = new Audio(url); S.audio = a; a.onended = a.onerror = res; a.play().catch(res); }); }
      catch { if (tok === S.tok) await speakBrowser(st.defensa.respuesta, tok, "pt-BR"); }
      $("#chkVoice").checked = was; if ($("#apDefensa")) $("#apDefensa").classList.remove("on"); if ($("#btnDefensa")) $("#btnDefensa").textContent = "🔊 Escuchar respuesta (pt-BR) para shadowing"; if (tok === S.tok) { S.playing = false; document.body.classList.remove("leyendo"); markRead(); }
    };
    if ($("#btnGotIt")) $("#btnGotIt").onclick = () => { markRead(); setTab("codigo"); };
    if ($("#btnToQuiz")) $("#btnToQuiz").onclick = () => setTab("comprueba");
    if ($("#tabs")) { S.tab = "aprende"; setTab("aprende"); }
    document.querySelectorAll("[data-go]").forEach(a => a.onclick = () => go(+a.dataset.go));
    document.querySelectorAll("[data-open]").forEach(a => a.onclick = () => openLesson(a.dataset.open, +a.dataset.at));
    if (st.preguntas) wireQuestions(st);
    if (st.kind === "quiz") { const s = prog(L.id).p[st.id]; if (s && s.score != null) showQuizEnd(s.score, st.preguntas.length); }
    if (!(st.chunks || []).length) markRead();
    $("#btnBack").disabled = S.i === 0;
    $("#btnForward").textContent = S.i < S.steps.length - 1 ? (S.steps[S.i + 1].kind === "piz" ? "Siguiente pizarra" : "Siguiente: " + S.steps[S.i + 1].label) : (nextLesson() ? "Ir a " + nextLesson().titulo.split(" — ")[0] : "Volver al inicio");
    const p = prog(L.id); p.pos = S.i; setProg(L.id, p); refreshTop();
  }
  function repaso() {
    const L = S.lesson; stopVoice();
    const o = $("#repaso");
    o.innerHTML = `<div class="rbox"><div class="rhead"><h2>📋 Modo repaso · ${esc(L.titulo)}</h2><button class="ghost small" id="rPrint">🖨 Imprimir</button><button class="ghost small" id="rClose" aria-label="Cerrar">✕</button></div>
      <ol class="rlist">${L.pizarras.map(p => `<li><b>${esc(p.titulo)}</b><div class="rf">${esc(p.aprende ? p.aprende.frase : "")}</div><div class="ra">💡 ${esc(p.aprende ? p.aprende.analogia : "")}</div></li>`).join("")}</ol></div>`;
    o.classList.remove("hidden"); document.body.classList.add("printRepaso");
    const close = () => { o.classList.add("hidden"); document.body.classList.remove("printRepaso"); };
    $("#rClose").onclick = close; $("#rPrint").onclick = () => print(); o.onclick = e => { if (e.target === o) close(); };
  }
  function video(src, title) {  // vídeo generado con tools/make_video.py (servido desde /videos)
    stopVoice();
    const o = $("#vidov");
    o.innerHTML = `<div class="vbox"><div class="rhead"><h2>🎬 ${esc(title)}</h2><button class="ghost small" id="vClose" aria-label="Cerrar">✕</button></div><video src="${esc(src)}" controls autoplay playsinline preload="metadata"></video></div>`;
    o.classList.remove("hidden");
    const close = () => { const v = $("video", o); if (v) v.pause(); o.classList.add("hidden"); o.innerHTML = ""; };
    $("#vClose").onclick = close; o.onclick = e => { if (e.target === o) close(); };
  }
  function nextLesson() { const k = (S.list || []).findIndex(l => l.id === S.lesson.id); return k >= 0 ? S.list[k + 1] : null; }
  function go(i) { S.i = Math.max(0, Math.min(S.steps.length - 1, i)); render(); }
  S.go = go; S.openLesson = openLesson; S.stopVoice = stopVoice;  // usados por ask.js

  async function openLesson(lid, at, showRuta) {
    if (!S.list) S.list = await apiList();
    const L = await apiLesson(lid);
    S.lesson = L; S.steps = buildSteps(L);
    $("#home").classList.add("hidden"); $("#lesson").classList.remove("hidden"); $("#btnHome").classList.remove("hidden");
    $("#lessonTitle").textContent = L.titulo;
    history.replaceState(null, "", "#" + lid);
    go(at != null ? at : prog(lid).pos || 0);
    if (window.Ruta) { if (showRuta) Ruta.open(L); else Ruta.maybeFirst(L); }  // ruta: se muestra sola la 1.ª vez
  }
  async function home() {
    stopVoice(); S.lesson = null; history.replaceState(null, "", location.pathname + location.search);
    $("#lesson").classList.add("hidden"); $("#home").classList.remove("hidden"); $("#btnHome").classList.add("hidden");
    $("#lessonTitle").textContent = "Aula Pizarra"; $("#progBar").style.width = "0";
    const ls = S.list = await apiList(); let A = 0, Bt = 0;
    const cards = [];
    for (const l of ls) {
      const L = await apiLesson(l.id); const st = buildSteps(L); const [a, b] = totals(l.id, st); A += a; Bt += b;
      const p = prog(l.id);
      cards.push(`<button class="lesson-card${l.badge ? " special" : ""}" data-id="${l.id}"><h3>${esc(l.titulo)}</h3><div class="meta">${l.fecha} · ${l.n} pizarras + mapa + quiz${L.defensa_n || l.badge ? " · 🎤 defensa pt-BR" : ""}${L.puente ? " + puente a la entrega" : ""} · ★ ${a}/${b}${p.pos ? ` · vas en el paso ${p.pos + 1}/${st.length}` : ""}</div><div class="bar"><i style="width:${a / b * 100}%"></i></div></button>`);
    }
    $("#lessonList").innerHTML = cards.join("");
    $("#hoyRep").innerHTML = window.Ruta ? Ruta.homeHtml(ls) : "";
    document.querySelectorAll("[data-ruta]").forEach(b => b.onclick = () => openLesson(b.dataset.ruta, null, true));
    $("#starsTotal").textContent = `★ ${A}/${Bt}`;
    document.querySelectorAll(".lesson-card").forEach(b => b.onclick = () => openLesson(b.dataset.id));
  }

  $("#btnHome").onclick = home;
  $("#btnTema").onclick = () => { const t = document.body.classList.contains("tema-estudo") ? "clasico" : "estudo"; try { localStorage.setItem(TEMA_KEY, t); } catch {} setTema(t); fitLabels(); };
  $("#btnPlay").onclick = () => { if (S.playing) return stopVoice(); const k = S.chunk >= 0 && S.chunk < (cur().chunks || []).length - 1 ? S.chunk : 0; playFrom(k, S.chunk < 0); };
  $("#btnPrev").onclick = () => { stopVoice(); setChunk(Math.max(0, S.chunk - 1)); };
  $("#btnNext").onclick = () => { stopVoice(); setChunk(Math.min((cur().chunks || []).length - 1, S.chunk + 1)); };
  $("#btnZoom").onclick = () => { const w = $("#boardWrap"); w.classList.toggle("zoom"); $("#btnZoom").textContent = w.classList.contains("zoom") ? "✕" : "⤢"; fitLabels(); };
  $("#btnBack").onclick = () => go(S.i - 1);
  $("#btnForward").onclick = () => {
    if (S.i < S.steps.length - 1) return go(S.i + 1);
    if (nextLesson()) return openLesson(nextLesson().id, 0);
    home();
  };
  // táctil: deslizar en la pizarra = pizarra siguiente / anterior (móvil)
  let tx = null, ty = 0;
  $("#boardWrap").addEventListener("touchstart", e => { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } }, { passive: true });
  $("#boardWrap").addEventListener("touchend", e => {
    if (tx == null || !S.lesson) return; const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy) && !$("#boardWrap").classList.contains("zoom")) go(S.i + (dx < 0 ? 1 : -1));
  }, { passive: true });
  document.addEventListener("keydown", e => {
    if (!S.lesson || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.key === "ArrowRight" && e.altKey) go(S.i + 1);
    if (e.key === "ArrowLeft" && e.altKey) go(S.i - 1);
  });
  const [h, hx] = decodeURIComponent(location.hash.slice(1)).split("/");  // #aula1 o #aula1/ruta (desde la portada de la PWA)
  if (h) openLesson(h, null, hx === "ruta"); else home();
})();

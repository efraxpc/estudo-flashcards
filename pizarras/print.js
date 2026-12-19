// Hoja imprimible de Aula Pizarra. ?aula=<id>&p=<k|mapa|quiz|intro|puente> = una pizarra;
// ?aula=<id>&modo=general = visión general detallada (mapa + resumen de cada pizarra + glosario + quiz).
// &auto=1 abre el diálogo de impresión. Todo sale del JSON de la lección (sin modelo).
(() => {
  const q = new URLSearchParams(location.search), aula = q.get("aula") || "", modo = q.get("modo") || "pizarra", pk = q.get("p") || "0";
  const esc = Board.esc, $ = s => document.querySelector(s);
  const diag = (d, cls = "") => d && d.nodes && d.nodes.length ? `<div class="diag ${cls}">${Board.svg(d)}</div>` : "";
  const firstSentence = t => { const m = String(t || "").match(/^(.{20,240}?[.!?])(\s|$)/); return m ? m[1] : String(t || "").slice(0, 240); };
  const nodeN = d => Object.fromEntries(((d || {}).nodes || []).map(n => [n.id, n.n]));

  function code(c, d) {
    const hl = Object.fromEntries((c.hl || []).map(h => [h.line, h.node])), nn = nodeN(d);
    const lines = c.src.split("\n").map((l, k) => { const nd = hl[k + 1]; return nd ? `<span class="hl">${esc(l)} <span class="tag">→ ${nn[nd] || ""}</span></span>` : esc(l) + "\n"; }).join("");
    return `<pre class="code">${lines}</pre>${c.nota ? `<div class="cnote">${esc(c.nota)}</div>` : ""}`;
  }
  function question(x, k) {
    if (x.type === "mc") return `<div class="q"><b>${k + 1}. ${esc(x.q)}</b><ol type="a">${x.options.map((o, j) => `<li class="${j === x.answer ? "ok" : ""}">${esc(o)}${j === x.answer ? " ✔" : ""}</li>`).join("")}</ol>${x.why ? `<div class="why">${esc(x.why)}</div>` : ""}</div>`;
    return `<div class="q"><b>${k + 1}. ${esc(x.q)}</b><div>Orden correcto: <b>${x.items.map(esc).join(" → ")}</b></div>${x.why ? `<div class="why">${esc(x.why)}</div>` : ""}</div>`;
  }
  const qAnswer = x => x.type === "mc" ? x.options[x.answer] : x.items.join(" → ");
  function steps(p) {
    const nn = nodeN(p.diagrama);
    return `<ol class="steps">${(p.chunks || []).map(c => `<li><span class="n">${c.nodes && c.nodes.length ? c.nodes.map(id => nn[id] || "").join("·") : "»"}</span><span>${esc(c.t)}</span></li>`).join("")}</ol>`;
  }
  function defensa(d) {
    return `<div class="box def"><b>🎤 Pergunta provável:</b> ${esc(d.pregunta)}<p><b>Resposta modelo:</b> ${esc(d.respuesta)}</p><p><b>🔥 Se apertarem:</b> ${esc(d.aprieta)}</p><p><b>🚫 O que NÃO dizer:</b> ${esc(d.no_decir)}</p></div>`;
  }

  function pizarra(L) {
    let p, label;
    const n = L.pizarras.length;
    if (/^\d+$/.test(pk)) { const k = Math.min(n - 1, +pk); p = L.pizarras[k]; label = `Pizarra ${k + 1}/${n}`; }
    else if (pk === "mapa") { p = L.mapa; label = "Mapa"; }
    else if (pk === "quiz") { p = { titulo: "Mini quiz", diagrama: L.mapa.diagrama, preguntas: L.quiz }; label = "Quiz"; }
    else if (pk === "intro") { p = { titulo: "Qué vas a aprender hoy", diagrama: L.mapa.diagrama, bullets: (L.intro || {}).bullets || [] }; label = "Inicio"; }
    else if (pk === "puente" && L.puente) { p = L.puente; label = "Puente"; }
    else { p = L.pizarras[0]; label = `Pizarra 1/${n}`; }
    const ap = p.aprende;
    let h = `<div class="kicker">${esc(L.titulo)} · ${esc(label)}</div><h1>${esc(p.titulo)}</h1>`;
    h += diag(p.diagrama);
    if (p.bullets) h += `<ul>${p.bullets.map(b => `<li>${esc(b)}</li>`).join("")}</ul><h3>Pizarras</h3><ol>${L.pizarras.map(x => `<li>${esc(x.titulo)}</li>`).join("")}</ol>`;
    if (ap) h += `<div class="box"><b>En una frase:</b> ${esc(ap.frase)}</div><div class="box an"><b>💡 Analogía:</b> ${esc(ap.analogia)}</div>`;
    if ((p.chunks || []).length) h += `<h3>Paso a paso (los números son los de la pizarra)</h3>${steps(p)}`;
    if (ap && ap.ejemplo) h += `<h3>${esc(L.ejemplo_titulo || "Ejemplo concreto")}</h3><table class="ej"><tr><td>Entrada</td><td>${esc(ap.ejemplo.entrada)}</td></tr><tr><td>Qué pasa</td><td>${esc(ap.ejemplo.que_pasa)}</td></tr><tr><td>Salida</td><td>${esc(ap.ejemplo.salida)}</td></tr></table>`;
    if (p.conexion) h += `<h3>¿Cómo se conecta?</h3><p>${esc(p.conexion)}</p>`;
    if (p.codigo) h += `<h3>Código</h3>${code(p.codigo, p.diagrama)}`;
    if (p.practica) h += `<p><b>En la práctica (extra):</b> ${esc(p.practica.replace(/^Extra[^:]*:\s*/, ""))}</p>`;
    if (ap && (ap.glosario || []).length) h += `<h3>Palabras clave</h3><dl class="glos">${ap.glosario.map(g => `<dt>${esc(g.term)}</dt><dd>${esc(g.es)}</dd>`).join("")}</dl>`;
    if (ap && ap.error) h += `<div class="box err"><b>⚠ Error típico:</b> ${esc(ap.error)}</div>`;
    if (p.defensa) h += `<h3>Defensa en la entrevista (pt-BR)</h3>${defensa(p.defensa)}`;
    if (p.entrega) h += `<h3>Tu entrega</h3><table class="ent"><tr><th>Requisito</th><th>Dónde se ve</th><th>Pizarras</th></tr>${p.entrega.map(r => `<tr><td>${esc(r.req)}</td><td>${esc(r.aula)}</td><td>${(r.pizarras || []).map(id => esc((p.titulos || {})[id] || id)).join("<br>")}</td></tr>`).join("")}</table>${p.nota ? `<p class="src">${esc(p.nota)}</p>` : ""}`;
    if ((p.preguntas || []).length) h += `<h3>Preguntas (con respuesta)</h3>${p.preguntas.map(question).join("")}`;
    const src = (p.fuentes || []).join(" · ") || (ap && ap.cita) || "";
    h += `<div class="src">${src ? "Fuentes: " + esc(src) + "<br>" : ""}${esc(L.fuente_archivo || "")}</div>`;
    return [h, `${L.titulo.split(" — ")[0]} - ${label} - ${p.titulo}`];
  }

  function general(L) {
    let h = `<div class="general"><div class="kicker">Visión general detallada</div><h1>${esc(L.titulo)}</h1><div class="meta">${esc(L.fecha || "")} · ${L.pizarras.length} pizarras · hoja de estudio generada del contenido de la aula</div>`;
    if (L.intro) h += `<h3>Qué vas a aprender</h3><ul>${L.intro.bullets.map(b => `<li>${esc(b)}</li>`).join("")}</ul>`;
    h += `<h3>${esc(L.mapa.titulo || "Mapa")}</h3>${diag(L.mapa.diagrama, "big")}`;
    if ((L.mapa.chunks || []).length) h += steps(L.mapa);
    h += `<h3>Pizarra por pizarra</h3><div class="cols2 comp">`;
    L.pizarras.forEach((p, k) => {
      const ap = p.aprende || {};
      const pts = [ap.frase, ...(p.chunks || []).map(c => firstSentence(c.t))].filter(Boolean).slice(0, 4).map(t => t.length > 170 ? t.slice(0, 165).replace(/\s\S*$/, "") + "…" : t);
      const hl = ((p.codigo || {}).hl || [])[0], lines = p.codigo ? p.codigo.src.split("\n") : [];
      const kline = hl ? lines[hl.line - 1] : lines.find(l => l.trim() && !l.trim().startsWith("#"));
      const def = p.defensa ? firstSentence(p.defensa.respuesta) : null;
      h += `<div class="sec"><h2>${k + 1}. ${esc(p.titulo)}</h2><ul>${pts.map(t => `<li>${esc(t)}</li>`).join("")}</ul>`;
      if (kline) h += `<div class="kline">${esc(kline.trim())}</div>`;
      if (def) h += `<div class="dphrase">🎤 «${esc(def)}»</div>`;
      else if (ap.error) h += `<div class="dphrase">⚠ ${esc(firstSentence(ap.error))}</div>`;
      h += `</div>`;
    });
    h += `</div>`;
    const seen = new Set(), glos = [];
    L.pizarras.forEach(p => ((p.aprende || {}).glosario || []).forEach(g => { const key = g.term.toLowerCase(); if (!seen.has(key)) { seen.add(key); glos.push(g); } }));
    glos.sort((a, b) => a.term.localeCompare(b.term, "es"));
    if (glos.length) h += `<h3>Glosario</h3><dl class="glos cols3">${glos.map(g => `<div><dt>${esc(g.term)}</dt><dd>${esc(g.es)}</dd></div>`).join("")}</dl>`;
    h += `<h3>Quiz final (con respuestas)</h3><div class="cols2 small">${(L.quiz || []).map((x, k) => `<div class="q"><b>${k + 1}.</b> ${esc(x.q)}<br>→ <b>${esc(qAnswer(x))}</b>${x.why ? ` <span class="why">(${esc(x.why)})</span>` : ""}</div>`).join("")}</div>`;
    h += `<h3>Preguntas de cada pizarra</h3><div class="cols2 small">${L.pizarras.map((p, k) => (p.preguntas || []).map(x => `<div class="q"><b>P${k + 1}.</b> ${esc(x.q)}<br>→ <b>${esc(qAnswer(x))}</b></div>`).join("")).join("")}</div>`;
    h += `</div>`;
    return [h, `${L.titulo.split(" — ")[0]} - Vision general detallada`];
  }

  (async () => {
    let r = null, STATIC = !!window.STATIC_MODE;  // sin servidor: lessons/<id>.json (tools/export_static.py)
    if (!STATIC) { try { r = await fetch("/api/lesson/" + encodeURIComponent(aula)); if (!r.ok || !(r.headers.get("content-type") || "").includes("json")) r = null; } catch { r = null; } }
    if (!r) { STATIC = true; try { r = await fetch("lessons/" + encodeURIComponent(aula) + ".json"); } catch { r = null; } }
    if (!r || !r.ok) { $("#doc").innerHTML = "<p>Aula no encontrada.</p>"; return; }
    const L = await r.json();
    const [h, title] = modo === "general" ? general(L) : pizarra(L);
    $("#doc").innerHTML = h; document.title = title;
    try { await document.fonts.ready; } catch {}
    Board.fitLabels(document);
    const pq = new URLSearchParams({ aula, modo }); if (modo !== "general") pq.set("p", pk);
    if (STATIC) $("#bPdf").remove(); else $("#bPdf").href = "/api/pdf?" + pq; $("#bPrint").onclick = () => print();
    document.body.dataset.ready = "1";
    if (q.get("auto") === "1") setTimeout(() => print(), 300);
  })();
})();

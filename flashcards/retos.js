// "Hazlo en código": retos cortos del laboratorio de agentes. Los textos vienen en retos-datos.js; la lista de tareas vive en este aparato.
(() => {
  const K = 'retos_v1', esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const lee = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  const pon = (id, v) => { const e = lee(); if (v) e[id] = v; else delete e[id]; try { localStorage.setItem(K, JSON.stringify(e)); } catch {} dispatchEvent(new Event('avance')); };
  const NOM = {t: '📌 En tus tareas', h: '✅ Hecho'};
  const css = document.createElement('style');
  css.textContent = `.rt{background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:16px;margin:0 0 12px;white-space:normal;overflow-wrap:anywhere}.rt h3{font-size:20px;margin:0 0 8px}.rt p{margin:10px 0 0}
.rt .cmd{display:flex;gap:8px;align-items:center;margin-top:8px}.rt code{flex:1;min-width:0;font-family:ui-monospace,Consolas,monospace;font-size:14px;background:var(--bg);border:1px solid var(--bd);border-radius:10px;padding:10px;overflow-wrap:anywhere}
.rt .cmd button,.rt .es button{padding:10px 12px;border-radius:10px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font-size:15px}.rt details{margin-top:10px}.rt summary{cursor:pointer;font-weight:700;padding:4px 0}
.rt .es{display:flex;gap:8px;margin-top:14px}.rt .es button{flex:1;font-weight:700}.rt .es [aria-pressed=true]{border-color:var(--go);background:var(--sel)}`;
  document.head.append(css);
  const orden = c => `<div class="cmd"><code>${esc(c)}</code><button data-c="${esc(c)}">Copiar</button></div>`;
  const cuerpo = r => `<h3>${esc(r.titulo)}</h3><div>${esc(r.historia)}</div>
<p><b>🎯 Aprendes:</b> ${esc(r.aprendes)}.</p><p><b>✍️ Escribes tú:</b> ${esc(r.escribes)}. Lo demás ya está hecho.</p>
<p><b>💻 En tu computadora,</b> dentro de la carpeta laboratorio-agentes:</p>${orden('uv run lab.py ' + r.id)}
<p>Abre el archivo en el lugar exacto. Escribe tu parte, guarda y repite el comando: te dice si pasó o qué falla.</p>
${r.frase ? `<p><b>🤖 Cuando pase,</b> habla con tu agente:</p>${orden(`uv run lab.py ${r.id} --claude "${r.frase}"`)}` : ''}
${r.pistas.map((p, i) => `<details><summary>💡 Pista ${i + 1}</summary>${esc(p)}</details>`).join('')}
<p><b>⭐ Para tu portafolio:</b> ${esc(r.extra)}</p>
<div class="es"><button data-e="t">📌 Dejar como tarea</button><button data-e="h">✅ Ya lo hice</button></div>`;
  const vida = (caja, r, cambio) => {
    const marca = () => caja.querySelectorAll('[data-e]').forEach(b => b.setAttribute('aria-pressed', String(lee()[r.id] === b.dataset.e)));
    caja.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { pon(r.id, lee()[r.id] === b.dataset.e ? '' : b.dataset.e); marca(); cambio(); });
    caja.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.c); b.textContent = '¡Copiado!'; } catch { b.textContent = 'Cópialo a mano'; } setTimeout(() => b.textContent = 'Copiar', 1500); });
    marca();
  };
  // Un botón que abre y cierra el reto r dentro de el
  const boton = (el, r, titulo, sub) => {
    const pie = () => sub + (lee()[r.id] ? ' · ' + NOM[lee()[r.id]] : '');
    el.innerHTML = `<button class="big rtb" aria-expanded="false"><b>${esc(titulo)}</b><span></span></button><div class="rt" hidden></div>`;
    const [b, d] = el.children, s = b.querySelector('span'); s.textContent = pie();
    b.onclick = () => {
      if (!d.innerHTML) { d.innerHTML = cuerpo(r); vida(d, r, () => s.textContent = pie()); }
      d.hidden = !d.hidden; b.setAttribute('aria-expanded', String(!d.hidden)); if (!d.hidden) b.scrollIntoView({behavior: 'smooth', block: 'start'});
    };
  };
  const D = () => window.RETOS || {};
  window.Retos = {
    boton: (el, id) => D()[id] && boton(el, D()[id], '🛠️ Hazlo en código', `Reto ${id}: ${D()[id].titulo}`),
    resumen: () => { const v = Object.values(lee()), t = v.filter(x => x === 't').length, h = v.filter(x => x === 'h').length; return `${Object.keys(D()).length} retos cortos con agentes · ${t} en tus tareas · ${h} hechos`; },
    lista: V => {
      const e = lee(), peso = id => e[id] === 't' ? 0 : e[id] === 'h' ? 2 : 1, ids = Object.keys(D()).sort((a, b) => peso(a) - peso(b) || a.localeCompare(b)); scrollTo(0, 0);
      V.innerHTML = '<div class="box">Cada reto es un agente pequeño, o una pieza, en un aeropuerto inventado. Tú escribes la parte clave y las pruebas te dicen si funciona.</div>' + ids.map(id => `<div id="rt${id}"></div>`).join('');
      ids.forEach(id => boton(V.querySelector('#rt' + id), D()[id], `${id} · ${D()[id].titulo}`, D()[id].talla));
    }
  };
})();

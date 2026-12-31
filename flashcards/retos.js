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
.rt .k{font-style:normal;font-weight:700;overflow-wrap:anywhere}.rt p .k,.rt details .k,.rt .kl .k{font-family:ui-monospace,Consolas,Menlo,monospace;font-size:.94em}
.rt .k-t{color:var(--t1)}.rt .k-c{color:var(--t2)}.rt .k-m{color:var(--t3)}.rt .k-p{color:var(--t4)}.rt .k-a{color:var(--t5)}.rt .k-r{color:var(--t6)}.rt .k-x{color:var(--ok);font-weight:400}.rtok{position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:99;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;padding:14px 18px;border-radius:14px;border:1px solid var(--ok);background:var(--okb);color:var(--tx);font-weight:700}
.rt .nt{border:1px solid var(--bd);border-radius:12px;padding:8px 14px;margin-top:16px}.rt .nt ul{margin:10px 0 0;padding-left:20px}.rt .nt li{margin:6px 0}.rt .nt details{border-top:1px solid var(--bd);padding-top:8px}.rt .nt details details{border:0;padding:0}
.rt .kl{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:14px;font-size:14px}
.rt .es{display:flex;gap:8px;margin-top:14px}.rt .es button{flex:1;font-weight:700}.rt .es [aria-pressed=true]{border-color:var(--go);background:var(--sel)}`;
  document.head.append(css);
  // Cada trozo de código toma el color de lo que es. El orden importa: gana el primero que encaja
  const TIPOS = {r: 'Carpeta', a: 'Archivo', p: 'Parámetro', m: 'Función', c: 'Clase', t: 'Programa o servicio', x: 'Valor'};
  const RE = new RegExp([
    '(?<x>"[^"]*"|\\b(?:True|False|None)\\b)', '(?<p>(?<![\\w-])--[a-z][\\w-]*|\\b[a-z_]+(?==[^=\\s])|\\b(?:user|temp):|(?<=lab\\.py )\\d\\d)',
    '(?<a>\\b[\\w-]+\\.(?:py|md|json)\\b|\\bREADME\\b)', '(?<r>~(?:/[\\w-]+)+/?|\\b[\\w-]+(?:/[\\w-]+)*/(?=[\\s\\w]|$)|\\blaboratorio-agentes\\b)',
    '(?<c>\\b(?:[A-Z][a-z]+){2,}\\b(?<!GitHub|BigQuery)|\\bEvent\\b)', '(?<m>\\b[a-z]+(?:_[a-z]+)+(?:\\.[a-z_]+)*|\\b[a-z_]+(?:\\.[a-z_]+)*(?=\\())', '(?<t>\\b(?:ADK|Python|GitHub Action|BigQuery|Cloud Run|Cloud Storage|Cloud Trace|Secret Manager|Agent Platform Sessions|Memory Bank|PostgreSQL|Terraform|Ubuntu|VS Code|WSL)\\b|^uv run|^cd(?= ))'
  ].join('|'), 'g');
  const k = (t, s) => `<i class="k k-${t}">${esc(s)}</i>`;
  const pinta = s => { let h = '', i = 0; for (const m of String(s ?? '').matchAll(RE)) { h += esc(s.slice(i, m.index)) + k(Object.keys(m.groups).find(g => m.groups[g] !== undefined), m[0]); i = m.index + m[0].length; } return h + esc(String(s ?? '').slice(i)); };
  const escribes = s => s.split(/((?:función|funciones|nodo|callback|método) [a-z_]+(?: y [a-z_]+)?)/).map((x, i) => i % 2 ? x.split(' ').map((w, j) => j && w !== 'y' ? k('m', w) : w).join(' ') : pinta(x)).join('');
  const guia = h => `<div class="kl">${Object.keys(TIPOS).filter(t => h.includes(`k-${t}"`)).map(t => k(t, TIPOS[t])).join('')}</div>`;
  const orden = c => `<div class="cmd"><code>${pinta(c)}</code><button data-c="${esc(c)}">Copiar</button></div>`;
  const cuerpo = r => { const h = texto(r); return h.replace('<div class="es">', guia(h) + '<div class="es">'); };
  // Un trozo de nota: texto, lista, {c: código} o {p: pregunta, r: respuesta escondida}. **negrita** dentro del texto
  const linea = s => String(s).split('**').map((x, i) => i % 2 ? `<b>${pinta(x)}</b>` : pinta(x)).join('');
  const trozo = x => Array.isArray(x) ? `<ul>${x.map(y => `<li>${linea(y)}</li>`).join('')}</ul>` : x.c ? orden(x.c) : x.p ? `<p>${linea(x.p)}</p><details><summary>Ver respuesta</summary>${linea(x.r)}</details>` : `<p>${linea(x)}</p>`;
  const notas = r => { const N = (window.RETOS_NOTAS || {})[r.id]; return N ? `<details class="nt"><summary>📝 Mis notas para estudiar</summary><p>Tienen la solución: ábrelas después de intentarlo.</p>${N.map(([t, L]) => `<details><summary>${esc(t)}</summary>${L.map(trozo).join('')}</details>`).join('')}</details>` : ''; };
  const texto = r => `<h3>${esc(r.titulo)}</h3><div>${esc(r.historia)}</div>
<p><b>🎯 Aprendes:</b> ${pinta(r.aprendes)}.</p><p><b>✍️ Escribes tú:</b> ${escribes(r.escribes)}. Lo demás ya está hecho.</p>
<p><b>💻 En tu computadora,</b> abre ${pinta('Ubuntu')} y entra a la carpeta:</p>${orden('cd ~/projetos/laboratorio-agentes')}
<p>Luego abre el reto:</p>${orden('uv run lab.py ' + r.id)}
<p><b>📁 Tu archivo:</b> ${pinta(`retos/r${r.id}_${r.slug}/`)}${pinta('reto.py')}</p>
<p>Se abre en ${pinta('VS Code')}, en el lugar exacto. Escribe tu parte, guarda y repite el comando: te dice si pasó o qué falla. Cuando pasa, se marca aquí como ✅ Hecho.</p>
${r.frase ? `<p><b>🤖 Cuando pase,</b> habla con tu agente:</p>${orden(`uv run lab.py ${r.id} --claude "${r.frase}"`)}` : ''}
${r.pistas.map((p, i) => `<details><summary>💡 Pista ${i + 1}</summary>${pinta(p)}</details>`).join('')}
<p><b>⭐ Para tu portafolio:</b> ${pinta(r.extra)}</p>${notas(r)}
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
  // lab.py abre la app con ?hecho=01,07 cuando sus pruebas pasan
  const q = new URLSearchParams(location.search).get('hecho');
  if (q) {
    const ids = q.split(',').filter(id => Object.hasOwn(D(), id)); ids.forEach(id => pon(id, 'h')); history.replaceState(history.state, '', location.pathname + location.hash);
    if (ids.length) { const a = document.createElement('div'); a.className = 'rtok'; a.setAttribute('role', 'status'); a.textContent = ids.length === 1 ? `✅ Reto ${ids[0]} hecho: ${D()[ids[0]].titulo}` : `✅ ${ids.length} retos marcados como hechos`; document.body.append(a); setTimeout(() => a.remove(), 6000); }
  }
  window.Retos = {
    boton: (el, id) => D()[id] && boton(el, D()[id], '🛠️ Hazlo en código', `Reto ${id}: ${D()[id].titulo}`),
    resumen: () => { const v = Object.entries(lee()).filter(([k]) => /^\d+$/.test(k)).map(x => x[1]), t = v.filter(x => x === 't').length, h = v.filter(x => x === 'h').length; return `${Object.keys(D()).length} retos cortos con agentes · ${t} en tus tareas · ${h} hechos`; },
    lista: V => {
      const e = lee(), peso = id => e[id] === 't' ? 0 : e[id] === 'h' ? 2 : 1, ids = Object.keys(D()).sort((a, b) => peso(a) - peso(b) || a.localeCompare(b)); scrollTo(0, 0);
      V.innerHTML = '<div class="box">Cada reto es un agente pequeño, o una pieza, en un aeropuerto inventado. Tú escribes la parte clave y las pruebas te dicen si funciona.</div>' + ids.map(id => `<div id="rt${id}"></div>`).join('');
      ids.forEach(id => boton(V.querySelector('#rt' + id), D()[id], `${id} · ${D()[id].titulo}`, D()[id].talla));
    }
  };
})();

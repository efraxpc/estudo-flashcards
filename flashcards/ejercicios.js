// Ejercicio de cada card: se abre cuando la card pasa a verde. Los textos vienen cifrados dentro del mazo (c.ejer).
// {t, caso, gcp: [[servicio, qué hace]], pasos: [{q, cod?, ops (la primera es la correcta), no, si}], di: [pregunta, respuesta], ver: {txt, cmd?, nota?}}
window.Ejercicios = o => {
  const K = 'retos_v1', { esc, V, MG } = o, id = c => `e:${o.mazo}:${c.n}`;                 // comparte registro con los retos, así se sincroniza
  const lee = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  const pon = (k, v) => { const e = lee(); if (v) e[k] = v; else delete e[k]; try { localStorage.setItem(K, JSON.stringify(e)); } catch {} dispatchEvent(new Event('avance')); };
  const hecho = c => lee()[id(c)] === 'h', verde = c => o.cat(c) === 2;
  const abierto = c => !!c.ejer && (verde(c) || hecho(c) || (o.cat(c) === 1 && (o.reg(c.n) || {}).box >= 2));   // si baja a amarillo por el tiempo, sigue abierto
  const mezcla = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const s = document.createElement('style');
  s.textContent = `.ej pre{font-family:ui-monospace,Consolas,monospace;font-size:14px;line-height:1.5;background:var(--bg);border:1px solid var(--bd);border-radius:10px;padding:12px;margin:10px 0;white-space:pre-wrap;overflow-wrap:anywhere}.ej pre b{color:var(--t4)}.ej .op{margin:8px 0 0}.ej .op:disabled{opacity:1;color:var(--tx)}
.ej .fl{list-style:none;margin:10px 0 0;padding:0}.ej .fl li{border-left:4px solid var(--t1);padding:2px 0 2px 12px}.ej .fl li+li{margin-top:12px}.ej .fl b{display:block;color:var(--t1)}.ej .av{margin:10px 0 0;font-weight:600}.ej .av.b{color:var(--ok)}.ej .av.m{color:var(--ko)}.ejn{border-color:var(--ok)!important;background:var(--okb)!important}.ejn span{color:var(--tx)!important}`;
  document.head.append(s);
  const cod = (t, r) => esc(t).replace('____', r ? `<b>${esc(r)}</b>` : '<b>____</b>');
  function pinta(c) {
    const e = c.ejer; scrollTo(0, 0); o.pausa(); document.getElementById('prog').textContent = '';
    V.innerHTML = `<div class="ej"><div class="rt"><span class="lab">🏋️ EJERCICIO · CARD ${c.n}</span><h3>${esc(e.t)}</h3><div>${esc(e.caso)}</div></div>
    <div class="rt"><span class="lab">☁️ LAS PIEZAS EN GOOGLE CLOUD</span><ul class="fl">${e.gcp.map(([a, b]) => `<li><b>${esc(a)}</b>${esc(b)}</li>`).join('')}</ul></div><div id="ejp"></div></div><button class="big" id="s"><span>Salir</span></button>`;
    V.querySelector('#s').onclick = () => MG.sube(); const caja = V.querySelector('#ejp');
    const paso = i => {
      if (i >= e.pasos.length) return final();
      const p = e.pasos[i], d = document.createElement('div'); d.className = 'rt ejq';
      d.innerHTML = `<span class="lab">PASO ${i + 1} DE ${e.pasos.length}</span><div>${esc(p.q)}</div>${p.cod ? `<pre>${cod(p.cod)}</pre>` : ''}${mezcla(p.ops).map(x => `<button class="op"><span>${esc(x)}</span></button>`).join('')}<p class="av" role="status"></p>`;
      caja.append(d); if (i) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); const av = d.querySelector('.av');
      d.querySelectorAll('.op').forEach(b => b.onclick = () => {
        if (b.textContent !== p.ops[0]) { b.classList.add('ko'); b.disabled = true; av.className = 'av m'; av.textContent = '💡 ' + p.no; return; }
        b.classList.add('ok'); d.querySelectorAll('.op').forEach(x => x.disabled = true); if (p.cod) d.querySelector('pre').innerHTML = cod(p.cod, p.ops[0]); av.className = 'av b'; av.textContent = '✅ ' + p.si;
        const g = document.createElement('button'); g.className = 'go'; g.style.marginTop = '12px'; g.textContent = i + 1 < e.pasos.length ? 'Siguiente paso' : 'Último: dilo con tus palabras'; g.onclick = () => { g.remove(); paso(i + 1); }; d.append(g);
      });
    };
    const final = () => {
      const d = document.createElement('div');
      d.innerHTML = `<div class="rt" id="ejd"><span class="lab">🗣️ DILO EN VOZ ALTA</span><div>${esc(e.di[0])}</div><details><summary>Comparar con una buena respuesta</summary>${esc(e.di[1])}</details></div>
      <div class="rt" id="ejv"><span class="lab">👀 MÍRALO EN GOOGLE CLOUD</span><div>${esc(e.ver.txt)}</div>${e.ver.cmd ? `<p>En Ubuntu:</p><div class="cmd"><code>${esc(e.ver.cmd)}</code><button>Copiar</button></div>` : ''}${e.ver.nota ? `<p>${esc(e.ver.nota)}</p>` : ''}</div><button class="go" id="ejh"></button>`;
      caja.append(d); d.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const k = d.querySelector('.cmd button'); if (k) k.onclick = async () => { try { await navigator.clipboard.writeText(e.ver.cmd); k.textContent = '¡Copiado!'; } catch { k.textContent = 'Cópialo a mano'; } setTimeout(() => k.textContent = 'Copiar', 1500); };
      const h = d.querySelector('#ejh'), t = () => h.textContent = hecho(c) ? '✅ Hecho · volver' : '✅ Ya lo practiqué'; t(); h.onclick = () => { if (!hecho(c)) pon(id(c), 'h'); MG.sube(); };
    };
    paso(0);
  }
  const entra = c => MG.entra('Ejercicio ' + c.n, () => pinta(c));
  const con = () => o.listas().filter(c => c.ejer), listos = () => con().filter(c => abierto(c) && !hecho(c));
  return {
    // dentro de la card, después de responder. nueva: acaba de responderla ahora
    boton(el, c, nueva) {
      if (!el || !abierto(c)) return; const h = hecho(c);
      el.innerHTML = `<button class="big${h ? '' : ' ejn'}" id="ejb"><b>${h ? '🏋️ Repetir el ejercicio' : nueva && verde(c) ? '🟢 ¡Está en verde! Ahora practícala' : '🏋️ Practica esta card'}</b><span>${esc(c.ejer.t)} · 3 pasos en Google Cloud${h ? ' · ✅ Hecho' : ''}</span></button>`;
      el.firstChild.onclick = () => entra(c);
    },
    resumen: () => { const l = listos().length, h = con().filter(hecho).length; return `${l ? l + (l === 1 ? ' listo para practicar' : ' listos para practicar') : 'Ninguno pendiente'} · ${h} ${h === 1 ? 'hecho' : 'hechos'}`; },
    lista() {
      const L = con(), a = listos(), h = L.filter(hecho), z = L.filter(c => !abierto(c)), sin = o.listas().filter(c => verde(c) && !c.ejer); scrollTo(0, 0); document.getElementById('prog').textContent = '';
      const b = (c, t) => `<button class="big ejl${hecho(c) ? '' : ' ejn'}" data-n="${c.n}"><b>${esc(c.ejer.t)}</b><span>${t}Card ${c.n} · ${esc(c.tema)}</span></button>`;
      V.innerHTML = `<div class="box">Cuando una card pasa a verde, se abre su ejercicio: un caso nuevo, con sus piezas en Google Cloud.</div>${a.map(c => b(c, '')).join('') || '<div class="box">No tienes ejercicios pendientes. Pasa otra card a verde para abrir uno.</div>'}${h.map(c => b(c, '✅ Hecho · ')).join('')}
      ${z.length ? `<div class="box" id="ejz"><span class="lab">🔒 SE ABREN AL PASAR A VERDE</span>${z.map(c => `<div>Card ${c.n} · ${esc(c.tema)}</div>`).join('')}</div>` : ''}${sin.length ? `<div class="box" id="ejs"><span class="lab">🟢 EN VERDE, TODAVÍA SIN EJERCICIO</span>${sin.map(c => 'Card ' + c.n).join(', ')}. Pídeselos a tu asistente.</div>` : ''}<button class="big" id="s"><span>Salir</span></button>`;
      V.querySelector('#s').onclick = () => MG.sube(); V.querySelectorAll('.ejl').forEach(x => x.onclick = () => entra(L.find(c => String(c.n) === x.dataset.n)));
    }
  };
};

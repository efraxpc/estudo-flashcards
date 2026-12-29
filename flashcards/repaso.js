// Repaso inteligente, igual para todos los mazos: decide qué card toca según aciertos, fallos, veces abierta y días pasados.
// Registro por card: ok, ko, ult (última respuesta), f (día de la última respuesta), box (días distintos con acierto), due (próximo repaso),
// c (seguridad de la última: s seguro, d dudó, a adivinó), t (momento exacto, para unir aparatos),
// v (veces abierta), e (estabilidad: días que aguanta antes de bajar a 90 % de recuerdo), h (últimas 20 respuestas).
window.Repaso = (st, guardarSt, iso) => {
  const DIAS = [1, 3, 7, 21], TOPE = 60, dif = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const mas = (f, n) => new Date(Date.parse(f) + n * 864e5).toISOString().slice(0, 10);
  const R = c => st()[c.n], hechas = r => r ? r.ok + r.ko : 0, nueva = c => !hechas(R(c));
  const est = r => r.e || (r.box ? DIAS[r.box - 1] : .5);                         // registros anteriores: se deduce del plazo que tenían
  const ultimo = r => r.f && r.ult ? r.f : r.fk || (r.due ? mas(r.due, r.ult && r.box ? -DIAS[r.box - 1] : 0) : iso());
  const dias = c => Math.max(0, dif(ultimo(R(c)), iso()));
  const recuerdo = c => nueva(c) ? 0 : 1 / (1 + dias(c) / (9 * est(R(c))));       // curva del olvido: 90 % cuando pasaron `e` días
  const error = r => (r.ko + .5) / (hechas(r) + 1.5), saltos = c => { const r = R(c); return r ? Math.max(0, (r.v || 0) - hechas(r)) : 0; };
  const toca = c => !nueva(c) && R(c).due <= iso();
  const segura = c => !nueva(c) && !R(c).ult && R(c).c === 's';                     // la falló estando seguro: la más peligrosa
  const puntos = c => (segura(c) ? .4 : 0) + (1 - recuerdo(c)) + .5 * error(R(c)) + (R(c).ult ? 0 : .3) + Math.min(.2, .05 * saltos(c));
  const cat = c => { if (nueva(c)) return 3; const r = R(c); return !r.ult || r.ko > r.ok ? 0 : r.box >= 2 && r.ok > r.ko && recuerdo(c) >= .8 ? 2 : 1; };
  const mezcla = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  function vio(c) { const r = R(c) || { box: 0, ok: 0, ko: 0 }; r.v = (r.v ?? hechas(r)) + 1; st()[c.n] = r; guardarSt(); }
  function responde(c, ok, conf) {
    const r = R(c) || { box: 0, ok: 0, ko: 0 }, hoy = iso(), antes = hechas(r), t = antes ? dias(c) : 0, p = recuerdo(c); let e = antes ? est(r) : .5;
    if (ok) {
      r.ok++; if (!r.box || r.f !== hoy) r.box = Math.min(r.box + 1, 4);
      if (conf === 'a') { e = 1; r.box = Math.min(r.box, 1); r.due = mas(hoy, 1); }   // adivinar no demuestra que la sabe: vuelve mañana
      else if (!antes || !r.ult) { e = Math.max(1, e); r.due = mas(hoy, Math.round(e)); }
      else if (t > 0) { e = Math.min(TOPE, e * (1 + (conf === 'd' ? .7 : 1.8) * (1 - error(r)) * (1 + 2 * (1 - p)) * Math.min(1, t / e))); r.due = mas(hoy, Math.max(1, Math.round(e))); }
      r.f = hoy;                                                                   // repetirla el mismo día no alarga el plazo
    } else { r.ko++; r.box = 0; e = Math.min(2, Math.max(.5, e * .2)); r.due = hoy; r.fk = hoy; }
    r.e = +e.toFixed(2); r.ult = ok; r.v = Math.max(r.v || 0, hechas(r)); r.h = [...(r.h || []), conf ? [hoy, ok ? 1 : 0, conf] : [hoy, ok ? 1 : 0]].slice(-20); r.t = Date.now(); if (conf) r.c = conf; else delete r.c; st()[c.n] = r; guardarSt();
  }
  // Sesión: primero lo vencido con más riesgo, dejando 5 lugares a cards nuevas; si sobra lugar, más nuevas y luego lo más cerca de olvidarse
  function sesion(L, n) {
    const o = a => a.map(c => [puntos(c), Math.random(), c]).sort((x, y) => y[0] - x[0] || y[1] - x[1]).map(x => x[2]);
    const V = o(L.filter(toca)), N = mezcla(L.filter(nueva)).sort((a, b) => saltos(b) - saltos(a)), F = o(L.filter(c => !nueva(c) && !toca(c)));
    const q = V.slice(0, n - Math.min(5, N.length)); q.push(...N.slice(0, n - q.length)); q.push(...V.slice(q.filter(toca).length).slice(0, n - q.length)); q.push(...F.slice(0, n - q.length));
    return mezcla(q);
  }
  // Sesión de 10 minutos: abre con el fallo más reciente y sigue con dos por repasar y una nueva. La corta el tiempo, no la cantidad
  function corta(L) {
    const o = a => [...a].sort((x, y) => puntos(y) - puntos(x)), E = L.filter(c => !nueva(c) && !R(c).ult).sort((a, b) => (R(b).t || Date.parse(R(b).fk || 0) || 0) - (R(a).t || Date.parse(R(a).fk || 0) || 0)).slice(0, 1);
    const V = o(L.filter(c => toca(c) && !E.includes(c))), N = mezcla(L.filter(nueva)).sort((a, b) => saltos(b) - saltos(a)), q = [...E];
    while (q.length < 30 && (V.length || N.length)) q.push(...V.splice(0, 2), ...N.splice(0, 1));
    return q.length < 30 ? [...q, ...o(L.filter(c => !nueva(c) && !toca(c) && !E.includes(c))).slice(0, 30 - q.length)] : q;
  }
  // Puntos débiles: últimas 5 respuestas de cada card. Acertar adivinando no suma
  const ult5 = c => { const r = R(c); return r ? r.h ? r.h.slice(-5).map(x => x[1] && x[2] !== 'a' ? 1 : 0) : [...Array(Math.min(5, r.ok)).fill(1), ...Array(Math.min(5, r.ko)).fill(0)] : []; };
  const debiles = L => [...new Set(L.map(c => c.tema))].map(t => { const s = L.filter(c => c.tema === t), a = s.flatMap(ult5); return { t, s, n: a.length, p: a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0 }; })
    .sort((a, b) => (a.n < 5) - (b.n < 5) || a.p - b.p || b.n - a.n);
  const seguridad = L => { const a = L.flatMap(c => ((R(c) || {}).h || []).filter(x => x[2] === 's')); return { n: a.length, ok: a.filter(x => x[1]).length, mal: L.filter(segura) }; };
  function mapa(L, esc) {
    const M = debiles(L), g = seguridad(L), f = M.find(x => x.n >= 5 && x.p < .8), pc = x => Math.round(x * 100);
    return `<div class="lab" style="margin:4px 0 8px">🎯 PUNTOS DÉBILES</div>${f ? `<button class="go" data-t="${esc(f.t)}">Practicar el más flojo: ${esc(f.t)}</button>` : ''}${g.mal.length ? `<button class="big" id="sgm"><b>⚠️ Seguro, pero mal: ${g.mal.length}</b><span>Las fallaste creyendo que las sabías. Empieza por estas.</span></button>` : ''}
    ${g.n ? `<div class="box" id="sgr">Cuando dices «seguro», aciertas ${pc(g.ok / g.n)} % (${g.ok} de ${g.n}).${g.n >= 10 ? g.ok / g.n >= .85 ? '\nPuedes confiar en tu seguridad.' : '\nTe confías un poco: lee el porqué también cuando aciertas.' : ''}</div>` : ''}
    ${M.map(x => `<button class="big pd" data-t="${esc(x.t)}"><b>${x.n < 5 ? '⚪' : x.p >= .8 ? '🟢' : x.p >= .6 ? '🟡' : '🔴'} ${esc(x.t)}</b>${x.n ? `<div class="rc"><i style="width:${Math.max(3, pc(x.p))}%;background:${x.n < 5 ? '#94a3b8' : x.p >= .8 ? '#16a34a' : x.p >= .6 ? '#eab308' : '#dc2626'}"></i></div>` : ''}<span>${x.n < 5 ? `Pocas respuestas para saberlo: ${x.n}` : `${pc(x.p)} % de aciertos en tus últimas ${x.n} respuestas`} · toca para practicar</span></button>`).join('')}
    <div class="lab" style="margin:20px 0 8px">📊 CARD POR CARD</div>`;
  }
  const practica = s => { const a = s.filter(c => !nueva(c)).sort((x, y) => puntos(y) - puntos(x)); return [...a.slice(0, 7), ...mezcla(s.filter(nueva)), ...a.slice(7)].slice(0, 10); };
  const hace = d => d === 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`, veces = n => n === 1 ? '1 vez' : n + ' veces';
  const cuando = c => { const d = dif(iso(), R(c).due); return d <= 0 ? 'toca hoy' : d === 1 ? 'vuelve mañana' : `vuelve en ${d} días`; };
  const linea = c => nueva(c) ? (saltos(c) ? `abierta ${veces(saltos(c))}, sin responder` : 'todavía no la respondes')
    : `${R(c).ok} bien, ${R(c).ko} mal · abierta ${veces(Math.max(R(c).v || 0, hechas(R(c))))} · respondida ${hace(dias(c))} · ${cuando(c)}`;
  const resumen = L => { const H = L.filter(c => !nueva(c)), d = c => dif(iso(), R(c).due); return { hoy: H.filter(toca).length, man: H.filter(c => d(c) === 1).length, sem: H.filter(c => d(c) > 1 && d(c) <= 7).length, nuevas: L.length - H.length,
    dura: H.filter(c => R(c).ko >= 3 && R(c).ko >= R(c).ok) }; };
  let m = 'p';                                                                    // orden elegido: se conserva al volver de una card
  function registro(V, L, CAT, esc, abrir, volver, practicar) {
    const H = L.filter(c => !nueva(c) || saltos(c)), r = resumen(L), ord = { p: ['Más urgentes', (a, b) => (nueva(a) - nueva(b)) || (nueva(a) ? saltos(b) - saltos(a) : (toca(b) - toca(a)) || puntos(b) - puntos(a))],
      k: ['Más falladas', (a, b) => (R(b).ko - R(a).ko) || puntos(b) - puntos(a)], d: ['Más días sin verla', (a, b) => (nueva(a) - nueva(b)) || (nueva(a) ? 0 : dias(b) - dias(a))] };
    const S = document.createElement('style'); S.textContent = '.rg{display:flex;gap:8px;margin:0 0 12px}.rg button{flex:1;padding:10px 6px;border-radius:12px;border:2px solid var(--bd);background:var(--card);color:var(--tx);font-size:14px}.rg .on{border-color:var(--go);font-weight:700}.rc{height:8px;border-radius:4px;background:var(--bd);margin:8px 0 6px;overflow:hidden}.rc i{display:block;height:100%}.big .rp{font-size:16px;font-weight:600;color:var(--tx);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}';
    const pintar = () => {
      V.innerHTML = (practicar ? mapa(L, esc) : '') + `<div class="box" id="rs"><b>Mi registro</b>\nHoy: ${r.hoy} · mañana: ${r.man} · resto de la semana: ${r.sem} · nuevas: ${r.nuevas}${r.dura.length ? `\n🧱 Se te resisten: ${r.dura.length}. En esas, lee el porqué antes de repetir.` : ''}</div>
      <div class="rg">${Object.entries(ord).map(([k, o]) => `<button data-o="${k}" class="${k === m ? 'on' : ''}">${o[0]}</button>`).join('')}</div>${H.length ? '' : '<div class="box">Todavía no hay nada. Responde unas cards y vuelve.</div>'}
      ${[...H].sort(ord[m][1]).map(c => { const p = Math.round(recuerdo(c) * 100), k = CAT[cat(c)]; return `<button class="big rf" data-n="${c.n}"><span>${k[0]} CARD ${c.n} · ${esc(c.tema || '')}${r.dura.includes(c) ? ' · 🧱' : ''}</span><span class="rp">${esc(c.pregunta_es)}</span>${nueva(c) ? '' : `<div class="rc"><i style="width:${R(c).ult ? p : 8}%;background:${k[2]}"></i></div>`}<span>${nueva(c) ? '' : R(c).ult ? `Recuerdo estimado ${p}% · ` : 'La fallaste la última vez · '}${linea(c)}</span></button>`; }).join('')}<button class="go" id="g">Volver</button>`;
      V.prepend(S); V.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { m = b.dataset.o; pintar(); }); V.querySelectorAll('.rf').forEach(b => b.onclick = () => abrir(L.find(c => String(c.n) === b.dataset.n))); V.querySelector('#g').onclick = volver;
      V.querySelectorAll('[data-t]').forEach(b => b.onclick = () => practicar(b.dataset.t, practica(L.filter(c => c.tema === b.dataset.t)))); const s = V.querySelector('#sgm'); if (s) s.onclick = () => practicar('Seguro, pero mal', L.filter(segura)); };
    scrollTo(0, 0); pintar();
  }
  return { cat, toca, nueva, sesion, corta, debiles, seguridad, vio, responde, linea, registro, resumen, recuerdo, puntos };
};

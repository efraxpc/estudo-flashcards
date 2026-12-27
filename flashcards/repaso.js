// Repaso inteligente, igual para todos los mazos: decide qué card toca según aciertos, fallos, veces abierta y días pasados.
// Registro por card: ok, ko, ult (última respuesta), f (día de la última respuesta), box (días distintos con acierto), due (próximo repaso),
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
  const puntos = c => (1 - recuerdo(c)) + .5 * error(R(c)) + (R(c).ult ? 0 : .3) + Math.min(.2, .05 * saltos(c));
  const cat = c => { if (nueva(c)) return 3; const r = R(c); return !r.ult || r.ko > r.ok ? 0 : r.box >= 2 && r.ok > r.ko && recuerdo(c) >= .8 ? 2 : 1; };
  const mezcla = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  function vio(c) { const r = R(c) || { box: 0, ok: 0, ko: 0 }; r.v = (r.v ?? hechas(r)) + 1; st()[c.n] = r; guardarSt(); }
  function responde(c, ok) {
    const r = R(c) || { box: 0, ok: 0, ko: 0 }, hoy = iso(), antes = hechas(r), t = antes ? dias(c) : 0, p = recuerdo(c); let e = antes ? est(r) : .5;
    if (ok) {
      r.ok++; if (!r.box || r.f !== hoy) r.box = Math.min(r.box + 1, 4);
      if (!antes || !r.ult) { e = Math.max(1, e); r.due = mas(hoy, Math.round(e)); }
      else if (t > 0) { e = Math.min(TOPE, e * (1 + 1.8 * (1 - error(r)) * (1 + 2 * (1 - p)) * Math.min(1, t / e))); r.due = mas(hoy, Math.max(1, Math.round(e))); }
      r.f = hoy;                                                                   // repetirla el mismo día no alarga el plazo
    } else { r.ko++; r.box = 0; e = Math.min(2, Math.max(.5, e * .2)); r.due = hoy; r.fk = hoy; }
    r.e = +e.toFixed(2); r.ult = ok; r.v = Math.max(r.v || 0, hechas(r)); r.h = [...(r.h || []), [hoy, ok ? 1 : 0]].slice(-20); st()[c.n] = r; guardarSt();
  }
  // Sesión: primero lo vencido con más riesgo, dejando 5 lugares a cards nuevas; si sobra lugar, más nuevas y luego lo más cerca de olvidarse
  function sesion(L, n) {
    const o = a => a.map(c => [puntos(c), Math.random(), c]).sort((x, y) => y[0] - x[0] || y[1] - x[1]).map(x => x[2]);
    const V = o(L.filter(toca)), N = mezcla(L.filter(nueva)).sort((a, b) => saltos(b) - saltos(a)), F = o(L.filter(c => !nueva(c) && !toca(c)));
    const q = V.slice(0, n - Math.min(5, N.length)); q.push(...N.slice(0, n - q.length)); q.push(...V.slice(q.filter(toca).length).slice(0, n - q.length)); q.push(...F.slice(0, n - q.length));
    return mezcla(q);
  }
  const hace = d => d === 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`, veces = n => n === 1 ? '1 vez' : n + ' veces';
  const cuando = c => { const d = dif(iso(), R(c).due); return d <= 0 ? 'toca hoy' : d === 1 ? 'vuelve mañana' : `vuelve en ${d} días`; };
  const linea = c => nueva(c) ? (saltos(c) ? `abierta ${veces(saltos(c))}, sin responder` : 'todavía no la respondes')
    : `${R(c).ok} bien, ${R(c).ko} mal · abierta ${veces(Math.max(R(c).v || 0, hechas(R(c))))} · respondida ${hace(dias(c))} · ${cuando(c)}`;
  const resumen = L => { const H = L.filter(c => !nueva(c)), d = c => dif(iso(), R(c).due); return { hoy: H.filter(toca).length, man: H.filter(c => d(c) === 1).length, sem: H.filter(c => d(c) > 1 && d(c) <= 7).length, nuevas: L.length - H.length,
    dura: H.filter(c => R(c).ko >= 3 && R(c).ko >= R(c).ok) }; };
  let m = 'p';                                                                    // orden elegido: se conserva al volver de una card
  function registro(V, L, CAT, esc, abrir, volver) {
    const H = L.filter(c => !nueva(c) || saltos(c)), r = resumen(L), ord = { p: ['Más urgentes', (a, b) => (nueva(a) - nueva(b)) || (nueva(a) ? saltos(b) - saltos(a) : (toca(b) - toca(a)) || puntos(b) - puntos(a))],
      k: ['Más falladas', (a, b) => (R(b).ko - R(a).ko) || puntos(b) - puntos(a)], d: ['Más días sin verla', (a, b) => (nueva(a) - nueva(b)) || (nueva(a) ? 0 : dias(b) - dias(a))] };
    const S = document.createElement('style'); S.textContent = '.rg{display:flex;gap:8px;margin:0 0 12px}.rg button{flex:1;padding:10px 6px;border-radius:12px;border:2px solid var(--bd);background:var(--card);color:var(--tx);font-size:14px}.rg .on{border-color:var(--go);font-weight:700}.rc{height:8px;border-radius:4px;background:var(--bd);margin:8px 0 6px;overflow:hidden}.rc i{display:block;height:100%}.big .rp{font-size:16px;font-weight:600;color:var(--tx);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}';
    const pintar = () => {
      V.innerHTML = `<div class="box" id="rs"><b>Mi registro</b>\nHoy: ${r.hoy} · mañana: ${r.man} · resto de la semana: ${r.sem} · nuevas: ${r.nuevas}${r.dura.length ? `\n🧱 Se te resisten: ${r.dura.length}. En esas, lee el porqué antes de repetir.` : ''}</div>
      <div class="rg">${Object.entries(ord).map(([k, o]) => `<button data-o="${k}" class="${k === m ? 'on' : ''}">${o[0]}</button>`).join('')}</div>${H.length ? '' : '<div class="box">Todavía no hay nada. Responde unas cards y vuelve.</div>'}
      ${[...H].sort(ord[m][1]).map(c => { const p = Math.round(recuerdo(c) * 100), k = CAT[cat(c)]; return `<button class="big rf" data-n="${c.n}"><span>${k[0]} CARD ${c.n} · ${esc(c.tema || '')}${r.dura.includes(c) ? ' · 🧱' : ''}</span><span class="rp">${esc(c.pregunta_es)}</span>${nueva(c) ? '' : `<div class="rc"><i style="width:${R(c).ult ? p : 8}%;background:${k[2]}"></i></div>`}<span>${nueva(c) ? '' : R(c).ult ? `Recuerdo estimado ${p}% · ` : 'La fallaste la última vez · '}${linea(c)}</span></button>`; }).join('')}<button class="go" id="g">Volver</button>`;
      V.prepend(S); V.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { m = b.dataset.o; pintar(); }); V.querySelectorAll('.rf').forEach(b => b.onclick = () => abrir(L.find(c => String(c.n) === b.dataset.n))); V.querySelector('#g').onclick = volver; };
    scrollTo(0, 0); pintar();
  }
  return { cat, toca, nueva, sesion, vio, responde, linea, registro, resumen, recuerdo, puntos };
};

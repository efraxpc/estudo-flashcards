// Un solo avance en todos los aparatos. Se cifra aquí con la clave del mazo y se guarda en el servidor cards-chat (/avance).
// Cada aparato recuerda la última versión común (base). Al sincronizar suma solo lo que hizo desde entonces, así nada se pierde ni se cuenta dos veces.
(() => {
  const TE = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const a64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, d64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const lee = (k, x) => { try { return JSON.parse(localStorage.getItem(k)) ?? x; } catch { return x; } }, pon = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const VACIO = () => ({ st: {}, ex: [], rt: {}, dev: {} });
  const cuando = r => r.t || Date.parse((r.ult ? r.f : r.fk || r.f) || '2000-01-01') || 0;
  // b: base común, l: este aparato, r: servidor
  function card(b, l, r) {
    if (!l || !r) return l || r;
    const mas = k => Math.max(0, (l[k] || 0) - ((b && b[k]) || 0)), n = mas('ok') + mas('ko'), m = { ...(n && cuando(l) >= cuando(r) ? l : r) };
    m.ok = r.ok + mas('ok'); m.ko = r.ko + mas('ko'); m.v = (r.v || 0) + mas('v');
    const h = [...(r.h || []), ...(n ? (l.h || []).slice(-n) : [])]; if (h.length) m.h = h.sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0).slice(-20);
    return m;
  }
  function une(b, l, r) {
    const st = {}, rt = {}, hay = new Set(r.ex.map(x => JSON.stringify(x)));
    for (const k of new Set([...Object.keys(r.st), ...Object.keys(l.st)])) st[k] = card(b.st[k], l.st[k], r.st[k]);
    for (const k of new Set([...Object.keys(r.rt), ...Object.keys(l.rt)])) { const v = l.rt[k] !== b.rt[k] ? l.rt[k] : r.rt[k]; if (v) rt[k] = v; }
    const ex = [...r.ex, ...l.ex.filter(x => !hay.has(JSON.stringify(x)))].sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0).slice(-20);
    return { st, ex, rt };
  }
  // o: mazo, clave, S (registro), EX (notas), lee() y pon(st) del registro en memoria, cambio() cuando llegó algo de otro aparato
  window.Avance = o => {
    const URL_AV = window.AVANCE_URL || 'https://chat.efrainguerrero.dev/avance', B = o.S + '_base', P = o.S + '_envio', RT = 'retos_v1';
    if (navigator.webdriver && !window.AVANCE_URL) return { ya() {}, pinta() {} };   // las pruebas automáticas nunca tocan su avance real
    let yo = lee('fc_aparato'), llave, tok, ocupado = false, otra = false, reloj = 0, estado = ['', '']; if (!yo) pon('fc_aparato', yo = crypto.randomUUID());
    const pinta = () => { const e = document.getElementById('avs'); if (e) { e.textContent = estado[1]; e.onclick = ya; } };
    const dice = (k, t) => { estado = [k, t]; pinta(); };
    const pide = async x => {
      const r = await fetch(URL_AV, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: JSON.stringify({ mazo: o.mazo, ...x }) });
      if (!r.ok && r.status !== 409) throw Error('servidor ' + r.status); return [r.status, await r.json()];
    };
    const cifra = async x => { const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, TE.encode(JSON.stringify(x)))); return a64(iv) + '.' + a64(d); };
    const abre = async s => { const [iv, d] = s.split('.').map(d64); return { ...VACIO(), ...JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, llave, d))) }; };
    async function ronda() {
      if (!llave) {
        const k = o.clave.replace(/=+$/, ''), h = t => crypto.subtle.digest('SHA-256', TE.encode(t));
        tok = hex(await h('chat:' + k)); llave = await crypto.subtle.importKey('raw', await h('avance:' + k), 'AES-GCM', false, ['encrypt', 'decrypt']);
      }
      for (let i = 0; i < 6; i++) {
        const [, s] = await pide({}), r = s.d ? await abre(s.d) : VACIO();
        // desde aquí hasta guardar no hay esperas: una respuesta suya no puede colarse en medio
        const env = lee(P), b = env && r.dev[yo] === env.id ? env.m : { ...VACIO(), ...lee(B, {}) }, l = { st: o.lee(), ex: lee(o.EX, []), rt: lee(RT, {}) }, m = une(b, l, r), llego = !igual(m, l);
        pon(B, { st: r.st, ex: r.ex, rt: r.rt }); localStorage.removeItem(P);
        if (llego) { pon(o.S, m.st); pon(o.EX, m.ex); pon(RT, m.rt); o.pon(JSON.parse(JSON.stringify(m.st))); o.cambio(); }
        if (igual(m, { st: r.st, ex: r.ex, rt: r.rt })) return;
        const id = crypto.randomUUID(), foto = JSON.parse(JSON.stringify(m)); pon(P, { id, m: foto });
        const [cod] = await pide({ v: s.v, d: await cifra({ ...foto, dev: { ...r.dev, [yo]: id } }) });
        if (cod === 200) { pon(B, foto); localStorage.removeItem(P); return; }
        localStorage.removeItem(P); await new Promise(f => setTimeout(f, 200 * Math.random()));   // otro aparato guardó primero: se vuelve a unir
      }
      throw Error('ocupado');
    }
    async function ya() {
      clearTimeout(reloj); if (ocupado) { otra = true; return; }
      if (!navigator.onLine) return dice('sin', '📴 Sin internet. Tu avance queda aquí y se sube después.');
      ocupado = true; if (estado[0] !== 'ok') dice('va', '☁️ Sincronizando…');
      try {
        await (navigator.locks ? navigator.locks.request(o.S, ronda) : ronda());
        dice('ok', '☁️ Avance sincronizado a las ' + new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }));
      } catch (e) { console.warn('avance:', e.message); dice('mal', '⚠ No pude sincronizar. Tu avance está guardado aquí. Toca para reintentar.'); }
      ocupado = false; if (otra) { otra = false; luego(); }
    }
    const luego = () => { clearTimeout(reloj); reloj = setTimeout(ya, 2500); };
    addEventListener('avance', luego); addEventListener('online', ya);
    document.addEventListener('visibilitychange', () => ya());   // al salir sube lo pendiente; al volver trae lo del otro aparato
    addEventListener('storage', e => { if (e.key === o.S && e.newValue) { o.pon(JSON.parse(e.newValue)); o.cambio(); } });   // otra pestaña abierta
    ya(); return { ya, pinta };
  };
})();

// Migas de pan y botón Atrás: cada sección es un nivel del historial, así que Atrás sube un nivel en vez de salir del mazo.
window.Migas = (nombre, inicio) => {
  const s = document.createElement('style'); s.textContent = '.mg{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;align-items:center;gap:0 2px;background:var(--bg);margin:-6px 0 8px;font-size:15px}.mg a,.mg button,.mg b{display:inline-flex;align-items:center;min-height:44px;padding:0 6px;color:var(--t1,var(--go));background:none;border:0;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.mg b{color:var(--tx);text-decoration:none;cursor:default}.mg i{font-style:normal;color:var(--mu)}@media(min-width:960px){.mg{position:static}}';
  document.head.append(s); const N = document.createElement('nav'); N.className = 'mg'; N.setAttribute('aria-label', 'Ruta'); document.querySelector('header').after(N);
  const P = [{ t: nombre, f: inicio, y: 0 }]; let cur = 0;
  const pinta = () => {
    N.innerHTML = '<a href="../../">Inicio</a>'; P.slice(0, cur + 1).forEach((p, i) => {
      N.insertAdjacentHTML('beforeend', '<i aria-hidden="true">›</i>'); const e = document.createElement(i < cur ? 'button' : 'b'); e.textContent = p.t + (i === cur && p.d && p.t.toLowerCase() !== p.d ? ' · ' + p.d : '');
      if (i < cur) e.onclick = () => sube(i); else e.setAttribute('aria-current', 'page'); N.append(e); });
  };
  const sube = (n = cur - 1) => n < cur && n >= 0 && history.go(n - cur);
  const entra = (t, f) => { P[cur].y = scrollY; P.length = ++cur; P.push({ t, f, y: 0 }); history.pushState({ n: cur }, ''); pinta(); f(); };
  const ahora = (f, d) => { P[cur].f = f; P[cur].d = d; pinta(); };              // al volver con Adelante se retoma la misma card
  const raiz = () => { if (!(history.state && history.state.n)) { cur = 0; pinta(); } };
  addEventListener('popstate', e => { const n = (e.state && e.state.n) || 0; if (location.hash || n === cur) return; if (!P[n]) return history.go(-n);
    P[cur].y = scrollY; const atras = n < cur; cur = n; P[n].f(); pinta(); if (atras) scrollTo(0, P[n].y); });
  history.scrollRestoration = 'manual'; if (history.state && history.state.n) history.go(-history.state.n);  // al recargar se empieza en el mazo
  pinta(); return { entra, sube, ahora, raiz };
};

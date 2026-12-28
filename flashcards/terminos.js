// Pinta los nombres técnicos de la card según lo que son. Los tipos vienen ya clasificados en card.marcas = {nombre: t|c|m|a}.
(() => {
  const TIPO = {t: ['Tecnología', '--t1'], c: ['Clase', '--t2'], m: ['Método', '--t3'], a: ['Ajuste', '--t4']};
  const css = document.createElement('style');
  css.textContent = `t-m{font-weight:700;overflow-wrap:anywhere}t-m[k=t]{color:var(--t1)}t-m[k=c]{color:var(--t2)}t-m[k=m]{color:var(--t3)}t-m[k=a]{color:var(--t4)}
t-m[k=c],t-m[k=m],t-m[k=a]{font-family:ui-monospace,Consolas,Menlo,monospace;font-size:.94em}t-m[k=m]{text-decoration:underline;text-underline-offset:3px}t-m[k=a]{text-decoration:underline dotted;text-underline-offset:3px}
.rec t-m[k]{color:inherit}.tmley{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:12px;font-size:14px;white-space:normal}`;
  document.head.append(css);
  let M = null, RE = null;
  const NO = '#ch,.rt,.rtb,.tag,.his,.nav,.tmley,t-m,h3,.tip,.ya,.res,.pos,script,style';
  const pinta = raiz => {
    if (!RE || !document.querySelector('#v .box.preg .tag')) return;   // solo dentro de una card, no en el inicio
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), L = [];
    while (w.nextNode()) { const p = w.currentNode.parentElement; if (p && !p.closest(NO) && p.closest('#v')) L.push(w.currentNode); }
    for (const n of L) {
      const s = n.data, f = document.createDocumentFragment(); let i = 0; RE.lastIndex = 0;
      for (let x; (x = RE.exec(s));) { f.append(s.slice(i, x.index)); const e = document.createElement('t-m'); e.setAttribute('k', M[x[0]]); e.textContent = x[0]; f.append(e); i = x.index + x[0].length; }
      if (i) { f.append(s.slice(i)); n.replaceWith(f); }
    }
  };
  const ob = new MutationObserver(R => { ob.disconnect(); for (const r of R) for (const n of r.addedNodes) if (n.isConnected) pinta(n.nodeType === 3 ? n.parentNode : n); leyenda(); mira(); });
  const mira = () => ob.observe(document.getElementById('v'), {childList: true, subtree: true});
  // La guía de colores va dentro de la pregunta y solo nombra los tipos que salen en esta card
  const leyenda = () => {
    const p = document.querySelector('#v .box.preg'); if (!RE || !p || !p.querySelector('.tag')) return;
    const hay = Object.keys(TIPO).filter(k => document.querySelector(`#v t-m[k=${k}]:not(.tmley t-m)`)); let l = p.querySelector('.tmley');
    if (!hay.length) return; if (!l) { l = document.createElement('div'); l.className = 'tmley'; p.append(l); }
    if (l.dataset.k !== hay.join('')) { l.dataset.k = hay.join(''); l.innerHTML = hay.map(k => `<t-m k="${k}">${TIPO[k][0]}</t-m>`).join(''); }
  };
  window.Terminos = m => {
    M = m; const L = Object.keys(m || {}).sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    RE = L.length ? new RegExp(`(?<![\\p{L}\\p{N}_-]|[\\p{L}\\p{N}_]\\.)(?:${L.join('|')})(?![\\p{L}\\p{N}_-]|\\.[\\p{L}\\p{N}_])`, 'gu') : null;
  };
  mira();
})();

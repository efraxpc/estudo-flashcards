// Tamaño de letra de las preguntas: botones A− y A+ arriba, teclas − y + en la computadora. Vale para todos los mazos y se recuerda en cada aparato.
(() => {
  const P = [80, 90, 100, 115, 130, 150, 175, 200], L = 'fc_letra', V = document.getElementById('v'), R = document.documentElement;
  const s = document.createElement('style');
  s.textContent = `#letra{display:none}main:has(.box.preg) #letra{display:flex}header #letra button{min-width:44px;min-height:44px;padding:4px;font-weight:700;font-size:17px;line-height:1}header #letra button:last-child{font-size:23px}header #letra button:disabled{opacity:.35}#v:has(.box.preg){zoom:var(--z,1)}#v:has(.box.preg) :is(.nav,.cf){zoom:calc(1/var(--z,1))}
@media(max-width:599px){main:has(.box.preg) h1{font-size:0}}
@media(min-width:960px){#v:has(.box.preg)>.box.preg{max-height:calc((100vh - 24px)/var(--z,1))}}`;
  document.head.append(s);
  const C = document.createElement('div'); C.id = 'letra'; C.setAttribute('role', 'group'); C.setAttribute('aria-label', 'Tamaño de letra');
  C.innerHTML = '<button type="button" aria-label="Letra más pequeña">A−</button><button type="button" aria-label="Letra más grande">A+</button>';
  document.getElementById('luz').before(C);
  const [menos, mas] = C.children; let i = P.indexOf(100);
  try { const g = P.indexOf(+localStorage.getItem(L)); if (g >= 0) i = g; } catch {}
  const pon = () => { R.style.setProperty('--z', P[i] / 100); menos.disabled = !i; mas.disabled = i === P.length - 1; menos.title = mas.title = `Letra al ${P[i]} %`; };
  const cambia = d => {
    const n = Math.min(P.length - 1, Math.max(0, i + d)); if (n === i) return;
    const a = scrollY > 0 && [...V.querySelectorAll('.box,.op,.res,.cf')].find(e => getComputedStyle(e).position !== 'sticky' && e.getBoundingClientRect().bottom > 60), y = a && a.getBoundingClientRect().top;
    i = n; pon(); try { localStorage.setItem(L, P[i]); } catch {}
    if (a) scrollBy(0, a.getBoundingClientRect().top - y);      // lo que está leyendo no se mueve
  };
  menos.onclick = () => cambia(-1); mas.onclick = () => cambia(1);
  addEventListener('keydown', e => { if (e.ctrlKey || e.altKey || e.metaKey || !document.querySelector('.box.preg') || /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return; const d = { '+': 1, '=': 1, '-': -1 }[e.key]; if (d) { e.preventDefault(); cambia(d); } });
  pon();
})();

// Computadora: pregunta fija a la izquierda, respuestas a la derecha y atajos de teclado. En el celular no cambia nada.
(() => {
  const s = document.createElement('style');
  s.textContent = `#tec{display:none}@media(min-width:960px){main{max-width:860px}main:has(.box.preg){max-width:1200px}#v:has(.box.preg){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:24px;align-items:start}#v:has(.box.preg)>*{grid-column:2;min-width:0}#v:has(.box.preg)>.box.preg{grid-column:1;grid-row:1/60;position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto}}
@media(min-width:960px) and (hover:hover){#tec{display:block;color:var(--mu);font-size:14px;text-align:center;margin:14px 0 0}#tec kbd{font:inherit;font-weight:700;padding:0 6px;border:1px solid var(--bd);border-radius:4px;background:var(--card)}}`;
  document.head.append(s);
  document.querySelector('main').insertAdjacentHTML('beforeend', '<p id="tec">Teclado: <kbd>A</kbd> a <kbd>E</kbd> elegir, <kbd>1</kbd> seguro, <kbd>2</kbd> dudo, <kbd>3</kbd> adiviné, <kbd>Enter</kbd> seguro y seguir, <kbd>←</kbd> <kbd>→</kbd> moverte</p>');
  const el = x => document.getElementById(x), toca = b => b && !b.disabled && b.offsetParent && (b.click(), true);
  addEventListener('keydown', e => {
    const f = document.activeElement; if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || !el('si') || /^(INPUT|TEXTAREA|A|SUMMARY)$/.test(f.tagName) || f.closest('#ch')) return;
    const k = e.key.toUpperCase(), cf = { 1: 'g', 2: 'g2', 3: 'g3' }[k];
    if (cf) { if (el('g2') && toca(el(cf))) e.preventDefault(); return; }
    const o = k.length === 1 && document.querySelector(`.op[data-k="${k}"]`);
    if (o ? toca(o) : k === 'ENTER' ? (document.querySelector('.sinop') ? false : el('g') && el('g').offsetParent ? toca(el('g')) : toca(el('si'))) : k === 'ARROWRIGHT' ? toca(el('si')) : k === 'ARROWLEFT' ? toca(el('an')) : false) e.preventDefault();
    else if (k === 'ENTER') e.preventDefault();
  });
})();

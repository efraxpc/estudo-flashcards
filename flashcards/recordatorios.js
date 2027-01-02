// "Para recordar": todos los cuadros amarillos del mazo en una lista. Se leen los de las cards en verde; los demás quedan ocultos, solo con su número.
window.Recordatorios = {
  resumen: (L, cat) => { const n = L.filter(c => cat(c) === 2).length; return `${n} de ${L.length} a la vista · se abren cuando la card llega a 🟢`; },
  lista(V, L, { cat, T, col, esc, abrir }) {
    const verde = c => cat(c) === 2, n = L.filter(verde).length, orden = T.map(t => L.filter(c => c.tema === t)).filter(s => s.length);
    const S = document.createElement('style');
    S.textContent = '.rcs h2{font-size:18px;margin:22px 0 10px;color:var(--t,var(--tx))}.rcs h2 span{font-size:14px;color:var(--mu);font-weight:400}.rcs .rec i{margin-bottom:4px}.rcs .rec button{display:block;min-height:44px;margin:6px 0 -8px;padding:0;background:none;border:0;color:#1f2937;font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.rcs summary{min-height:44px;display:flex;align-items:center;color:var(--mu);cursor:pointer}.rcs .oc{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px}.rcs .oc button{min-width:64px;min-height:44px;border:2px dashed var(--bd);border-radius:12px;background:var(--card);color:var(--mu);font-size:15px;cursor:pointer}';
    V.innerHTML = `<div class="rcs"><div class="box" id="rcn"><b>💡 Para recordar</b>\n🟢 ${n} a la vista · 🔒 ${L.length - n} ocultas${n ? '' : '\nTodavía no tienes cards en verde. Una card llega a verde cuando la aciertas en dos días distintos.'}</div>${orden.map(s => {
      const v = s.filter(verde), o = s.filter(c => !verde(c));
      return `<section style="${col(s[0].tema)}"><h2>${esc(s[0].tema)} <span>${v.length} de ${s.length}</span></h2>${v.map(c => `<div class="box rec"><i>🟢 CARD ${c.n}</i>${esc(c.recordar)}<button data-n="${c.n}">Ver la pregunta</button></div>`).join('')}${o.length ? `<details><summary>🔒 ${o.length} ${o.length === 1 ? 'oculta' : 'ocultas'}: toca para ver cuáles</summary><div class="oc">${o.map(c => `<button data-n="${c.n}" aria-label="Card ${c.n}, oculta. Abrir la pregunta">🔒 ${c.n}</button>`).join('')}</div></details>` : ''}</section>`; }).join('')}</div>`;
    V.prepend(S); scrollTo(0, 0);
    V.querySelectorAll('[data-n]').forEach(b => b.onclick = () => abrir(L.find(c => String(c.n) === b.dataset.n)));
  }
};

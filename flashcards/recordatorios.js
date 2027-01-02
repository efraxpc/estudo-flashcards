document.head.insertAdjacentHTML('beforeend', '<style>.rec .vl{flex:none;width:48px;height:48px;padding:0;border:2px solid #1f2937;border-radius:14px;background:#fff;font-size:24px;line-height:1;cursor:pointer}.rec>.vl{float:right;margin:0 0 6px 10px}</style>');
// "Para recordar": todos los cuadros amarillos del mazo en una lista. Se leen los de las cards en verde; los demás quedan ocultos, solo con su número.
window.Recordatorios = {
  resumen: (L, cat) => { const n = L.filter(c => cat(c) === 2).length; return `${n} de ${L.length} a la vista · se abren cuando la card llega a 🟢`; },
  // Pantalla "Dónde va": el cuadro amarillo, su sitio en el diagrama y el chat. Los mazos sin diagrama muestran solo el chat
  lugar(V, c, { L, st, ks, mazo, clave, esc, ir, fuera }) {
    const dg = c.lugar && window.Diagrama;
    V.innerHTML = `<style>main:has(.lgr){max-width:600px}.lgr .big.ira{margin-bottom:12px}@media(min-width:960px){main:has(.lgr){max-width:1200px}.lgr.dos{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 24px;align-items:start}.lgr.dos>.rec{grid-column:1/3}.lgr .ira{display:none}}</style>
    <div class="lgr${dg ? ' dos' : ''}"><div class="box rec"><i>💡 CARD ${c.n}</i>${esc(c.recordar)}</div>${dg ? '<button class="big ira" id="ira"><span>💬 Ir al chat</span></button><div id="ldg"></div>' : ''}<div id="lch"></div></div>`;
    scrollTo(0, 0); const el = x => V.querySelector(x), ch = el('#lch');
    if (dg) { Diagrama(el('#ldg'), c.lugar, L, st, { abierto: true, ir, fuera }); el('.gr').before(el('.dg .pie')); el('#ira').onclick = () => ch.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    if (window.ChatCard) ChatCard(ch, dg ? { ...c, contexto: [c.contexto, Diagrama.texto(c.lugar)].filter(Boolean).join('\n') } : c, mazo, clave, () => ks, dg ? ['¿Por qué va en esa parte?', '¿Qué pasa si no lo pongo?', 'Dame un ejemplo en mi agente'] : null)();
  },
  lista(V, L, { cat, T, col, esc, abrir, lugar }) {
    const verde = c => cat(c) === 2, n = L.filter(verde).length, orden = T.map(t => L.filter(c => c.tema === t)).filter(s => s.length);
    const S = document.createElement('style');
    S.textContent = '.rcs h2{font-size:18px;margin:22px 0 10px;color:var(--t,var(--tx))}.rcs h2 span{font-size:14px;color:var(--mu);font-weight:400}.rcs .rec i{margin-bottom:4px}.rcs .pie{display:flex;justify-content:space-between;align-items:center;margin:8px 0 -4px}.rcs .rec button:not(.vl){min-height:44px;padding:0;background:none;border:0;color:#1f2937;font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.rcs summary{min-height:44px;display:flex;align-items:center;color:var(--mu);cursor:pointer}.rcs .oc{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px}.rcs .oc button{min-width:64px;min-height:44px;border:2px dashed var(--bd);border-radius:12px;background:var(--card);color:var(--mu);font-size:15px;cursor:pointer}';
    V.innerHTML = `<div class="rcs"><div class="box" id="rcn"><b>💡 Para recordar</b>\n🟢 ${n} a la vista · 🔒 ${L.length - n} ocultas${n ? '' : '\nTodavía no tienes cards en verde. Una card llega a verde cuando la aciertas en dos días distintos.'}</div>${orden.map(s => {
      const v = s.filter(verde), o = s.filter(c => !verde(c));
      return `<section style="${col(s[0].tema)}"><h2>${esc(s[0].tema)} <span>${v.length} de ${s.length}</span></h2>${v.map(c => `<div class="box rec"><i>🟢 CARD ${c.n}</i>${esc(c.recordar)}<div class="pie"><button data-n="${c.n}">Ver la pregunta</button><button class="vl" data-l="${c.n}" aria-label="Card ${c.n}: ${c.lugar ? 'ver dónde va en el diagrama y preguntar' : 'preguntar a Claude'}" title="${c.lugar ? 'Dónde va en el diagrama' : 'Preguntar a Claude'}">${c.lugar ? '🗺️' : '💬'}</button></div></div>`).join('')}${o.length ? `<details><summary>🔒 ${o.length} ${o.length === 1 ? 'oculta' : 'ocultas'}: toca para ver cuáles</summary><div class="oc">${o.map(c => `<button data-n="${c.n}" aria-label="Card ${c.n}, oculta. Abrir la pregunta">🔒 ${c.n}</button>`).join('')}</div></details>` : ''}</section>`; }).join('')}</div>`;
    V.prepend(S); scrollTo(0, 0);
    V.querySelectorAll('[data-l]').forEach(b => b.onclick = () => lugar(L.find(c => String(c.n) === b.dataset.l)));
    V.querySelectorAll('[data-n]').forEach(b => b.onclick = () => abrir(L.find(c => String(c.n) === b.dataset.n)));
  }
};

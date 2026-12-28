// "¿En qué parte va?": el mismo diagrama del proyecto agéntico en todas las cards; cada una ilumina su sitio.
// Nada se genera al tocar: los textos vienen en card.lugar = {en: {parada: [tecnología, qué hace ahí]}, porque, ojo}
(() => {
  const TIPO = {c: ['💬', 'Este chat', '--t4'], p: ['🧠', 'La persona', '--t2'], d: ['📚', 'Los documentos', '--t3']};
  const CAMINOS = [
    ['1 · ANTES: preparar los documentos', [
      ['docs', '📄', 'Documentos originales', 'd'], ['partir', '✂️', 'Partirlos en trozos', 'd'],
      ['numeros', '🔢', 'Convertir los trozos en números', 'd'], ['indice', '🗂️', 'Guardarlos en el índice', 'd']]],
    ['2 · CADA PREGUNTA: el agente trabaja', [
      ['pregunta', '👤', 'Llega la pregunta', ''], ['sesion', '💬', 'Abrir la sesión: lo hablado en este chat', 'c'],
      ['traer', '📥', 'Traer recuerdos de la persona', 'p', 'lee de 🏦'], ['buscar', '🔎', 'Buscar en los documentos', 'd', 'lee de 🗂️'],
      ['ordenar', '📊', 'Poner primero lo más útil', 'd'], ['modelo', '🤖', 'El modelo responde', ''],
      ['guardar', '💾', 'Guardar recuerdos nuevos', 'p', 'escribe en 🏦']]],
    ['3 · ALMACÉN: lo que queda entre chats', [['banco', '🏦', 'Banco de recuerdos (Memory Bank)', 'p']]]];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const css = document.createElement('style');
  css.textContent = `.dg{background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:14px;margin:0 0 12px}
.dg h3{font-size:14px;margin:16px 0 8px;color:var(--mu)}.dg .tip{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;font-weight:700}
.dg ol{list-style:none;margin:0;padding:0}.dg li{border:1px solid var(--bd);border-left:6px solid var(--k,var(--bd));border-radius:10px;padding:8px 10px;font-size:15px;line-height:1.35;color:var(--mu);overflow-wrap:anywhere}
.dg li+li{margin-top:16px;position:relative}.dg li+li:before{content:'↓';position:absolute;top:-19px;left:50%;font-size:14px;color:var(--mu)}
.dg li small{float:right;margin-left:8px;font-size:13px}.dg li.aqui{border:3px solid var(--k);border-left-width:10px;background:var(--sel);color:var(--tx);font-size:16px}
.dg .ya{display:inline-block;background:var(--k);color:var(--card);border-radius:8px;padding:1px 8px;font-size:13px;font-weight:700;margin-bottom:4px}.dg .tec{display:block;font-weight:700;font-size:18px;margin-top:6px}
.dg p{margin:12px 0 0;font-size:16px}`;
  document.head.append(css);
  const dibuja = l => `<div class="dg"><div class="tip">${Object.values(TIPO).map(([i, n, k]) => `<span style="color:var(${k})">${i} ${n}</span>`).join('')}</div>` +
    CAMINOS.map(([t, P]) => `<h3>${t}</h3><ol>` + P.map(([id, ico, nom, tipo, nota]) => {
      const x = l.en[id], k = tipo ? ` style="--k:var(${TIPO[tipo][2]})"` : '';
      return `<li data-p="${id}"${k}${x ? ' class="aqui"' : ''}>${x ? '<span class="ya">👉 VA AQUÍ</span><br>' : ''}${nota ? `<small>${nota}</small>` : ''}${ico} ${nom}${x ? `<span class="tec">${esc(x[0])}</span>${esc(x[1])}` : ''}</li>`;
    }).join('') + '</ol>').join('') +
    `<p><b>Por qué va ahí:</b> ${esc(l.porque)}</p><p><b>⚠️ No la confundas:</b> ${esc(l.ojo)}</p></div>`;
  window.Diagrama = (el, l) => {
    el.innerHTML = '<button class="big p" id="dgb" aria-expanded="false"><b>🗺️ ¿En qué parte va?</b><span>Míralo en el diagrama del proyecto</span></button><div hidden></div>';
    const b = el.firstChild, d = el.lastChild;
    b.onclick = () => {
      if (!d.innerHTML) d.innerHTML = dibuja(l);
      d.hidden = !d.hidden; b.setAttribute('aria-expanded', String(!d.hidden));
      b.querySelector('span').textContent = d.hidden ? 'Míralo en el diagrama del proyecto' : 'Toca para cerrar el diagrama';
      if (!d.hidden) d.querySelector('.aqui').scrollIntoView({behavior: 'smooth', block: 'center'});
    };
  };
})();

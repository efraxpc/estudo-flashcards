// "¿En qué parte va?": el agente de aviación completo, igual en todas las cards; cada una ilumina su sitio.
// Nada se genera al tocar. card.lugar = {en: {parada: [tecnología, qué hace ahí]}, avion, estado, ojo}
(() => {
  // [id, icono, nombre, quién trabaja (m modelo, c código, '' nadie), avance (✓ ya está, ◐ en parte, ○ plan)]
  const MAPA = [
    ['1 · CADA PREGUNTA DEL PASAJERO', 1, [
      ['pantalla', '📱', 'Pantalla: entra la persona autorizada', 'c', '✓'], ['filtro', '🛡️', 'Filtro de entrada: órdenes escondidas', 'c', '○'],
      ['entender', '🧠', 'Entender: qué pide y sobre qué tema', 'm', '✓'], ['decidir', '🔀', 'Decidir: seguir, rechazar o avisar', 'c', '✓'],
      ['buscar', '🔎', 'Buscar la regla oficial', 'c', '◐'], ['recordar', '💭', 'Recordar casos anteriores', 'c', '○'],
      ['escribir', '✍️', 'Escribir la respuesta', 'm', '✓'], ['revisar', '✅', 'Revisar: máximo 2 intentos', 'c', '✓'],
      ['salida', '🙋', 'Responder o llamar a una persona', 'c', '✓']]],
    ['2 · DÓNDE GUARDA LAS COSAS', 0, [
      ['sesion', '💬', 'Sesión: lo hablado en este chat', '', '◐'], ['memoria', '🏦', 'Memoria: lo que queda entre chats', '', '○'],
      ['documentos', '📚', 'Documentos y reglas oficiales', '', '✓']]],
    ['3 · LO QUE LO RODEA', 0, [
      ['permisos', '🔑', 'Identidad y permisos', '', '✓'], ['conexiones', '🔌', 'Conexiones: herramientas y otros agentes', '', '○'],
      ['servidor', '☁️', 'Servidor donde corre', '', '✓'], ['vigilar', '📈', 'Vigilar: pasos, fallos y costo', '', '◐'],
      ['auditoria', '🗄️', 'Gobierno y auditoría', '', '◐']]],
    ['4 · ANTES DE PUBLICAR', 1, [
      ['construir', '🛠️', 'Construir: código e infraestructura', '', '✓'], ['evaluar', '🔺', 'Evaluar: la pirámide', '', '◐'],
      ['publicar', '🚀', 'Publicar la versión nueva', '', '◐']]],
    ['5 · FUERA DE ESTE AGENTE', 0, [['otra', '🧰', 'Otra plataforma de Google, solo para el examen', '', '']]]];
  const ESTADO = {ya: '✓ Ya está en tu agente', parte: '◐ Está en parte', plan: '○ Todavía no está; aquí iría', fuera: '🧰 Tu agente no lo usa'};
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const css = document.createElement('style');
  css.textContent = `.dg{background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:14px;margin:0 0 12px}
.dg h3{font-size:14px;margin:18px 0 8px;color:var(--mu)}.dg .tip{font-size:14px;color:var(--mu);line-height:1.6}
.dg ol{list-style:none;margin:0;padding:0}.dg li{border:1px solid var(--bd);border-left:6px solid var(--k,var(--bd));border-radius:10px;padding:8px 10px;margin-top:6px;font-size:15px;line-height:1.35;color:var(--mu);overflow-wrap:anywhere;position:relative}
.dg .f li+li{margin-top:18px}.dg .f li+li:before{content:'↓';position:absolute;top:-20px;left:50%;font-size:14px;color:var(--mu)}
.dg li small{float:right;margin-left:8px;font-size:15px}.dg li.aqui{border:3px solid var(--go);border-left-width:10px;background:var(--sel);color:var(--tx);font-size:16px}
.dg .ya{display:inline-block;background:var(--go);color:#fff;border-radius:8px;padding:1px 8px;font-size:13px;font-weight:700;margin-bottom:4px}.dg .tec{display:block;font-weight:700;font-size:18px;margin-top:6px}
.dg p{margin:12px 0 0;font-size:16px}`;
  document.head.append(css);
  const dibuja = l => '<div class="dg"><b>✈️ Tu agente de derechos del pasajero</b><div class="tip"><span style="color:var(--t2)">▌</span>Trabaja el modelo &nbsp; <span style="color:var(--t3)">▌</span>Trabaja el código<br>✓ ya está · ◐ en parte · ○ plan</div>' +
    MAPA.map(([t, fila, P]) => `<h3>${t}</h3><ol${fila ? ' class="f"' : ''}>` + P.map(([id, ico, nom, q, av]) => {
      const x = l.en[id];
      return `<li data-p="${id}"${q ? ` style="--k:var(${q === 'm' ? '--t2' : '--t3'})"` : ''}${x ? ' class="aqui"' : ''}><small>${av}</small>${x ? '<span class="ya">👉 VA AQUÍ</span><br>' : ''}${ico} ${nom}${x ? `<span class="tec">${esc(x[0])}</span>${esc(x[1])}` : ''}</li>`;
    }).join('') + '</ol>').join('') +
    `<p><b>✈️ En tu agente:</b> ${esc(l.avion)}</p><p><b>${ESTADO[l.estado]}</b></p><p><b>⚠️ No la confundas:</b> ${esc(l.ojo)}</p></div>`;
  window.Diagrama = (el, l) => {
    const pie = 'Míralo en tu agente de aviación';
    el.innerHTML = `<button class="big p" id="dgb" aria-expanded="false"><b>🗺️ ¿En qué parte va?</b><span>${pie}</span></button><div hidden></div>`;
    const b = el.firstChild, d = el.lastChild;
    b.onclick = () => {
      if (!d.innerHTML) d.innerHTML = dibuja(l);
      d.hidden = !d.hidden; b.setAttribute('aria-expanded', String(!d.hidden));
      b.querySelector('span').textContent = d.hidden ? pie : 'Toca para cerrar el diagrama';
      if (!d.hidden) d.querySelector('.aqui').scrollIntoView({behavior: 'smooth', block: 'center'});
    };
  };
})();

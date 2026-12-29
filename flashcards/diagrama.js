// "¿En qué parte va?": el agente de aviación completo, igual en todas las cards; cada una ilumina su sitio.
// Arriba, el dibujo completo con flechas; abajo, la lista con el detalle. Nada se le pide a una IA al tocar. card.lugar = {en: {parada: [tecnología, qué hace ahí]}, avion, estado, ojo}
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
.dg p{margin:12px 0 0;font-size:16px}
.gr{display:block;width:100%;max-width:460px;margin:12px auto 0}.gr text{font-size:13.5px;font-weight:600;fill:var(--tx)}.gr .nt{font-size:12px;font-weight:400;fill:var(--mu)}.gr .zona{fill:none;stroke:var(--mu);stroke-width:1.5;stroke-dasharray:2 4}.gr .zona.on{stroke:var(--go);stroke-width:4;stroke-dasharray:none}
.gr .cj{fill:var(--bg);stroke:var(--mu);stroke-width:1.5}.gr .mo{stroke:var(--t2);stroke-width:2.5}.gr .co{stroke:var(--t3);stroke-width:2.5}.gr .fl{fill:none;stroke:var(--mu);stroke-width:1.5}.gr .fl.a{stroke:var(--t1);stroke-width:3}.gr marker{fill:var(--mu)}.gr marker.a{fill:var(--t1)}.gr marker.a path{transform:scale(.75);transform-origin:5px 3.5px}
.gr .on .cj{fill:var(--go);stroke:var(--rec);stroke-width:4;stroke-dasharray:none}.gr .on text{fill:#fff;font-weight:700}`;
  document.head.append(css);
  // El dibujo: [id, nombre corto, x, y, ancho]. Izquierda: el camino de cada pregunta. Derecha: lo que usa. Abajo: cómo se publica
  const fy = i => 66 + 42 * i, CAMINO = [['pantalla', 'Pantalla'], ['filtro', 'Filtro'], ['entender', 'Entender'], ['decidir', 'Decidir'], ['buscar', 'Buscar'], ['recordar', 'Recordar'], ['escribir', 'Escribir'], ['revisar', 'Revisar'], ['salida', 'Salida']];
  const CAJAS = [...CAMINO.map(([id, n], i) => [id, n, 68, fy(i), 122]), ['servidor', 'Servidor', 223, fy(0), 131], ['permisos', 'Permisos', 223, fy(1), 131], ['sesion', 'Sesión', 223, fy(2), 131], ['conexiones', 'Conexiones', 223, fy(3), 131],
    ['documentos', 'Documentos', 223, fy(4), 131], ['memoria', 'Memoria', 223, fy(5), 131], ['vigilar', 'Vigilar', 223, fy(7), 131], ['auditoria', 'Auditoría', 223, fy(8), 131],
    ['construir', 'Construir', 4, 494, 113], ['evaluar', 'Evaluar', 130, 494, 100], ['publicar', 'Publicar', 244, 494, 108], ['otra', 'Otra plataforma de Google', 68, 546, 224]];
  // [de, a, trazo, punta en los dos lados, es plan]
  const FLECHAS = [['persona', 'pantalla', `M129 36V${fy(0) - 3}`], ...CAMINO.slice(1).map(([id], i) => [CAMINO[i][0], id, `M129 ${fy(i) + 32}V${fy(i + 1) - 3}`]), ['entender', 'sesion', `M193 ${fy(2) + 16}H220`, 1], ['buscar', 'documentos', `M193 ${fy(4) + 16}H220`, 1], ['recordar', 'memoria', `M193 ${fy(5) + 16}H220`, 1, 1],
    ['buscar', 'conexiones', `M193 ${fy(4) + 8}L220 ${fy(3) + 20}`, 1, 1], ['revisar', 'escribir', `M68 ${fy(7) + 16}H52V${fy(6) + 16}H65`], ['decidir', 'salida', `M68 ${fy(3) + 16}H34V${fy(8) + 10}H65`], ['salida', 'persona', `M68 ${fy(8) + 24}H14V21H65`],
    ['construir', 'evaluar', 'M117 510H127'], ['evaluar', 'publicar', 'M230 510H241'], ['publicar', 'servidor', 'M298 494V453']];
  const INFO = Object.fromEntries(MAPA.flatMap(x => x[2]).map(p => [p[0], p]));
  const grafico = l => {
    const on = id => !!l.en[id], nom = CAJAS.filter(c => on(c[0])).map(c => c[1]);
    const orden = [...FLECHAS].sort((a, b) => (on(a[0]) || on(a[1])) - (on(b[0]) || on(b[1])));   // las azules, encima
    return `<svg class="gr" viewBox="0 0 360 584" role="img" aria-label="Dibujo del agente completo. Esta card va en: ${esc(nom.join(' y '))}"><defs>${['n', 'a'].map(k => `<marker id="dg${k}" class="${k}" markerWidth="8" markerHeight="8" refX="5" refY="3.5" orient="auto-start-reverse"><path d="M0 0L6 3.5L0 7z"/></marker>`).join('')}</defs>
<rect class="zona${on('servidor') ? ' on' : ''}" x="4" y="50" width="352" height="400" rx="14"/>` +
      orden.map(([a, b, d, dos, plan]) => { const k = on(a) || on(b) ? 'a' : 'n'; return `<path class="fl ${k}" d="${d}"${plan ? ' stroke-dasharray="4 4"' : ''} marker-end="url(#dg${k})"${dos ? ` marker-start="url(#dg${k})"` : ''}/>`; }).join('') +
      `<g><rect class="cj" x="68" y="6" width="122" height="30" rx="15"/><text x="129" y="26" text-anchor="middle">🧑 Pasajero</text></g><text class="nt" transform="translate(30 ${fy(5) + 42}) rotate(-90)">rechaza</text><text class="nt" x="226" y="${fy(6) + 26}">Miran cada paso:</text><text class="nt" x="4" y="480">Antes de publicar</text>` +
      CAJAS.map(([id, n, x, y, w]) => {
        const [, ico, , q, av] = INFO[id], s = on(id);
        return `<g class="${s ? 'on' : ''}" data-g="${id}"><rect class="cj ${q === 'm' ? 'mo' : q === 'c' ? 'co' : ''}" x="${x}" y="${y}" width="${w}" height="32" rx="9"${av === '○' || !av ? ' stroke-dasharray="5 4"' : ''}/><text x="${x + 8}" y="${y + 21}">${ico} ${n}</text>${av ? `<text x="${x + w - 7}" y="${y + 21}" text-anchor="end">${av}</text>` : ''}</g>`;
      }).join('') + `</svg><p class="pie"><b>👉 Va en: ${esc(nom.join(' y '))}.</b> ${Object.values(l.en).map(x => esc(x[0])).join(' · ')}</p>`;
  };
  const dibuja = l => '<div class="dg"><b>✈️ Tu agente de derechos del pasajero</b><div class="tip"><span style="color:var(--t2)">▌</span>Trabaja el modelo &nbsp; <span style="color:var(--t3)">▌</span>Trabaja el código<br>✓ ya está · ◐ en parte · ○ plan</div>' + grafico(l) + '<h3>EL DETALLE, PARTE POR PARTE</h3>' +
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
      if (!d.hidden) d.scrollIntoView({behavior: 'smooth', block: 'start'});
    };
  };
})();

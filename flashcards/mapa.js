// Las 9 piezas del mapa de estudio. Lo usan los mazos del libro y de Google; cada card trae su número en "pieza".
(() => {
  const AQUI = 1;  // pieza que está estudiando ahora
  const M = [['Evaluar agentes', 'La pirámide, el golden set y el juez', 'Profundizar'],
    ['Memoria y RAG', 'Qué recuerda y de dónde saca los datos', 'Profundizar'],
    ['Seguridad y permisos', 'Quién puede hacer qué, y ataques por texto', 'Profundizar'],
    ['Diseño de agentes', 'Uno o varios, y cómo se reparten el trabajo', 'Entender bien'],
    ['Herramientas, MCP y A2A', 'Usar sistemas y hablar con otros agentes', 'Entender bien'],
    ['Gobierno y auditoría', 'Quién responde, qué se guarda y quién aprueba', 'Entender bien'],
    ['Monitoreo, fallos y costos', 'Saber si trabaja mal, y frenarlo a tiempo', 'Entender bien'],
    ['Publicar cambios', 'Lanzar de a poco y volver atrás si falla', 'Solo repasar'],
    ['Solo para el examen', 'Low-code y agentes de programación de Google', 'Solo repasar']];
  const cuantas = n => n + (n === 1 ? ' card' : ' cards');
  // o = {bien(cards), otro: [cards por pieza en el otro mazo], nombre, url, sub(tema) opcional}
  window.MapaPiezas = (L, o) => '<div class="lab" style="margin:20px 0 8px">🧩 TU MAPA, EN ORDEN</div>' + M.map(([t, d, p], i) => {
    const s = L.filter(c => c.pieza === i + 1), x = o.otro[i];
    if (!s.length) return `<a class="big" style="text-decoration:none" href="${o.url}"><b>${i + 1} · ${t}</b><span>${cuantas(x)} en el mazo ${o.nombre}. Toca para abrirlo.</span></a>`;
    const T = o.sub ? [...new Set(s.map(c => c.tema))] : [], uno = T.length === 1;  // un solo tema: su botón sería igual al de la pieza
    return `<button class="big${i + 1 === AQUI ? ' p' : ''}" id="m${i + 1}"${uno ? ` data-t="${T[0]}"` : ''}><b>${i + 1} · ${t}</b><span>${i + 1 === AQUI ? '👈 Estás aquí · ' : ''}${p} · ${o.bien(s)} de ${s.length} bien<br>${d}${x ? `<br>+ ${cuantas(x)} en el mazo ${o.nombre}` : ''}</span></button>` + (uno ? '' : T.map(t => o.sub(t)).join(''));
  }).join('');
})();

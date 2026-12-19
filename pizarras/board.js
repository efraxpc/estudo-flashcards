// Pizarra SVG compartida por la app (app.js) y la página de render de vídeos (render.js).
(() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CW = 210, RH = 132, BW = 176, BH = 70, PX = 100, PY = 62;
  const pos = n => ({ x: PX + n.x * CW, y: PY + n.y * RH });
  function clip(c, t) {  // punto del borde del rectángulo centrado en c en dirección a t
    const dx = t.x - c.x, dy = t.y - c.y; if (!dx && !dy) return c;
    const s = Math.min(Math.abs((BW / 2 + 4) / (dx || 1e-9)), Math.abs((BH / 2 + 4) / (dy || 1e-9)));
    return { x: c.x + dx * s, y: c.y + dy * s };
  }
  function wrap(label) {
    if (label.length <= 15 || !label.includes(" ")) return [label];
    const w = label.split(" "); let a = "", b = "";
    for (const x of w) ((a + " " + x).trim().length <= Math.ceil(label.length / 2) + 2 && !b ? a = (a + " " + x).trim() : b = (b + " " + x).trim());
    return b ? [a, b] : [a];
  }
  // Tema «Pizarra Estudo»: cada nodo lleva su tipo semántico (core = concepto «qué es»; el resto = flujo/pasos «cómo»).
  const tipo = n => n.t || (n.kind === "core" ? "conceito" : "passo");
  function svg(d) {
    const ns = d.nodes, by = Object.fromEntries(ns.map(n => [n.id, n]));
    const maxX = Math.max(...ns.map(n => n.x)), maxY = Math.max(...ns.map(n => n.y));
    const W = PX * 2 + maxX * CW, H = PY * 2 + maxY * RH + 14;
    let o = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img"><defs>
      <marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#1d2530"/></marker>
      <marker id="ahr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#c8352f"/></marker></defs>`;
    if (d.frame) {
      const fn = d.frame.nodes.map(id => pos(by[id]));
      const x0 = Math.min(...fn.map(p => p.x)) - BW / 2 - 22, x1 = Math.max(...fn.map(p => p.x)) + BW / 2 + 22;
      const y0 = Math.min(...fn.map(p => p.y)) - BH / 2 - 36, y1 = Math.max(...fn.map(p => p.y)) + BH / 2 + 16;
      o += `<g class="frm"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="18"/><text x="${x0 + 14}" y="${y0 + 22}">${esc(d.frame.label)}</text></g>`;
    }
    for (const e of d.edges) {
      const a = pos(by[e.from]), b = pos(by[e.to]);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const k = (e.curve || 0) * 70, cx = mx - (b.y - a.y) / len * k, cy = my + (b.x - a.x) / len * k;
      const p1 = clip(a, e.curve ? { x: cx, y: cy } : b), p2 = clip(b, e.curve ? { x: cx, y: cy } : a);
      const path = e.curve ? `M${p1.x} ${p1.y} Q${cx} ${cy} ${p2.x} ${p2.y}` : `M${p1.x} ${p1.y} L${p2.x} ${p2.y}`;
      const lx = e.curve ? (p1.x + 2 * cx + p2.x) / 4 : mx, ly = (e.curve ? (p1.y + 2 * cy + p2.y) / 4 : my) - 6;
      o += `<g class="ed${e.dashed ? " dash" : ""}" data-a="${e.from}" data-b="${e.to}"><path d="${path}" marker-end="url(#${e.dashed ? "ahr" : "ah"})"/>${e.label ? `<text x="${lx}" y="${ly}">${esc(e.label)}</text>` : ""}</g>`;
    }
    for (const n of ns) {
      const p = pos(n), lines = wrap(n.label), sub = n.sub ? 1 : 0;
      const h = BH + (lines.length - 1) * 22, rx = n.kind === "term" ? h / 2 : 10;
      o += `<g class="nd ${n.kind}" data-id="${n.id}" data-t="${tipo(n)}" tabindex="0"><rect x="${p.x - BW / 2}" y="${p.y - h / 2}" width="${BW}" height="${h}" rx="${rx}"/>`;
      const top = p.y - (lines.length * 24 + sub * 20) / 2 + 20;
      lines.forEach((l, j) => o += `<text class="lb" x="${p.x}" y="${top + j * 24}">${esc(l)}</text>`);
      if (sub) o += `<text class="sb" x="${p.x}" y="${top + lines.length * 24 - 2}">${esc(n.sub)}</text>`;
      if (n.kind !== "term") o += `<g class="badge"><circle cx="${p.x - BW / 2 + 4}" cy="${p.y - h / 2 + 2}" r="15"/><text x="${p.x - BW / 2 + 4}" y="${p.y - h / 2 + 8}">${n.n}</text></g>`;
      o += `</g>`;
    }
    return o + "</svg>";
  }
  function fitLabels(root) {  // etiquetas largas: comprimir para que no se salgan de la caja
    (root || document).querySelectorAll(".nd text.lb, .nd text.sb").forEach(t => {
      t.removeAttribute("textLength"); t.removeAttribute("lengthAdjust");
      try { if (t.getComputedTextLength() > BW - 14) { t.setAttribute("textLength", BW - 14); t.setAttribute("lengthAdjust", "spacingAndGlyphs"); } } catch {}
    });
  }
  window.Board = { svg, fitLabels, esc, pos, tipo, BW, BH };
})();

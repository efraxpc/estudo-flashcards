// Sonido para concentrarse, creado en el celular: sin archivos, sin internet y sin derechos de autor.
(() => {
const g = k => { try { return localStorage.getItem(k) } catch { return null } }, s = (k, v) => { try { localStorage.setItem(k, v) } catch {} };
const SONIDOS = [['suave', '🎹 Música suave', 'Acordes lentos, sin voz'], ['lluvia', '🌧️ Lluvia', 'Constante y ligera'], ['grave', '🌊 Ruido grave', 'Tapa conversaciones y ruidos']];
let ctx, vol, fuente, actual = null, pedido = 0; const listos = {};
const nivel = () => { const v = parseFloat(g('fc_mus_vol')); return v >= 0 && v <= 1 ? v : .4 };

// El final se mezcla con el principio para que la repetición no se note
function ruido(tipo) {
  const f = 44100, n = f * 20, x = f * 2, b = ctx.createBuffer(2, n, f);
  for (let c = 0; c < 2; c++) {
    const t = new Float32Array(n + x); let m = 0, a = 0, p = 0;
    for (let i = 0; i < n + x; i++) {
      const w = Math.random() * 2 - 1;
      if (tipo === 'grave') { m = (m + .02 * w) / 1.02; t[i] = m * 2.6; }
      else { a += .35 * (w - a); p += .03 * (a - p); t[i] = (a - p) * .42; }
    }
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) { const k = i / x; d[i] = i < x ? t[i] * Math.sqrt(k) + t[n + i] * Math.sqrt(1 - k) : t[i]; }
  }
  return b;
}
// Cuatro acordes de 12 s. Se graban dos vueltas y se usa la segunda, que ya trae la cola de la primera
async function musica() {
  const f = 32000, L = 48, o = new OfflineAudioContext(2, f * L * 2, f), filtro = o.createBiquadFilter();
  filtro.type = 'lowpass'; filtro.frequency.value = 1100; filtro.connect(o.destination);
  const A = [[130.81, 196, 246.94, 329.63], [110, 164.81, 196, 261.63], [87.31, 174.61, 220, 329.63], [98, 146.83, 220, 293.66]];
  for (let j = 0; j < 8; j++) A[j % 4].forEach((h, i) => [-2, 2].forEach(det => {
    const t = j * 12, os = o.createOscillator(), e = o.createGain(), pan = o.createStereoPanner();
    os.type = i ? 'triangle' : 'sine'; os.frequency.value = h; os.detune.value = det * (i + 1); pan.pan.value = det / 5;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(i ? .045 : .09, t + 4 + i * .6); e.gain.setValueAtTime(i ? .045 : .09, t + 9); e.gain.linearRampToValueAtTime(0, t + 15);
    os.connect(e).connect(pan).connect(filtro); os.start(t); os.stop(t + 15.1);
  }));
  const r = await o.startRendering(), b = ctx.createBuffer(2, f * L, f);
  for (let c = 0; c < 2; c++) b.copyToChannel(r.getChannelData(c).subarray(f * L), c);
  return b;
}
function apagar() {
  if (!fuente) return; const v = fuente; fuente = null;
  v.e.gain.cancelScheduledValues(ctx.currentTime); v.e.gain.setTargetAtTime(0, ctx.currentTime, .25); v.n.stop(ctx.currentTime + 1.5);
}
async function poner(id) {
  const yo = ++pedido;
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); vol = ctx.createGain(); vol.gain.value = nivel(); vol.connect(ctx.destination); }
  if (ctx.state !== 'running') ctx.resume();
  apagar(); actual = id; pintar(); if (!id) return;
  s('fc_mus', id);
  const b = listos[id] = listos[id] || await (id === 'suave' ? musica() : ruido(id));
  if (yo !== pedido) return;   // tocó otra opción mientras se preparaba
  const n = ctx.createBufferSource(), e = ctx.createGain(); n.buffer = b; n.loop = true;
  e.gain.value = 0; e.gain.setTargetAtTime(1, ctx.currentTime, .6); n.connect(e).connect(vol); n.start(); fuente = {n, e};
}
const css = document.createElement('style');
css.textContent = `#mus{position:relative}#mus.on::after{content:"";position:absolute;right:2px;top:2px;width:9px;height:9px;border-radius:50%;background:#16a34a}.mp{position:fixed;z-index:50;left:12px;right:12px;top:64px;max-width:420px;margin:auto;background:var(--card);color:var(--tx);border:1px solid var(--bd);border-radius:16px;padding:14px;box-shadow:0 8px 30px #0005}.mp[hidden]{display:none}.mp button{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:2px solid var(--bd);border-radius:12px;padding:10px 12px;margin:0 0 8px}.mp button.si{border-color:var(--go);background:var(--sel)}.mp small{display:block;opacity:.75}.mp label{display:flex;gap:10px;align-items:center;margin-top:4px}.mp input{flex:1;width:auto;min-width:0;margin:0;padding:0;border:0;height:32px;accent-color:var(--go)}`;
document.head.append(css);
const luz = document.getElementById('luz'), bot = document.createElement('button'), pan = document.createElement('div');
bot.id = 'mus'; bot.type = 'button'; bot.textContent = '🎧'; bot.className = luz.className; bot.setAttribute('aria-label', 'Música para concentrarse'); luz.before(bot);
pan.className = 'mp'; pan.hidden = true; document.body.append(pan);
function pintar() {
  bot.classList.toggle('on', !!actual);
  pan.innerHTML = SONIDOS.map(([id, t, d]) => `<button type="button" data-m="${id}" class="${actual === id ? 'si' : ''}" aria-pressed="${actual === id}"><b>${t}</b>${g('fc_mus') === id && !actual ? ' · la última' : ''}<small>${d}</small></button>`).join('') + `${actual ? '<button type="button" data-m="">⏹️ Apagar</button>' : ''}<label>🔉<input type="range" min="0" max="1" step="0.05" value="${nivel()}" aria-label="Volumen">🔊</label>`;
  pan.querySelectorAll('button').forEach(x => x.onclick = () => poner(x.dataset.m === actual ? null : x.dataset.m || null));
  pan.querySelector('input').oninput = e => { s('fc_mus_vol', e.target.value); if (vol) vol.gain.setTargetAtTime(+e.target.value, ctx.currentTime, .05); };
}
bot.onclick = e => { e.stopPropagation(); pan.hidden = !pan.hidden; if (!pan.hidden) pintar(); };
pan.onclick = e => e.stopPropagation();
document.addEventListener('click', () => { pan.hidden = true; });
window.Musica = {get actual() { return actual }, get listos() { return listos }, get ctx() { return ctx }, get vol() { return vol }};
})();

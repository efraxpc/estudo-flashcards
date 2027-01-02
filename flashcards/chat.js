// Chat con Claude dentro de cada card. La clave de Claude vive en el servidor (proyecto cards-chat), nunca aquí.
(() => {
const URL_CHAT = window.CHAT_URL || 'https://chat.efrainguerrero.dev/', HIST = {}, MAX_DUDA = 6000;   // mismo límite que el servidor (cards-chat)
const VOZ = window.SpeechRecognition || window.webkitSpeechRecognition;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Código con colores: comentarios, textos, números, palabras del lenguaje, funciones y parámetros. Todo pasa por esc()
const TOK = /(#[^\n]*|(?<![\w:])\/\/[^\n]*)|("{3}[\s\S]*?(?:"{3}|$)|'{3}[\s\S]*?(?:'{3}|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|\b(\d[\d_]*(?:\.\d+)?)\b|\b(def|class|return|if|elif|else|for|while|in|not|and|or|is|import|from|as|with|try|except|finally|raise|async|await|lambda|yield|pass|break|continue|None|True|False|const|let|var|function|new|null|true|false|resource|variable|output|provider|module|SELECT|FROM|WHERE|INSERT|UPDATE|CREATE|JOIN|ON|AND|OR|LIMIT)\b|([A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)(?==[^=])/g;
const color = s => { let h = '', i = 0; for (const m of s.matchAll(TOK)) { const k = 'csnkfp'[m.slice(1).findIndex(x => x !== undefined)]; h += esc(s.slice(i, m.index)) + `<i class="k${k}">${esc(m[0])}</i>`; i = m.index + m[0].length; } return h + esc(s.slice(i)); };
const LENG = {py: 'Python', python: 'Python', js: 'JavaScript', javascript: 'JavaScript', hcl: 'Terraform', terraform: 'Terraform', bash: 'Terminal', sh: 'Terminal', shell: 'Terminal', yaml: 'YAML', yml: 'YAML', json: 'JSON', sql: 'SQL'};
const bloque = (l, c) => `<div class="cod"><div class="cb"><span>${esc(LENG[l.toLowerCase()] || l || 'Código')}</span><button type="button" data-copia>Copiar</button></div><pre tabindex="0"><code>${color(c)}</code></pre></div>`;
const linea = s => s.split(/(`[^`\n]+`)/).map((x, i) => i % 2 ? `<code>${esc(x.slice(1, -1)).replace(/\*/g, '&#42;')}</code>` : esc(x)).join('').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^[-*] /gm, '• ');
// Los bloques ``` van aparte; si todavía está llegando y no cerró, también se pinta como código
const fmt = s => s.replace(/\r/g, '').split(/^[ \t]*```([\w+-]*)[^\n]*\n([\s\S]*?)(?:\n?^[ \t]*```[ \t]*$|(?![\s\S]))/m).map((x, i, a) => i % 3 === 0 ? linea(i ? x.replace(/^\n+/, '') : x).replace(i < a.length - 1 ? /\n+$/ : /$^/, '') : i % 3 === 2 ? bloque(a[i - 1], x) : '').join('');
const css = document.createElement('style');
css.textContent = `.cht .m{white-space:pre-line;border-radius:14px;padding:12px 14px;margin:0 0 10px;overflow-wrap:anywhere}.cht .u{background:var(--sel);margin-left:32px}.cht .c{background:var(--card);border:1px solid var(--bd)}.cht .e{color:var(--ko);font-size:15px;margin:0 0 10px}
.cht .ch{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}.cht .ch button{background:var(--card);border:2px solid var(--bd);border-radius:20px;padding:9px 14px;color:var(--tx);font-size:15px}.cht form{display:flex;gap:8px;margin:0 0 14px}.cht textarea{flex:1;min-width:0;font:inherit;font-size:16px;padding:12px;border-radius:12px;border:2px solid var(--bd);background:var(--card);color:var(--tx);resize:none}.cht form button{border:0;border-radius:12px;background:var(--go);color:#fff;font-weight:700;padding:0 18px}.cht form .mic{order:1;background:var(--card);border:2px solid var(--bd);padding:0 13px;font-size:20px}.cht form [aria-label=Enviar]{order:2}.cht form .mic.oye{border-color:var(--ko);background:var(--sel)}.cht .av{font-size:14px;margin:-6px 0 12px;color:var(--mu)}.cht .av:empty{display:none}.cht button:disabled{opacity:.5}.cht code{font-family:ui-monospace,Consolas,Menlo,monospace;font-size:.9em;background:var(--bg);border:1px solid var(--bd);border-radius:6px;padding:1px 5px}
.cod{--kc:#5b6472;--ks:#15703a;--kn:#a14a08;--kk:#7e22ce;--kf:#1d4ed8;--kp:#0f6b64;background:var(--bg);border:1px solid var(--bd);border-radius:12px;margin:10px 0;overflow:hidden;white-space:normal}.osc .cod{--kc:#94a3b8;--ks:#86d9a0;--kn:#fdba74;--kk:#d0a2ff;--kf:#7db0ff;--kp:#5eead4}
.cod .cb{display:flex;justify-content:space-between;align-items:center;padding-left:12px;border-bottom:1px solid var(--bd);font-size:13px;color:var(--mu)}.cod .cb button{min-height:40px;padding:0 14px;border:0;background:none;color:var(--t1,var(--go));font-size:14px;font-weight:700}
.cod pre{margin:0;padding:12px;overflow-x:auto;line-height:1.55;tab-size:4}.cod pre code{display:block;width:max-content;min-width:100%;background:none;border:0;padding:0;font-size:14px;white-space:pre;overflow-wrap:normal}.cod i{font-style:normal}.cod .kc{color:var(--kc)}.cod .ks{color:var(--ks)}.cod .kn{color:var(--kn)}.cod .kk{color:var(--kk);font-weight:600}.cod .kf{color:var(--kf)}.cod .kp{color:var(--kp)}`;
document.head.append(css);
async function token(clave) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('chat:' + clave.replace(/=+$/, '')));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Dictado para cualquier cuadro de texto dentro de caja (necesita un .av para los avisos). sigue: qué botón tocar después
const Dictado = (caja, sigue) => {
  let oido = null;
  const callar = () => { if (oido) { const o = oido; oido = null; o.fin(); } };
  // La voz la convierte en texto el navegador, sin costo. Solo se envía a Claude cuando él toca ➤
  // El navegador corta la escucha en cada pausa: se vuelve a encender sola hasta que él toque ⏹️ o pasen 30 s en silencio
  function dictar(t, mic) {
    const r = new VOZ(), av = caja.querySelector('.av'), M = window.Musica, inicio = t.value.trim();
    let msg = '', antes = inicio, seguir = true, voz = Date.now(), arranque = 0, vacias = 0, redes = 0, ultimo = '', oyo = false;
    const musica = v => { if (M && M.vol) M.vol.gain.setTargetAtTime(v, M.ctx.currentTime, .05); };
    const listo = () => t.value.trim() !== inicio ? 'Revisa el texto y toca ' + sigue : 'No te escuché. Toca 🎤 y habla otra vez.';
    const fin = () => {
      seguir = false; r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch {}
      clearInterval(vigia);
      mic.classList.remove('oye'); mic.setAttribute('aria-pressed', 'false'); mic.textContent = '🎤'; av.textContent = msg;
      let v = NaN; try { v = parseFloat(localStorage.getItem('fc_mus_vol')); } catch {} musica(v >= 0 && v <= 1 ? v : .4);
    };
    const parar = () => { seguir = false; msg = msg || listo(); try { r.stop(); } catch {} setTimeout(() => { if (oido && oido.r === r) callar(); }, 1500); };
    const vigia = setInterval(() => {
      if (!caja.isConnected) return callar();   // cambió de card: suelta el micrófono
      if (seguir && Date.now() - voz > 30000) parar();
    }, 200);
    const empezar = () => { antes = t.value.trim(); ultimo = ''; oyo = false; arranque = Date.now(); try { r.start(); } catch { msg = 'No pude iniciar el micrófono.'; callar(); } };
    r.lang = 'es-US'; r.interimResults = true; r.continuous = !/Android/i.test(navigator.userAgent);   // en Android, continuo repite palabras
    r.onresult = e => {
      if (!caja.isConnected) return callar();
      const dicho = [...e.results].map(x => x[0].transcript.trim()).filter(Boolean).join(' ');
      if (!dicho || dicho === ultimo) return;   // Edge manda resultados vacíos en los silencios
      ultimo = dicho; voz = Date.now(); oyo = true; vacias = redes = 0;
      const todo = (antes ? antes + ' ' : '') + dicho;
      t.value = todo.slice(0, MAX_DUDA); t.oninput(); t.scrollTop = t.scrollHeight;
      if (todo.length >= MAX_DUDA && seguir) { msg = 'Llegaste al máximo de texto. Revisa y toca ' + sigue; parar(); }
      else if (!seguir && !msg.startsWith('Llegaste')) msg = listo();
    };
    r.onerror = e => {
      if (e.error === 'no-speech') return;   // solo una pausa
      if (e.error === 'network' && navigator.onLine && ++redes <= 3) return;   // corte pasajero: onend vuelve a encender
      seguir = false;
      msg = {'not-allowed': 'Permite el micrófono en el navegador para dictar.', 'service-not-allowed': 'Este navegador no permite dictar. Usa el micrófono del teclado.', network: 'El dictado necesita internet. Lo que ya dictaste sigue aquí.', 'audio-capture': 'No encontré un micrófono.'}[e.error] || 'Se cortó la escucha. Toca 🎤 para seguir.';
    };
    r.onend = () => {
      if (!oido || oido.r !== r) return;
      if (seguir && !oyo && Date.now() - arranque < 500 && ++vacias >= 5) { seguir = false; msg = 'No pude escuchar. Usa el micrófono del teclado.'; }
      if (!seguir) return callar();
      setTimeout(() => { if (seguir && oido && oido.r === r) empezar(); }, 100);
    };
    oido = {r, fin, parar}; mic.classList.add('oye'); mic.setAttribute('aria-pressed', 'true'); mic.textContent = '⏹️'; av.textContent = 'Te escucho. Puedes hacer pausas; toca ⏹️ al terminar.'; musica(0);
    empezar();
  }
  return { callar, tocar: (t, mic) => oido ? oido.parar() : dictar(t, mic) };
};
window.Dictado = VOZ ? Dictado : null;
// elegida(): letras elegidas, o null si todavía no respondió
// propios: preguntas rápidas de la pantalla, en vez de las de siempre
window.ChatCard = (caja, card, mazo, clave, elegida, propios) => {
  const id = mazo + card.n, H = HIST[id] = HIST[id] || [];
  let ocupado = false;
  const voz = Dictado(caja, '➤'), callar = voz.callar;
  const arr = x => Array.isArray(x) ? x : [x];
  const atajos = () => {
    if (propios) return propios;
    const e = elegida();
    if (!e || !card.correcta) return ['Dame una pista', 'Explícame la pregunta', 'Explícame los términos'];
    const R = arr(card.correcta), mal = e.find(k => !R.includes(k)) || Object.keys(card.opciones_es).find(k => !R.includes(k));
    return ['Explícamelo más fácil', 'Dame un ejemplo con pagos', ...(mal && card.tipo !== 'orden' ? [`¿Por qué no es la ${mal}?`] : [])];
  };
  const pintar = () => {
    callar();
    caja.innerHTML = `<div class="cht"><div class="lab" style="margin:14px 0 8px">💬 PREGÚNTALE A CLAUDE</div><div class="ms" aria-live="polite">${H.map(m => `<div class="m ${m.role === 'user' ? 'u' : 'c'}">${fmt(m.content)}</div>`).join('')}</div><div class="ch">${atajos().map(a => `<button type="button">${esc(a)}</button>`).join('')}</div><form><textarea rows="1" maxlength="${MAX_DUDA}" placeholder="Escribe tu duda" aria-label="Tu duda"></textarea><button aria-label="Enviar">➤</button>${VOZ ? '<button type="button" class="mic" aria-label="Dictar tu duda" aria-pressed="false">🎤</button>' : ''}</form><p class="av" role="status"></p></div>`;
    caja.querySelectorAll('.ch button').forEach(b => b.onclick = () => enviar(b.textContent));
    caja.querySelector('.ms').onclick = ev => { const b = ev.target.closest('[data-copia]'); if (!b) return; const c = b.closest('.cod').querySelector('pre').textContent; navigator.clipboard.writeText(c).then(() => 'Copiado ✓', () => 'No se pudo copiar').then(x => { b.textContent = x; setTimeout(() => { b.textContent = 'Copiar'; }, 1800); }); };
    const t = caja.querySelector('textarea');
    t.oninput = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 4, 160) + 'px'; };
    caja.querySelector('form').onsubmit = ev => { ev.preventDefault(); enviar(t.value); };
    const mic = caja.querySelector('.mic'); if (mic) mic.onclick = () => voz.tocar(t, mic);
  };
  async function enviar(q, quieto) {
    q = q.trim(); if (!q || ocupado) return;
    callar(); caja.querySelector('.av').textContent = '';
    ocupado = true;
    const ms = caja.querySelector('.ms'), corte = new AbortController(), e = elegida(), si = !!(e && card.correcta);
    const burbuja = (c, h) => { const x = document.createElement('div'); x.className = c; x.innerHTML = h; ms.append(x); return x; };
    ms.querySelectorAll('.e').forEach(x => x.remove());
    const mia = burbuja('m u', fmt(q)), suya = burbuja('m c', 'Pensando…');
    const ta = caja.querySelector('textarea'); ta.value = ''; ta.style.height = 'auto';
    caja.querySelectorAll('button').forEach(b => b.disabled = true);
    if (!quieto) suya.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    let txt = '', fin = false;
    try {
      if (!navigator.onLine) throw Error('Sin internet. Las cards funcionan, pero el chat necesita conexión.');
      const r = await fetch(URL_CHAT, {method: 'POST', signal: corte.signal, headers: {'content-type': 'application/json', authorization: 'Bearer ' + await token(clave || '')},
        body: JSON.stringify({pregunta: (card.contexto ? 'Contexto: ' + card.contexto + '\n' : '') + card.pregunta_es, opciones: card.opciones_es, respondida: si, mensajes: [...H.slice(-12), {role: 'user', content: q}],
          ...(si ? {elegida: e.join(', '), correcta: arr(card.correcta).join(', '), por_que: card.por_que, por_que_no: card.por_que_no, recordar: card.recordar} : {})})});
      if (!r.ok) throw Error((await r.json().catch(() => ({}))).error || 'No pude responder. Intenta otra vez.');
      const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '';
      for (;;) {
        const {value, done} = await rd.read(); if (done) break;
        if (!caja.isConnected) { corte.abort(); return; }
        buf += value; const L = buf.split('\n'); buf = L.pop();
        for (const l of L) if (l.startsWith('data:')) {
          const v = JSON.parse(l.slice(5));
          if (v.type === 'content_block_delta' && v.delta.type === 'text_delta') { txt += v.delta.text; suya.innerHTML = fmt(txt); }
          else if (v.type === 'message_stop') fin = true;
          else if (v.type === 'error') throw Error('La respuesta se cortó. Intenta otra vez.');
        }
      }
      if (!fin || !txt) throw Error('La respuesta se cortó. Intenta otra vez.');
      H.push({role: 'user', content: q}, {role: 'assistant', content: txt});
    } catch (x) {
      if (!caja.isConnected) return;
      mia.remove(); suya.remove(); ta.value = q;
      burbuja('e', esc(x instanceof TypeError ? 'No pude conectar con el chat. Intenta otra vez.' : x.message));
    } finally {
      ocupado = false; caja.querySelectorAll('button').forEach(b => b.disabled = false);
    }
  }
  pintar();
  pintar.enviar = q => enviar(q, true);   // sin mover la pantalla
  return pintar;
};
})();

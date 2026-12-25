// Chat con Claude dentro de cada card. La clave de Claude vive en el servidor (proyecto cards-chat), nunca aquí.
(() => {
const URL_CHAT = window.CHAT_URL || 'https://chat.efrainguerrero.dev/', HIST = {};
const VOZ = window.SpeechRecognition || window.webkitSpeechRecognition;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/^[-*] /gm, '• ');
const css = document.createElement('style');
css.textContent = `.cht .m{white-space:pre-line;border-radius:14px;padding:12px 14px;margin:0 0 10px;overflow-wrap:anywhere}.cht .u{background:var(--sel);margin-left:32px}.cht .c{background:var(--card);border:1px solid var(--bd)}.cht .e{color:var(--ko);font-size:15px;margin:0 0 10px}
.cht .ch{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}.cht .ch button{background:var(--card);border:2px solid var(--bd);border-radius:20px;padding:9px 14px;color:var(--tx);font-size:15px}.cht form{display:flex;gap:8px;margin:0 0 14px}.cht textarea{flex:1;min-width:0;font:inherit;font-size:16px;padding:12px;border-radius:12px;border:2px solid var(--bd);background:var(--card);color:var(--tx);resize:none}.cht form button{border:0;border-radius:12px;background:var(--go);color:#fff;font-weight:700;padding:0 18px}.cht form .mic{order:1;background:var(--card);border:2px solid var(--bd);padding:0 13px;font-size:20px}.cht form [aria-label=Enviar]{order:2}.cht form .mic.oye{border-color:var(--ko);background:var(--sel)}.cht .av{font-size:14px;margin:-6px 0 12px;color:var(--mu)}.cht .av:empty{display:none}.cht button:disabled{opacity:.5}.cht code{font-size:.92em}`;
document.head.append(css);
async function token(clave) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('chat:' + clave.replace(/=+$/, '')));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// elegida(): letras elegidas, o null si todavía no respondió
window.ChatCard = (caja, card, mazo, clave, elegida) => {
  const id = mazo + card.n, H = HIST[id] = HIST[id] || [];
  let ocupado = false, oido = null;
  const arr = x => Array.isArray(x) ? x : [x];
  const atajos = () => {
    const e = elegida();
    if (!e || !card.correcta) return ['Dame una pista', 'Explícame la pregunta', 'Explícame los términos'];
    const R = arr(card.correcta), mal = e.find(k => !R.includes(k)) || Object.keys(card.opciones_es).find(k => !R.includes(k));
    return ['Explícamelo más fácil', 'Dame un ejemplo con pagos', ...(mal && card.tipo !== 'orden' ? [`¿Por qué no es la ${mal}?`] : [])];
  };
  const callar = () => { if (oido) { const o = oido; oido = null; o.fin(); } };
  const pintar = () => {
    callar();
    caja.innerHTML = `<div class="cht"><div class="lab" style="margin:14px 0 8px">💬 PREGÚNTALE A CLAUDE</div><div class="ms" aria-live="polite">${H.map(m => `<div class="m ${m.role === 'user' ? 'u' : 'c'}">${fmt(m.content)}</div>`).join('')}</div><div class="ch">${atajos().map(a => `<button type="button">${esc(a)}</button>`).join('')}</div><form><textarea rows="1" maxlength="1500" placeholder="Escribe tu duda" aria-label="Tu duda"></textarea><button aria-label="Enviar">➤</button>${VOZ ? '<button type="button" class="mic" aria-label="Dictar tu duda" aria-pressed="false">🎤</button>' : ''}</form><p class="av" role="status"></p></div>`;
    caja.querySelectorAll('.ch button').forEach(b => b.onclick = () => enviar(b.textContent));
    const t = caja.querySelector('textarea');
    t.oninput = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 4, 160) + 'px'; };
    caja.querySelector('form').onsubmit = ev => { ev.preventDefault(); enviar(t.value); };
    const mic = caja.querySelector('.mic'); if (mic) mic.onclick = () => oido ? oido.r.stop() : dictar(t, mic);
  };
  // La voz la convierte en texto el navegador, sin costo. Solo se envía a Claude cuando él toca ➤
  function dictar(t, mic) {
    const r = new VOZ(), av = caja.querySelector('.av'), antes = t.value.trim(), M = window.Musica;
    let msg = '';
    const musica = v => { if (M && M.vol) M.vol.gain.setTargetAtTime(v, M.ctx.currentTime, .05); };
    const fin = () => {
      r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch {}
      clearInterval(vigia);
      mic.classList.remove('oye'); mic.setAttribute('aria-pressed', 'false'); mic.textContent = '🎤'; av.textContent = msg;
      let v = NaN; try { v = parseFloat(localStorage.getItem('fc_mus_vol')); } catch {} musica(v >= 0 && v <= 1 ? v : .4);
    };
    const vigia = setInterval(() => { if (!caja.isConnected) callar(); }, 200);   // cambió de card: suelta el micrófono
    r.lang = 'es-US'; r.interimResults = true; r.continuous = false;
    r.onresult = e => {
      if (!caja.isConnected) return callar();
      const dicho = [...e.results].map(x => x[0].transcript.trim()).join(' ');
      t.value = ((antes ? antes + ' ' : '') + dicho).slice(0, 1500); t.oninput(); msg = 'Revisa el texto y toca ➤';
    };
    r.onerror = e => { msg = {'not-allowed': 'Permite el micrófono en el navegador para dictar.', 'service-not-allowed': 'Este navegador no permite dictar. Usa el micrófono del teclado.', 'no-speech': 'No te escuché. Toca 🎤 y habla otra vez.', network: 'El dictado necesita internet.', 'audio-capture': 'No encontré un micrófono.'}[e.error] || 'No pude escuchar. Usa el micrófono del teclado.'; };
    r.onend = () => { if (oido && oido.r === r) callar(); };
    oido = {r, fin}; mic.classList.add('oye'); mic.setAttribute('aria-pressed', 'true'); mic.textContent = '⏹️'; av.textContent = 'Te escucho…'; musica(0);
    try { r.start(); } catch { msg = 'No pude iniciar el micrófono.'; callar(); }
  }
  async function enviar(q) {
    q = q.trim(); if (!q || ocupado) return;
    callar(); caja.querySelector('.av').textContent = '';
    ocupado = true;
    const ms = caja.querySelector('.ms'), corte = new AbortController(), e = elegida(), si = !!(e && card.correcta);
    const burbuja = (c, h) => { const x = document.createElement('div'); x.className = c; x.innerHTML = h; ms.append(x); return x; };
    ms.querySelectorAll('.e').forEach(x => x.remove());
    const mia = burbuja('m u', fmt(q)), suya = burbuja('m c', 'Pensando…');
    const ta = caja.querySelector('textarea'); ta.value = ''; ta.style.height = 'auto';
    caja.querySelectorAll('button').forEach(b => b.disabled = true);
    suya.scrollIntoView({behavior: 'smooth', block: 'nearest'});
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
  return pintar;
};
})();

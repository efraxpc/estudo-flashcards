// Responder sin ver las opciones: primero lo dice con sus palabras, después elige, y al final Claude le dice qué faltó.
// En las cards verdes las opciones empiezan ocultas; en las demás es un botón.
window.Recordar = (caja, V, m, auto) => {
  if (!document.getElementById('rc-css')) {
    const s = document.createElement('style'); s.id = 'rc-css';
    s.textContent = '.sinop .op,.sinop .cf,.sinop .en{display:none!important}#rc .big{padding:12px 16px}#rc textarea{min-height:96px}#rc .go{margin:0 0 8px}'; document.head.append(s);
  }
  const abrir = () => { m.visto = 1; V.classList.remove('sinop'); caja.innerHTML = m.txt ? '<div class="box"><span class="lab">🗣️ TU RESPUESTA</span><span id="rct"></span></div>' : ''; if (m.txt) caja.querySelector('#rct').textContent = m.txt; };
  const tapar = () => {
    V.classList.add('sinop');
    caja.innerHTML = `<div class="cht"><div class="lab" style="margin:6px 0 8px">🗣️ RESPONDE CON TUS PALABRAS</div><form><textarea maxlength="4000" placeholder="¿Qué harías y por qué?" aria-label="Tu respuesta"></textarea>${window.Dictado ? '<button type="button" class="mic" aria-label="Dictar tu respuesta" aria-pressed="false">🎤</button>' : ''}</form><p class="av" role="status"></p></div><button class="go" id="rcs">Listo, ver las opciones</button><button class="big" id="rcn"><span>Ver las opciones sin responder</span></button>`;
    const t = caja.querySelector('textarea'), mic = caja.querySelector('.mic'), voz = window.Dictado && window.Dictado(caja, 'Listo'); t.oninput = () => {}; caja.querySelector('form').onsubmit = e => e.preventDefault();
    if (mic) mic.onclick = () => voz.tocar(t, mic);
    caja.querySelector('#rcs').onclick = () => { if (voz) voz.callar(); const x = t.value.trim(); if (!x) { caja.querySelector('.av').textContent = 'Escribe o dicta algo, aunque sea una idea corta.'; return t.focus(); } m.txt = x; abrir(); };
    caja.querySelector('#rcn').onclick = () => { if (voz) voz.callar(); abrir(); };
  };
  if (m.visto) return abrir();
  if (auto) return tapar();
  caja.innerHTML = '<button class="big" id="rcb"><span>🙈 Responder sin ver las opciones</span></button>'; caja.querySelector('#rcb').onclick = tapar;
};
window.Recordar.pide = x => `Antes de ver las opciones respondí con mis palabras: «${x}». Dime primero, en una línea, si la idea es correcta, incompleta o equivocada. Después, qué me faltó y cómo lo diría mejor en una reunión.`;

// Portalito · página legal: pone los datos del titular desde config.js (titular, contacto, nif)
(function () {
  const cfg = window.PORTALITO_CFG || {};
  const limpio = v => String(v || '').trim();
  document.querySelectorAll('[data-cfg]').forEach(el => {
    const v = limpio(cfg[el.dataset.cfg]);
    if (v) {
      if (el.dataset.cfg === 'contacto' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        const a = document.createElement('a'); a.href = 'mailto:' + v; a.textContent = v; el.replaceChildren(a);
      } else el.textContent = v;
    } else if (el.dataset.falta) {
      const s = document.createElement('span'); s.className = 'falta'; s.textContent = '[RELLENAR: ' + el.dataset.falta + ']';
      el.replaceChildren(s);
    }
  });
  // lo opcional (el NIF) solo se enseña si está puesto
  document.querySelectorAll('[data-si]').forEach(el => { el.hidden = !limpio(cfg[el.dataset.si]); });
  // «Volver» vuelve a donde estabas si vienes de Portalito
  const v = document.getElementById('volver');
  v.addEventListener('click', e => {
    if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); }
  });
})();

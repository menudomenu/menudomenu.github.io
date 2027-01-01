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
  // la dirección de la web y quién la aloja, según dónde esté publicada
  const dir = location.host + location.pathname.replace(/[^/]*$/, '');
  document.querySelectorAll('[data-web]').forEach(el => { el.textContent = dir.replace(/\/$/, ''); });
  const h = location.hostname;
  const aloja = /netlify\.app$/.test(h) ? 'Netlify (Estados Unidos)' : /pages\.dev$/.test(h) ? 'Cloudflare Pages (Cloudflare, Estados Unidos)'
    : /vercel\.app$/.test(h) ? 'Vercel (Estados Unidos)' : limpio(cfg.alojamiento) || 'GitHub Pages (GitHub, Estados Unidos)';
  document.querySelectorAll('[data-aloja]').forEach(el => { el.textContent = aloja; });
  // la plataforma de donativos, si la hay
  const plat = /buymeacoffee/i.test(limpio(cfg.kofi)) ? 'Buy Me a Coffee (Estados Unidos)' : 'Ko-fi (Reino Unido)';
  document.querySelectorAll('[data-plataforma]').forEach(el => { el.textContent = plat; });
  // lo opcional (el NIF, los donativos) solo se enseña si está puesto
  document.querySelectorAll('[data-si]').forEach(el => { el.hidden = !limpio(cfg[el.dataset.si]); });
  // «Volver» vuelve a donde estabas si vienes de Portalito
  const v = document.getElementById('volver');
  v.addEventListener('click', e => {
    if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); }
  });
})();

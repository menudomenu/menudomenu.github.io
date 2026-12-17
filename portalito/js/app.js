// Portalito · la app
import * as THREE from '../vendor/three.js';
import { api, DEMO, ahora, misPortales, guardaMio, claveDe, normaliza, formatea } from './api.js';
import { crearEscena } from './escena.js';
import { FORMAS, COLORES, LAZOS, ESTAMPADOS, nuevoRegalo } from './regalos3d.js';
import { REYES, reyesVisibles, viaje, textoRey, DIBUJOS } from './reyes.js';
import { lienzo, PINTURAS, leeFoto } from './dibujo.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const DIA = 86400000;
const CFG = window.PORTALITO_CFG || {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fechaLarga = t => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin espacio */ } }
};
const espera = ms => new Promise(r => setTimeout(r, ms));

// iconos de línea para las formas
const ICONOS = {
  cubo: '<svg viewBox="0 0 24 24"><rect x="5" y="9" width="14" height="11" rx="2"/><path d="M5 13h14M12 9v11M12 9c-1.5-3-5-3.5-5-1.5S10.5 9 12 9c1.5 0 5 .5 5-1.5S13.5 6 12 9"/></svg>',
  alargado: '<svg viewBox="0 0 24 24"><rect x="8" y="6" width="8" height="15" rx="2"/><path d="M12 6v15M8 10h8M12 6c-1-2-3.5-2.5-3.5-1S11 6 12 6c1 0 3.5 0 3.5-1S13 4 12 6"/></svg>',
  achatado: '<svg viewBox="0 0 24 24"><rect x="3" y="12" width="18" height="8" rx="2"/><path d="M12 12v8M3 15.5h18M12 12c-1.5-2.5-5-3-5-1.2S10.5 12 12 12c1.5 0 5 .6 5-1.2S13.5 9.5 12 12"/></svg>',
  pelota: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7"/><path d="M5 13.5h14M12 6.5v14"/></svg>',
  disco: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="11" rx="8" ry="3"/><path d="M4 11v4c0 1.7 3.6 3 8 3s8-1.3 8-3v-4M12 14v4"/></svg>',
  cono: '<svg viewBox="0 0 24 24"><path d="M12 3.5L6 20h12z"/><path d="M8.3 14h7.4M9.7 10h4.6"/></svg>'
};

const est = { portal: null, clave: null, contenidos: null, abiertos: new Set(), reyesVistos: new Set() };
let escena;

// ---------- utilidades ----------
function aviso(html, { magia = false, ms = 4500 } = {}) {
  const d = document.createElement('div');
  d.className = 'aviso-t' + (magia ? ' magia' : '');
  d.innerHTML = html;
  $('#avisos').appendChild(d);
  setTimeout(() => { d.classList.add('sale'); setTimeout(() => d.remove(), 450); }, ms);
  return d;
}
function abre(id) { const d = $(id); if (!d.open) d.showModal(); return d; }
function cierra(id) { const d = $(id); if (d.open) d.close(); }
document.addEventListener('click', e => {
  const c = e.target.closest('[data-cerrar]');
  if (c) c.closest('dialog').close();
  if (e.target.tagName === 'DIALOG') e.target.close();
});
function pantalla(id) { for (const p of $$('.pantalla')) p.hidden = p.id !== id; }
function urlCon(params = {}) {
  const u = new URL(location.origin + location.pathname);
  const q = new URLSearchParams(location.search);
  if (DEMO && q.has('demo')) u.searchParams.set('demo', q.get('demo'));
  if (DEMO && q.has('hoy')) u.searchParams.set('hoy', q.get('hoy'));
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.toString();
}
const enlacePortal = c => urlCon({ p: c });
function faltan(abreT, ya) {
  const d = abreT - ya;
  if (d <= 0) return null;
  if (d < DIA) {
    const h = Math.floor(d / 3600000), m = Math.max(1, Math.floor(d % 3600000 / 60000));
    return `faltan ${h ? h + ' h ' : ''}${m} min`;
  }
  const n = Math.ceil(d / DIA);
  return n === 1 ? 'falta 1 día' : `faltan ${n} días`;
}
const misRegalos = () => new Set(ls.get('portalito-enviados', []));

// ---------- arranque ----------
async function inicio() {
  estrellitas();
  try { escena = crearEscena($('#mundo')); } catch (e) {
    console.error(e);
    $('#cargando').innerHTML = '<p>Tu navegador no puede mostrar la escena en 3D.<br>Prueba con otro navegador o actualízalo.</p>';
    return;
  }
  if (DEMO) $('#modo-prueba').hidden = false;
  const kofi = CFG.kofi !== undefined ? CFG.kofi : 'menudomenu';
  if (/^[A-Za-z0-9_]{2,40}$/.test(kofi || '')) $$('[data-kofi]').forEach(a => { a.href = 'https://ko-fi.com/' + kofi; a.hidden = false; });
  escena.alTocar(tocaRegalo);
  escena.alPasar(pasaRegalo);
  preparaFormularios();
  preparaRegalo();

  const q = new URLSearchParams(location.search);
  const codigo = (q.get('p') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.get('k')) {
    est.clave = formatea(hash.get('k'));
    history.replaceState(null, '', location.pathname + location.search);
  }
  if (codigo) await cargaPortal(codigo);
  else portada();
  setTimeout(() => $('#cargando').classList.add('fuera'), 250);
  setInterval(tictac, 30000);
}

function estrellitas() {
  const c = $('#cielo');
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('i');
    s.style.left = (Math.random() * 100).toFixed(1) + '%';
    s.style.top = (Math.random() * 30).toFixed(1) + '%';
    s.style.animationDelay = (Math.random() * 4).toFixed(2) + 's';
    if (Math.random() < 0.3) s.style.width = s.style.height = '3px';
    c.appendChild(s);
  }
}

function proximoReyes() {
  const y = new Date(ahora()).getFullYear();
  const este = new Date(y, 0, 6).getTime();
  return ahora() < este ? este : new Date(y + 1, 0, 6).getTime();
}

function portada() {
  pantalla('inicio');
  document.title = 'Portalito · Un portal de Belén lleno de regalos';
  escena.encuadre();
  escena.setViaje(viaje(proximoReyes(), ahora()));
  escena.setRegalos([]);
  escena.setReyes(new Set());
  const mios = misPortales().filter(m => !!m.demo === DEMO);
  $('#mis-portales').hidden = !mios.length;
  $('#mis-portales').innerHTML = mios.slice(0, 4)
    .map(m => `<a href="${esc(enlacePortal(m.codigo))}">Portal de ${esc(m.nombre)}</a>`).join('');
}

function preparaFormularios() {
  $('#b-crear').addEventListener('click', () => { abre('#m-crear'); setTimeout(() => $('#i-nombre').focus(), 80); });
  $('#i-nombre').addEventListener('input', e => { $('#v-nombre').textContent = 'Portal de ' + (e.target.value.trim() || 'Lucía'); });
  $('#f-crear').addEventListener('submit', async e => {
    e.preventDefault();
    const b = e.target.querySelector('button[type=submit]'), err = $('#e-crear');
    const nombre = $('#i-nombre').value.trim();
    if (!nombre) return;
    b.disabled = true; b.textContent = 'Abriendo…'; err.hidden = true;
    try {
      const r = await api.crearPortal(nombre);
      guardaMio(r);
      est.clave = r.clave;
      history.pushState(null, '', enlacePortal(r.codigo));
      cierra('#m-crear');
      await cargaPortal(r.codigo);
      setTimeout(() => compartir(true), 900);
    } catch (x) { err.textContent = x.message; err.hidden = false; }
    b.disabled = false; b.textContent = 'Abrir mi portal';
  });

  $('#b-entrar').addEventListener('click', () => { abre('#m-entrar'); setTimeout(() => $('#i-codigo').focus(), 80); });
  $('#f-entrar').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#i-codigo').value.trim();
    const m = v.match(/[?&]p=([a-z0-9]+)/i);
    const c = (m ? m[1] : v).toLowerCase().replace(/[^a-z0-9]/g, '');
    const k = normaliza($('#i-acceso').value);
    if (!c) return;
    location.href = enlacePortal(c) + (k ? '#k=' + k : '');
  });

  $('#b-info').addEventListener('click', () => abre('#m-info'));
  $('#b-invitar').addEventListener('click', () => compartir(false));
  $('#b-regalar').addEventListener('click', () => {
    const p = est.portal;
    if (p && ahora() >= Date.parse(p.abre)) { location.href = urlCon(); return; }
    empiezaRegalo();
  });
  $('#b-copiar').addEventListener('click', () => copia($('#c-enlace').value, 'Enlace copiado'));
  $('#b-copiar2').addEventListener('click', () => copia($('#c-acceso').textContent, 'Código copiado. Guárdalo bien.'));
  addEventListener('popstate', () => location.reload());
}

async function copia(texto, msg) {
  try { await navigator.clipboard.writeText(texto); } catch (e) {
    const t = document.createElement('textarea');
    t.value = texto; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
  }
  aviso(msg, { ms: 2200 });
}

function compartir(recien) {
  const p = est.portal;
  if (!p) return;
  const url = enlacePortal(p.codigo);
  const msg = `He abierto mi portal de Belén. ¿Me dejas un regalo? Una carta, un dibujo o una foto. Se abre el 6 de enero: ${url}`;
  $('#c-enlace').value = url;
  $('#c-titulo').textContent = recien ? 'Tu portal está listo' : 'Invita a tu gente';
  $('#c-acceso-caja').hidden = !est.clave;
  $('#c-acceso').textContent = formatea(est.clave || '');
  $('#b-wa').href = 'https://wa.me/?text=' + encodeURIComponent(msg);
  const bc = $('#b-compartir');
  bc.hidden = !navigator.share;
  bc.onclick = () => navigator.share({ title: 'Portal de ' + p.nombre, text: msg.replace(url, '').trim(), url }).catch(() => {});
  abre('#m-compartir');
}

// ---------- un portal ----------
async function cargaPortal(codigo) {
  if (!est.clave) est.clave = claveDe(codigo);
  let p;
  try { p = await api.verPortal(codigo, est.clave); } catch (x) {
    pantalla('noexiste');
    $('#noexiste h1').textContent = 'Algo ha fallado.';
    $('#noexiste .texto').textContent = x.message;
    escena.encuadre();
    return;
  }
  if (!p) { pantalla('noexiste'); escena.encuadre(); return; }
  if (!p.dueno) {
    if (est.clave) aviso('Ese código de acceso no es de este portal. Entras como visitante.');
    est.clave = null;
  } else guardaMio({ codigo: p.codigo, clave: formatea(est.clave), nombre: p.nombre });
  est.portal = p;
  est.abiertos = new Set(ls.get('portalito-abiertos-' + p.codigo, []));
  est.reyesVistos = new Set(ls.get('portalito-reyes-' + p.codigo, []));
  pantalla('portal');
  escena.encuadre();
  document.title = `Portal de ${p.nombre} · Portalito`;
  $('#p-titulo').textContent = `Portal de ${p.nombre}`;
  escena.setRegalos(p.regalos, est.abiertos);
  $$('.f-abre').forEach(b => b.textContent = fechaLarga(Date.parse(p.abre)));
  $$('.r-para').forEach(b => b.textContent = p.nombre);
  abiertoAntes = ahora() >= Date.parse(p.abre);
  actualizaPortal(true);
}

function actualizaPortal(primera = false) {
  const p = est.portal;
  if (!p) return;
  const t = ahora(), abreT = Date.parse(p.abre), abierto = t >= abreT, n = p.regalos.length;
  const regalos = n === 1 ? '1 regalo' : `${n} regalos`;
  $('#p-info').textContent = abierto
    ? `Ya es Día de Reyes · ${regalos}`
    : `Se abre el ${fechaLarga(abreT)} · ${faltan(abreT, t)} · ${regalos}`;
  escena.setViaje(viaje(abreT, t));

  const vis = reyesVisibles(abreT, t);
  const nuevos = new Set([...vis].filter(id => !est.reyesVistos.has(id)));
  escena.setReyes(vis, est.abiertos, nuevos);
  if (nuevos.size) {
    const frases = {
      melchor: 'Esta noche alguien ha dejado algo dorado junto al pesebre. Y hay huellas de camello en la arena.',
      gaspar: 'Huele a incienso. ¿Ha pasado alguien más por el portal?',
      baltasar: 'Ha aparecido un tercer regalo. Los camellos ya casi han llegado.'
    };
    const ultimo = ['baltasar', 'gaspar', 'melchor'].find(id => nuevos.has(id));
    const frase = nuevos.size > 1
      ? 'Mientras no mirabas, alguien ha dejado unos regalos junto al pesebre. Y hay huellas de camello en la arena.'
      : frases[ultimo];
    setTimeout(() => aviso(frase, { magia: true, ms: 7500 }), primera ? 1800 : 200);
    for (const id of nuevos) est.reyesVistos.add(id);
    ls.set('portalito-reyes-' + p.codigo, [...est.reyesVistos]);
  }

  const bReg = $('#b-regalar'), bInv = $('#b-invitar');
  bInv.hidden = !p.dueno || abierto;
  if (abierto) {
    bReg.hidden = p.dueno;
    bReg.classList.remove('claro');
    bReg.textContent = 'Abrir mi propio portal';
    $('#p-pista').textContent = p.dueno ? 'Toca cada regalo para abrirlo' : `${p.nombre} ya está abriendo sus regalos`;
  } else {
    bReg.hidden = false;
    bReg.textContent = 'Dejar un regalo';
    bReg.classList.toggle('claro', !!p.dueno);
    bInv.classList.toggle('claro', !p.dueno);
    $('#p-pista').textContent = n
      ? 'Toca un regalo para ver de quién es · arrastra para girar'
      : (p.dueno ? 'Comparte tu enlace para que te dejen regalos' : 'Sé la primera persona en dejar un regalo');
  }
}

let abiertoAntes = null;
function tictac() {
  const p = est.portal;
  if (!p) return;
  const ya = ahora() >= Date.parse(p.abre);
  if (abiertoAntes === false && ya) aviso('Ya es Día de Reyes. Puedes abrir tus regalos.', { magia: true, ms: 8000 });
  abiertoAntes = ya;
  actualizaPortal();
}

// ---------- tocar regalos ----------
function pasaRegalo(g, e) {
  const gl = $('#globo');
  if (!g || !e) { gl.hidden = true; return; }
  gl.textContent = g.rey ? `De: ${REYES[g.id].nombre}` : `De: ${g.de}`;
  gl.style.left = e.clientX + 'px';
  gl.style.top = (e.clientY - 14) + 'px';
  gl.hidden = false;
}

async function tocaRegalo(g) {
  $('#globo').hidden = true;
  if (!g || !est.portal) return;
  const p = est.portal, abreT = Date.parse(p.abre), t = ahora(), abierto = t >= abreT;
  const v = $('#v-cuerpo');

  if (!abierto) {
    const f = faltan(abreT, t);
    const cuenta = `<p class="cuenta">${esc(f.charAt(0).toUpperCase() + f.slice(1))}</p><p class="sub">Se abrirá el ${esc(fechaLarga(abreT))}.</p>`;
    if (g.rey) {
      const r = REYES[g.id];
      v.innerHTML = `<span class="etiqueta">Regalo misterioso</span><h2>Un regalo de ${r.nombre}</h2>
        <p class="sub">Nadie lo vio llegar. Apareció de noche junto al pesebre, al lado de unas huellas de camello.</p>${cuenta}`;
    } else {
      const mio = misRegalos().has(String(g.id));
      v.innerHTML = `<span class="etiqueta">${esc(FORMAS[g.forma]?.nombre || 'Regalo')}</span><h2>Un regalo de ${esc(g.de)}</h2>
        <p class="sub">${mio ? 'Este lo dejaste tú.' : 'Está muy bien envuelto. No se puede ver lo que hay dentro, todavía.'}</p>${cuenta}
        ${p.dueno ? '<button class="enlace-quitar" id="v-quitar">Retirar este regalo</button>' : ''}`;
      const q = $('#v-quitar');
      if (q) q.onclick = async () => {
        if (!confirm(`¿Seguro que quieres retirar el regalo de ${g.de}? No se puede deshacer.`)) return;
        try {
          await api.quitarRegalo(p.codigo, est.clave, g.id);
          p.regalos = p.regalos.filter(x => x.id !== g.id);
          escena.setRegalos(p.regalos, est.abiertos);
          actualizaPortal();
          cierra('#m-ver');
          aviso('Regalo retirado');
        } catch (x) { aviso(esc(x.message)); }
      };
    }
    escena.celebrar(g.id);
    abre('#m-ver');
    return;
  }

  if (!p.dueno) {
    v.innerHTML = `<h2>Es para ${esc(p.nombre)}</h2><p class="sub">Solo quien abrió el portal puede abrir sus regalos.</p>
      <a class="btn" href="${esc(urlCon())}">Abrir mi propio portal</a>`;
    abre('#m-ver');
    return;
  }

  if (g.rey) {
    escena.abrir(g.id); marcaAbierto(g.id);
    await espera(650);
    const r = REYES[g.id];
    v.innerHTML = `<span class="etiqueta">De: ${r.nombre}</span><div class="dibujo-rey">${DIBUJOS[g.id]}</div>
      <h2 class="centrado">${r.regalo}</h2><div class="carta">${esc(textoRey(g.id, p.nombre, p.codigo))}</div><p class="firma">${r.nombre}</p>`;
    abre('#m-ver');
    return;
  }

  try {
    if (!est.contenidos) {
      const l = await api.abrirRegalos(p.codigo, est.clave);
      est.contenidos = new Map(l.map(x => [x.id, x]));
    }
  } catch (x) { aviso(esc(x.message)); return; }
  const c = est.contenidos.get(g.id) || {};
  escena.abrir(g.id); marcaAbierto(g.id);
  await espera(650);
  const img = c.imagen && /^data:image\/(jpeg|png|webp);base64,/.test(c.imagen)
    ? `<img class="foto-regalo" src="${c.imagen}" alt="${g.tipo === 'dibujo' ? 'Dibujo' : 'Foto'} de ${esc(g.de)}">` : '';
  v.innerHTML = `<span class="etiqueta">De: ${esc(g.de)}</span>${img}${c.texto ? `<div class="carta">${esc(c.texto)}</div>` : ''}<p class="firma">${esc(g.de)}</p>`;
  abre('#m-ver');
}
function marcaAbierto(id) {
  est.abiertos.add(id);
  ls.set('portalito-abiertos-' + est.portal.codigo, [...est.abiertos]);
}

// ---------- dejar un regalo ----------
const borrador = { tipo: 'texto', forma: 'cubo', color: COLORES[0], lazo: LAZOS[0], estampado: 'liso', imagen: null };
let pizarra, vista, faseActual = 1;

function preparaRegalo() {
  const d = $('#m-regalo');
  $$('.seg').forEach(b => b.addEventListener('click', () => {
    borrador.tipo = b.dataset.tipo;
    $$('.seg').forEach(x => x.classList.toggle('activo', x === b));
    $$('.tipo').forEach(x => x.hidden = x.dataset.tipo !== borrador.tipo);
    $('.nota-img').hidden = borrador.tipo === 'texto';
    $('#e-fase1').hidden = true;
  }));
  $('#r-texto').addEventListener('input', e => { $('#r-cont').textContent = e.target.value.length; });

  pizarra = lienzo($('#r-lienzo'));
  $('#r-pinturas').innerHTML = PINTURAS.map((c, i) => `<button style="background:${c}" data-c="${c}" class="${i ? '' : 'activo'}" aria-label="Color ${c}"></button>`).join('');
  $('#r-pinturas').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    pizarra.color(b.dataset.c);
    $$('#r-pinturas button').forEach(x => x.classList.toggle('activo', x === b));
  });
  $$('.grosores [data-g]').forEach(b => b.addEventListener('click', () => {
    pizarra.grosor(+b.dataset.g);
    $$('.grosores [data-g]').forEach(x => x.classList.toggle('activo', x === b));
  }));
  pizarra.grosor(9);
  $('#r-deshacer').addEventListener('click', () => pizarra.deshacer());
  $('#r-borrar').addEventListener('click', () => pizarra.borrar());

  $('#r-foto').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    $('#r-foto-txt').textContent = 'Preparando…';
    try {
      borrador.imagen = await leeFoto(f);
      const im = $('#r-foto-ver'); im.src = borrador.imagen; im.hidden = false;
      $('#r-foto-txt').textContent = 'Toca para cambiarla';
      $('#e-fase1').hidden = true;
    } catch (x) { $('#r-foto-txt').textContent = 'Elige una foto o una imagen'; muestraError('#e-fase1', x.message); }
  });

  $('#r-formas').innerHTML = Object.entries(FORMAS).map(([k, f]) => `<button data-f="${k}" class="${k === borrador.forma ? 'activo' : ''}">${ICONOS[k] || ''}<span>${f.nombre}</span></button>`).join('');
  $('#r-colores').innerHTML = COLORES.map(c => `<button style="background:${c}" data-c="${c}" class="${c === borrador.color ? 'activo' : ''}" aria-label="Papel ${c}"></button>`).join('');
  $('#r-lazos').innerHTML = LAZOS.map(c => `<button style="background:${c}" data-c="${c}" class="${c === borrador.lazo ? 'activo' : ''}" aria-label="Lazo ${c}"></button>`).join('');
  $('#r-estampados').innerHTML = Object.entries(ESTAMPADOS).map(([k, n]) => `<button data-e="${k}" class="${k === borrador.estampado ? 'activo' : ''}">${n}</button>`).join('');
  const elige = (sel, attr, campo) => $(sel).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    borrador[campo] = b.dataset[attr];
    $$(sel + ' button').forEach(x => x.classList.toggle('activo', x === b));
    if (campo === 'forma') $('#r-forma-n').textContent = FORMAS[borrador.forma].nombre;
    if (vista) vista.pon(borrador);
  });
  elige('#r-formas', 'f', 'forma');
  elige('#r-colores', 'c', 'color');
  elige('#r-lazos', 'c', 'lazo');
  elige('#r-estampados', 'e', 'estampado');

  d.addEventListener('click', e => {
    if (e.target.closest('[data-sig]')) siguiente();
    if (e.target.closest('[data-ant]')) fase(faseActual - 1);
  });
  $('#r-enviar').addEventListener('click', enviaRegalo);
  $('#r-de').addEventListener('keydown', e => { if (e.key === 'Enter') enviaRegalo(); });
  d.addEventListener('close', () => { if (vista) vista.para(); });
}

function fase(n) {
  faseActual = n;
  $('#r-paso').textContent = `Paso ${n} de 3`;
  $$('#m-regalo .fase').forEach(f => f.hidden = +f.dataset.fase !== n);
  if (n === 2) {
    if (!vista) vista = vistaPrevia($('#r-vista'));
    vista.pon(borrador); vista.sigue();
  } else if (vista) vista.para();
  if (n === 3) setTimeout(() => $('#r-de').focus(), 50);
}
function muestraError(sel, m) { const e = $(sel); e.textContent = m; e.hidden = false; }
function siguiente() {
  if (faseActual === 1) {
    $('#e-fase1').hidden = true;
    if (borrador.tipo === 'texto' && !$('#r-texto').value.trim()) return muestraError('#e-fase1', 'Escribe algo antes de envolverlo.');
    if (borrador.tipo === 'dibujo' && pizarra.vacio()) return muestraError('#e-fase1', 'El lienzo está en blanco.');
    if (borrador.tipo === 'foto' && !borrador.imagen) return muestraError('#e-fase1', 'Elige una foto primero.');
  }
  fase(faseActual + 1);
}
function empiezaRegalo() {
  fase(1);
  $('#r-de').value = ls.get('portalito-mi-nombre', '');
  $('#e-fase3').hidden = true;
  abre('#m-regalo');
}

async function enviaRegalo() {
  const p = est.portal, b = $('#r-enviar');
  if (b.disabled) return;
  const de = $('#r-de').value.trim();
  if (!de) return muestraError('#e-fase3', 'Pon tu nombre (o un mote) para la etiqueta.');
  let imagen = null, texto = '';
  try {
    if (borrador.tipo === 'texto') texto = $('#r-texto').value.trim();
    else {
      texto = $('#r-nota').value.trim();
      imagen = borrador.tipo === 'dibujo' ? pizarra.exporta() : borrador.imagen;
    }
  } catch (x) { return muestraError('#e-fase3', x.message); }
  b.disabled = true; b.textContent = 'Envolviendo…';
  try {
    const g = { de, tipo: borrador.tipo, texto, imagen, forma: borrador.forma, color: borrador.color, lazo: borrador.lazo, estampado: borrador.estampado };
    const r = await api.dejarRegalo(p.codigo, g);
    const nuevo = { id: r.id, de, tipo: g.tipo, forma: g.forma, color: g.color, lazo: g.lazo, estampado: g.estampado, creado: new Date(ahora()).toISOString() };
    p.regalos.push(nuevo);
    ls.set('portalito-mi-nombre', de);
    ls.set('portalito-enviados', [...misRegalos(), String(r.id)].slice(-200));
    cierra('#m-regalo');
    escena.soltarRegalo(nuevo, p.regalos.length - 1);
    actualizaPortal();
    $('#r-texto').value = ''; $('#r-cont').textContent = '0'; $('#r-nota').value = '';
    pizarra.borrar();
    borrador.imagen = null; $('#r-foto-ver').hidden = true; $('#r-foto').value = '';
    $('#r-foto-txt').textContent = 'Elige una foto o una imagen';
    setTimeout(() => aviso(`Tu regalo ya está junto al pesebre. ${esc(p.nombre)} lo abrirá el ${esc(fechaLarga(Date.parse(p.abre)))}.`, { magia: true }), 900);
    if (!p.dueno && !misPortales().some(m => !!m.demo === DEMO)) {
      setTimeout(() => aviso(`¿Y tú? <a href="${esc(urlCon())}">Abre tu propio portal</a>`, { ms: 9000 }), 5600);
    }
  } catch (x) { muestraError('#e-fase3', x.message); }
  b.disabled = false; b.textContent = 'Dejarlo en el portal';
}

// mini escena para ver el regalo mientras se envuelve
function vistaPrevia(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.shadowMap.enabled = true;
  const s = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  s.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  s.environmentIntensity = 0.6;
  const c = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  c.position.set(0, 1.7, 4.3); c.lookAt(0, 0.45, 0);
  s.add(new THREE.HemisphereLight('#ecebff', '#e6cfa3', 0.8));
  const d = new THREE.DirectionalLight('#fff2e0', 1.8);
  d.position.set(2, 4, 3); d.castShadow = true; s.add(d);
  const suelo = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 64), new THREE.MeshStandardMaterial({ color: '#e8d4ab', roughness: 0.95 }));
  suelo.position.y = -0.03; suelo.receiveShadow = true; s.add(suelo);
  let g = null, vivo = false;
  const t0 = performance.now();
  function frame() {
    if (!vivo) return;
    const w = canvas.clientWidth, h = canvas.clientHeight || w;
    if (w && canvas.width !== Math.round(w * r.getPixelRatio())) { r.setSize(w, h, false); c.aspect = w / h; c.updateProjectionMatrix(); }
    if (g) g.rotation.y = (performance.now() - t0) / 1800;
    r.render(s, c);
    requestAnimationFrame(frame);
  }
  return {
    pon(b) {
      if (g) s.remove(g);
      g = nuevoRegalo(b);
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      const k = 0.9 / Math.max(0.7, g.userData.alto || 0.7);
      g.scale.setScalar(Math.min(1.25, k));
      s.add(g);
    },
    sigue() { if (!vivo) { vivo = true; frame(); } },
    para() { vivo = false; }
  };
}

inicio();

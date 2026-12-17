// Portalito · la app
import * as THREE from '../vendor/three.js';
import { api, DEMO, ahora, misPortales, guardaMio, claveDe } from './api.js';
import { crearEscena } from './escena.js';
import { FORMAS, COLORES, LAZOS, ESTAMPADOS, nuevoRegalo } from './regalos3d.js';
import { REYES, reyesVisibles, viaje, textoRey, DIBUJOS } from './reyes.js';
import { lienzo, PINTURAS, leeFoto } from './dibujo.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const DIA = 86400000;
const CFG = window.PORTALITO_CFG || {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fechaLarga = t => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* */ } } };

const est = { portal: null, clave: null, contenidos: null, abiertos: new Set(), timer: null, reyesVistos: new Set() };
let escena;

// ---------- utilidades de interfaz ----------
function aviso(html, { magia = false, ms = 4200 } = {}) {
  const d = document.createElement('div');
  d.className = 'aviso-t' + (magia ? ' magia' : ''); d.innerHTML = html;
  $('#avisos').appendChild(d);
  setTimeout(() => { d.classList.add('sale'); setTimeout(() => d.remove(), 450); }, ms);
  return d;
}
function abre(id) { const d = $(id); if (!d.open) d.showModal(); return d; }
function cierra(id) { const d = $(id); if (d.open) d.close(); }
document.addEventListener('click', e => {
  const c = e.target.closest('[data-cerrar]'); if (c) c.closest('dialog').close();
  if (e.target.tagName === 'DIALOG') e.target.close(); // tocar fuera
});
function pantalla(id) { for (const p of $$('.pantalla')) p.hidden = p.id !== id; }

// en modo prueba conservamos ?demo y ?hoy en los enlaces
function urlCon(params = {}) {
  const u = new URL(location.origin + location.pathname);
  const q = new URLSearchParams(location.search);
  if (DEMO && q.has('demo')) u.searchParams.set('demo', q.get('demo'));
  if (DEMO && q.has('hoy')) u.searchParams.set('hoy', q.get('hoy'));
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.toString();
}
const enlacePortal = c => urlCon({ p: c });
const enlaceSecreto = (c, k) => enlacePortal(c) + '#k=' + k;

function textoCuenta(abreT, ya) {
  const d = abreT - ya;
  if (d <= 0) return '👑 ¡Ya es Día de Reyes!';
  if (d < DIA) { const h = Math.floor(d / 3600000), m = Math.max(1, Math.floor(d % 3600000 / 60000)); return `⏳ Se abre en ${h ? h + ' h ' : ''}${m} min`; }
  const n = Math.ceil(d / DIA);
  return `🗓️ Se abre en ${n} día${n === 1 ? '' : 's'}`;
}
const nombreForma = f => (FORMAS[f] || FORMAS.cubo).nombre.toLowerCase();

// ---------- arranque ----------
async function inicio() {
  try { escena = crearEscena($('#mundo')); } catch (e) {
    $('#cargando').innerHTML = '<p>Tu navegador no puede mostrar la escena en 3D 😢<br>Prueba con otro navegador o actualízalo.</p>'; return;
  }
  try { await Promise.race([document.fonts.load('700 60px Fredoka'), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* */ }
  if (DEMO) $('#modo-prueba').hidden = false;
  if (CFG.kofi) { const k = $('#kofi'); k.hidden = false; k.href = 'https://ko-fi.com/' + encodeURIComponent(CFG.kofi); }
  escena.alTocar(tocaRegalo);
  escena.alPasar(pasaRegalo);
  preparaFormularios();
  preparaRegalo();

  const q = new URLSearchParams(location.search);
  const codigo = (q.get('p') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.get('k')) { est.clave = hash.get('k'); history.replaceState(null, '', location.pathname + location.search); }
  if (codigo) await cargaPortal(codigo);
  else portada();
  setTimeout(() => $('#cargando').classList.add('fuera'), 300);
  est.timer = setInterval(tictac, 30000);
}

function portada() {
  pantalla('inicio');
  escena.encuadre('inicio');
  document.title = 'Portalito · Abre tu portal de Belén';
  escena.setNombre('Tu portal');
  const proximo = new Date(ahora()); const y = proximo.getFullYear();
  const reyes = ahora() < new Date(y, 0, 6).getTime() ? new Date(y, 0, 6).getTime() : new Date(y + 1, 0, 6).getTime();
  escena.setViaje(viaje(reyes, ahora()));
  escena.setRegalos([]); escena.setReyes(new Set());
  const mios = misPortales().filter(m => !!m.demo === DEMO);
  $('#mis-portales').hidden = !mios.length;
  $('#lista-mios').innerHTML = mios.map(m => `<li><a href="${esc(enlacePortal(m.codigo))}">Portal de ${esc(m.nombre)} <small>${esc(m.codigo)} →</small></a></li>`).join('');
}

function preparaFormularios() {
  $('#f-crear').addEventListener('submit', async e => {
    e.preventDefault();
    const b = e.target.querySelector('button'), err = $('#e-crear');
    const nombre = $('#i-nombre').value.trim();
    if (!nombre) return;
    b.disabled = true; b.textContent = 'Abriendo…'; err.hidden = true;
    try {
      const r = await api.crearPortal(nombre);
      guardaMio(r);
      est.clave = r.clave;
      history.pushState(null, '', enlacePortal(r.codigo));
      await cargaPortal(r.codigo);
      setTimeout(() => compartir(true), 900);
    } catch (x) { err.textContent = x.message; err.hidden = false; }
    b.disabled = false; b.textContent = 'Abrir mi portal';
  });
  $('#f-codigo').addEventListener('submit', e => {
    e.preventDefault();
    const c = $('#i-codigo').value.trim().toLowerCase().replace(/^.*[?&]p=/, '').replace(/[^a-z0-9]/g, '');
    if (c) location.href = enlacePortal(c);
  });
  $('#b-info').addEventListener('click', () => abre('#m-info'));
  $('#b-invitar').addEventListener('click', () => compartir(false));
  $('#b-regalar').addEventListener('click', () => {
    const p = est.portal;
    if (p && ahora() >= Date.parse(p.abre)) { location.href = urlCon(); return; }
    empiezaRegalo();
  });
  $('#b-copiar').addEventListener('click', () => copia('#c-enlace', '¡Enlace copiado! 📋'));
  $('#b-copiar2').addEventListener('click', () => copia('#c-secreto', 'Enlace secreto copiado 🔑 Guárdalo bien'));
  addEventListener('popstate', () => location.reload());
}
async function copia(sel, msg) {
  const i = $(sel);
  try { await navigator.clipboard.writeText(i.value); } catch (e) { i.select(); document.execCommand('copy'); }
  aviso(msg, { ms: 2200 });
}

function compartir(recien) {
  const p = est.portal; if (!p) return;
  const url = enlacePortal(p.codigo);
  const msg = `⭐ He abierto mi portal de Belén. ¿Me dejas un regalo? Una carta, un dibujo o una foto… Se abrirá el 6 de enero 👑 ${url}`;
  $('#c-enlace').value = url;
  $('#c-secreto').value = est.clave ? enlaceSecreto(p.codigo, est.clave) : '';
  $('#m-compartir .secreto').hidden = !est.clave;
  $('#m-compartir h2').textContent = recien ? '¡Tu portal está listo! ⭐' : 'Invita a tu gente ⭐';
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
  try { p = await api.verPortal(codigo, est.clave); }
  catch (x) { pantalla('noexiste'); $('#noexiste h1').textContent = 'Uy, algo ha fallado'; $('#noexiste .texto').textContent = x.message; return; }
  if (!p) { pantalla('noexiste'); escena.setNombre(''); return; }
  if (!p.dueno) est.clave = null;
  else guardaMio({ codigo: p.codigo, clave: est.clave, nombre: p.nombre });
  est.portal = p;
  est.abiertos = new Set(ls.get('portalito-abiertos-' + p.codigo, []));
  est.reyesVistos = new Set(ls.get('portalito-reyes-' + p.codigo, []));
  pantalla('portal');
  escena.encuadre('portal');
  document.title = `Portal de ${p.nombre} · Portalito`;
  $('#p-titulo').textContent = `Portal de ${p.nombre}`;
  escena.setNombre(`Portal de ${p.nombre}`);
  escena.setRegalos(p.regalos, est.abiertos);
  $$('.f-abre').forEach(b => b.textContent = fechaLarga(Date.parse(p.abre)).replace(/ de \d{4}$/, ''));
  $$('.r-para').forEach(b => b.textContent = p.nombre);
  actualizaPortal(true);
}

function actualizaPortal(primera = false) {
  const p = est.portal; if (!p) return;
  const t = ahora(), abreT = Date.parse(p.abre), abierto = t >= abreT;
  const cuenta = $('#p-cuenta');
  cuenta.textContent = textoCuenta(abreT, t); cuenta.classList.toggle('dia', abierto);
  const n = p.regalos.length;
  $('#p-num').textContent = `🎁 ${n} regalo${n === 1 ? '' : 's'}`;
  escena.setViaje(viaje(abreT, t));
  // los Reyes
  const vis = reyesVisibles(abreT, t);
  const nuevos = new Set([...vis].filter(id => !est.reyesVistos.has(id)));
  escena.setReyes(vis, est.abiertos, nuevos);
  if (nuevos.size) {
    const frases = {
      melchor: '✨ Esta noche alguien ha dejado algo dorado junto al pesebre… y hay huellas de camello en la arena.',
      gaspar: '✨ Huele a incienso… ¿ha pasado alguien más por el portal?',
      baltasar: '✨ Ha aparecido un tercer regalo. Los camellos ya casi han llegado…'
    };
    const ultimo = ['baltasar', 'gaspar', 'melchor'].find(id => nuevos.has(id));
    const frase = nuevos.size > 1 ? '✨ Mientras no mirabas, alguien ha dejado unos regalos junto al pesebre… y hay huellas de camello en la arena.' : frases[ultimo];
    setTimeout(() => aviso(frase, { magia: true, ms: 7000 }), primera ? 1600 : 200);
    for (const id of nuevos) est.reyesVistos.add(id);
    ls.set('portalito-reyes-' + p.codigo, [...est.reyesVistos]);
  }
  // botones y pistas
  const bReg = $('#b-regalar'), bInv = $('#b-invitar');
  bInv.hidden = !p.dueno || abierto;
  if (abierto) {
    bReg.textContent = p.dueno ? '⭐ Abrir otro portal' : '⭐ Abrir mi propio portal';
    bReg.hidden = p.dueno;
    $('#p-pista').textContent = p.dueno ? 'Toca cada regalo para abrirlo ✨' : `${p.nombre} ya está abriendo sus regalos 🎉`;
  } else {
    bReg.hidden = false; bReg.textContent = '🎁 Dejar un regalo';
    bReg.classList.toggle('principal', !p.dueno); bInv.classList.toggle('principal', p.dueno);
    bReg.classList.toggle('secundario', p.dueno);
    $('#p-pista').textContent = p.dueno
      ? (n ? 'Toca un regalo para ver de quién es · arrastra para mirar alrededor' : 'Comparte tu enlace para que te dejen regalos')
      : 'Toca un regalo para ver de quién es · arrastra para mirar alrededor';
  }
}

let abiertoAntes = null;
function tictac() {
  const p = est.portal; if (!p) return;
  const ya = ahora() >= Date.parse(p.abre);
  if (abiertoAntes === false && ya) aviso('👑 ¡Ya es Día de Reyes! Puedes abrir tus regalos', { magia: true, ms: 8000 });
  abiertoAntes = ya;
  actualizaPortal();
}

// ---------- tocar regalos ----------
function pasaRegalo(g, e) {
  const gl = $('#globo');
  if (!g || !e) { gl.hidden = true; return; }
  gl.textContent = g.rey ? `De: ${REYES[g.id].nombre} ✨` : `De: ${g.de}`;
  gl.style.left = e.clientX + 'px'; gl.style.top = (e.clientY - 16) + 'px'; gl.hidden = false;
}

const misRegalos = () => new Set(ls.get('portalito-enviados', []));

async function tocaRegalo(g) {
  $('#globo').hidden = true;
  if (!g || !est.portal) return;
  const p = est.portal, abreT = Date.parse(p.abre), t = ahora(), abierto = t >= abreT;
  const v = $('#v-cuerpo');
  if (!abierto) {
    if (g.rey) {
      const r = REYES[g.id];
      v.innerHTML = `<span class="etiqueta">✨ Regalo misterioso</span><h2>Un regalo de ${r.nombre}</h2>
        <p>Nadie lo vio llegar. Apareció de noche junto al pesebre, al lado de unas huellas de camello…</p>
        <div class="cuenta-grande">${esc(textoCuenta(abreT, t).replace(/^\S+ /, ''))}</div>
        <p class="mini">Solo ${esc(p.nombre)} podrá abrirlo el ${esc(fechaLarga(abreT))}.</p>`;
    } else {
      const mio = misRegalos().has(String(g.id));
      v.innerHTML = `<span class="etiqueta">🎁 ${esc(FORMAS[g.forma]?.nombre || 'Regalo')}</span><h2>Un regalo de ${esc(g.de)}</h2>
        ${mio ? '<p>Este lo dejaste tú 💛</p>' : `<p>Tiene forma de ${esc(nombreForma(g.forma))} y está muy bien envuelto. No se puede ver lo que hay dentro… todavía.</p>`}
        <div class="cuenta-grande">${esc(textoCuenta(abreT, t).replace(/^\S+ /, ''))}</div>
        <p class="mini">Se abrirá el ${esc(fechaLarga(abreT))}.</p>
        ${p.dueno ? '<button class="enlace-quitar" id="v-quitar">Retirar este regalo</button>' : ''}`;
      const q = $('#v-quitar');
      if (q) q.onclick = async () => {
        if (!confirm(`¿Seguro que quieres retirar el regalo de ${g.de}? No se puede deshacer.`)) return;
        try { await api.quitarRegalo(p.codigo, est.clave, g.id); p.regalos = p.regalos.filter(x => x.id !== g.id); escena.setRegalos(p.regalos, est.abiertos); actualizaPortal(); cierra('#m-ver'); aviso('Regalo retirado'); }
        catch (x) { aviso(x.message); }
      };
    }
    escena.celebrar(g.id);
    abre('#m-ver');
    return;
  }
  if (!p.dueno) {
    v.innerHTML = `<h2>Es para ${esc(p.nombre)} 🎁</h2><p>Solo quien abrió el portal puede abrir sus regalos.</p><a class="btn principal" href="${esc(urlCon())}">Abrir mi propio portal</a>`;
    abre('#m-ver'); return;
  }
  // ¡a abrir!
  if (g.rey) {
    escena.abrir(g.id); marcaAbierto(g.id);
    await espera(650);
    const r = REYES[g.id];
    v.innerHTML = `<span class="etiqueta">👑 De: ${r.nombre}</span><div class="dibujo-rey">${DIBUJOS[g.id]}</div>
      <h2 style="text-align:center">${r.regalo}</h2><div class="carta">${esc(textoRey(g.id, p.nombre, p.codigo))}</div><p class="firma">— ${r.nombre} 👑</p>`;
    abre('#m-ver'); return;
  }
  try {
    if (!est.contenidos) {
      const l = await api.abrirRegalos(p.codigo, est.clave);
      est.contenidos = new Map(l.map(x => [x.id, x]));
    }
  } catch (x) { aviso(x.message); return; }
  const c = est.contenidos.get(g.id) || {};
  escena.abrir(g.id); marcaAbierto(g.id);
  await espera(650);
  const img = c.imagen && /^data:image\/(jpeg|png|webp);base64,/.test(c.imagen) ? `<img class="foto-regalo" src="${c.imagen}" alt="${g.tipo === 'dibujo' ? 'Dibujo' : 'Foto'} de ${esc(g.de)}">` : '';
  v.innerHTML = `<span class="etiqueta">🎁 De: ${esc(g.de)}</span>${img}${c.texto ? `<div class="carta">${esc(c.texto)}</div>` : ''}<p class="firma">— ${esc(g.de)}</p>`;
  abre('#m-ver');
}
const espera = ms => new Promise(r => setTimeout(r, ms));
function marcaAbierto(id) {
  est.abiertos.add(id);
  ls.set('portalito-abiertos-' + est.portal.codigo, [...est.abiertos]);
}

// ---------- dejar un regalo ----------
const borrador = { tipo: 'texto', forma: 'cubo', color: COLORES[0], lazo: LAZOS[0], estampado: 'liso', imagen: null };
let pizarra, vista;
function preparaRegalo() {
  const d = $('#m-regalo');
  // pestañas
  $$('.pestana').forEach(b => b.addEventListener('click', () => {
    borrador.tipo = b.dataset.tipo;
    $$('.pestana').forEach(x => x.classList.toggle('activa', x === b));
    $$('.tipo').forEach(x => x.hidden = x.dataset.tipo !== borrador.tipo);
    $('.nota-img').hidden = borrador.tipo === 'texto';
    $('#e-fase1').hidden = true;
  }));
  $('#r-texto').addEventListener('input', e => { $('#r-cont').textContent = e.target.value.length; });
  // dibujo
  pizarra = lienzo($('#r-lienzo'));
  $('#r-pinturas').innerHTML = PINTURAS.map((c, i) => `<button style="background:${c}" data-c="${c}" class="${i ? '' : 'activo'}" aria-label="Color ${c}"></button>`).join('');
  $('#r-pinturas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pizarra.color(b.dataset.c); $$('#r-pinturas button').forEach(x => x.classList.toggle('activo', x === b)); });
  $$('.grosores [data-g]').forEach(b => b.addEventListener('click', () => { pizarra.grosor(+b.dataset.g); $$('.grosores [data-g]').forEach(x => x.classList.toggle('activo', x === b)); }));
  pizarra.grosor(9);
  $('#r-deshacer').addEventListener('click', () => pizarra.deshacer());
  $('#r-borrar').addEventListener('click', () => pizarra.borrar());
  // foto
  $('#r-foto').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    $('#r-foto-txt').textContent = 'Preparando…';
    try {
      borrador.imagen = await leeFoto(f);
      const im = $('#r-foto-ver'); im.src = borrador.imagen; im.hidden = false; $('#r-foto-txt').textContent = 'Toca para cambiarla';
      $('#e-fase1').hidden = true;
    } catch (x) { $('#r-foto-txt').textContent = '📷 Elige una foto o imagen'; muestraError('#e-fase1', x.message); }
  });
  // envoltorio
  $('#r-formas').innerHTML = Object.entries(FORMAS).map(([k, f]) => `<button data-f="${k}" class="${k === borrador.forma ? 'activo' : ''}"><span>${f.icono}</span>${f.nombre}</button>`).join('');
  $('#r-colores').innerHTML = COLORES.map(c => `<button style="background:${c}" data-c="${c}" class="${c === borrador.color ? 'activo' : ''}" aria-label="Papel ${c}"></button>`).join('');
  $('#r-lazos').innerHTML = LAZOS.map(c => `<button style="background:${c}" data-c="${c}" class="${c === borrador.lazo ? 'activo' : ''}" aria-label="Lazo ${c}"></button>`).join('');
  $('#r-estampados').innerHTML = Object.entries(ESTAMPADOS).map(([k, n]) => `<button data-e="${k}" class="${k === borrador.estampado ? 'activo' : ''}">${n}</button>`).join('');
  const elige = (sel, attr, campo) => $(sel).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    borrador[campo] = b.dataset[attr];
    $$(sel + ' button').forEach(x => x.classList.toggle('activo', x === b));
    vista && vista.pon(borrador);
  });
  elige('#r-formas', 'f', 'forma'); elige('#r-colores', 'c', 'color'); elige('#r-lazos', 'c', 'lazo'); elige('#r-estampados', 'e', 'estampado');
  // pasos
  d.addEventListener('click', e => {
    if (e.target.closest('[data-sig]')) siguiente();
    if (e.target.closest('[data-ant]')) fase(faseActual - 1);
  });
  $('#r-enviar').addEventListener('click', enviaRegalo);
  $('#r-de').addEventListener('keydown', e => { if (e.key === 'Enter') enviaRegalo(); });
  d.addEventListener('close', () => { vista && vista.para(); });
}
let faseActual = 1;
function fase(n) {
  faseActual = n;
  $$('#m-regalo .fase').forEach(f => f.hidden = +f.dataset.fase !== n);
  $$('#m-regalo .paso').forEach((p, i) => { p.classList.toggle('activo', i + 1 === n); p.classList.toggle('hecho', i + 1 < n); });
  if (n === 2) { if (!vista) vista = vistaPrevia($('#r-vista')); vista.pon(borrador); vista.sigue(); } else vista && vista.para();
  if (n === 3) setTimeout(() => $('#r-de').focus(), 50);
}
function muestraError(sel, m) { const e = $(sel); e.textContent = m; e.hidden = false; }
function siguiente() {
  if (faseActual === 1) {
    $('#e-fase1').hidden = true;
    if (borrador.tipo === 'texto' && !$('#r-texto').value.trim()) return muestraError('#e-fase1', 'Escribe algo bonito antes de envolverlo ✍️');
    if (borrador.tipo === 'dibujo' && pizarra.vacio()) return muestraError('#e-fase1', 'El lienzo está en blanco. ¡Dibuja algo! 🎨');
    if (borrador.tipo === 'foto' && !borrador.imagen) return muestraError('#e-fase1', 'Elige una foto primero 📷');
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
  const de = $('#r-de').value.trim();
  if (!de) return muestraError('#e-fase3', 'Pon tu nombre (o un mote) para la etiqueta');
  let imagen = null, texto = '';
  try {
    if (borrador.tipo === 'texto') texto = $('#r-texto').value.trim();
    else { texto = $('#r-nota').value.trim(); imagen = borrador.tipo === 'dibujo' ? pizarra.exporta() : borrador.imagen; }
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
    // limpiar para el siguiente
    $('#r-texto').value = ''; $('#r-cont').textContent = '0'; $('#r-nota').value = ''; pizarra.borrar();
    borrador.imagen = null; $('#r-foto-ver').hidden = true; $('#r-foto-txt').textContent = '📷 Elige una foto o imagen'; $('#r-foto').value = '';
    setTimeout(() => aviso(`¡Regalo entregado! 🎁 ${esc(p.nombre)} lo abrirá el ${esc(fechaLarga(Date.parse(p.abre)).replace(/ de \d{4}$/, ''))}.`, { magia: true }), 900);
    if (!p.dueno && !misPortales().some(m => !!m.demo === DEMO)) {
      setTimeout(() => { const a = aviso(`¿Y tú? <a href="${esc(urlCon())}" style="color:inherit;font-weight:800">Abre tu propio portal ⭐</a>`, { ms: 9000 }); a.style.pointerEvents = 'auto'; }, 5200);
    }
  } catch (x) { muestraError('#e-fase3', x.message); }
  b.disabled = false; b.textContent = 'Dejarlo en el portal 🐪';
}

// mini escena 3D para ver el regalo mientras lo envuelves
function vistaPrevia(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.ACESFilmicToneMapping;
  r.shadowMap.enabled = true;
  const s = new THREE.Scene();
  const c = new THREE.PerspectiveCamera(32, 1, 0.1, 50); c.position.set(0, 1.3, 3.4); c.lookAt(0, 0.38, 0);
  s.add(new THREE.HemisphereLight('#c9c4ff', '#d29a6a', 1.3));
  const d = new THREE.DirectionalLight('#fff1dc', 2.2); d.position.set(2, 4, 3); d.castShadow = true; s.add(d);
  const suelo = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 0.08, 40), new THREE.MeshStandardMaterial({ color: '#efc184', roughness: 1 }));
  suelo.position.y = -0.04; suelo.receiveShadow = true; s.add(suelo);
  let g = null, vivo = false;
  const t0 = performance.now();
  function frame() {
    if (!vivo) return;
    const w = canvas.clientWidth; if (w && canvas.width !== Math.round(w * r.getPixelRatio())) { r.setSize(w, w, false); }
    if (g) { g.rotation.y = (performance.now() - t0) / 1600; g.position.y = Math.sin((performance.now() - t0) / 500) * 0.03; }
    r.render(s, c); requestAnimationFrame(frame);
  }
  return {
    pon(b) { if (g) s.remove(g); g = nuevoRegalo(b); s.add(g); },
    sigue() { if (!vivo) { vivo = true; frame(); } },
    para() { vivo = false; }
  };
}

inicio();

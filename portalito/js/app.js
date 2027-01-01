// Portalito · la app
import { api, DEMO, ahora, simulaDia, misPortales, guardaMio, claveDe, normaliza, formatea, olvidaMio } from './api.js';
import { crearEscena } from './escena.js';
import { FORMAS, COLORES, LAZOS, ESTAMPADOS, SOBRES, LACRES, dibujoPrevia } from './cofres.js';
import { REYES, reyesVisibles, viaje, textoRey, DIBUJOS, ESTILOS } from './reyes.js';
import { lienzo, firma, PINTURAS, leeFoto } from './dibujo.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const DIA = 86400000;
const CFG = window.PORTALITO_CFG || {};
// dentro de un marco (p. ej. la versión de prueba) las rutas van en el # en vez de en ?p=
const RUTA_HASH = !!CFG.rutaHash;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fechaLarga = t => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin espacio */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } }
};
const espera = ms => new Promise(r => setTimeout(r, ms));

// iconos de línea para las formas de cofre
const ICONOS = {
  cubo: '<svg viewBox="0 0 24 24"><path d="M4 12V9.5C4 5.5 20 5.5 20 9.5V12"/><rect x="4" y="11" width="16" height="9" rx="1.5"/><path d="M4 12.5h16M10.5 11h3v3.5h-3z"/></svg>',
  alargado: '<svg viewBox="0 0 24 24"><rect x="2.5" y="8" width="19" height="5" rx="2.5"/><rect x="3" y="12" width="18" height="7.5" rx="1.5"/><path d="M7 8v11.5M17 8v11.5"/></svg>',
  achatado: '<svg viewBox="0 0 24 24"><path d="M6 13v-2.5C6 6 18 6 18 10.5V13"/><rect x="6" y="12.5" width="12" height="6.5" rx="1.2"/><path d="M12 7v12M7.5 21h1M15.5 21h1"/></svg>',
  pelota: '<svg viewBox="0 0 24 24"><path d="M3.5 12v-1a8.5 6 0 0 1 17 0v1"/><rect x="3.5" y="11.5" width="17" height="8.5" rx="1"/><path d="M7 5.8v14.2M17 5.8v14.2M3.5 15.5h17"/><rect x="10.5" y="12.5" width="3" height="3" rx=".6"/></svg>',
  disco: '<svg viewBox="0 0 24 24"><rect x="2.5" y="7.5" width="19" height="3.5" rx="1.2"/><rect x="3.5" y="11" width="17" height="8.5" rx="1"/><rect x="5.5" y="12.8" width="5" height="4.6" rx="1"/><rect x="13.5" y="12.8" width="5" height="4.6" rx="1"/><path d="M5 19.5v1.5M19 19.5v1.5"/></svg>',
  cono: '<svg viewBox="0 0 24 24"><path d="M4 12.5v-1.8L12 5l8 5.7v1.8"/><rect x="5" y="12" width="14" height="8" rx="1"/><path d="M10 20v-3a2 2 0 0 1 4 0v3M12 3.2v1.2"/></svg>'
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
function pantalla(id) { for (const p of $$(".pantalla")) p.hidden = p.id !== id; requestAnimationFrame(pintaCielo); }
function urlCon(params = {}) {
  if (RUTA_HASH) return '#' + new URLSearchParams(params).toString();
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
  try { escena = crearEscena($('#mundo')); if (DEMO) window.__escena = escena; } catch (e) {
    console.error(e);
    $('#cargando').innerHTML = '<p>Tu navegador no puede mostrar la escena en 3D.<br>Prueba con otro navegador o actualízalo.</p>';
    return;
  }
  if (DEMO) $('#modo-prueba').hidden = false;
  const kofi = String(CFG.kofi || '').trim();
  const donar = /^[A-Za-z0-9_]{2,40}$/.test(kofi) ? 'https://ko-fi.com/' + kofi
    : /^https:\/\/(www\.)?(ko-fi\.com|buymeacoffee\.com)\/[A-Za-z0-9_]{2,40}\/?$/.test(kofi) ? kofi : '';
  if (donar) $$('[data-kofi]').forEach(a => { a.href = donar; a.hidden = false; });
  escena.alTocar(tocaRegalo);
  escena.alPasar(pasaRegalo);
  escena.alFigura(bocadillo);
  escena.techo(() => {   // borde inferior del título visible, para que la estrella no lo pise
    const t = document.querySelector('.pantalla:not([hidden]) .titular');
    if (!t) return 0;
    const r = t.getBoundingClientRect(), c = $('#mundo').getBoundingClientRect();
    return r.height ? r.bottom - c.top : 0;
  });
  preparaFormularios();
  preparaBorrar();
  preparaRegalo();

  if (RUTA_HASH) {
    addEventListener('hashchange', () => { $$('dialog[open]').forEach(d => d.close()); ruta(); });
    $$('a[href="./"]').forEach(x => x.setAttribute('href', '#'));
  }
  if (DEMO && CFG.ejemplo) await preparaEjemplo();
  if (DEMO && CFG.simulador) preparaSimulador();
  pintaCielo();
  addEventListener('resize', pintaCielo);
  await ruta();
  setTimeout(() => $('#cargando').classList.add('fuera'), 250);
  setInterval(tictac, 30000);
}

/** qué mostrar según la dirección: ?p=código (o #p=código en la versión de prueba) y, si es tuyo, la clave en el # */
async function ruta() {
  const q = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.slice(1));
  const codigo = (q.get('p') || hash.get('p') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  est.portal = null; est.contenidos = null; est.clave = null;
  if (hash.get('k')) {
    est.clave = formatea(hash.get('k'));
    if (!RUTA_HASH) history.replaceState(null, '', location.pathname + location.search);
  }
  if (codigo) await cargaPortal(codigo);
  else portada();
}

/** los Reyes de la portada: los de este año se quedan en el portal hasta el domingo siguiente al 6 de enero
    (el Bautismo del Señor, cuando acaba la Navidad); el lunes ya emprenden el viaje del año que viene */
function proximoReyes() {
  const y = new Date(ahora()).getFullYear();
  const este = new Date(y, 0, 6).getTime(), domingo = (7 - new Date(y, 0, 6).getDay()) % 7 || 7;
  return ahora() < este + (domingo + 1) * DIA ? este : new Date(y + 1, 0, 6).getTime();
}
/** el Día de Reyes en que se abriría un portal creado ahora (igual que en el servidor: el mismo día 6 ya cuenta el del año que viene) */
function abreNuevo() {
  const y = new Date(ahora()).getFullYear(), este = new Date(y, 0, 6).getTime();
  return ahora() < este ? este : new Date(y + 1, 0, 6).getTime();
}
function pintaAbreNuevo() {
  const a = abreNuevo(), y = new Date(ahora()).getFullYear(), esteAnio = new Date(a).getFullYear() === y;
  const dias = Math.max(0, Math.ceil((a - ahora()) / DIA));
  $('#v-abre').textContent = esteAnio
    ? `Se abrirá el 6 de enero, Día de Reyes (${dias <= 1 ? 'mañana' : 'dentro de ' + dias + ' días'}).`
    : `Los Reyes de este año ya han pasado: tu portal se abrirá el 6 de enero de ${new Date(a).getFullYear()}.`;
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
  $('#b-crear').addEventListener('click', () => { pintaAbreNuevo(); abre('#m-crear'); setTimeout(() => $('#i-nombre').focus(), 80); });
  $('#i-nombre').addEventListener('input', e => { $('#v-nombre').textContent = 'Portal de ' + (e.target.value.trim() || 'Lucía'); });
  const acepto = $('#i-acepto');
  acepto.addEventListener('invalid', () => acepto.setCustomValidity('Marca la casilla para abrir tu portal'));
  acepto.addEventListener('change', () => acepto.setCustomValidity(''));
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
      // la dirección apunta al portal nuevo (en la versión de prueba, en el #, sin disparar otra carga)
      if (RUTA_HASH) { try { history.replaceState(null, '', enlacePortal(r.codigo)); } catch (e) { /* */ } }
      else history.pushState(null, '', enlacePortal(r.codigo));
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
    location.href = RUTA_HASH ? enlacePortal(c) + (k ? '&k=' + k : '') : enlacePortal(c) + (k ? '#k=' + k : '');
  });

  $('#b-info').addEventListener('click', () => abre('#m-info'));
  $('#b-invitar').addEventListener('click', () => compartir(false));
  $('#b-regalar').addEventListener('click', () => {
    const p = est.portal;
    if (p && ahora() >= Date.parse(p.abre)) { location.href = urlCon(); return; }
    empiezaRegalo('carta');
  });
  $('#b-cofre').addEventListener('click', () => empiezaRegalo(ultimoCofre));
  $('#b-copiar').addEventListener('click', () => copia($('#c-enlace').value, 'Enlace copiado'));
  $('#b-copiar2').addEventListener('click', () => copia($('#c-acceso').textContent, 'Código copiado. Guárdalo bien.'));
  if (!RUTA_HASH) addEventListener('popstate', () => location.reload());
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
  const msg = `He abierto mi portal de Belén. ¿Me escribes una carta para su buzón real? También puedes dejarme un dibujo o una foto en un cofre. Se abre el 6 de enero: ${url}`;
  $('#c-enlace').value = url;
  $('#c-titulo').textContent = recien ? 'Tu portal está listo' : 'Invita a tu gente';
  $('#c-acceso-caja').hidden = !est.clave;
  $('#c-acceso').textContent = formatea(est.clave || '');
  $('#b-wa').href = 'https://wa.me/?text=' + encodeURIComponent(msg);
  $('#c-borrar-caja').hidden = !est.clave || !p.dueno;
  $('#c-borrar-seguro').hidden = true; $('#b-borrar-portal').hidden = false;
  const bc = $('#b-compartir');
  bc.hidden = !navigator.share;
  bc.onclick = () => navigator.share({ title: 'Portal de ' + p.nombre, text: msg.replace(url, '').trim(), url }).catch(() => {});
  abre('#m-compartir');
}

// borrar el portal entero (solo el dueño): pide confirmación en la propia ventana
function preparaBorrar() {
  $('#b-borrar-portal').addEventListener('click', () => { $('#b-borrar-portal').hidden = true; $('#c-borrar-seguro').hidden = false; $('#b-borrar-no').focus(); });
  $('#b-borrar-no').addEventListener('click', () => { $('#c-borrar-seguro').hidden = true; $('#b-borrar-portal').hidden = false; });
  $('#b-borrar-si').addEventListener('click', async () => {
    const p = est.portal, b = $('#b-borrar-si');
    if (!p || !est.clave) return;
    b.disabled = true; b.textContent = 'Borrando…';
    try {
      await api.borrarPortal(p.codigo, est.clave);
      olvidaMio(p.codigo);
      ls.del('portalito-abiertos-' + p.codigo); ls.del('portalito-reyes-' + p.codigo);
      cierra('#m-compartir');
      est.portal = null; est.clave = null;
      if (RUTA_HASH) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* */ } }
      else history.pushState(null, '', './');
      await ruta();
      aviso('Tu portal y sus regalos se han borrado', { ms: 3200 });
    } catch (x) { aviso(x.message || 'No se ha podido borrar. Prueba otra vez.', { ms: 3600 }); }
    b.disabled = false; b.textContent = 'Sí, borrarlo';
  });
}

// para quien usa teclado o lector de pantalla: los cofres, el buzón y los regalos de los Reyes, como botones
function pintaAccesos(reyes = new Set()) {
  const nav = $('#accesos'), p = est.portal;
  if (!nav || !p) return;
  const cofres = p.regalos.filter(g => g.forma !== 'buzon'), cartas = p.regalos.length - cofres.length, mios = misRegalos();
  nav.innerHTML = '<p>Regalos del portal</p>'
    + `<button data-i="buzon">Buzón real: ${cartas === 1 ? '1 carta' : cartas + ' cartas'}</button>`
    + cofres.map((g, i) => `<button data-i="${i}">${g.de ? 'Cofre de ' + esc(g.de) : mios.has(String(g.id)) ? 'Tu cofre' : 'Cofre cerrado ' + (i + 1)}</button>`).join('')
    + [...reyes].map(id => `<button data-rey="${esc(id)}">Regalo de ${esc(REYES[id]?.nombre || id)}</button>`).join('');
  nav.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.rey) return tocaRegalo({ id: b.dataset.rey, rey: true });
    tocaRegalo(b.dataset.i === 'buzon' ? { buzon: true } : cofres[+b.dataset.i]);
  }));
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
  const nc = p.regalos.filter(g => g.tipo === 'carta').length, nr = n - nc;
  const regalos = [nc ? (nc === 1 ? '1 carta' : `${nc} cartas`) : '', nr ? (nr === 1 ? '1 cofre' : `${nr} cofres`) : ''].filter(Boolean).join(' y ') || 'ninguna carta aún';
  $('#p-info').textContent = abierto
    ? `${t < abreT + DIA ? 'Ya es Día de Reyes' : `Los Reyes pasaron el ${fechaLarga(abreT)}`} · ${regalos}`
    : `Se abre el ${fechaLarga(abreT)} · ${faltan(abreT, t)} · ${regalos}`;
  escena.setViaje(viaje(abreT, t));

  const vis = reyesVisibles(abreT, t);
  const nuevos = new Set([...vis].filter(id => !est.reyesVistos.has(id)));
  escena.setReyes(vis, est.abiertos, nuevos);
  pintaAccesos(vis);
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

  const bReg = $('#b-regalar'), bInv = $('#b-invitar'), bCof = $('#b-cofre');
  bInv.hidden = !p.dueno || abierto;
  bCof.hidden = abierto || !!p.dueno;
  if (abierto) {
    bReg.hidden = p.dueno;
    bReg.classList.remove('claro');
    bReg.textContent = 'Abrir mi propio portal';
    $('#p-pista').textContent = p.dueno ? 'Toca el buzón para leer tus cartas, y cada cofre para abrirlo' : `${p.nombre} ya está leyendo sus cartas`;
  } else {
    bReg.hidden = false;
    bReg.textContent = 'Escribir una carta';
    bReg.classList.toggle('claro', !!p.dueno);
    bInv.classList.toggle('claro', !p.dueno);
    $('#p-pista').textContent = n
      ? 'Toca el buzón o un cofre · arrastra para girar'
      : (p.dueno ? 'Comparte tu enlace para que te escriban cartas' : 'Sé la primera persona en escribir una carta');
  }
}

// ---------- el cielo según la hora de Madrid ----------
const horaMadrid = t => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value]));
  return +p.hour + +p.minute / 60;
};
// [hora, día, atardecer] (lo que falta es noche). Amanece hacia las 8:40 y anochece hacia las 18:10, como en enero
const MOMENTOS = [[0, 0, 0], [7.5, 0, 0], [8.2, 0, 1], [8.7, 0, 1], [9.4, 1, 0], [17.4, 1, 0], [18.1, 0, 1], [18.6, 0, 1], [19.4, 0, 0], [24, 0, 0]];
const SOL = [8.5, 18.5], LUNA = [18.6, 8.3 + 24];
function momento(h) {
  let i = 0; while (MOMENTOS[i + 1][0] <= h) i++;
  const [h0, d0, t0] = MOMENTOS[i], [h1, d1, t1] = MOMENTOS[i + 1], k = (h - h0) / (h1 - h0);
  const dia = d0 + (d1 - d0) * k, tarde = t0 + (t1 - t0) * k;
  return { dia, tarde, noche: Math.max(0, 1 - dia - tarde) };
}
function ponAstro(el, p) {
  // sale por un lado, sube deprisa, cruza el cielo sin pisar el título y se pone por el otro lado
  const vis = p > 0 && p < 1;
  el.style.opacity = vis ? Math.min(1, p / 0.04, (1 - p) / 0.04) : 0;
  if (!vis) return;
  const H = innerHeight, vertical = innerWidth / H < 0.8, tam = el.offsetHeight || 60;
  const tit = document.querySelector('.pantalla:not([hidden]) .titular');
  // en horizontal pasa por encima del título; en vertical (poco sitio arriba), justo por debajo
  const cima = vertical && tit ? tit.getBoundingClientRect().bottom + tam * 0.75 : Math.max(tam * 0.55, 8 + tam / 2);
  const base = H * (vertical ? 0.52 : 0.58), alto = Math.max(0, base - cima);
  const q = Math.abs(2 * p - 1), curva = Math.pow(1 - q ** 4, 0.25);
  el.style.left = (4 + p * 92) + '%';
  el.style.top = (base - curva * alto) + 'px';
}
function pintaCielo() {
  const h = horaMadrid(ahora()), m = momento(h);
  $('#cielo .dia').style.opacity = m.dia;
  $('#cielo .tarde').style.opacity = m.dia >= 1 ? 0 : m.tarde / (1 - m.dia);
  ponAstro($('#cielo .sol'), (h - SOL[0]) / (SOL[1] - SOL[0]));
  const hl = h < 12 ? h + 24 : h;
  ponAstro($('#cielo .luna'), (hl - LUNA[0]) / (LUNA[1] - LUNA[0]));
  // de día el cielo es claro: los textos de arriba pasan a tinta oscura para que se lean bien
  document.documentElement.classList.toggle('cielo-claro', m.dia > 0.5);
  escena?.setMomento?.(m);
}

let abiertoAntes = null;
function tictac() {
  pintaCielo();
  const p = est.portal;
  if (!p) return;
  const ya = ahora() >= Date.parse(p.abre);
  if (abiertoAntes === false && ya) { aviso('Ya es Día de Reyes. Puedes abrir tus regalos.', { magia: true, ms: 8000 }); refrescaNombres(); }
  abiertoAntes = ya;
  actualizaPortal();
}

// ---------- tocar regalos ----------
function pasaRegalo(g, e) {
  const gl = $('#globo');
  if (!g || !e) { gl.hidden = true; return; }
  gl.textContent = g.buzon ? `Buzón real · ${g.n === 1 ? '1 carta' : g.n + ' cartas'}` : g.rey ? `De: ${REYES[g.id].nombre}`
    : g.de ? `De: ${g.de}` : misRegalos().has(String(g.id)) ? 'Tu cofre' : 'Cofre cerrado';
  gl.style.left = e.clientX + 'px';
  gl.style.top = (e.clientY - 14) + 'px';
  gl.hidden = false;
}

async function tocaRegalo(g) {
  $('#globo').hidden = true;
  if (!g || !est.portal) return;
  if (g.buzon) return tocaBuzon();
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
      v.innerHTML = `<span class="etiqueta">${esc(FORMAS[g.forma]?.nombre || 'Regalo')}</span><h2>${mio ? 'Tu regalo' : 'Un regalo sorpresa'}</h2>
        <p class="sub">${mio ? 'Este lo dejaste tú. Nadie sabrá que es tuyo hasta el Día de Reyes.' : 'Está muy bien envuelto. Hasta el Día de Reyes no se sabe de quién es ni qué hay dentro.'}</p>${cuenta}
        ${p.dueno ? '<button class="enlace-quitar" id="v-quitar">Retirar este regalo</button>' : ''}`;
      botonQuitar($('#v-quitar'), g);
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
    const r = REYES[g.id], estilo = estiloReyes();
    v.innerHTML = `<span class="etiqueta">De: ${r.nombre}</span><div class="dibujo-rey">${DIBUJOS[g.id]}</div>
      <h2 class="centrado">${r.regalo}</h2><div class="carta carta-rey">${esc(cartaRey(g.id, estilo))}</div><p class="firma">${r.nombre}</p>
      <div class="estilos-rey"><p>¿Cómo quieres que te escriban los Reyes?</p>
        <div class="opciones" role="group" aria-label="Estilo de las cartas de los Reyes">${ESTILOS.map(([k, t]) =>
          `<button type="button" data-estilo="${k}" aria-pressed="${k === estilo}">${t}</button>`).join('')}</div></div>`;
    const botones = [...v.querySelectorAll('.estilos-rey button')];
    botones.forEach(b => b.addEventListener('click', () => {
      ls.set(ESTILO_REYES, b.dataset.estilo);
      botones.forEach(x => x.setAttribute('aria-pressed', x === b));
      const c = v.querySelector('.carta-rey'); c.classList.remove('cambia'); void c.offsetWidth; c.classList.add('cambia');
      c.textContent = cartaRey(g.id, b.dataset.estilo);
    }));
    abre('#m-ver');
    return;
  }

  if (!(await cargaContenidos())) return;
  const c = est.contenidos.get(g.id) || {}, de = g.de || c.de || '';
  escena.abrir(g.id); marcaAbierto(g.id);
  await espera(650);
  const img = c.imagen && /^data:image\/(jpeg|png|webp);base64,/.test(c.imagen)
    ? `<img class="foto-regalo" src="${c.imagen}" alt="${g.tipo === 'dibujo' ? 'Dibujo' : 'Foto'} de ${esc(de)}">` : '';
  v.innerHTML = `<span class="etiqueta">De: ${esc(de)}</span>${img}${c.texto ? `<div class="carta">${esc(c.texto)}</div>` : ''}<p class="firma">${esc(de)}</p>`;
  abre('#m-ver');
}
/** lo de dentro de los regalos (solo el dueño, desde el día 6); de paso, ya se sabe de quién es cada uno */
async function cargaContenidos() {
  if (est.contenidos) return true;
  try {
    const l = await api.abrirRegalos(est.portal.codigo, est.clave);
    est.contenidos = new Map(l.map(x => [x.id, x]));
    for (const g of est.portal.regalos) if (!g.de) g.de = est.contenidos.get(g.id)?.de || null;
    return true;
  } catch (x) { aviso(esc(x.message)); return false; }
}
/** a las 00:00 del día 6, con el portal abierto: se pregunta otra vez para saber de quién es cada regalo */
async function refrescaNombres() {
  const p = est.portal;
  try {
    const r = await api.verPortal(p.codigo, est.clave);
    if (!r || est.portal !== p) return;
    const m = new Map(r.regalos.map(x => [x.id, x.de]));
    for (const g of p.regalos) if (!g.de) g.de = m.get(g.id) || null;
    actualizaPortal();
  } catch (e) { /* ya se verá al recargar */ }
}
/** "Retirar": pide un segundo toque para confirmar (sin ventanitas del navegador) */
function botonQuitar(b, g) {
  if (!b) return;
  let listo = false;
  b.onclick = async () => {
    if (!listo) { listo = true; b.textContent = g.de ? `¿Seguro? Toca otra vez para retirar lo de ${g.de}` : '¿Seguro? Toca otra vez para retirarlo'; b.classList.add('seguro'); return; }
    const p = est.portal;
    try {
      await api.quitarRegalo(p.codigo, est.clave, g.id);
      p.regalos = p.regalos.filter(x => x.id !== g.id);
      escena.setRegalos(p.regalos, est.abiertos);
      actualizaPortal();
      cierra('#m-ver');
      aviso(g.tipo === 'carta' ? 'Carta retirada' : 'Regalo retirado');
    } catch (x) { aviso(esc(x.message)); }
  };
}

// ---------- el buzón real ----------
async function tocaBuzon() {
  const p = est.portal, abreT = Date.parse(p.abre), t = ahora(), abierto = t >= abreT, v = $('#v-cuerpo');
  const cartas = p.regalos.filter(g => g.tipo === 'carta');
  const n = cartas.length, cuantas = n === 1 ? 'una carta' : `${n} cartas`;
  if (!abierto || !p.dueno || !n) {
    const mias = cartas.filter(g => misRegalos().has(String(g.id))).length;
    let txt;
    if (abierto && !p.dueno) txt = `Las cartas son para ${esc(p.nombre)}, y ya las está leyendo.`;
    else if (!n) txt = abierto ? 'Este año no ha llegado ninguna carta.' : `Todavía está vacío. Las cartas se echan aquí, firmadas a mano, y ${esc(p.nombre)} las leerá el ${esc(fechaLarga(abreT))}.`;
    else txt = `Dentro hay ${cuantas}${mias ? (mias === n ? (n === 1 ? ', la tuya' : ', todas tuyas') : ` (${mias === 1 ? 'una es tuya' : mias + ' son tuyas'})`) : ''}. ${n === 1 ? 'Está cerrada' : 'Están cerradas'}, y hasta el Día de Reyes nadie sabe de quién ${n === 1 ? 'es' : 'son'}. Se abrirá el ${esc(fechaLarga(abreT))}.`;
    const lista = p.dueno && !abierto && n ? `<ul class="lista-cartas">${cartas.map((g, k) => `<li><span>${g.de ? 'De: ' + esc(g.de) : 'Carta ' + (k + 1)}</span><button class="enlace-quitar" data-quitar="${esc(g.id)}">Retirar</button></li>`).join('')}</ul>` : '';
    v.innerHTML = `<span class="etiqueta">Buzón real</span><h2>Cartas a los Reyes</h2><p class="sub">${txt}</p>
      ${!abierto && n ? `<p class="cuenta">${esc((faltan(abreT, t) || '').replace(/^./, c => c.toUpperCase()))}</p>` : ''}${lista}
      ${!abierto ? '<button class="btn" id="v-escribir">Escribir una carta</button>' : ''}`;
    $$('#v-cuerpo [data-quitar]').forEach(b => botonQuitar(b, cartas.find(g => String(g.id) === b.dataset.quitar)));
    const w = $('#v-escribir');
    if (w) w.onclick = () => { cierra('#m-ver'); empiezaRegalo('carta'); };
    abre('#m-ver');
    return;
  }
  if (!(await cargaContenidos())) return;
  let i = Math.max(0, cartas.findIndex(g => !est.abiertos.has(g.id)));
  const pinta = () => {
    const g = cartas[i], c = est.contenidos.get(g.id) || {}, de = g.de || c.de || '';
    marcaAbierto(g.id);
    const fir = c.imagen && /^data:image\/(jpeg|png|webp);base64,/.test(c.imagen) ? `<img class="firma-img" src="${c.imagen}" alt="Firma de ${esc(de)}">` : '';
    v.innerHTML = `<span class="etiqueta">Carta ${i + 1} de ${n}</span><div class="carta carta-papel">${esc(c.texto || '')}${fir}<p class="firma">${esc(de)}</p></div>
      ${n > 1 ? `<div class="lector-nav"><button class="btn claro" data-i="-1" ${i ? '' : 'disabled'}>Anterior</button><span>${i + 1} / ${n}</span><button class="btn claro" data-i="1" ${i < n - 1 ? '' : 'disabled'}>Siguiente</button></div>` : ''}`;
    $$('#v-cuerpo [data-i]').forEach(b => b.onclick = () => { i = Math.min(n - 1, Math.max(0, i + +b.dataset.i)); pinta(); });
  };
  escena.celebrar('buzon');
  await espera(350);
  pinta();
  abre('#m-ver');
}

// ---------- tocar las figuritas ----------
// al tocar una figura: los animales hacen su ruido; las personas no hablan (reaccionan en la escena, sin palabras)
const FRASES = {
  buey: ['Muuu', 'Muuuuu…'],
  mula: ['Hiii-aaa', 'Hiii… aaa…'],
  oveja: ['Beee', '¡Beee!', 'Beee, beee'],
  'oveja-tumbada': ['Beee… zzz', 'Zzz…'],
  pastorcillo: ['Beee', 'Beee…'],        // el que bala es el corderito que lleva en brazos
  camello: ['Grrrumf', 'Brrrf… grumf', 'Fffff…']
};
const vecesDicho = {};
function bocadillo(n, e) {
  if (!e) return;
  const clave = /^camello/.test(n) ? 'camello' : n;
  let f = FRASES[clave];
  if (!f) return;
  const i = vecesDicho[clave] = ((vecesDicho[clave] ?? Math.floor(Math.random() * f.length) - 1) + 1) % f.length;   // cada toque, la siguiente
  const texto = f[i], dura = Math.min(4200, 1500 + texto.length * 45);
  const d = document.createElement('div');
  d.className = 'bocadillo';
  d.textContent = texto;
  d.style.animationDuration = dura + 'ms';
  d.style.left = Math.min(innerWidth - 20, Math.max(20, e.clientX)) + 'px'; d.style.top = (e.clientY - 18) + 'px';
  $('#bocadillos').appendChild(d);
  // que no se salga por los lados
  const r = d.getBoundingClientRect();
  if (r.left < 8) d.style.left = (parseFloat(d.style.left) + 8 - r.left) + 'px';
  else if (r.right > innerWidth - 8) d.style.left = (parseFloat(d.style.left) - (r.right - innerWidth + 8)) + 'px';
  setTimeout(() => d.remove(), dura + 100);
}

// cómo escriben los Reyes: lo elige quien lee (se recuerda en este navegador)
const ESTILO_REYES = 'portalito-estilo-reyes';
const estiloReyes = () => { const e = ls.get(ESTILO_REYES, 'todo'); return ESTILOS.some(([k]) => k === e) ? e : 'todo'; };
function cartaRey(id, estilo) {
  const p = est.portal;
  return textoRey(id, p.nombre, { estilo, regalos: p.regalos, abre: Date.parse(p.abre) });
}

function marcaAbierto(id) {
  est.abiertos.add(id);
  ls.set('portalito-abiertos-' + est.portal.codigo, [...est.abiertos]);
}

// ---------- dejar un regalo ----------
const borrador = { tipo: 'carta', forma: 'cubo', color: COLORES[0], lazo: LAZOS[0], estampado: 'liso', imagen: null };
// lo elegido para los cofres y para los sobres se recuerda por separado
const eleccion = {
  cofre: { forma: 'cubo', color: COLORES[0], lazo: LAZOS[0], estampado: 'liso' },
  sobre: { forma: 'buzon', color: SOBRES[0], lazo: LACRES[0], estampado: 'liso' }
};
let pizarra, pluma, vista, faseActual = 1;
const esCarta = () => borrador.tipo === 'carta';
let ultimoCofre = 'dibujo';
function eligeTipo(tipo) {
  borrador.tipo = tipo;
  if (tipo !== 'carta') ultimoCofre = tipo;
  $$('.seg').forEach(x => x.classList.toggle('activo', x.dataset.tipo === tipo));
  $$('.tipo').forEach(x => x.hidden = x.dataset.tipo !== tipo);
  $('.nota-img').hidden = tipo === 'carta';
  $('#e-fase1').hidden = true;
}
/** pinta las muestras de la fase 2 según sea cofre o sobre */
function muestras() {
  const carta = esCarta(), e = carta ? eleccion.sobre : eleccion.cofre;
  Object.assign(borrador, e);
  $('#r-t-fase2').textContent = carta ? 'Elige el sobre' : 'Elige el cofre';
  $('#r-bloque-forma').hidden = carta;
  $('#r-t-color').textContent = carta ? 'Papel' : 'Color';
  $('#r-t-lazo').textContent = carta ? 'Lacre' : 'Herrajes';
  $('#r-colores').innerHTML = (carta ? SOBRES : COLORES).map(c => `<button style="background:${c}" data-c="${c}" class="${c === e.color ? 'activo' : ''}" aria-label="Color ${c}"></button>`).join('');
  $('#r-lazos').innerHTML = (carta ? LACRES : LAZOS).map(c => `<button style="background:${c}" data-c="${c}" class="${c === e.lazo ? 'activo' : ''}" aria-label="${carta ? 'Lacre' : 'Herrajes'} ${c}"></button>`).join('');
  $$('#r-estampados button').forEach(b => b.classList.toggle('activo', b.dataset.e === e.estampado));
  $$('#r-formas button').forEach(b => b.classList.toggle('activo', b.dataset.f === e.forma));
  if (!carta) $('#r-forma-n').textContent = FORMAS[e.forma].nombre;
}

function preparaRegalo() {
  const d = $('#m-regalo');
  $$('.seg').forEach(b => b.addEventListener('click', () => eligeTipo(b.dataset.tipo)));
  $('#r-texto').addEventListener('input', e => { $('#r-cont').textContent = e.target.value.length; });
  pluma = firma($('#r-firma'));
  $('#r-firma').addEventListener('firma', () => { $('#e-fase1').hidden = true; });
  $('#r-firma-borrar').addEventListener('click', () => pluma.borrar());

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
  $('#r-colores').innerHTML = COLORES.map(c => `<button style="background:${c}" data-c="${c}" class="${c === borrador.color ? 'activo' : ''}" aria-label="Color ${c}"></button>`).join('');
  $('#r-lazos').innerHTML = LAZOS.map(c => `<button style="background:${c}" data-c="${c}" class="${c === borrador.lazo ? 'activo' : ''}" aria-label="Herrajes ${c}"></button>`).join('');
  $('#r-estampados').innerHTML = Object.entries(ESTAMPADOS).map(([k, n]) => `<button data-e="${k}" class="${k === borrador.estampado ? 'activo' : ''}">${n}</button>`).join('');
  const elige = (sel, attr, campo) => $(sel).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    borrador[campo] = b.dataset[attr];
    (esCarta() ? eleccion.sobre : eleccion.cofre)[campo] = b.dataset[attr];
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
    muestras();
    if (!vista) vista = vistaPrevia($('#r-vista'));
    vista.pon(borrador); vista.sigue();
  } else if (vista) vista.para();
  if (n === 3) {
    $('#r-t-fase3').textContent = esCarta() ? 'Irá en el remite, junto a tu firma. Es sorpresa: nadie lo verá hasta el Día de Reyes.'
      : 'Irá en la etiqueta del cofre. Es sorpresa: nadie lo verá hasta el Día de Reyes.';
    $('#r-enviar').textContent = esCarta() ? 'Echarla al buzón' : 'Dejarlo en el portal';
    setTimeout(() => $('#r-de').focus(), 50);
  }
}
function muestraError(sel, m) { const e = $(sel); e.textContent = m; e.hidden = false; }
function siguiente() {
  if (faseActual === 1) {
    $('#e-fase1').hidden = true;
    if (esCarta() && !$('#r-texto').value.trim()) return muestraError('#e-fase1', 'Escribe la carta antes de echarla al buzón.');
    if (esCarta() && pluma.tinta() < 90) return muestraError('#e-fase1', pluma.tinta() ? 'Esa firma es muy cortita. Fírmala como lo harías en un papel.' : 'Falta tu firma. Dibújala en el recuadro: escrita no vale.');
    if (borrador.tipo === 'dibujo' && pizarra.vacio()) return muestraError('#e-fase1', 'El lienzo está en blanco.');
    if (borrador.tipo === 'foto' && !borrador.imagen) return muestraError('#e-fase1', 'Elige una foto primero.');
  }
  fase(faseActual + 1);
}
function empiezaRegalo(tipo) {
  if (tipo) eligeTipo(tipo);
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
    if (esCarta()) {
      texto = $('#r-texto').value.trim();
      imagen = pluma.exporta();
      if (!imagen) throw new Error('Falta tu firma (vuelve al paso 1).');
    } else {
      texto = $('#r-nota').value.trim();
      imagen = borrador.tipo === 'dibujo' ? pizarra.exporta() : borrador.imagen;
    }
  } catch (x) { return muestraError('#e-fase3', x.message); }
  const carta = esCarta();
  b.disabled = true; b.textContent = carta ? 'Cerrando el sobre…' : 'Envolviendo…';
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
    pizarra.borrar(); pluma.borrar();
    borrador.imagen = null; $('#r-foto-ver').hidden = true; $('#r-foto').value = '';
    $('#r-foto-txt').textContent = 'Elige una foto o una imagen';
    setTimeout(() => aviso(carta
      ? `Tu carta ya está en el buzón real. ${esc(p.nombre)} la leerá el ${esc(fechaLarga(Date.parse(p.abre)))}.`
      : `Tu cofre ya está junto al pesebre. ${esc(p.nombre)} lo abrirá el ${esc(fechaLarga(Date.parse(p.abre)))}.`, { magia: true }), carta ? 1500 : 900);
    if (!p.dueno && !misPortales().some(m => !!m.demo === DEMO)) {
      setTimeout(() => aviso(`¿Y tú? <a href="${esc(urlCon())}">Abre tu propio portal</a>`, { ms: 9000 }), 5600);
    }
  } catch (x) { muestraError('#e-fase3', x.message); }
  b.disabled = false; b.textContent = carta ? 'Echarla al buzón' : 'Dejarlo en el portal';
}

// el cofre tal como quedará, mientras se elige
function vistaPrevia(canvas) {
  const x = canvas.getContext('2d');
  let img = null, vivo = false;
  const t0 = performance.now();
  function frame() {
    if (!vivo) return;
    const dpr = Math.min(devicePixelRatio, 2), w = canvas.clientWidth, h = canvas.clientHeight || w;
    if (w && canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const W = canvas.width, H = canvas.height, t = (performance.now() - t0) / 1000;
    x.clearRect(0, 0, W, H);
    if (img) {
      const k = Math.min(W * 0.86 / img.width, H * 0.72 / img.height), iw = img.width * k, ih = img.height * k;
      const sube = Math.abs(Math.sin(t * 1.6)) * H * 0.025, suelo = H * 0.88;
      const sg = x.createRadialGradient(W / 2, suelo, 0, W / 2, suelo, iw * 0.5);
      sg.addColorStop(0, `rgba(90,64,40,${0.28 - sube / H * 3})`); sg.addColorStop(1, 'rgba(90,64,40,0)');
      x.save(); x.translate(W / 2, suelo); x.scale(1, 0.18); x.translate(-W / 2, -suelo); x.fillStyle = sg; x.fillRect(0, suelo - iw, W, iw * 2); x.restore();
      x.save(); x.translate(W / 2, suelo - sube); x.rotate(Math.sin(t * 1.1) * 0.025);
      x.drawImage(img, -iw / 2, -ih * 0.97, iw, ih); x.restore();
    }
    requestAnimationFrame(frame);
  }
  return {
    pon(b) { img = dibujoPrevia(b); },
    sigue() { if (!vivo) { vivo = true; frame(); } },
    para() { vivo = false; }
  };
}

// ---------- (solo prueba) un portal de ejemplo con cofres y cartas ----------
async function preparaEjemplo() {
  if (misPortales().some(m => m.demo)) return;
  const lienzoDe = (w, h, pinta) => { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); return c; };
  const firmaDe = semilla => lienzoDe(420, 110, (x, w, h) => {
    x.strokeStyle = '#1f2440'; x.lineWidth = 3.2; x.lineCap = 'round'; x.beginPath();
    for (let i = 0; i <= 80; i++) { const t = i / 80; x.lineTo(20 + t * 360, 62 - Math.sin(t * (9 + semilla)) * 24 * Math.sin(t * Math.PI) - t * 12); }
    x.stroke(); x.beginPath(); x.moveTo(60, 88); x.lineTo(330, 80); x.stroke();
  }).toDataURL('image/png');
  const dibujo = fondo => lienzoDe(520, 520, (x, w) => {
    x.fillStyle = fondo; x.fillRect(0, 0, w, w);
    x.fillStyle = '#d2ac5a'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 50 : 120, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(260 + Math.cos(a) * r, 230 + Math.sin(a) * r); } x.fill();
    x.fillStyle = '#6f8a6a'; x.fillRect(0, 420, w, 100); x.fillStyle = '#2f2d38'; x.font = '44px Georgia'; x.textAlign = 'center'; x.fillText('¡Felices Reyes!', 260, 480);
  }).toDataURL('image/jpeg', 0.8);
  const p = await api.crearPortal('Lucía');
  guardaMio(p);
  const cofres = [['Mamá', 'cubo', '#a2693f', '#e0b352', 'liso'], ['Tío Juan', 'pelota', '#9e3f4e', '#e0b352', 'rayas'], ['Marta', 'achatado', '#58629b', '#cfd3d8', 'estrellas'],
    ['Leo', 'disco', '#6f8a6a', '#e0b352', 'liso'], ['Sara', 'alargado', '#d8b0a4', '#c27a4a', 'lunares'], ['Abuelo', 'cono', '#e9dfcc', '#9e4b45', 'liso']];
  await Promise.all([
    ...cofres.map(([de, forma, color, lazo, estampado], i) => api.dejarRegalo(p.codigo, { de, tipo: 'dibujo', texto: i % 2 ? '' : 'Para que lo cuelgues en la nevera', imagen: dibujo(['#fffaf0', '#f2dcd6', '#dde5ee'][i % 3]), forma, color, lazo, estampado })),
    api.dejarRegalo(p.codigo, { de: 'Abuela Rosa', tipo: 'carta', texto: 'Querida Lucía: este año has sido muy buena. Que los Reyes te traigan todo lo que has pedido y mucha salud. Un beso enorme.', imagen: firmaDe(1), forma: 'buzon', color: SOBRES[1], lazo: LACRES[0], estampado: 'liso' }),
    api.dejarRegalo(p.codigo, { de: 'Pablo', tipo: 'carta', texto: '¡Feliz día de Reyes! Gracias por ser la mejor amiga del mundo.', imagen: firmaDe(4), forma: 'buzon', color: SOBRES[3], lazo: LACRES[2], estampado: 'estrellas' })
  ]);
}

// ---------- (solo prueba) viajar en el tiempo ----------
function preparaSimulador() {
  // los Reyes del portal que estás mirando; en la portada, los próximos (contando el propio día 6)
  const anioReyes = () => new Date((est.portal ? Date.parse(est.portal.abre) : proximoReyes()) + DIA / 2).getFullYear();
  const dias = [['Hoy', null], ['2 ene', '01-02T12:00:00'], ['3 ene · Melchor', '01-03T12:00:00'], ['4 ene · Gaspar', '01-04T12:00:00'],
    ['5 ene · Baltasar', '01-05T12:00:00'], ['5 ene, 23:59', '01-05T23:59:30'], ['6 ene · Reyes', '01-06T10:00:00']];
  const caja = document.createElement('div');
  caja.className = 'simulador';
  const horas = [['Amanecer', 8.5], ['Mediodía', 13], ['Atardecer', 18.35], ['Noche', 23]];
  caja.innerHTML = `<button class="sim-abre" aria-expanded="false">Prueba · viajar en el tiempo</button>
    <div class="sim-dias" hidden>${dias.map(([n, f], i) => `<button data-i="${i}">${n}</button>`).join('')}
    <span class="sim-sep"></span>${horas.map(([n, hh], i) => `<button data-h="${hh}">${n}</button>`).join('')}</div>`;
  document.body.appendChild(caja);
  caja.querySelector('.sim-abre').onclick = e => { const d = caja.querySelector('.sim-dias'); d.hidden = !d.hidden; e.target.setAttribute('aria-expanded', !d.hidden); };
  caja.querySelector('.sim-dias').onclick = e => {
    const bh = e.target.closest('[data-h]');
    if (bh) {   // misma fecha (en Madrid), otra hora
      const d = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(ahora()));
      const hh = +bh.dataset.h, t = Date.parse(`${d}T${String(Math.floor(hh)).padStart(2, '0')}:${String(Math.round(hh % 1 * 60)).padStart(2, '0')}:00+01:00`);
      simulaDia(t); est.contenidos = null;
      if (est.portal) tictac(); else pintaCielo();
      return;
    }
    const b = e.target.closest('[data-i]'); if (!b) return;
    const f = dias[+b.dataset.i][1] && `${anioReyes()}-${dias[+b.dataset.i][1]}`;
    simulaDia(f ? Date.parse(f) : Date.now());
    $$('.sim-dias button').forEach(x => x.classList.toggle('activo', x === b));
    est.contenidos = null;
    if (est.portal) tictac(); else { portada(); pintaCielo(); }
    aviso(f ? `Ahora es ${new Date(Date.parse(f)).toLocaleString('es-ES', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : 'De vuelta a hoy', { ms: 2200 });
  };
}

inicio();

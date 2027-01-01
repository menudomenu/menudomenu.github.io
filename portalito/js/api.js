// Portalito · acceso a datos. Dos modos con la misma interfaz:
//  - Supabase (real): funciones pt_* de supabase.sql
//  - Prueba (demo): todo en localStorage, para probar sin base de datos (?demo=1 o config vacía)

const CFG = window.PORTALITO_CFG || {};
const qs = new URLSearchParams(location.search);
export const DEMO = qs.has('demo') || !CFG.supabaseUrl || !CFG.supabaseKey;

// En modo prueba se puede simular el día: ?demo=1&hoy=2027-01-06
let desfase = 0;
if (DEMO && qs.get('hoy')) {
  const t = Date.parse(qs.get('hoy') + 'T12:00:00');
  if (!isNaN(t)) desfase = t - Date.now();
}
/** (solo en modo prueba) viajar en el tiempo a un día y hora concretos */
export function simulaDia(t) { if (DEMO) desfase = t - Date.now(); }
// Hora "oficial": la del servidor cuando la sabemos (evita relojes de móvil mal puestos)
export function ahora() { return Date.now() + desfase; }
function sincroniza(ahoraServidor) {
  if (DEMO || !ahoraServidor) return;
  const s = Date.parse(ahoraServidor);
  if (!isNaN(s)) desfase = s - Date.now();
}

async function rpc(fn, args) {
  const h = { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' };
  if (CFG.supabaseKey.startsWith('eyJ')) h.Authorization = 'Bearer ' + CFG.supabaseKey;
  let r;
  try {
    r = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(args) });
  } catch (e) {
    throw new Error('No hay conexión. Revisa tu internet e inténtalo otra vez.');
  }
  const txt = await r.text();
  let data = null;
  try { data = txt ? JSON.parse(txt) : null; } catch (e) { /* */ }
  if (!r.ok) {
    if (r.status === 404 && data && /function|schema cache/i.test(data.message || '')) throw new Error('Falta preparar la base de datos (ejecuta portalito/supabase.sql en Supabase).');
    throw new Error((data && (data.message || data.hint)) || 'Algo ha fallado (' + r.status + ')');
  }
  return data;
}

// ---------- modo prueba ----------
const LS = 'portalito-demo-v1';
const lee = () => { if (memoria) return memoria; try { return JSON.parse(localStorage.getItem(LS)) || { portales: {}, n: 1 }; } catch (e) { return (memoria = { portales: {}, n: 1 }); } };
const guarda = db => { try { localStorage.setItem(LS, JSON.stringify(db)); } catch (e) { memoria = db; throw e; } };
let memoria = null;   // si el navegador no deja guardar (p. ej. dentro de un marco), se queda en memoria
const espera = ms => new Promise(r => setTimeout(r, ms));
function proximoReyes(t) {
  const d = new Date(t), y = d.getFullYear();
  const este = new Date(y, 0, 6).getTime();
  return new Date(t < este ? este : new Date(y + 1, 0, 6).getTime()).toISOString();
}
export const normaliza = k => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const formatea = k => { const n = normaliza(k); return n.length === 8 ? n.slice(0, 4) + '-' + n.slice(4) : n; };
function codigoAzar(n = 7) {
  const L = 'abcdefghjkmnpqrstuvwxyz23456789'; let c = '';
  const a = crypto.getRandomValues(new Uint8Array(n));
  for (const b of a) c += L[b % L.length];
  return c;
}
const demo = {
  async crearPortal(nombre) {
    await espera(400);
    nombre = (nombre || '').trim().replace(/\s+/g, ' ');
    if (!nombre || nombre.length > 40) throw new Error('El nombre debe tener entre 1 y 40 letras');
    const db = lee(), codigo = codigoAzar(), k = codigoAzar(8).toUpperCase(), clave = k.slice(0, 4) + '-' + k.slice(4);
    db.portales[codigo] = { codigo, nombre, clave, abre: proximoReyes(ahora()), creado: new Date(ahora()).toISOString(), regalos: [] };
    try { guarda(db); } catch (e) { /* queda en memoria */ }
    return { codigo, clave, nombre, abre: db.portales[codigo].abre };
  },
  async verPortal(codigo, clave) {
    await espera(250);
    const p = lee().portales[(codigo || '').toLowerCase()];
    if (!p) return null;
    return {
      codigo: p.codigo, nombre: p.nombre, abre: p.abre, creado: p.creado, ahora: new Date(ahora()).toISOString(),
      dueno: !!clave && normaliza(clave) === normaliza(p.clave),
      // es sorpresa: hasta el Día de Reyes no se dice de quién es cada regalo
      regalos: p.regalos.map(({ id, de, tipo, forma, color, lazo, estampado, creado }) =>
        ({ id, de: ahora() >= Date.parse(p.abre) ? de : null, tipo, forma, color, lazo, estampado, creado }))
    };
  },
  async dejarRegalo(codigo, g) {
    await espera(500);
    const db = lee(), p = db.portales[codigo];
    if (!p) throw new Error('Ese portal no existe');
    if (ahora() >= Date.parse(p.abre)) throw new Error('Los Reyes ya pasaron por este portal: ya no se pueden dejar regalos');
    if (g.tipo === 'carta' && (!g.texto || !g.imagen)) throw new Error('A la carta le falta el texto o la firma');
    const id = db.n++;
    p.regalos.push({ id, ...g, creado: new Date(ahora()).toISOString() });
    try { guarda(db); } catch (e) { if (!memoria) throw new Error('No cabe más en el modo prueba (el navegador está lleno).'); }
    return { id };
  },
  async abrirRegalos(codigo, clave) {
    await espera(300);
    const p = lee().portales[codigo];
    if (!p || normaliza(p.clave) !== normaliza(clave)) throw new Error('Solo quien abrió el portal puede abrir sus regalos');
    if (ahora() < Date.parse(p.abre)) throw new Error('Todavía no: los regalos se abren el 6 de enero');
    return p.regalos.map(({ id, de, texto, imagen }) => ({ id, de, texto, imagen }));
  },
  async quitarRegalo(codigo, clave, id) {
    const db = lee(), p = db.portales[codigo];
    if (!p || normaliza(p.clave) !== normaliza(clave)) throw new Error('Solo quien abrió el portal puede quitar regalos');
    p.regalos = p.regalos.filter(r => r.id !== id); try { guarda(db); } catch (e) { /* */ } return true;
  },
  async borrarPortal(codigo, clave) {
    const db = lee(), p = db.portales[codigo];
    if (!p || normaliza(p.clave) !== normaliza(clave)) throw new Error('Solo quien abrió el portal puede borrarlo');
    delete db.portales[codigo]; try { guarda(db); } catch (e) { /* */ } return true;
  }
};

// ---------- Supabase ----------
const real = {
  async crearPortal(nombre) { const r = await rpc('pt_crear_portal', { nombre }); sincroniza(r && r.ahora); return r; },
  async verPortal(codigo, clave) { const r = await rpc('pt_ver_portal', { codigo, clave: clave || null }); if (r) sincroniza(r.ahora); return r; },
  async dejarRegalo(codigo, g) {
    return rpc('pt_dejar_regalo', { codigo, de: g.de, tipo: g.tipo, texto: g.texto || null, imagen: g.imagen || null, forma: g.forma, color: g.color, lazo: g.lazo, estampado: g.estampado || 'liso' });
  },
  async abrirRegalos(codigo, clave) { return rpc('pt_abrir_regalos', { codigo, clave }); },
  async quitarRegalo(codigo, clave, id) { return rpc('pt_quitar_regalo', { codigo, clave, id }); },
  async borrarPortal(codigo, clave) { return rpc('pt_borrar_portal', { codigo, clave }); }
};

export const api = DEMO ? demo : real;

// ---------- portales propios guardados en este navegador ----------
const MIS = 'portalito-mios';
let misMemoria = null;   // si el navegador no deja guardar (p. ej. dentro de un marco)
export function misPortales() { if (misMemoria) return misMemoria; try { return JSON.parse(localStorage.getItem(MIS)) || []; } catch (e) { return []; } }
function guardaMis(l) { try { localStorage.setItem(MIS, JSON.stringify(l)); misMemoria = null; } catch (e) { misMemoria = l; } }
export function guardaMio(p) {
  const l = misPortales().filter(x => x.codigo !== p.codigo);
  l.unshift({ codigo: p.codigo, clave: p.clave, nombre: p.nombre, demo: DEMO });
  guardaMis(l.slice(0, 20));
}
export function claveDe(codigo) { const m = misPortales().find(x => x.codigo === codigo); return m ? m.clave : null; }
export function olvidaMio(codigo) { guardaMis(misPortales().filter(x => x.codigo !== codigo)); }

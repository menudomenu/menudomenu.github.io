// Portalito · los regalos secretos de los Reyes Magos
// Aparecen sin avisar: Melchor 3 días antes del 6 de enero, Gaspar 2 días antes y Baltasar la víspera.

const DIA = 86400000;
export const REYES = {
  melchor: { nombre: 'Melchor', regalo: 'Oro', dias: 3, color: '#f5c542' },
  gaspar: { nombre: 'Gaspar', regalo: 'Incienso', dias: 2, color: '#9fd6b5' },
  baltasar: { nombre: 'Baltasar', regalo: 'Mirra', dias: 1, color: '#c39bd3' }
};

/** ¿Qué Reyes han pasado ya por el portal? */
export function reyesVisibles(abre, ahora) {
  const s = new Set();
  for (const [id, r] of Object.entries(REYES)) if (ahora >= abre - r.dias * DIA) s.add(id);
  return s;
}

/** Progreso del viaje de los camellos: 0 el 1 de diciembre, ~0.93 la víspera, 1 al llegar */
export function viaje(abre, ahora) {
  if (ahora >= abre) return 1;
  const inicio = abre - 36 * DIA, fin = abre - DIA;
  const x = Math.min(1, Math.max(0, (ahora - inicio) / (fin - inicio)));
  return 0.04 + x * 0.89;
}

const TEXTOS = {
  melchor: [
    n => `Querido/a ${n}: te dejo un poco de oro, pero no del que se guarda en un cajón. Es para que no se te olvide lo que vales, y que brillas más cuando te ríes. Que este año te traiga cosas que relucen de verdad.`,
    n => `${n}, he venido siguiendo la estrella y me he encontrado tu portal lleno de cariño. Este oro es para tus días grises: sácalo cuando los necesites y verás que todavía brilla.`,
    n => `Para ${n}: un cofre pequeñito con oro dentro. Dicen que lo más valioso es lo que no se puede comprar… por eso aquí dentro también va un deseo: que te sobren motivos para sonreír.`
  ],
  gaspar: [
    n => `${n}, te traigo incienso para que tus días huelan a calma, a casa y a domingo por la mañana. Respira hondo: lo estás haciendo mejor de lo que crees.`,
    n => `Querido/a ${n}: el incienso sube despacito hacia el cielo, sin prisa. Te lo dejo para que tú también te tomes tu tiempo. Las cosas bonitas llegan a su ritmo.`,
    n => `Para ${n}: un poco de incienso para espantar los nubarrones y dejar sitio a lo bueno. Que este año sea tranquilo por fuera y valiente por dentro.`
  ],
  baltasar: [
    n => `${n}, la mirra se usaba para curar heridas. Te dejo un poco para lo que todavía duela, y un abrazo grande para lo que ya sanó. Llegué el último, pero no me olvidé de ti.`,
    n => `Querido/a ${n}: hemos cruzado muchas dunas para llegar hasta aquí. Te dejo mirra para cuidarte y un consejo de rey: no te olvides de ser amable contigo.`,
    n => `Para ${n}: mirra, que huele a cosas antiguas y a historias que se cuentan al calor de una hoguera. Que este año escribas una de esas historias bonitas.`
  ]
};
export function textoRey(id, nombre, codigo) {
  let h = 0; for (const c of (codigo || '') + id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const l = TEXTOS[id]; return l[h % l.length](nombre);
}

// Dibujos (SVG) que acompañan cada regalo
export const DIBUJOS = {
  melchor: `<svg viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg" aria-label="Dibujo de oro">
    <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#f5c542"/><stop offset="1" stop-color="#c98a12"/></linearGradient></defs>
    <ellipse cx="120" cy="178" rx="92" ry="12" fill="#000" opacity=".08"/>
    <path d="M42 150 L72 104 H168 L198 150 Z" fill="url(#g1)" stroke="#b07a10" stroke-width="4" stroke-linejoin="round"/>
    <path d="M72 104 L90 76 H150 L168 104 Z" fill="url(#g1)" stroke="#b07a10" stroke-width="4" stroke-linejoin="round"/>
    <path d="M42 150 H198 V160 Q120 168 42 160 Z" fill="#d99b1e" stroke="#b07a10" stroke-width="4" stroke-linejoin="round"/>
    <g fill="#fff" opacity=".85"><path d="M98 86 L104 96" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M70 128 L80 116" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
    <circle cx="200" cy="170" r="14" fill="url(#g1)" stroke="#b07a10" stroke-width="3"/><circle cx="38" cy="172" r="10" fill="url(#g1)" stroke="#b07a10" stroke-width="3"/>
    <g fill="#ffd94d"><path d="M190 40 l5 13 13 5 -13 5 -5 13 -5 -13 -13 -5 13 -5z"/><path d="M50 50 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/><path d="M150 26 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z"/></g>
    <g fill="#3b2a1a"><circle cx="108" cy="128" r="5"/><circle cx="132" cy="128" r="5"/></g>
    <path d="M112 138 Q120 145 128 138" stroke="#3b2a1a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <g fill="#f29a9a" opacity=".7"><circle cx="96" cy="138" r="6"/><circle cx="144" cy="138" r="6"/></g>
  </svg>`,
  gaspar: `<svg viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg" aria-label="Dibujo de incienso">
    <defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset="1" stop-color="#d1961c"/></linearGradient></defs>
    <ellipse cx="120" cy="182" rx="70" ry="10" fill="#000" opacity=".08"/>
    <g fill="none" stroke="#b9a6e8" stroke-width="7" stroke-linecap="round" opacity=".75">
      <path d="M120 82 C100 64 140 52 120 34 C104 20 128 10 122 2"/><path d="M104 86 C84 72 104 56 92 44" opacity=".6"/><path d="M138 86 C156 72 140 58 152 46" opacity=".6"/></g>
    <path d="M70 110 Q70 160 120 164 Q170 160 170 110 Z" fill="url(#g2)" stroke="#a6720c" stroke-width="4"/>
    <path d="M84 110 Q86 80 120 78 Q154 80 156 110 Z" fill="url(#g2)" stroke="#a6720c" stroke-width="4"/>
    <circle cx="120" cy="72" r="8" fill="url(#g2)" stroke="#a6720c" stroke-width="3"/>
    <path d="M104 164 L98 178 H142 L136 164" fill="#d1961c" stroke="#a6720c" stroke-width="4" stroke-linejoin="round"/>
    <g fill="#e74c3c"><circle cx="90" cy="124" r="5"/><circle cx="150" cy="124" r="5"/></g>
    <g fill="#3b2a1a"><circle cx="110" cy="132" r="5"/><circle cx="130" cy="132" r="5"/></g>
    <path d="M113 142 Q120 148 127 142" stroke="#3b2a1a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <g fill="#f29a9a" opacity=".7"><circle cx="100" cy="142" r="6"/><circle cx="140" cy="142" r="6"/></g>
  </svg>`,
  baltasar: `<svg viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg" aria-label="Dibujo de mirra">
    <defs><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b678ad"/><stop offset="1" stop-color="#6a2f63"/></linearGradient></defs>
    <ellipse cx="120" cy="184" rx="60" ry="9" fill="#000" opacity=".08"/>
    <path d="M100 40 H140 V56 Q178 80 172 124 Q166 172 120 178 Q74 172 68 124 Q62 80 100 56 Z" fill="url(#g3)" stroke="#4d1f47" stroke-width="4" stroke-linejoin="round"/>
    <rect x="102" y="26" width="36" height="18" rx="6" fill="#d9a66b" stroke="#8a5a2b" stroke-width="4"/>
    <path d="M70 112 Q120 128 170 112" fill="none" stroke="#f5c542" stroke-width="7"/>
    <path d="M100 58 Q120 64 140 58" fill="none" stroke="#f5c542" stroke-width="5"/>
    <path d="M68 92 Q44 96 52 124" fill="none" stroke="#f5c542" stroke-width="6" stroke-linecap="round"/>
    <path d="M172 92 Q196 96 188 124" fill="none" stroke="#f5c542" stroke-width="6" stroke-linecap="round"/>
    <g fill="#fff" opacity=".35"><ellipse cx="92" cy="92" rx="8" ry="16" transform="rotate(20 92 92)"/></g>
    <g fill="#2b1520"><circle cx="108" cy="142" r="5"/><circle cx="132" cy="142" r="5"/></g>
    <path d="M113 152 Q120 158 127 152" stroke="#2b1520" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <g fill="#f29a9a" opacity=".6"><circle cx="97" cy="152" r="6"/><circle cx="143" cy="152" r="6"/></g>
    <g fill="#f6c3e0"><circle cx="196" cy="40" r="7"/><circle cx="206" cy="48" r="7"/><circle cx="196" cy="56" r="7"/><circle cx="186" cy="48" r="7"/><circle cx="196" cy="48" r="5" fill="#ffd94d"/></g>
  </svg>`
};

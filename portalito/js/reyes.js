// Portalito · los regalos secretos de los Reyes Magos
// Aparecen sin avisar: Melchor 3 días antes del 6 de enero, Gaspar 2 días antes y Baltasar la víspera.

const DIA = 86400000;
export const REYES = {
  melchor: { nombre: 'Melchor', regalo: 'Oro', dias: 3, color: '#d6b064' },
  gaspar: { nombre: 'Gaspar', regalo: 'Incienso', dias: 2, color: '#a9b59f' },
  baltasar: { nombre: 'Baltasar', regalo: 'Mirra', dias: 1, color: '#8a6478' }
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

// Dibujos (SVG) que acompañan cada regalo: línea fina en dorado suave, sin caras
const TRAZO = 'fill="none" stroke="#b08a48" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const BRILLO = (x, y, r) => `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="#d6b064" stroke="none"/>`;
export const DIBUJOS = {
  melchor: `<svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg" aria-label="Dibujo de un cofre con oro">
    <g ${TRAZO}>
      <path d="M66 96 H174 V146 Q174 152 168 152 H72 Q66 152 66 146 Z" fill="#f3e6c6"/>
      <path d="M66 96 Q66 66 120 64 Q174 66 174 96" fill="#efdcae"/>
      <path d="M66 112 H174 M108 112 V128 H132 V112"/>
      <path d="M94 66 V96 M146 66 V96"/>
      <circle cx="120" cy="119" r="2.5" fill="#b08a48"/>
      <ellipse cx="190" cy="148" rx="11" ry="4" fill="#f3e2b4"/><ellipse cx="192" cy="141" rx="11" ry="4" fill="#f3e2b4"/>
      <ellipse cx="48" cy="149" rx="10" ry="3.5" fill="#f3e2b4"/>
      <path d="M40 160 H200" stroke-width="1.4" opacity=".5"/>
    </g>
    ${BRILLO(120, 34, 9)}${BRILLO(84, 44, 5)}${BRILLO(158, 42, 6)}
  </svg>`,
  gaspar: `<svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg" aria-label="Dibujo de un incensario">
    <g ${TRAZO}>
      <path d="M120 72 C108 60 132 50 120 36 C112 26 126 18 122 10" stroke="#a59fbd" opacity=".8"/>
      <path d="M104 78 C94 66 108 56 100 44" stroke="#a59fbd" opacity=".5"/>
      <path d="M138 78 C148 66 134 56 142 44" stroke="#a59fbd" opacity=".5"/>
      <path d="M88 104 Q88 82 120 80 Q152 82 152 104 Z" fill="#efdcae"/>
      <path d="M80 104 H160 Q160 138 120 140 Q80 138 80 104 Z" fill="#f3e6c6"/>
      <path d="M96 92 h4 M112 88 h4 M128 88 h4 M142 92 h4"/>
      <path d="M106 140 L100 152 H140 L134 140" fill="#efdcae"/>
      <path d="M86 104 Q74 60 120 56 Q166 60 154 104" stroke-width="1.4" opacity=".7"/>
      <path d="M40 160 H200" stroke-width="1.4" opacity=".5"/>
    </g>
    ${BRILLO(66, 50, 6)}${BRILLO(176, 62, 5)}
  </svg>`,
  baltasar: `<svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg" aria-label="Dibujo de un ánfora de mirra">
    <g ${TRAZO}>
      <path d="M106 30 H134 V40 Q132 46 128 48 Q160 62 158 102 Q156 142 120 148 Q84 142 82 102 Q80 62 112 48 Q108 46 106 40 Z" fill="#ecdfe3"/>
      <path d="M104 26 H136" stroke-width="3"/>
      <path d="M86 86 Q120 96 154 86 M84 112 Q120 122 156 112"/>
      <path d="M112 48 Q120 52 128 48"/>
      <path d="M90 68 Q66 70 72 96 M150 68 Q174 70 168 96"/>
      <path d="M104 148 L100 156 H140 L136 148" fill="#efdcae"/>
      <path d="M40 160 H200" stroke-width="1.4" opacity=".5"/>
    </g>
    ${BRILLO(186, 40, 7)}${BRILLO(56, 58, 5)}
  </svg>`
};

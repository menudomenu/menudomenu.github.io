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

// ---------- lo que escriben los Reyes ----------
// Cinco maneras de escribir; el dueño del portal elige la que más le guste al leerlas (el día 6).
export const ESTILOS = [
  ['todo', 'Un poco de todo'], ['diario', 'Diario del viaje'], ['caracter', 'Con su carácter'],
  ['portal', 'Lo que ven en tu portal'], ['evangelio', 'Como en el Evangelio']
];

const NUM = ['ningún', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
const cuenta = (n, uno, varios, fem = false) => n === 1 ? (fem ? 'una ' : 'un ') + uno : (NUM[n] || n) + ' ' + varios;
const y = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];

/** qué había en el portal la noche en que pasó cada Rey (los regalos de después no los vio) */
function visto(id, regalos, abre) {
  const hasta = abre - REYES[id].dias * DIA;
  const antes = (regalos || []).filter(g => !g.creado || Date.parse(g.creado) < hasta);
  const cartas = antes.filter(g => g.tipo === 'carta').length, cofres = antes.length - cartas;
  const nombres = [...new Set(antes.map(g => String(g.de || '').trim()).filter(Boolean))];
  return { cofres, cartas, total: antes.length, nombres };
}
function contado({ cofres, cartas }) {
  const l = [];
  if (cofres) l.push(cuenta(cofres, 'cofre', 'cofres'));
  if (cartas) l.push(cuenta(cartas, 'carta', 'cartas', true) + ' en el buzón');
  return y(l);
}
function quienes(nombres) {
  if (nombres.length <= 2) return y(nombres);
  const resto = nombres.length - 2;
  return `${nombres[0]}, ${nombres[1]} y ${resto === 1 ? 'una persona más' : (NUM[resto] || resto) + ' personas más'}`;
}

const TEXTOS = {
  melchor: {
    todo: (n, v) => `${n}: aquí Melchor, el de la barba blanca. Salimos de Oriente siguiendo la estrella, y esta noche se ha parado encima de tu portal. `
      + (v.total ? `He contado ${contado(v)}, sin mirar dentro, palabra de Rey. ` : 'Todavía no había ningún regalo, pero ya llegarán: los buenos siempre llegan a última hora. ')
      + 'Te dejo oro, que es lo que se le regala a un rey. Gaspar y Baltasar vienen detrás.',
    diario: n => `3 de enero, de noche.\n${n}: te escribo desde el camino. Salimos de Oriente hace semanas siguiendo la estrella, y esta noche se ha parado un momento encima de tu portal. Me he adelantado para dejarte este oro. Gaspar y Baltasar vienen detrás; Baltasar, como siempre, parándose a mirar cada duna.`,
    caracter: n => `${n}: aquí Melchor, el de la barba blanca. A mi edad las dunas cuestan, y este camello tiene más genio que yo, pero por tu portal merecía la pena. Te dejo oro. No lo gastes todo en turrón… bueno, un poco sí.`,
    portal: (n, v) => v.total
      ? `${n}: he pasado por tu portal esta noche y he contado ${contado(v)}. No he mirado dentro, palabra de Rey. Se nota que hay mucha gente que te quiere. Yo te dejo oro, que también brilla, aunque no tanto.`
      : `${n}: he pasado por tu portal esta noche y todavía estaba tranquilo, sin un solo regalo. No te preocupes: los buenos siempre llegan a última hora. El primero, el mío: oro.`,
    evangelio: n => `${n}: vimos salir una estrella en Oriente y supimos que había nacido un Rey. La seguimos durante muchas noches y nos ha traído hasta tu portal. Te dejo oro, que es lo que se ofrece a los reyes, por el Niño de Belén y por ti, que le has hecho sitio en tu casa.`
  },
  gaspar: {
    todo: (n, v) => `${n}: Melchor tenía razón, tu portal se ve desde muy lejos. En mi lista lo he subrayado dos veces. `
      + (v.nombres.length ? `He visto que ${quienes(v.nombres)} ya ${v.nombres.length === 1 ? 'ha' : 'han'} pasado por aquí. ` : 'Todavía tiene sitio de sobra para los regalos que vienen. ')
      + 'Te dejo incienso, que es lo que se ofrece a Dios: su humo sube despacio hacia la estrella, como una oración. Ya solo falta Baltasar.',
    diario: n => `4 de enero, al amanecer.\n${n}: Melchor tenía razón, tu portal se ve desde muy lejos. Hemos dormido al raso, junto a tus ovejas, que no roncan, pero casi. Te dejo incienso: su humo sube derecho hacia la estrella, y así no nos perdemos. Ya solo falta Baltasar.`,
    caracter: n => `${n}: soy Gaspar, el que lo apunta todo. Llevo una lista con todos los portales del mundo y el tuyo está subrayado dos veces. Te dejo incienso, que huele a iglesia de pueblo y a casa de abuela.\n${n}: ✓`,
    portal: (n, v) => v.nombres.length >= 2
      ? `${n}: entre tus regalos he visto uno de ${v.nombres[0]} y otro de ${v.nombres[1]}${v.nombres.length > 2 ? ', y más que no me ha dado tiempo a apuntar' : ''}. Qué suerte tener gente así. Te dejo incienso y un consejo de Rey: el día 6, ábrelos despacio.`
      : v.nombres.length
        ? `${n}: he visto que ${v.nombres[0]} ya ha pasado por tu portal. Seguro que no es la última persona. Te dejo incienso y un consejo de Rey: el día 6, ábrelo todo despacio.`
        : `${n}: tu portal todavía tiene sitio de sobra. Te dejo incienso, para que huela a fiesta cuando lleguen los demás. Y si nadie se anima, no pasa nada: nosotros sí hemos venido.`,
    evangelio: n => `${n}: el incienso es lo que se ofrece a Dios. Cuando se enciende, el humo sube despacio hacia el cielo, como una oración. Te lo dejo junto al pesebre, para que tu casa huela a Navidad y no se te olvide mirar hacia arriba de vez en cuando.`
  },
  baltasar: {
    todo: (n, v) => `¡Hola, ${n}! Soy Baltasar, el que llega el último porque se para a saludar a todo el mundo. `
      + (v.total ? `Tu portal ya tiene ${cuenta(v.total, 'regalo', 'regalos')} y los camellos no paran de olisquear${v.cofres ? ' los cofres' : ' el buzón'}. ` : 'Los camellos han buscado regalos por toda la isla y solo han encontrado los nuestros. ')
      + 'Te dejo mirra, que sirve para cuidar y curar. Mañana llegamos los tres: deja un poco de agua para los camellos.',
    diario: n => `5 de enero, muy tarde.\n${n}: perdona el retraso, mi camello no tiene ninguna prisa. Te dejo mirra y una buena noticia: mañana llegamos los tres. Deja un poco de agua para los camellos; ellos no lo dirán, pero lo agradecen.`,
    caracter: n => `¡Hola, ${n}! Soy Baltasar, el que llega el último porque se para a saludar a todo el mundo: a los pastores, a las ovejas, a un camello que no era el mío… Te dejo mirra y un secreto: cuando abras tus regalos, dale las gracias a quien te los dejó.`,
    portal: (n, v) => v.total
      ? `${n}: tu portal ya tiene ${cuenta(v.total, 'regalo', 'regalos')} y los camellos no paran de olisquear${v.cofres ? ' los cofres' : ' el buzón'}. Te dejo mirra. Mañana llegamos y entonces sí: podrás abrirlo todo.`
      : `${n}: los camellos han buscado regalos por toda la isla y solo han encontrado los nuestros. Te dejo mirra. Mañana llegamos, y lo bueno de ser los últimos es que nadie nos quita el sitio junto al pesebre.`,
    evangelio: n => `${n}: la mirra es para los hombres: sirve para cuidar y para curar. Así supimos que aquel Niño, además de Rey, era uno de los nuestros. Hoy te la traigo a ti. Mañana llegamos al portal y, como entonces, volveremos a casa por otro camino.`
  }
};

/** la carta de un Rey para el dueño del portal, en el estilo elegido; usa lo que había en el portal cuando pasó */
export function textoRey(id, nombre, { estilo = 'todo', regalos = [], abre = 0 } = {}) {
  const t = TEXTOS[id], f = t[estilo] || t.todo;
  return f(nombre, visto(id, regalos, abre));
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

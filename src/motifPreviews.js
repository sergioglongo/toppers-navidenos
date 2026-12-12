/**
 * Genera una ilustración SVG en miniatura (vista previa visual) para cada uno
 * de los 15 motivos navideños, incluyendo un marcador circular donde irá la cara.
 */

function faceSlot(cx = 60, cy = 46, r = 17, isPet = false) {
  return `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fde6d2" stroke="#d97706" stroke-width="1.6" stroke-dasharray="3 2.5"/>
    <circle cx="${cx - 5.5}" cy="${cy - 2}" r="1.8" fill="#7c2d12" opacity="0.65"/>
    <circle cx="${cx + 5.5}" cy="${cy - 2}" r="1.8" fill="#7c2d12" opacity="0.65"/>
    ${
      isPet
        ? `<ellipse cx="${cx}" cy="${cy + 3}" rx="3.2" ry="2.2" fill="#7c2d12" opacity="0.75"/>
           <path d="M ${cx - 4} ${cy + 7} Q ${cx} ${cy + 10} ${cx + 4} ${cy + 7}" fill="none" stroke="#7c2d12" stroke-width="1.5" stroke-linecap="round"/>`
        : `<path d="M ${cx - 5.5} ${cy + 4.5} Q ${cx} ${cy + 10} ${cx + 5.5} ${cy + 4.5}" fill="none" stroke="#7c2d12" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>`
    }
  `;
}

function elfHat(cx = 60, cy = 32) {
  return `
    <path d="M ${cx - 22} ${cy} Q ${cx - 10} ${cy - 28} ${cx + 22} ${cy - 18} Q ${cx + 12} ${cy - 6} ${cx + 22} ${cy} Z" fill="#15803d" stroke="#14532d" stroke-width="1.5"/>
    <path d="M ${cx - 23} ${cy} L ${cx - 14} ${cy + 7} L ${cx - 5} ${cy + 1} L ${cx + 4} ${cy + 7} L ${cx + 13} ${cy + 1} L ${cx + 23} ${cy} Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.2"/>
    <circle cx="${cx + 23}" cy="${cy - 17}" r="4.5" fill="#fbbf24" stroke="#b45309" stroke-width="1.2"/>
  `;
}

function santaHat(cx = 60, cy = 32) {
  return `
    <path d="M ${cx - 21} ${cy} Q ${cx - 6} ${cy - 28} ${cx + 23} ${cy - 14} Q ${cx + 10} ${cy - 6} ${cx + 21} ${cy} Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.5"/>
    <rect x="${cx - 23}" y="${cy - 3}" width="46" height="9" rx="4.5" fill="#ffffff" stroke="#d1d5db" stroke-width="1.2"/>
    <circle cx="${cx + 24}" cy="${cy - 13}" r="5" fill="#ffffff" stroke="#d1d5db" stroke-width="1.2"/>
  `;
}

const MOTIF_ART = {
  "elf-candy-cane": () => `
    <!-- Bastón de caramelo -->
    <path d="M 27 112 L 27 72 Q 27 58 37 58 Q 45 58 45 66" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>
    <path d="M 27 112 L 27 72 Q 27 58 37 58 Q 45 58 45 66" fill="none" stroke="#dc2626" stroke-width="8" stroke-dasharray="6 6" stroke-linecap="round"/>
    <!-- Piernas rayadas -->
    <rect x="49" y="102" width="8" height="24" rx="4" fill="#ffffff" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 3"/>
    <rect x="63" y="102" width="8" height="24" rx="4" fill="#ffffff" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 3"/>
    <!-- Botitas -->
    <path d="M 44 126 Q 48 122 57 126 L 57 132 L 42 132 Z" fill="#15803d"/>
    <path d="M 63 126 Q 72 122 78 126 L 78 132 L 63 132 Z" fill="#15803d"/>
    <!-- Túnica verde -->
    <path d="M 45 66 L 75 66 L 81 104 L 39 104 Z" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
    <rect x="43" y="88" width="34" height="6" fill="#991b1b"/>
    <rect x="56" y="87" width="8" height="8" rx="1.5" fill="#fbbf24"/>
    <!-- Brazos -->
    <path d="M 45 72 L 32 82" stroke="#16a34a" stroke-width="7" stroke-linecap="round"/>
    <path d="M 75 72 L 92 64" stroke="#16a34a" stroke-width="7" stroke-linecap="round"/>
    <circle cx="93" cy="63" r="4.5" fill="#fde6d2"/>
    ${faceSlot(60, 46, 17, false)}
    ${elfHat(60, 31)}
  `,

  "elf-gift-sack": () => `
    <!-- Bolsa roja grande -->
    <ellipse cx="86" cy="84" rx="22" ry="26" fill="#dc2626" stroke="#991b1b" stroke-width="1.6"/>
    <path d="M 68 68 Q 76 62 84 66" fill="none" stroke="#fbbf24" stroke-width="2.5"/>
    <!-- Piernas corriendo -->
    <path d="M 52 100 L 34 122" stroke="#16a34a" stroke-width="8" stroke-linecap="round"/>
    <path d="M 62 100 L 76 124" stroke="#16a34a" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="31" cy="124" rx="7" ry="4" fill="#dc2626"/>
    <ellipse cx="79" cy="126" rx="7" ry="4" fill="#dc2626"/>
    <!-- Cuerpo inclinado -->
    <path d="M 43 66 L 69 66 L 72 102 L 42 102 Z" fill="#15803d" stroke="#14532d" stroke-width="1.5"/>
    <rect x="42" y="86" width="30" height="5.5" fill="#dc2626"/>
    <path d="M 46 72 L 30 82" stroke="#15803d" stroke-width="7" stroke-linecap="round"/>
    <path d="M 66 72 L 74 64" stroke="#15803d" stroke-width="7" stroke-linecap="round"/>
    ${faceSlot(54, 46, 17, false)}
    ${elfHat(54, 31)}
  `,

  "elf-jumping": () => `
    <!-- Brazos abiertos saltando -->
    <path d="M 44 72 L 20 58" stroke="#16a34a" stroke-width="8" stroke-linecap="round"/>
    <path d="M 76 72 L 100 58" stroke="#16a34a" stroke-width="8" stroke-linecap="round"/>
    <circle cx="18" cy="57" r="4.5" fill="#fde6d2"/>
    <circle cx="102" cy="57" r="4.5" fill="#fde6d2"/>
    <!-- Piernas abiertas en salto -->
    <path d="M 52 100 L 32 120" stroke="#15803d" stroke-width="9" stroke-linecap="round"/>
    <path d="M 68 100 L 90 116" stroke="#15803d" stroke-width="9" stroke-linecap="round"/>
    <ellipse cx="29" cy="122" rx="7" ry="4.5" fill="#dc2626"/>
    <ellipse cx="93" cy="117" rx="7" ry="4.5" fill="#dc2626"/>
    <!-- Cuerpo -->
    <path d="M 45 66 L 75 66 L 78 102 L 42 102 Z" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
    <rect x="43" y="86" width="34" height="6" fill="#78350f"/>
    <rect x="56" y="85" width="8" height="8" rx="1.5" fill="#fbbf24"/>
    ${faceSlot(60, 46, 17, false)}
    ${elfHat(60, 31)}
  `,

  "elf-jingle-bell": () => `
    <!-- Cascabel dorado en mano -->
    <circle cx="95" cy="56" r="9" fill="#fbbf24" stroke="#b45309" stroke-width="1.5"/>
    <line x1="88" y1="58" x2="102" y2="58" stroke="#92400e" stroke-width="1.5"/>
    <circle cx="95" cy="60" r="2" fill="#92400e"/>
    <!-- Brazos bailando -->
    <path d="M 45 72 L 24 84" stroke="#16a34a" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M 75 72 L 90 62" stroke="#16a34a" stroke-width="7.5" stroke-linecap="round"/>
    <!-- Piernas bailando -->
    <path d="M 54 102 L 54 126" stroke="#dc2626" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M 66 102 L 82 118" stroke="#dc2626" stroke-width="7.5" stroke-linecap="round"/>
    <ellipse cx="52" cy="129" rx="7" ry="4" fill="#15803d"/>
    <ellipse cx="85" cy="120" rx="6.5" ry="4" fill="#15803d"/>
    <!-- Vestidito/túnica -->
    <path d="M 46 66 L 74 66 L 84 104 L 36 104 Z" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
    <path d="M 42 74 L 60 80 L 78 74" fill="none" stroke="#fbbf24" stroke-width="2.5"/>
    ${faceSlot(60, 46, 17, false)}
    ${elfHat(60, 31)}
  `,

  "elf-gift-box": () => `
    <!-- Piernitas sentadas -->
    <ellipse cx="36" cy="120" rx="11" ry="7" fill="#15803d"/>
    <ellipse cx="84" cy="120" rx="11" ry="7" fill="#15803d"/>
    <!-- Cuerpo sentado -->
    <rect x="42" y="66" width="36" height="42" rx="12" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
    <!-- Caja de regalo abrazada -->
    <rect x="38" y="84" width="44" height="38" rx="5" fill="#fef3c7" stroke="#d97706" stroke-width="1.6"/>
    <rect x="56" y="84" width="8" height="38" fill="#dc2626"/>
    <rect x="38" y="99" width="44" height="7" fill="#dc2626"/>
    <path d="M 60 84 Q 50 74 47 82 Q 52 86 60 84 Q 68 74 73 82 Q 68 86 60 84" fill="#dc2626"/>
    <!-- Manitos -->
    <circle cx="38" cy="100" r="5" fill="#fde6d2"/>
    <circle cx="82" cy="100" r="5" fill="#fde6d2"/>
    ${faceSlot(60, 46, 17, false)}
    ${elfHat(60, 31)}
  `,

  "elf-dog": () => `
    <!-- Colita -->
    <path d="M 85 112 Q 102 104 98 92" fill="none" stroke="#d97706" stroke-width="7" stroke-linecap="round"/>
    <!-- Orejas de perro -->
    <ellipse cx="38" cy="48" rx="9" ry="16" transform="rotate(14 38 48)" fill="#b45309"/>
    <ellipse cx="82" cy="48" rx="9" ry="16" transform="rotate(-14 82 48)" fill="#b45309"/>
    <!-- Cuerpo sentado con suéter -->
    <ellipse cx="60" cy="96" rx="25" ry="26" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
    <path d="M 38 92 Q 60 100 82 92" fill="none" stroke="#dc2626" stroke-width="6"/>
    <path d="M 40 104 Q 60 110 80 104" fill="none" stroke="#fbbf24" stroke-width="3" stroke-dasharray="4 4"/>
    <!-- Patitas con medias rayadas -->
    <rect x="44" y="106" width="11" height="22" rx="5.5" fill="#ffffff" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 3"/>
    <rect x="65" y="106" width="11" height="22" rx="5.5" fill="#ffffff" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 3"/>
    <ellipse cx="49" cy="128" rx="7" ry="4.5" fill="#d97706"/>
    <ellipse cx="71" cy="128" rx="7" ry="4.5" fill="#d97706"/>
    ${faceSlot(60, 46, 17, true)}
    ${elfHat(60, 31)}
  `,

  "mini-santa": () => `
    <!-- Piernas y botas -->
    <rect x="46" y="104" width="11" height="20" rx="4" fill="#dc2626"/>
    <rect x="63" y="104" width="11" height="20" rx="4" fill="#dc2626"/>
    <rect x="44" y="120" width="15" height="10" rx="4" fill="#1f2937"/>
    <rect x="61" y="120" width="15" height="10" rx="4" fill="#1f2937"/>
    <!-- Brazos -->
    <path d="M 42 74 L 22 64" stroke="#dc2626" stroke-width="9" stroke-linecap="round"/>
    <path d="M 78 74 L 96 86" stroke="#dc2626" stroke-width="9" stroke-linecap="round"/>
    <circle cx="20" cy="63" r="4.5" fill="#fde6d2"/>
    <rect x="90" y="82" width="14" height="14" rx="2" fill="#16a34a"/>
    <line x1="97" y1="82" x2="97" y2="96" stroke="#fbbf24" stroke-width="2.5"/>
    <!-- Traje Papá Noel -->
    <rect x="38" y="65" width="44" height="44" rx="14" fill="#dc2626" stroke="#991b1b" stroke-width="1.5"/>
    <rect x="57" y="65" width="6" height="44" fill="#ffffff"/>
    <rect x="38" y="88" width="44" height="7" fill="#1f2937"/>
    <rect x="55" y="86.5" width="10" height="10" rx="2" fill="#fbbf24"/>
    <rect x="37" y="103" width="46" height="7" rx="3.5" fill="#ffffff" stroke="#e5e7eb"/>
    ${faceSlot(60, 46, 17, false)}
    ${santaHat(60, 31)}
  `,

  "mrs-claus": () => `
    <!-- Zapatitos -->
    <ellipse cx="50" cy="128" rx="7" ry="4.5" fill="#991b1b"/>
    <ellipse cx="70" cy="128" rx="7" ry="4.5" fill="#991b1b"/>
    <rect x="48" y="114" width="6" height="12" fill="#ffffff"/>
    <rect x="66" y="114" width="6" height="12" fill="#ffffff"/>
    <!-- Vestido rojo -->
    <path d="M 44 66 L 76 66 L 88 116 L 32 116 Z" fill="#be123c" stroke="#881337" stroke-width="1.5"/>
    <rect x="31" y="110" width="58" height="7" rx="3.5" fill="#ffffff"/>
    <!-- Delantal blanco -->
    <path d="M 48 82 L 72 82 L 76 109 L 44 109 Z" fill="#ffffff" stroke="#e5e7eb" stroke-width="1.2"/>
    <!-- Bandeja con galletas -->
    <path d="M 75 74 L 94 82" stroke="#be123c" stroke-width="7.5" stroke-linecap="round"/>
    <ellipse cx="96" cy="85" rx="13" ry="5" fill="#9ca3af" stroke="#6b7280"/>
    <circle cx="92" cy="83" r="3.2" fill="#b45309"/>
    <circle cx="99" cy="84" r="3.2" fill="#b45309"/>
    <path d="M 45 74 L 29 86" stroke="#be123c" stroke-width="7.5" stroke-linecap="round"/>
    ${faceSlot(60, 46, 17, false)}
    ${santaHat(60, 31)}
  `,

  "christmas-reindeer": () => `
    <!-- Astas -->
    <path d="M 48 30 L 38 14 M 42 20 L 34 21 M 44 18 L 46 11" stroke="#78350f" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M 72 30 L 82 14 M 78 20 L 86 21 M 76 18 L 74 11" stroke="#78350f" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="38" cy="14" r="3" fill="#dc2626"/>
    <circle cx="82" cy="14" r="3" fill="#dc2626"/>
    <!-- Piernas -->
    <rect x="46" y="102" width="10" height="24" rx="4" fill="#92400e"/>
    <rect x="64" y="102" width="10" height="24" rx="4" fill="#92400e"/>
    <rect x="45" y="122" width="12" height="7" rx="3" fill="#451a03"/>
    <rect x="63" y="122" width="12" height="7" rx="3" fill="#451a03"/>
    <!-- Brazos -->
    <path d="M 42 74 L 24 84" stroke="#92400e" stroke-width="8" stroke-linecap="round"/>
    <path d="M 78 74 L 96 66" stroke="#92400e" stroke-width="8" stroke-linecap="round"/>
    <!-- Cuerpo reno -->
    <ellipse cx="60" cy="88" rx="22" ry="24" fill="#92400e" stroke="#78350f" stroke-width="1.5"/>
    <ellipse cx="60" cy="90" rx="13" ry="15" fill="#fde68a"/>
    <!-- Bufanda -->
    <rect x="42" y="63" width="36" height="9" rx="4" fill="#dc2626"/>
    <rect x="65" y="70" width="9" height="18" rx="3" fill="#16a34a"/>
    ${faceSlot(60, 46, 17, false)}
  `,

  "snowman-scarf": () => `
    <!-- Brazos de rama -->
    <path d="M 38 78 L 18 68 M 24 71 L 20 62" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 82 78 L 102 68 M 96 71 L 100 62" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/>
    <!-- Bolas de nieve -->
    <circle cx="60" cy="108" r="24" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/>
    <circle cx="60" cy="78" r="19" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/>
    <!-- Botones -->
    <circle cx="60" cy="76" r="2.6" fill="#1f2937"/>
    <circle cx="60" cy="86" r="2.6" fill="#1f2937"/>
    <circle cx="60" cy="102" r="2.8" fill="#1f2937"/>
    <!-- Bufanda roja -->
    <rect x="42" y="60" width="36" height="8" rx="4" fill="#dc2626"/>
    <rect x="66" y="66" width="8" height="20" rx="3" fill="#dc2626"/>
    ${faceSlot(60, 45, 16.5, false)}
    <!-- Galera negra -->
    <rect x="38" y="26" width="44" height="5" rx="2.5" fill="#1f2937"/>
    <rect x="45" y="10" width="30" height="18" rx="3" fill="#1f2937"/>
    <rect x="45" y="22" width="30" height="4" fill="#dc2626"/>
  `,

  "gingerbread-man": () => `
    <!-- Brazos galleta -->
    <path d="M 42 74 L 22 68" stroke="#b45309" stroke-width="12" stroke-linecap="round"/>
    <path d="M 78 74 L 98 68" stroke="#b45309" stroke-width="12" stroke-linecap="round"/>
    <!-- Piernas galleta -->
    <path d="M 50 102 L 42 126" stroke="#b45309" stroke-width="12" stroke-linecap="round"/>
    <path d="M 70 102 L 78 126" stroke="#b45309" stroke-width="12" stroke-linecap="round"/>
    <!-- Cuerpo galleta -->
    <rect x="41" y="64" width="38" height="44" rx="16" fill="#b45309" stroke="#78350f" stroke-width="1.5"/>
    <!-- Glaseado blanco -->
    <line x1="25" y1="65" x2="29" y2="73" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="95" y1="65" x2="91" y2="73" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
    <!-- Moño y botones de caramelo -->
    <path d="M 60 68 L 51 64 L 51 72 Z M 60 68 L 69 64 L 69 72 Z" fill="#dc2626"/>
    <circle cx="60" cy="80" r="3.5" fill="#22c55e"/>
    <circle cx="60" cy="92" r="3.5" fill="#dc2626"/>
    ${faceSlot(60, 46, 17, false)}
    ${santaHat(60, 31)}
  `,

  "christmas-angel": () => `
    <!-- Aureola dorada -->
    <ellipse cx="60" cy="18" rx="18" ry="5" fill="none" stroke="#f59e0b" stroke-width="3.5"/>
    <!-- Alitas blancas -->
    <ellipse cx="32" cy="82" rx="17" ry="11" transform="rotate(-20 32 82)" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <ellipse cx="88" cy="82" rx="17" ry="11" transform="rotate(20 88 82)" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <!-- Túnica blanca y dorada -->
    <path d="M 45 64 L 75 64 L 88 126 L 32 126 Z" fill="#fffbeb" stroke="#fcd34d" stroke-width="1.8"/>
    <path d="M 35 118 L 85 118" stroke="#f59e0b" stroke-width="3.5"/>
    <!-- Estrella dorada -->
    <polygon points="60,76 63.5,84 72,84.5 65.5,90 67.5,98 60,93.5 52.5,98 54.5,90 48,84.5 56.5,84" fill="#fbbf24" stroke="#d97706" stroke-width="1.2"/>
    ${faceSlot(60, 45, 17, false)}
  `,

  "elf-hot-cocoa": () => `
    <!-- Piernas y pantuflas de duende -->
    <rect x="48" y="102" width="9" height="22" rx="4" fill="#15803d"/>
    <rect x="63" y="102" width="9" height="22" rx="4" fill="#15803d"/>
    <ellipse cx="48" cy="126" rx="8" ry="4.5" fill="#dc2626"/>
    <ellipse cx="72" cy="126" rx="8" ry="4.5" fill="#dc2626"/>
    <!-- Suéter rayado de duende -->
    <rect x="41" y="66" width="38" height="40" rx="12" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
    <rect x="42" y="76" width="36" height="6" fill="#dc2626"/>
    <rect x="42" y="88" width="36" height="5" fill="#fbbf24"/>
    <!-- Taza de chocolate caliente -->
    <rect x="49" y="84" width="22" height="19" rx="4" fill="#dc2626" stroke="#991b1b" stroke-width="1.5"/>
    <path d="M 71 89 Q 77 89 77 94 Q 77 99 71 99" fill="none" stroke="#dc2626" stroke-width="2.5"/>
    <circle cx="55" cy="83" r="3" fill="#ffffff"/>
    <circle cx="62" cy="82" r="3.2" fill="#ffffff"/>
    <path d="M 56 76 Q 57 71 59 76 M 63 75 Q 64 70 66 75" fill="none" stroke="#9ca3af" stroke-width="1.5"/>
    ${faceSlot(60, 46, 17, false)}
    ${elfHat(60, 31)}
  `,

  "christmas-tree": () => `
    <!-- Piernas y zapatitos -->
    <rect x="49" y="112" width="8" height="14" fill="#ffffff" stroke="#dc2626" stroke-width="2" stroke-dasharray="3 3"/>
    <rect x="63" y="112" width="8" height="14" fill="#ffffff" stroke="#dc2626" stroke-width="2" stroke-dasharray="3 3"/>
    <ellipse cx="52" cy="128" rx="7" ry="4" fill="#dc2626"/>
    <ellipse cx="68" cy="128" rx="7" ry="4" fill="#dc2626"/>
    <!-- Cuerpo de arbolito -->
    <polygon points="60,54 26,115 94,115" fill="#15803d" stroke="#14532d" stroke-width="1.6"/>
    <polygon points="60,44 34,88 86,88" fill="#16a34a" stroke="#14532d" stroke-width="1.4"/>
    <!-- Bolitas de colores -->
    <circle cx="48" cy="82" r="4" fill="#dc2626"/>
    <circle cx="72" cy="84" r="4" fill="#fbbf24"/>
    <circle cx="42" cy="104" r="4" fill="#3b82f6"/>
    <circle cx="60" cy="98" r="4" fill="#dc2626"/>
    <circle cx="78" cy="105" r="4" fill="#fbbf24"/>
    <!-- Sombrero pino con estrella -->
    <polygon points="60,12 41,34 79,34" fill="#15803d" stroke="#14532d" stroke-width="1.4"/>
    <polygon points="60,4 62.5,10 69,10.5 64,14.5 65.5,20 60,17 54.5,20 56,14.5 51,10.5 57.5,10" fill="#fbbf24" stroke="#d97706"/>
    ${faceSlot(60, 48, 16, false)}
  `,

  "polar-bear": () => `
    <!-- Orejitas blancas de oso -->
    <circle cx="43" cy="34" r="7" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <circle cx="77" cy="34" r="7" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <!-- Patitas blancas -->
    <ellipse cx="48" cy="123" rx="9" ry="7" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <ellipse cx="72" cy="123" rx="9" ry="7" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <!-- Cuerpo con suéter nórdico -->
    <ellipse cx="60" cy="92" rx="25" ry="27" fill="#2563eb" stroke="#1e40af" stroke-width="1.5"/>
    <path d="M 38 86 Q 60 92 82 86" fill="none" stroke="#ffffff" stroke-width="5"/>
    <path d="M 39 98 Q 60 104 81 98" fill="none" stroke="#dc2626" stroke-width="5"/>
    <!-- Taza de chocolate caliente -->
    <rect x="78" y="84" width="16" height="15" rx="3" fill="#dc2626" stroke="#991b1b" stroke-width="1.3"/>
    <path d="M 94 88 Q 99 88 99 92 Q 99 96 94 96" fill="none" stroke="#dc2626" stroke-width="2.5"/>
    <path d="M 83 80 Q 84 76 86 80 M 89 80 Q 90 76 92 80" stroke="#9ca3af" stroke-width="1.5" fill="none"/>
    ${faceSlot(60, 47, 17, false)}
    ${santaHat(60, 32)}
  `,
};

export function getMotifPreviewSvg(motifId) {
  const artFn = MOTIF_ART[motifId] || MOTIF_ART["elf-candy-cane"];
  return `<svg viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${artFn()}</svg>`;
}

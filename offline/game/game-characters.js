/* ============================================================
   Expressive Studio-Grade Cel-Shaded Inline SVG Characters
   (100% Offline, Zero PNGs, Zero Filters, Dark-Mode Safe)
   - Prof. Gemino (Fibonacci Search — Cobalt Blue)
   - Prof. Ferrariz (Golden Section Search — Golden Amber & Teal)
   ============================================================ */

function getGameHostInfo(method) {
  if (method === 'gss') {
    return {
      name: 'Prof. Ferrariz',
      tag: 'PROF. FERRARIZ',
      title: 'Host · Prof. Ferrariz',
      subtitle: 'Prof. Ferrariz · Golden Section Quest',
      crest: 'φ',
    };
  }
  return {
    name: 'Prof. Gemino',
    tag: 'PROF. GEMINO',
    title: 'Host · Prof. Gemino',
    subtitle: 'Prof. Gemino · Fibonacci Search Quest',
    crest: 'ƒ',
  };
}

function renderGameCharacterSvg(method, mood = 'idle') {
  const isGss = method === 'gss';

  // Palette: crisp cel-shaded flat-engineered tones with dark-mode rim separation
  const ink = '#172033';
  const skin = '#fde2cb';
  const skinShade = '#e6b896';
  const skinEar = '#f3cbb0';

  const coatBase = isGss ? '#4e2f19' : '#1759bd';
  const coatShade = isGss ? '#311b0c' : '#0f3c86';
  const coatRim = isGss ? '#e59a34' : '#6ea8ff';
  const accentPrimary = isGss ? '#b86108' : '#145bc5';
  const accentTeal = '#0b6a82';
  const accentTealHi = '#1ca0be';
  const hairBase = isGss ? '#472816' : '#1c2b47';
  const hairDeep = isGss ? '#2a160a' : '#101a2e';
  const hairSpec = isGss ? '#b56e35' : '#5384d6';
  const hairRim = isGss ? '#df9744' : '#7cb0ff';
  const irisCol = isGss ? '#0b6a82' : '#1d4ed8';

  // Subtle blueprint medallion backdrop (guarantees contrast in both Light & Dark themes)
  const backdrop = `
    <g class="char-backdrop">
      <rect x="4" y="4" width="132" height="132" rx="4" fill="var(--soft)" stroke="var(--accent-line)" stroke-width="1.6"/>
      <circle cx="70" cy="68" r="50" fill="none" stroke="var(--accent-line)" stroke-width="1" stroke-dasharray="3 4" opacity="0.5"/>
      <path d="M12 20 L12 12 L20 12 M128 20 L128 12 L120 12 M12 120 L12 128 L20 128 M128 120 L128 128 L120 128" fill="none" stroke="var(--accent-line)" stroke-width="1.4" stroke-linecap="square"/>
    </g>`;

  // Mood-driven expressions: eyes, brows, mouth, hand lift, and crisp technical prop badge
  let brows = `<path d="M51 50 Q57 48 63 50 M77 50 Q83 48 89 50" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
  let mouth = `<path d="M62 76 Q70 81 78 76" fill="none" stroke="${ink}" stroke-width="2.3" stroke-linecap="round"/>`;
  let eyes = `
    <g class="char-eyes">
      <ellipse cx="57" cy="59" rx="5.2" ry="4.8" fill="#ffffff"/>
      <ellipse cx="83" cy="59" rx="5.2" ry="4.8" fill="#ffffff"/>
      <circle cx="57.4" cy="59.2" r="3.4" fill="${irisCol}"/>
      <circle cx="83.4" cy="59.2" r="3.4" fill="${irisCol}"/>
      <circle cx="57.6" cy="59.4" r="1.8" fill="${ink}"/>
      <circle cx="83.6" cy="59.4" r="1.8" fill="${ink}"/>
      <circle cx="59" cy="57.6" r="1.25" fill="#ffffff"/>
      <circle cx="85" cy="57.6" r="1.25" fill="#ffffff"/>
      <circle cx="55.8" cy="60.8" r="0.6" fill="#ffffff"/>
      <circle cx="81.8" cy="60.8" r="0.6" fill="#ffffff"/>
      <path d="M51.2 57.5 Q57 53 63 57.5 M77 57.5 Q83 53 88.8 57.5" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>
    </g>`;
  let prop = '';
  let handOffsetY = 0;

  if (mood === 'thinking') {
    brows = `<path d="M51 51 Q57 47 63 48.5 M77 51.5 Q83 49.5 89 51" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
    mouth = `<path d="M64 77.5 Q70 75.5 76 77.5" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`;
    eyes = `
      <g class="char-eyes">
        <ellipse cx="57" cy="59" rx="5.2" ry="4.6" fill="#ffffff"/>
        <ellipse cx="83" cy="59" rx="5.2" ry="4.6" fill="#ffffff"/>
        <circle cx="59" cy="58.6" r="3.3" fill="${irisCol}"/>
        <circle cx="85" cy="58.6" r="3.3" fill="${irisCol}"/>
        <circle cx="59.3" cy="58.6" r="1.7" fill="${ink}"/>
        <circle cx="85.3" cy="58.6" r="1.7" fill="${ink}"/>
        <circle cx="60.4" cy="57.1" r="1.2" fill="#ffffff"/>
        <circle cx="86.4" cy="57.1" r="1.2" fill="#ffffff"/>
        <path d="M51.2 57.5 Q57 53.6 63 57.5 M77 57.5 Q83 53.6 88.8 57.5" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>
      </g>`;
    prop = `
      <g>
        <rect x="103" y="13" width="24" height="22" rx="3" fill="${accentPrimary}" stroke="${ink}" stroke-width="1.6"/>
        <path d="M107 35 L103 40 L113 35 Z" fill="${accentPrimary}" stroke="${ink}" stroke-width="1.3" stroke-linejoin="round"/>
        <text x="115" y="29" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800" font-family="ui-monospace, monospace">?</text>
      </g>`;
    handOffsetY = -2;
  } else if (mood === 'excited') {
    brows = `<path d="M50 47.5 Q57 42.5 63.5 47.5 M76.5 47.5 Q83 42.5 90 47.5" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
    mouth = `<path d="M60 73.5 Q70 86 80 73.5 Z" fill="#c9493b" stroke="${ink}" stroke-width="1.9" stroke-linejoin="round"/><path d="M63 75 L77 75" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/>`;
    prop = `
      <g fill="#f59e0b" stroke="${ink}" stroke-width="1.1" stroke-linejoin="round">
        <path d="M114 14 L117 21 L124 24 L117 27 L114 34 L111 27 L104 24 L111 21 Z"/>
        <path d="M23 19 L25 24 L30 26 L25 28 L23 33 L21 28 L16 26 L21 24 Z"/>
      </g>`;
    handOffsetY = -5;
  } else if (mood === 'victory') {
    brows = `<path d="M50 47 Q57 42 63.5 47 M76.5 47 Q83 42 90 47" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
    mouth = `<path d="M59.5 73 Q70 86.5 80.5 73 Z" fill="#c9493b" stroke="${ink}" stroke-width="1.9" stroke-linejoin="round"/><path d="M62.5 74.8 L77.5 74.8" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>`;
    eyes = `
      <g class="char-eyes">
        <path d="M51.5 60 Q57 53 62.5 60" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M77.5 60 Q83 53 88.5 60" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>
      </g>`;
    prop = `
      <g>
        <path d="M114 13 L117.5 21 L126 24.5 L117.5 28 L114 36 L110.5 28 L102 24.5 L110.5 21 Z" fill="#fbbf24" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M24 16 L26.2 21.5 L32 23.5 L26.2 25.5 L24 31 L21.8 25.5 L16 23.5 L21.8 21.5 Z" fill="#34d399" stroke="${ink}" stroke-width="1.1" stroke-linejoin="round"/>
      </g>`;
    handOffsetY = -7;
  } else if (mood === 'smug') {
    brows = `<path d="M51 49.5 L63.5 51.5 M76.5 49 L89 46.5" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
    mouth = `<path d="M62 77 Q72 80.5 80 73.5" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
    eyes = `
      <g class="char-eyes">
        <ellipse cx="57" cy="60" rx="5" ry="3.6" fill="#ffffff"/>
        <ellipse cx="83" cy="60" rx="5" ry="3.6" fill="#ffffff"/>
        <circle cx="58.2" cy="60" r="3" fill="${irisCol}"/>
        <circle cx="84.2" cy="60" r="3" fill="${irisCol}"/>
        <circle cx="58.5" cy="60" r="1.5" fill="${ink}"/>
        <circle cx="84.5" cy="60" r="1.5" fill="${ink}"/>
        <circle cx="59.6" cy="58.8" r="1.05" fill="#ffffff"/>
        <circle cx="85.6" cy="58.8" r="1.05" fill="#ffffff"/>
        <path d="M51 57.5 L63 58.2 M77 58.2 L89 57.5" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>
      </g>`;
    prop = `
      <g>
        <rect x="92" y="13" width="37" height="20" rx="3" fill="#15803d" stroke="${ink}" stroke-width="1.4"/>
        <text x="110.5" y="27" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="800" font-family="ui-monospace, monospace">↻ -1</text>
      </g>`;
    handOffsetY = -3;
  } else if (mood === 'shocked') {
    brows = `<path d="M50 45.5 L63 49.5 M90 45.5 L77 49.5" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>`;
    mouth = `<ellipse cx="70" cy="77.5" rx="5.4" ry="6.4" fill="#c9493b" stroke="${ink}" stroke-width="2"/>`;
    eyes = `
      <g class="char-eyes">
        <ellipse cx="57" cy="59" rx="5.8" ry="5.8" fill="#ffffff" stroke="${ink}" stroke-width="1.6"/>
        <ellipse cx="83" cy="59" rx="5.8" ry="5.8" fill="#ffffff" stroke="${ink}" stroke-width="1.6"/>
        <circle cx="57" cy="59" r="2.1" fill="${ink}"/>
        <circle cx="83" cy="59" r="2.1" fill="${ink}"/>
        <circle cx="58.2" cy="57.7" r="0.9" fill="#ffffff"/>
        <circle cx="84.2" cy="57.7" r="0.9" fill="#ffffff"/>
      </g>`;
    prop = `
      <g>
        <path d="M108 26 Q114 36 108 42 Q102 36 108 26 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1.5"/>
        <path d="M106.5 34 Q107.5 37 109 38" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round"/>
      </g>`;
    handOffsetY = 2;
  }

  // Tailored outfit + foreground posed hand with domain instrument
  const outfit = isGss
    ? `<!-- Prof. Ferrariz: tailored espresso blazer, ocean-teal collar trim, flowing amber scarf, φ pin & posed hand holding golden-ratio divider -->
       <g class="char-outfit">
         <!-- Outer rim highlight for dark-mode separation -->
         <path d="M22 135 C25 103 42 94 70 94 C98 94 115 103 118 135" fill="none" stroke="${coatRim}" stroke-width="3.6" stroke-linecap="round" opacity="0.85"/>
         <!-- Blazer body + cel-shaded left shadow -->
         <path d="M23 136 C25 104 42 95 70 95 C98 95 115 104 117 136 Z" fill="${coatBase}" stroke="${ink}" stroke-width="2.2"/>
         <path d="M23 136 C25 104 42 95 57 95 L52 136 Z" fill="${coatShade}" opacity="0.65"/>
         <!-- Crisp cream inner blouse -->
         <path d="M53 95 L70 124 L87 95 Z" fill="#fffaf2" stroke="${ink}" stroke-width="1.7"/>
         <!-- Ocean-teal structured collar trim -->
         <path d="M47 96 L58 119 L52 122 L42 103 Z" fill="${accentTeal}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
         <path d="M93 96 L82 119 L88 122 L98 103 Z" fill="${accentTeal}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
         <path d="M48 98 L56 116 M92 98 L84 116" stroke="${accentTealHi}" stroke-width="1.2" opacity="0.85"/>
         <!-- Flowing golden-amber scarf with cel-shaded folds -->
         <path d="M46 93 Q70 107 94 93 L91 107 Q70 119 49 107 Z" fill="#d97706" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
         <path d="M52 100 Q70 109 88 100" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
         <path d="M77 104 L88 135 L73 135 L68 109 Z" fill="#c26206" stroke="${ink}" stroke-width="1.7" stroke-linejoin="round"/>
         <path d="M79 108 L84 132" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>
         <!-- Ocean-teal + gold φ enamel pin -->
         <rect x="90" y="110" width="18" height="16" rx="2.5" fill="${accentTeal}" stroke="#fbbf24" stroke-width="1.6"/>
         <text x="99" y="122" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="700" font-family="Cambria Math, Georgia, serif">φ</text>
         <!-- Posed foreground hand holding golden-ratio divider/caliper -->
         <g transform="translate(0, ${handOffsetY})">
           <!-- Sleeve cuff -->
           <path d="M16 136 L22 114 L38 117 L34 136 Z" fill="${coatBase}" stroke="${ink}" stroke-width="2"/>
           <path d="M21 114 L38 117 L37 122 L20 119 Z" fill="${accentTeal}" stroke="${ink}" stroke-width="1.4"/>
           <!-- Golden-ratio divider/caliper legs -->
           <g stroke="${ink}" stroke-width="1.5" stroke-linejoin="round">
             <path d="M29 94 L18 124 L21.5 124 L31 96 Z" fill="#f5b83d"/>
             <path d="M31 94 L44 123 L40.5 123 L29 96 Z" fill="#d48212"/>
             <line x1="23" y1="111" x2="38" y2="111" stroke="#b45309" stroke-width="2"/>
             <circle cx="30" cy="94" r="4.5" fill="#fbbf24"/>
             <circle cx="30" cy="94" r="2" fill="${accentTeal}"/>
           </g>
           <!-- Posed hand & fingers gripping the divider -->
           <path d="M22 115 C20 107 24 103 31 104 C36 104.5 39 108 38 113 C37 118 33 120 26 119 Z" fill="${skin}" stroke="${ink}" stroke-width="1.8"/>
           <path d="M26 108 L35 109 M26 112 L36 113" stroke="${skinShade}" stroke-width="1.5" stroke-linecap="round"/>
         </g>
       </g>`
    : `<!-- Prof. Gemino: tailored cobalt academic blazer, collared shirt + navy tie, Fₙ pin & posed hand holding brass drafting compass -->
       <g class="char-outfit">
         <!-- Outer rim highlight for dark-mode separation -->
         <path d="M22 135 C25 103 42 94 70 94 C98 94 115 103 118 135" fill="none" stroke="${coatRim}" stroke-width="3.6" stroke-linecap="round" opacity="0.85"/>
         <!-- Cobalt blazer body + cel-shaded left plane -->
         <path d="M23 136 C25 104 42 95 70 95 C98 95 115 104 117 136 Z" fill="${coatBase}" stroke="${ink}" stroke-width="2.2"/>
         <path d="M23 136 C25 104 42 95 56 95 L51 136 Z" fill="${coatShade}" opacity="0.58"/>
         <!-- Crisp white collared shirt -->
         <path d="M52 95 L70 125 L88 95 Z" fill="#f8fafc" stroke="${ink}" stroke-width="1.8"/>
         <path d="M55 95 L64 108 L70 101 L76 108 L85 95" fill="#ffffff" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
         <!-- Deep-navy tie with diagonal stripe -->
         <path d="M66.5 101 L73.5 101 L72 108 L68 108 Z" fill="#0d254f" stroke="${ink}" stroke-width="1.4"/>
         <path d="M68 108 L72 108 L75 135 L65 135 Z" fill="#102d61" stroke="${ink}" stroke-width="1.5"/>
         <path d="M67 116 L73 113 M66.5 124 L74 121" stroke="#60a5fa" stroke-width="1.6" stroke-linecap="round"/>
         <!-- Structured notched lapels -->
         <path d="M48 95 L61 124 L53 126 L42 104 L48 101 Z" fill="${coatShade}" stroke="${ink}" stroke-width="1.7" stroke-linejoin="round"/>
         <path d="M92 95 L79 124 L87 126 L98 104 L92 101 Z" fill="${coatShade}" stroke="${ink}" stroke-width="1.7" stroke-linejoin="round"/>
         <path d="M49 97 L59 121 M91 97 L81 121" stroke="#60a5fa" stroke-width="1.1" opacity="0.65"/>
         <!-- Gold-trimmed Fₙ enamel lapel pin -->
         <rect x="89" y="109" width="20" height="16" rx="2.5" fill="#0b2859" stroke="#f0b43c" stroke-width="1.6"/>
         <text x="99" y="120.5" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700" font-family="Cambria Math, Georgia, serif">Fₙ</text>
         <!-- Posed foreground hand holding brass drafting compass -->
         <g transform="translate(0, ${handOffsetY})">
           <!-- Sleeve cuff -->
           <path d="M16 136 L22 114 L38 117 L34 136 Z" fill="${coatBase}" stroke="${ink}" stroke-width="2"/>
           <path d="M21 114 L38 117 L37 121 L20 118 Z" fill="#f8fafc" stroke="${ink}" stroke-width="1.3"/>
           <!-- Brass drafting compass -->
           <g stroke="${ink}" stroke-width="1.5" stroke-linejoin="round">
             <rect x="28.5" y="83" width="3" height="7" rx="1" fill="#f4c553"/>
             <path d="M29 93 L18 124 L21.5 124 L31 96 Z" fill="#e6a92c"/>
             <path d="M31 93 L43 124 L39.5 124 L29 96 Z" fill="#c27a12"/>
             <circle cx="30" cy="93" r="4.6" fill="#f7cf68"/>
             <circle cx="30" cy="93" r="1.8" fill="#1759bd"/>
           </g>
           <!-- Posed hand & fingers gripping the compass -->
           <path d="M22 115 C20 107 24 103 31 104 C36 104.5 39 108 38 113 C37 118 33 120 26 119 Z" fill="${skin}" stroke="${ink}" stroke-width="1.8"/>
           <path d="M26 108 L35 109 M26 112 L36 113" stroke="${skinShade}" stroke-width="1.5" stroke-linecap="round"/>
         </g>
       </g>`;

  // Layered hair with specular highlight arcs + dark-mode rim
  const hairBack = isGss
    ? `<path d="M37 56 C33 73 35 90 43 99 L51 87 C46 78 44 68 45 55 Z" fill="${hairDeep}" stroke="${ink}" stroke-width="1.9"/>
       <path d="M103 56 C107 73 105 90 97 99 L89 87 C94 78 96 68 95 55 Z" fill="${hairDeep}" stroke="${ink}" stroke-width="1.9"/>`
    : '';

  const hairFront = isGss
    ? `<g class="char-hair">
         <!-- Top rim highlight for dark-mode separation -->
         <path d="M38 55 C38 24 52 17 70 17 C88 17 102 25 102 55" fill="none" stroke="${hairRim}" stroke-width="3.2" stroke-linecap="round" opacity="0.8"/>
         <path d="M39 58 C38 25 52 18 70 18 C88 18 102 26 101 58 C95 43 85 37 73 37 C59 37 46 43 39 58 Z" fill="${hairBase}" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
         <!-- Swept framing locks -->
         <path d="M39 54 C36 69 38 82 46 91 L50 81 C46 73 44 65 45 54 Z" fill="${hairBase}" stroke="${ink}" stroke-width="1.8"/>
         <path d="M101 54 C104 69 102 82 94 91 L90 81 C94 73 96 65 95 54 Z" fill="${hairBase}" stroke="${ink}" stroke-width="1.8"/>
         <!-- Layered side-swept bangs -->
         <path d="M52 34 Q66 43 84 36 Q71 45 58 43 Z" fill="${hairDeep}" opacity="0.65"/>
         <!-- Clean cel-shaded specular highlight arcs -->
         <path d="M49 32 Q62 24 77 27" fill="none" stroke="${hairSpec}" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
         <path d="M82 30 Q90 34 94 42" fill="none" stroke="${hairSpec}" stroke-width="2.3" stroke-linecap="round" opacity="0.75"/>
       </g>`
    : `<g class="char-hair">
         <!-- Top rim highlight for dark-mode separation -->
         <path d="M40 50 C40 24 53 18 70 18 C87 18 100 26 100 50" fill="none" stroke="${hairRim}" stroke-width="3.2" stroke-linecap="round" opacity="0.8"/>
         <!-- Main academic hair silhouette + cowlick crest -->
         <path d="M41 52 C40 26 53 19 70 19 C87 19 99 28 99 52 C92 39 82 36 70 36 C56 36 47 41 41 52 Z" fill="${hairBase}" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round"/>
         <path d="M59 20 L65 11 L73 20 L80 14 L83 23" fill="${hairBase}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
         <!-- Layered side-swept bangs -->
         <path d="M45 43 L54 36 L58 42 L70 35 L76 41 L89 37 L95 45 C87 38 78 36 70 36 C59 36 51 39 45 43 Z" fill="${hairDeep}" opacity="0.7"/>
         <!-- Clean cel-shaded specular highlight arcs -->
         <path d="M51 30 Q63 24 76 26" fill="none" stroke="${hairSpec}" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
         <path d="M81 28 Q89 32 93 39" fill="none" stroke="${hairSpec}" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>
       </g>`;

  // Studio eyewear: sharp rectangular cobalt frames (Gemino) / sleek half-rim amber+teal glasses (Ferrariz)
  const eyewear = isGss
    ? `<g class="char-eyewear">
         <!-- Sleek half-rim studio glasses with subtle lens sheen -->
         <path d="M47 54 L66 54 L65 65 Q56.5 67 48 64 Z" fill="rgba(255,255,255,0.14)" stroke="${accentTeal}" stroke-width="1.3"/>
         <path d="M74 54 L93 54 L92 64 Q83.5 67 75 65 Z" fill="rgba(255,255,255,0.14)" stroke="${accentTeal}" stroke-width="1.3"/>
         <!-- Warm amber browline upper rims -->
         <path d="M46 54.5 Q56.5 52 66.5 54.5" fill="none" stroke="#b45309" stroke-width="2.6" stroke-linecap="round"/>
         <path d="M73.5 54.5 Q83.5 52 94 54.5" fill="none" stroke="#b45309" stroke-width="2.6" stroke-linecap="round"/>
         <path d="M66.5 55.5 Q70 53.5 73.5 55.5" fill="none" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>
         <!-- Diagonal specular lens sheen -->
         <path d="M50 56 L54 56 L50 63 Z M77 56 L81 56 L77 63 Z" fill="#ffffff" opacity="0.28"/>
       </g>`
    : `<g class="char-eyewear">
         <!-- Sharp rectangular cobalt studio glasses with diagonal lens sheen -->
         <rect x="46" y="52.5" width="21" height="14.5" rx="2.5" fill="rgba(255,255,255,0.15)" stroke="#0f2c59" stroke-width="2.4"/>
         <rect x="73" y="52.5" width="21" height="14.5" rx="2.5" fill="rgba(255,255,255,0.15)" stroke="#0f2c59" stroke-width="2.4"/>
         <line x1="67" y1="58.5" x2="73" y2="58.5" stroke="#0f2c59" stroke-width="2.4"/>
         <line x1="43" y1="57.5" x2="46" y2="57.5" stroke="#0f2c59" stroke-width="2.2"/>
         <line x1="94" y1="57.5" x2="97" y2="57.5" stroke="#0f2c59" stroke-width="2.2"/>
         <path d="M49 54.5 L54 54.5 L49 63 Z M76 54.5 L81 54.5 L76 63 Z" fill="#ffffff" opacity="0.26"/>
       </g>`;

  return `<svg viewBox="0 0 140 140" style="width:100%;height:100%;display:block;" aria-hidden="true">
    ${backdrop}
    <g class="char-bob">
      ${hairBack}
      ${outfit}
      <!-- Neck + cel-shaded chin cast shadow -->
      <path d="M62 82 L78 82 L79 97 Q70 101 61 97 Z" fill="${skin}" stroke="${ink}" stroke-width="2"/>
      <path d="M62 82 L78 82 L78 90 Q70 93 62 89 Z" fill="${skinShade}"/>
      <!-- Sculpted ears -->
      <ellipse cx="44" cy="61" rx="4.2" ry="6.2" fill="${skinEar}" stroke="${ink}" stroke-width="1.9"/>
      <ellipse cx="96" cy="61" rx="4.2" ry="6.2" fill="${skinEar}" stroke="${ink}" stroke-width="1.9"/>
      <path d="M43.5 59 Q45 61 43.5 63.5 M96.5 59 Q95 61 96.5 63.5" fill="none" stroke="${skinShade}" stroke-width="1.4" stroke-linecap="round"/>
      <!-- Sculpted head & jawline + subtle cel-shaded cheek contour -->
      <path d="M45 43 C45 27 56 22 70 22 C84 22 95 27 95 43 L94 64 C93 76 82 86 70 87 C58 86 47 76 46 64 Z" fill="${skin}" stroke="${ink}" stroke-width="2.2"/>
      <path d="M88 45 L87.5 64 C86.5 74 79 82 70 84.5 C80 84.5 91.5 75.5 92.5 64 L93.5 45 Z" fill="${skinShade}" opacity="0.52"/>
      ${hairFront}
      ${brows}
      ${eyes}
      <!-- Crisp nose + subtle blush -->
      <path d="M70 59 L68.6 66 Q70 67.5 72 66.2" fill="none" stroke="#c89472" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="52" cy="68.5" rx="4.2" ry="2.1" fill="#f43f5e" opacity="0.24"/>
      <ellipse cx="88" cy="68.5" rx="4.2" ry="2.1" fill="#f43f5e" opacity="0.24"/>
      ${eyewear}
      ${mouth}
      ${prop}
    </g>
  </svg>`;
}

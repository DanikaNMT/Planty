const leaf = (x, y, length, width, angle, fill) => (
  <path
    key={`${x}-${angle}-${length}`}
    d={`M0 0C${-width} ${-length * 0.3} ${-width * 0.8} ${-length * 0.75} 0 ${-length}C${width * 0.8} ${-length * 0.75} ${width} ${-length * 0.3} 0 0Z`}
    transform={`translate(${x} ${y}) rotate(${angle})`}
    fill={fill}
  />
);

const DARK = '#1f6b45', MID = '#2f8a59', LIGHT = '#62ad6f';

const plants = {
  Monstera: {
    pot: '#e6b93f',
    art: [
      leaf(24, 33, 25, 9, -48, DARK), leaf(24, 33, 25, 9, 48, DARK), leaf(24, 33, 29, 10, 0, MID),
      <path key="cuts" d="m24 26-6-3m6-2-7-4m7 9 6-3m-6-2 7-4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    ]
  },
  'Snake plant': {
    pot: '#31628f',
    art: [leaf(20, 33, 24, 3.4, -10, DARK), leaf(28, 33, 26, 3.4, 9, DARK), leaf(24, 33, 31, 3.8, 0, LIGHT), leaf(24, 33, 26, 1.5, 0, MID)]
  },
  Pothos: {
    pot: '#c9d3cc',
    art: [leaf(23, 33, 17, 6, -28, MID), leaf(25, 33, 18, 6, 26, DARK), leaf(24, 33, 15, 5, 0, LIGHT), leaf(15, 31, 13, 5, -152, MID), leaf(33, 31, 14, 5, 155, LIGHT), leaf(35, 40, 9, 4, 170, MID)]
  },
  Basil: {
    pot: '#a8633d',
    art: [leaf(24, 33, 13, 5, -62, LIGHT), leaf(24, 33, 13, 5, 62, LIGHT), leaf(24, 26, 13, 5, -52, MID), leaf(24, 26, 13, 5, 52, MID), leaf(24, 21, 14, 5, 0, LIGHT)]
  },
  'Peace lily': {
    pot: '#31628f',
    art: [
      leaf(24, 33, 21, 5, -46, DARK), leaf(24, 33, 21, 5, 46, DARK), leaf(24, 33, 20, 5, -16, MID),
      <path key="stem" d="M25 33 29 17" stroke={MID} strokeWidth="1.8" />,
      <path key="flower" d="M29 18c-5-4-4-10 1-14 4 5 4 11-1 14Z" fill="#fff" stroke="#b9c7be" />,
      <path key="spike" d="M29.5 15V9" stroke="#e6b93f" strokeWidth="2" strokeLinecap="round" />
    ]
  },
  Cactus: {
    pot: '#a8633d',
    art: [
      <path key="body" d="M18 34V14a6 6 0 0 1 12 0v20Z" fill={MID} />,
      <path key="arms" d="M18 26h-3a3 3 0 0 1-3-3v-3m18 3h3a3 3 0 0 0 3-3v-4" stroke={MID} strokeWidth="5" strokeLinecap="round" />,
      <path key="lines" d="M22 13v19m4-19v19" stroke={LIGHT} strokeWidth="1.2" strokeDasharray="1.5 3" />
    ]
  }
};

const generic = { pot: '#c9d3cc', art: [leaf(24, 33, 22, 7, -34, MID), leaf(24, 33, 22, 7, 34, DARK), leaf(24, 33, 25, 7, 0, LIGHT)] };

export function PlantArt({ kind, className = '' }) {
  const { pot, art } = plants[kind] ?? generic;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {kind === 'Pothos' && <path d="M14 32h20l-3 14H17Z" fill={pot} />}
      {art}
      {kind !== 'Pothos' && <path d="M14 32h20l-3 14H17Z" fill={pot} />}
    </svg>
  );
}

/** Finds a drawing for a species somebody typed, such as "Monstera deliciosa". */
export function artFor(...names) {
  const text = names.filter(Boolean).join(' ').toLowerCase();
  const words = { Monstera: ['monstera'], 'Snake plant': ['snake', 'sansevieria', 'aloe'], Pothos: ['pothos', 'epipremnum', 'ivy', 'philodendron'], Basil: ['basil', 'mint', 'basilicum', 'munt'], 'Peace lily': ['peace lily', 'spathiphyllum', 'orchid'], Cactus: ['cactus'] };
  return Object.keys(words).find((kind) => words[kind].some((word) => text.includes(word)));
}

export function PlantPhoto({ plant, url, className = '', alt = '' }) {
  return (
    <span className={`photo ${className}`}>
      <PlantArt kind={artFor(plant.speciesName, plant.name)} />
      {url && <img src={url} alt={alt} loading="lazy" onError={(e) => e.currentTarget.remove()} />}
    </span>
  );
}

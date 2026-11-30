import type { Arte } from './personagens';

/** Cenário de batalha: um campo verde aberto, com céu, colinas e grama. */

function rng(semente: number) {
  let s = semente;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const FUNDO_CAMPO = (() => {
  const r = rng(42);

  const nuvem = (x: number, y: number, e: number) => `
    <g transform="translate(${x} ${y}) scale(${e})" opacity=".95">
      <ellipse cx="0" cy="10" rx="70" ry="22" fill="#ffffff"/>
      <circle cx="-30" cy="0" r="26" fill="#ffffff"/>
      <circle cx="8" cy="-12" r="34" fill="#ffffff"/>
      <circle cx="42" cy="2" r="24" fill="#ffffff"/>
      <ellipse cx="0" cy="22" rx="66" ry="10" fill="#d8ecfb"/>
    </g>`;

  const arvore = (x: number, y: number, e: number, cor: string, sombra: string) => `
    <g transform="translate(${x} ${y}) scale(${e})">
      <rect x="-5" y="-6" width="10" height="34" rx="3" fill="#6b4a2b"/>
      <circle cx="0" cy="-26" r="28" fill="${sombra}"/>
      <circle cx="-14" cy="-18" r="20" fill="${cor}"/>
      <circle cx="12" cy="-34" r="22" fill="${cor}"/>
      <circle cx="-4" cy="-40" r="14" fill="#ffffff" opacity=".12"/>
    </g>`;

  let arvores = '';
  for (const [x, y, e] of [[60, 222, 0.9], [118, 230, 0.7], [820, 214, 1], [880, 226, 0.8], [930, 220, 0.6], [470, 214, 0.55]] as const) {
    arvores += arvore(x, y, e, '#3f9c4a', '#2f7d3a');
  }

  // Tufos de grama e flores espalhados pelo campo.
  let detalhes = '';
  for (let i = 0; i < 90; i++) {
    const y = 270 + r() * 270;
    const x = r() * 960;
    const e = 0.5 + ((y - 270) / 270) * 1.1;
    const tom = r() < 0.5 ? '#4fae4a' : '#3e9640';
    detalhes += `<path d="M${x} ${y} l${-4 * e} ${-10 * e} M${x} ${y} l0 ${-13 * e} M${x} ${y} l${4 * e} ${-10 * e}" stroke="${tom}" stroke-width="${2 * e}" stroke-linecap="round"/>`;
  }
  const coresFlor = ['#ffffff', '#ffe066', '#ff9fb2', '#c9b6ff'];
  for (let i = 0; i < 46; i++) {
    const y = 280 + r() * 255;
    const x = r() * 960;
    const e = 0.6 + ((y - 280) / 255) * 0.9;
    const cor = coresFlor[Math.floor(r() * coresFlor.length)];
    detalhes += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${e.toFixed(2)})">
      <circle cx="-3" cy="0" r="3" fill="${cor}"/><circle cx="3" cy="0" r="3" fill="${cor}"/>
      <circle cx="0" cy="-3" r="3" fill="${cor}"/><circle cx="0" cy="3" r="3" fill="${cor}"/>
      <circle cx="0" cy="0" r="2" fill="#f5a623"/></g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 960 540">
    <defs>
      <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5fb4f0"/>
        <stop offset="1" stop-color="#bfe6ff"/>
      </linearGradient>
      <linearGradient id="grama" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7cc95a"/>
        <stop offset="1" stop-color="#4b9f3c"/>
      </linearGradient>
      <radialGradient id="sol" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#fffbe0"/>
        <stop offset=".45" stop-color="#fff2a8" stop-opacity=".9"/>
        <stop offset="1" stop-color="#fff2a8" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="960" height="540" fill="url(#ceu)"/>
    <circle cx="790" cy="90" r="90" fill="url(#sol)"/>
    <circle cx="790" cy="90" r="30" fill="#fff6c4"/>
    ${nuvem(150, 70, 0.9)}${nuvem(520, 110, 0.6)}${nuvem(650, 50, 0.75)}
    <path d="M0 200 Q120 140 260 180 Q380 120 520 175 Q660 130 800 170 Q900 140 960 165 V260 H0 Z" fill="#8fc7a0" opacity=".8"/>
    <path d="M0 225 Q160 175 330 215 Q520 170 700 210 Q850 185 960 205 V280 H0 Z" fill="#5daa5a"/>
    ${arvores}
    <path d="M0 250 Q240 225 480 245 Q720 262 960 240 V540 H0 Z" fill="url(#grama)"/>
    <path d="M0 330 Q300 300 560 330 Q780 355 960 320 V540 H0 Z" fill="#5fb447" opacity=".55"/>
    <path d="M380 540 Q430 400 470 300 Q480 270 490 252 L520 252 Q540 300 590 400 Q640 480 700 540 Z" fill="#c9a86a" opacity=".35"/>
    ${detalhes}
    <ellipse cx="200" cy="520" rx="260" ry="40" fill="#3d8a32" opacity=".35"/>
    <ellipse cx="780" cy="525" rx="260" ry="40" fill="#3d8a32" opacity=".35"/>
  </svg>`;
})();

export const ARTES_CAMPO: Arte[] = [{ chave: 'fundo-campo', largura: 960, altura: 540, svg: FUNDO_CAMPO }];

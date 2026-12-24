// Körperkarte (vorne/hinten) mit den 12 Volumengruppen. Eigene, vereinfachte Pfade: je Figur eine
// Körperhälfte im Raster 200 × 412, die an der Mittelachse x = 100 gespiegelt wird.
import { GROUPS } from '../engine/taxonomy.js';
import { clamp, fmt } from '../engine/util.js';
import { html } from './dom.js';

const BODY = 'M100 46L109 46C109 56 111 62 119 66C130 70 143 72 149 84C154 95 154 108 156 122C160 138 166 152 168 170C170 184 173 196 175 208C176 219 170 227 165 219C161 210 160 198 157 188C151 174 146 160 143 146C141 138 139 130 137 122C135 138 131 150 130 163C130 176 135 188 137 204C140 226 138 250 132 272C130 284 134 298 133 314C131 336 125 356 122 376C122 384 127 390 128 396C124 402 111 402 109 396C109 376 108 356 108 336C106 318 107 300 107 284C106 262 104 240 100 222Z';
const FRONT = {
  chest: 'M102 78C111 73 124 73 131 79C136 88 135 101 127 108C118 113 107 112 102 107Z',
  front_delts: 'M127 72C137 73 143 79 143 90C143 98 141 104 138 108C137 99 138 88 133 79Z',
  side_delts: 'M143 77C151 83 153 95 154 110C150 115 144 114 140 111C144 104 147 90 143 77Z',
  biceps: 'M140 114C145 117 151 117 155 114C158 126 161 138 162 148C157 153 151 152 147 147C143 137 140 126 140 114Z',
  core: 'M102 112C110 116 122 115 131 110C134 125 129 143 127 160C124 176 112 192 102 201Z',
  quads: 'M103 210C113 202 123 189 129 177C135 194 139 222 134 250C130 266 120 272 112 264C106 248 103 230 103 210Z',
};
const BACK = {
  back: 'M102 50L107 50C108 60 112 66 121 70C129 74 131 80 132 90C134 100 136 108 135 118C132 136 124 150 116 160C111 164 106 166 102 166Z',
  rear_delts: 'M127 71C139 73 149 78 152 92C153 97 153 101 153 104C147 108 140 107 137 102C135 91 134 80 127 71Z',
  triceps: 'M139 108C144 112 150 111 154 108C157 122 161 136 162 148C157 153 151 152 147 147C142 135 139 121 139 108Z',
  glutes: 'M102 172C110 165 122 164 129 168C135 180 138 196 136 208C128 220 110 221 102 213Z',
  hamstrings: 'M104 222C114 226 128 223 136 215C139 234 136 254 131 270C126 281 115 281 110 273C106 256 104 240 104 222Z',
  calves: 'M109 288C115 281 126 281 131 289C135 306 130 328 124 344C119 350 113 347 111 339C108 322 107 304 109 288Z',
};
const both = d => html`<path d="${d}"/><path d="${d}" transform="matrix(-1 0 0 1 200 0)"/>`;

/** Anteil am unteren Wochenziel, 0…1 (1 = Ziel erreicht). */
export const fillShare = (total, target) => clamp(target[0] ? total / target[0] : total > 0 ? 1 : 0, 0, 1);

/** groups: {key: {total, target:[lo,hi]}}; selected: Gruppe. Tippen löst data-act="group" aus. */
export function muscleMap(groups, selected) {
  const figure = (parts, name) => html`<svg class="body" viewBox="22 4 156 402" role="group" aria-label="Körper ${name}">
    <g class="base"><ellipse cx="100" cy="27" rx="14.5" ry="18.5"/>${both(BODY)}</g>
    ${Object.entries(parts).map(([k, d]) => {
      const g = groups[k], level = Math.ceil(fillShare(g.total, g.target) * 4 - 1e-9);
      return html`<g class="muscle l${Math.max(0, level)}${selected === k ? ' on' : ''}" data-act="group" data-key="${k}" role="button" tabindex="0"
        aria-label="${GROUPS[k]}: ${fmt(g.total)} Sätze, Ziel ${g.target[0]} bis ${g.target[1]}">${both(d)}</g>`;
    })}</svg>`;
  return html`<div class="map">${figure(FRONT, 'von vorne')}${figure(BACK, 'von hinten')}</div>
    <div class="ramp" aria-hidden="true"><span>nichts</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>Ziel erreicht</span></div>`;
}

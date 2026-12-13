import { lindaOutline } from './lindaVascularSilhouette';
import { marisAccents, marisOutline } from './marisVascularSilhouette';
import { vixenAccents, vixenOutline } from './vixenVascularSilhouette';

export interface VascularSilhouetteTheme {
  stroke: string;
  fill: string;
  glowStart: string;
  glowEnd: string;
  gridStroke: string;
}

export interface VascularXrayLayer {
  organs: string[];
  skull?: string;
  bones: string;
  tailBones?: string;
  ribs: string[];
}

export interface VascularSilhouette {
  id: 'linda' | 'vixen' | 'maris';
  outline: string;
  accents?: string;
  theme: VascularSilhouetteTheme;
  xray: VascularXrayLayer;
}

const LINDA_SILHOUETTE: VascularSilhouette = {
  id: 'linda',
  outline: lindaOutline,
  theme: {
    stroke: '#80d5fa',
    fill: '#59bded',
    glowStart: '#135275',
    glowEnd: '#061523',
    gridStroke: '#82cdf2',
  },
  xray: {
    organs: [
      'M186 144Q153 134 154 185Q182 190 186 144ZM202 143Q227 140 227 185Q203 187 202 143Z M151 196 Q172 184 200 200 L159 219Z M165 230Q193 214 213 232L207 256H168Z',
    ],
    bones:
      'M190 90V266M162 261Q190 288 218 261M171 277L168 350L166 451 M209 277L212 350L214 451',
    ribs: Array.from(
      { length: 7 },
      (_, i) => `M154 ${149 + i * 7}Q171 ${137 + i * 7} 190 ${147 + i * 7}Q209 ${137 + i * 7} 226 ${149 + i * 7}`,
    ),
  },
};

const VIXEN_SILHOUETTE: VascularSilhouette = {
  id: 'vixen',
  outline: vixenOutline,
  accents: vixenAccents,
  theme: {
    stroke: '#9ec8ff',
    fill: '#7d8eff',
    glowStart: '#232056',
    glowEnd: '#080b1d',
    gridStroke: '#9cb4ff',
  },
  xray: {
    // Soft visceral silhouettes aligned cleanly to vessel ports: lungs, heart, liver, stomach, kidneys, gut & uterus
    organs: [
      'M186 144Q154 136 155 184Q182 188 186 144Z M199 144Q225 141 224 184Q201 186 199 144Z',
      'M188 162C198 161 204 172 197 183C189 187 181 180 181 170C181 164 184 162 188 162Z',
      'M153 196Q174 185 198 199L161 218Z',
      'M198 196C214 194 222 208 214 218C206 224 196 216 200 206Z',
      'M161 213C168 213 170 227 161 228C156 227 156 214 161 213Z M215 212C222 212 222 226 215 227C209 226 209 213 215 212Z',
      'M166 231Q191 218 213 232L207 255H168Z M190 259C198 259 197 274 190 276C183 274 182 259 190 259Z',
    ],
    // Wolf skull dome, orbital sockets, nasal bridge, zygomatic cheek arches, and canine fangs framing brain [190,65]
    skull:
      'M164 73C162 47 218 47 216 73Q220 87 207 96L198 106H182L173 96Q160 87 164 73Z M172 70A5 4.5 0 1 1 182 70A5 4.5 0 1 1 172 70 M198 70A5 4.5 0 1 1 208 70A5 4.5 0 1 1 198 70 M185 86L190 76L195 86 M178 96L181 104L184 97 M202 96L199 104L196 97',
    // Spine, pelvic crest, clavicles, arm humeri/radii + paw rays, and leg femurs/tibiae + foot rays
    bones:
      'M190 107V266 M187 138Q168 136 154 148L124 205L88 260 M193 138Q212 136 226 148L256 205L292 260 M162 256Q190 284 218 256 M169 275L168 354L166 452 M211 275L212 354L214 452',
    // Articulated caudal vertebrae sweeping out into Vixen's right-swung wolf tail
    tailBones: 'M195 268Q226 289 253 324Q286 355 327 343',
    // 8 tapered wolf rib pairs + sternum framing Vixen's leaner ribcage
    ribs: Array.from(
      { length: 8 },
      (_, i) =>
        `M${157 + Math.max(0, i - 4) * 1.5} ${145 + i * 6.4}Q172 ${136 + i * 6.4} 190 ${144 + i * 6.4}Q208 ${136 + i * 6.4} ${223 - Math.max(0, i - 4) * 1.5} ${145 + i * 6.4}`,
    ),
  },
};

const MARIS_SILHOUETTE: VascularSilhouette = {
  id: 'maris',
  outline: marisOutline,
  accents: marisAccents,
  theme: {
    stroke: '#6ce0ea',
    fill: '#38b8cc',
    glowStart: '#0f3d56',
    glowEnd: '#04121e',
    gridStroke: '#73d8e8',
  },
  xray: {
    // Spermaceti acoustic organ & high-myoglobin visceral core (non-lobed lungs, heart, liver, stomach, kidneys, gut & pelvis)
    organs: [
      'M166 42Q190 32 214 42L211 66Q190 70 169 66Z',
      'M186 144Q154 137 156 184Q182 188 186 144Z M199 144Q224 141 223 184Q201 186 199 144Z',
      'M188 162C198 161 204 172 197 183C189 187 181 180 181 170C181 164 184 162 188 162Z',
      'M153 196Q174 185 198 199L161 218Z',
      'M198 196C214 194 222 208 214 218C206 224 196 216 200 206Z',
      'M161 213C168 213 170 227 161 228C156 227 156 214 161 213Z M215 212C222 212 222 226 215 227C209 226 209 213 215 212Z',
      'M166 231Q191 218 213 232L207 255H168Z M190 259C198 259 197 274 190 276C183 274 182 259 190 259Z',
    ],
    // Asymmetric sperm-whale supracranial basin, isolated tympanoperiotic ear complex, and toothed mandible
    skull:
      'M158 58C155 34 225 34 222 58Q226 84 205 102H175Q154 84 158 58Z M170 76A4.5 4 0 1 1 179 76A4.5 4 0 1 1 170 76 M201 76A4.5 4 0 1 1 210 76A4.5 4 0 1 1 201 76 M174 92Q190 99 206 92',
    // Cetacean spine, pelvic vestige + iliac crest, broad arm bones, and femur/tibia rays
    bones:
      'M190 105V266 M187 136Q166 135 151 149L122 206L84 276 M193 136Q214 135 229 149L258 206L296 276 M161 258Q190 286 219 258 M168 276L166 356L164 452 M212 276L214 356L216 452',
    // Caudal vertebrae extending into horizontal fluke spans
    tailBones: 'M195 268Q234 294 272 328Q302 346 336 334 M272 328Q294 352 302 368',
    // 7 flexible collapsible whale rib pairs
    ribs: Array.from(
      { length: 7 },
      (_, i) =>
        `M${155 + Math.max(0, i - 3) * 1.6} ${146 + i * 7}Q172 ${136 + i * 7} 190 ${145 + i * 7}Q208 ${136 + i * 7} ${225 - Math.max(0, i - 3) * 1.6} ${146 + i * 7}`,
    ),
  },
};

const SILHOUETTES: Readonly<Record<string, VascularSilhouette>> = {
  linda: LINDA_SILHOUETTE,
  vixen: VIXEN_SILHOUETTE,
  maris: MARIS_SILHOUETTE,
};

/** Return the silhouette contour, radiology tint theme, and X-ray skeleton/organ overlay for `classmateId`. */
export function getVascularSilhouette(classmateId: string): VascularSilhouette {
  return SILHOUETTES[classmateId] ?? LINDA_SILHOUETTE;
}

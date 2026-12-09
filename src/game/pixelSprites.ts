import { CostumeId, EnemyType, ZoneTheme } from './types';

// SNES / 32-bit HD Pixel-Art Sprite & Animated Tileset Engine
// Sprites bake at 2x sub-pixel density (48x48 to 80x64) with chromatic rim-lighting,
// warm specular highlights, cool shadow bevels, and 2-frame sprite animations.

const basePalette: Record<string, string> = {
  '.': '',
  // Chromatic Deep Outlines
  k: '#12081e',
  K: '#26133b',
  // Skin (4-tone warm SNES)
  S: '#fff3ec',
  s: '#ffd7c2',
  d: '#e59d80',
  D: '#b0644e',
  // Hair Auburn (4-tone)
  H: '#eba273',
  h: '#b55e3c',
  z: '#7c3823',
  Z: '#4a1b10',
  // Sakura Battle Dress (5-tone)
  L: '#ffedf7',
  l: '#fbcfe8',
  p: '#f472b6',
  P: '#db2777',
  q: '#9d174d',
  // Whites & Silvers (5-tone)
  W: '#ffffff',
  w: '#f1f5f9',
  n: '#cbd5e1',
  c: '#94a3b8',
  C: '#475569',
  // Crimson / Fire (4-tone)
  r: '#fda4af',
  R: '#e11d48',
  x: '#881337',
  o: '#fb923c',
  O: '#ea580c',
  // Gold / Starlight (4-tone)
  e: '#fef9c3',
  g: '#fde047',
  G: '#f59e0b',
  y: '#b45309',
  // Sapphire / Ice (4-tone)
  b: '#cffafe',
  B: '#38bdf8',
  u: '#0284c7',
  U: '#1e3a8a',
  // Emerald / Wood (4-tone)
  m: '#86efac',
  M: '#10b981',
  f: '#047857',
  F: '#064e3b',
  // Violet / Void (4-tone)
  v: '#e9d5ff',
  V: '#a855f7',
  i: '#6b21a8',
  I: '#3b0764',
  // Stone / Bronze
  t: '#64748b',
  T: '#334155',
  a: '#1e293b',
  // Jade Eyes
  j: '#34d399',
};

export interface DirectionalSprite {
  right: HTMLCanvasElement;
  left: HTMLCanvasElement;
}

export type AnimatedSpriteFrames = [DirectionalSprite, DirectionalSprite];

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function shadeRgb(rgb: [number, number, number], delta: number): string {
  const r = Math.max(0, Math.min(255, rgb[0] + delta));
  const g = Math.max(0, Math.min(255, rgb[1] + delta));
  const b = Math.max(0, Math.min(255, rgb[2] + delta));
  return `rgb(${r},${g},${b})`;
}

// Bakes a 2x SNES/32-bit HD sprite with directional specular, cool depth shadow, and smooth corner bevels
function bake32Bit(rows: string[], customMap?: Record<string, string>): HTMLCanvasElement {
  const h = rows.length;
  const w = rows.reduce((m, r) => Math.max(m, r.length), 1);
  const c = document.createElement('canvas');
  c.width = w * 2;
  c.height = h * 2;
  const ctx = c.getContext('2d')!;
  const map = customMap ? { ...basePalette, ...customMap } : basePalette;

  const isOpaque = (x: number, y: number) => {
    if (y < 0 || y >= h || x < 0 || x >= w) return false;
    const ch = rows[y]?.[x];
    return !!(ch && map[ch]);
  };

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const hex = map[ch];
      if (!hex) continue;

      const rgb = parseHex(hex);
      const isOutline = ch === 'k' || ch === 'K';
      const sx = x * 2;
      const sy = y * 2;

      if (isOutline) {
        ctx.fillStyle = hex;
        ctx.fillRect(sx, sy, 2, 2);
        const up = isOpaque(x, y - 1);
        const dn = isOpaque(x, y + 1);
        const lf = isOpaque(x - 1, y);
        const rt = isOpaque(x + 1, y);
        if (!up && !lf && rt && dn) ctx.clearRect(sx, sy, 1, 1);
        if (!up && !rt && lf && dn) ctx.clearRect(sx + 1, sy, 1, 1);
        if (!dn && !lf && rt && up) ctx.clearRect(sx, sy + 1, 1, 1);
        if (!dn && !rt && lf && up) ctx.clearRect(sx + 1, sy + 1, 1, 1);
      } else {
        const litTop = !isOpaque(x, y - 1) || rows[y - 1]?.[x] === 'k';
        const litLeft = !isOpaque(x - 1, y) || rows[y]?.[x - 1] === 'k';
        const shadBot = !isOpaque(x, y + 1) || rows[y + 1]?.[x] === 'k';
        const shadRight = !isOpaque(x + 1, y) || rows[y]?.[x + 1] === 'k';

        ctx.fillStyle = hex;
        ctx.fillRect(sx, sy, 2, 2);

        if (litTop || litLeft) {
          ctx.fillStyle = shadeRgb(rgb, 26);
          ctx.fillRect(sx, sy, litTop ? 2 : 1, litLeft ? 2 : 1);
        }
        if (shadBot || shadRight) {
          ctx.fillStyle = shadeRgb(rgb, -26);
          if (shadBot) ctx.fillRect(sx, sy + 1, 2, 1);
          if (shadRight) ctx.fillRect(sx + 1, sy, 1, 2);
        }
      }
    }
  }
  return c;
}

function flipCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d')!;
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return c;
}

function make32Dir(rows: string[], customMap?: Record<string, string>): DirectionalSprite {
  const right = bake32Bit(rows, customMap);
  return { right, left: flipCanvas(right) };
}

function makeAnim(
  f0: string[],
  f1: string[],
  customMap?: Record<string, string>
): AnimatedSpriteFrames {
  return [make32Dir(f0, customMap), make32Dir(f1, customMap)];
}

// ==================== SNES 32-BIT SAKURA KINOMOTO (26x30 -> 52x60 HD pixels) ====================
const sakuraIdle0 = [
  '.........kkkkkkk..........',
  '.......kkHHHHHHHkk........',
  '......kHHhhhhhhhHHk.......',
  '.....kHhhHSSSSSHhhHk......',
  '.....khhSSsssssssShhk.....',
  '....kphhsSSWjkssWjkzhk....',
  '....kPphssddssssddshzk....',
  '.....kk.kssddssddskkk.....',
  '.......kLLppggppLLk.......',
  '......kLLppWWWWppLLk......',
  '.....kLLpppWppWpppLLk.....',
  '.....kpppWppppppWpppk.....',
  '....kssppppppppppppssk....',
  '....kdskpppPPPPpppkdsk....',
  '.....kk.kppppppppk.kk.....',
  '.......kLppppppppLk.......',
  '......kLLpppWWpppLLk......',
  '.....kLLppWWWWWWppLLk.....',
  '.....kpPppWWWWWWppPpk.....',
  '....kPPpppWWWWWWpppPPk....',
  '....kqqPPPPPPPPPPPPqqk....',
  '.....kLLLLLLLLLLLLLLk.....',
  '......kkkkkkkkkkkkkk......',
  '........kssskksssk........',
  '........kdddkkdddk........',
  '........krrrkkrRRk........',
  '.......krRRRkkrRRRk.......',
  '.......kxRRRkkrxRRk.......',
  '.......kkkkk..kkkkk.......',
  '..........................',
];

const sakuraIdle1 = [
  '..........................',
  '.........kkkkkkk..........',
  '.......kkHHHHHHHkk........',
  '......kHHhhhhhhhHHk.......',
  '.....kHhhHSSSSSHhhHk......',
  '.....khhSSsssssssShhk.....',
  '....kphhsSSWjkssWjkzhk....',
  '....kPphssddssssddshzk....',
  '.....kk.kssddssddskkk.....',
  '.......kLLppggppLLk.......',
  '......kLLppWWWWppLLk......',
  '.....kLLpppWppWpppLLk.....',
  '.....kpppWppppppWpppk.....',
  '....kssppppppppppppssk....',
  '....kdskpppPPPPpppkdsk....',
  '.....kk.kppppppppk.kk.....',
  '.......kLppppppppLk.......',
  '......kLLpppWWpppLLk......',
  '.....kLLppWWWWWWppLLk.....',
  '.....kpPppWWWWWWppPpk.....',
  '....kPPpppWWWWWWpppPPk....',
  '....kqqPPPPPPPPPPPPqqk....',
  '.....kLLLLLLLLLLLLLLk.....',
  '......kkkkkkkkkkkkkk......',
  '........kssskksssk........',
  '........kdddkkdddk........',
  '.......krRRRkkrRRRk.......',
  '.......kxRRRkkrxRRk.......',
  '.......kkkkk..kkkkk.......',
  '..........................',
];

const sakuraRun0 = [
  '.........kkkkkkk..........',
  '.......kkHHHHHHHkk........',
  '......kHHhhhhhhhHHk.......',
  '.....kHhhHSSSSSHhhHk......',
  '.....khhSSsssssssShhk.....',
  '....kphhsSSWjkssWjkzhk....',
  '....kPphssddssssddshzk....',
  '.....kk.kssddssddskkk.....',
  '.......kLLppggppLLk.......',
  '......kLLppWWWWppLLk......',
  '.....kLLpppWppWpppLLk.....',
  '....kssppppppppppppk......',
  '....kddkppppPPPPpppkssk...',
  '.....kk.kppppppppkk.kk....',
  '......kLLppppppppLk.......',
  '.....kLLpppWWWWppLLk......',
  '....kLLppWWWWWWpppLLk.....',
  '....kPPpppWWWWWWppPPk.....',
  '.....kqqPPPPPPPPPPqqk.....',
  '......kLLLLLLLLLLLLk......',
  '.......kkkkkkkkkkkk.......',
  '.......ksssk..ksssk.......',
  '......kdddk....kdddk......',
  '.....krRRk......krRRk.....',
  '.....kxRRk......kxRRk.....',
  '.....kkkkk......kkkkk.....',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const sakuraRun1 = [
  '..........................',
  '.........kkkkkkk..........',
  '.......kkHHHHHHHkk........',
  '......kHHhhhhhhhHHk.......',
  '.....kHhhHSSSSSHhhHk......',
  '.....khhSSsssssssShhk.....',
  '....kphhsSSWjkssWjkzhk....',
  '....kPphssddssssddshzk....',
  '.....kk.kssddssddskkk.....',
  '.......kLLppggppLLk.......',
  '......kLLppWWWWppLLk......',
  '.....kLLpppWppWpppLLk.....',
  '.....kpppWppppppWpppk.....',
  '....kssppppppppppppssk....',
  '....kdskpppPPPPpppkdsk....',
  '.....kk.kppppppppk.kk.....',
  '.......kLppppppppLk.......',
  '......kLLpppWWpppLLk......',
  '.....kLLppWWWWWWppLLk.....',
  '.....kpPppWWWWWWppPpk.....',
  '....kPPpppWWWWWWpppPPk....',
  '....kqqPPPPPPPPPPPPqqk....',
  '.....kLLLLLLLLLLLLLLk.....',
  '......kkkkkkkkkkkkkk......',
  '........kssskksssk........',
  '.......kdddk..kdddk.......',
  '.......krRRk..krRRk.......',
  '.......kkkkk..kkkkk.......',
  '..........................',
  '..........................',
];

const sakuraRun2 = [
  '.........kkkkkkk..........',
  '.......kkHHHHHHHkk........',
  '......kHHhhhhhhhHHk.......',
  '.....kHhhHSSSSSHhhHk......',
  '.....khhSSsssssssShhk.....',
  '....kphhsSSWjkssWjkzhk....',
  '....kPphssddssssddshzk....',
  '.....kk.kssddssddskkk.....',
  '.......kLLppggppLLk.......',
  '......kLLppWWWWppLLk......',
  '.....kLLpppWppWpppLLk.....',
  '.....kpppppppppppppssk....',
  '......kpppPPPPpppkddk.....',
  '.......kkppppppppk.kk.....',
  '.......kLppppppppLLk......',
  '......kLLppWWWWpppLLk.....',
  '.....kLLpppWWWWWWppLLk....',
  '.....kPPppWWWWWWpppPPk....',
  '.....kqqPPPPPPPPPPqqk.....',
  '......kLLLLLLLLLLLLk......',
  '.......kkkkkkkkkkkk.......',
  '........ksssk.ksssk.......',
  '........kdddk..kdddk......',
  '.......krRRk....krRRk.....',
  '.......kxRRk....kxRRk.....',
  '.......kkkkk....kkkkk.....',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const sakuraJump = [
  '.........kkkkkkk..........',
  '.......kkHHHHHHHkk........',
  '......kHHhhhhhhhHHk.......',
  '.....kHhhHSSSSSHhhHk......',
  '.....khhSSsssssssShhk.....',
  '....kphhsSSWjkssWjkzhk....',
  '....kPphssddssssddshzk....',
  '.....kk.kssddssddskkk.....',
  '......kLLppggppLLk........',
  '.....kLLppWWWWppLLkss.....',
  '....kLLpppWppWpppLLkdk....',
  '....kpppWppppppWpppkkk....',
  '.....kppppppppppppk.......',
  '......kLppppppppLk........',
  '.....kLLpppWWWWppLLk......',
  '....kLLppWWWWWWppLLk......',
  '....kPPppWWWWWWppPPk......',
  '....kqqPPPPPPPPPPqqk......',
  '.....kLLLLLLLLLLLLk.......',
  '......kkkkkkkkkkkk........',
  '.......ksssk.ksssk........',
  '......krRRk...krRRk.......',
  '......kxRRk...kxRRk.......',
  '......kkkkk...kkkkk.......',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
  '..........................',
];

const sakuraAttack = [
  '..........kkkkkkk.........',
  '........kkHHHHHHHkk.......',
  '.......kHHhhhhhhhHHk......',
  '......kHhhHSSSSSHhhHk.....',
  '......khhSSsssssssShhk....',
  '.....kphhsSSWjkssWjkzhk...',
  '.....kPphssddssssddshzk...',
  '......kk.kssddssddskkk....',
  '........kLLppggppLLk......',
  '.......kLLppWWWWppLLk.....',
  '......kLLpppWppWpppLLk....',
  '......kpppWppppppWpppkss..',
  '......kppppppppppppppkddk.',
  '.......kssppPPPPppppkkkk..',
  '........kkppppppppkk......',
  '.......kLLppppppppLLk.....',
  '......kLLpppWWWWpppLLk....',
  '......kpPppWWWWWWppPpk....',
  '.....kPPpppWWWWWWpppPPk...',
  '.....kqqPPPPPPPPPPPPqqk...',
  '......kLLLLLLLLLLLLLLk....',
  '.......kkkkkkkkkkkkkk.....',
  '........ksssk..ksssk......',
  '.......kdddk....kdddk.....',
  '......krRRk......krRRk....',
  '......kxRRk......kxRRk....',
  '......kkkkk......kkkkk....',
  '..........................',
  '..........................',
  '..........................',
];

// ==================== CLOW-CARD-FAITHFUL SNES MONSTER & BOSS SILHOUETTES ====================
// Every silhouette mirrors its Clow Card's spirit form with 2 animated frames!

const fiendFiery0 = [
  '.....kk..........kk.....',
  '....kooK..kkkk..Kook....',
  '...koggkkkoOOokkkggok...',
  '...koorrooGGGGoorrook...',
  '....koRRRRSSSSSRRRok....',
  '...kRRroSSSkkSSSorRRk...',
  '..kRRroooSSSSSSooorRRk..',
  '.kooRrrrrGGGGGGrrrrRook.',
  '.kggoRRRRRRRRRRRRRRoggk.',
  '..kkkRRRRRRRRRRRRRRkkk..',
  '....kRRRRoOOOOoRRRRk....',
  '....kRRok.kRRk.koRRk....',
  '...krrk...kxxk...krrk...',
  '...kkk.....kk.....kkk...',
];
const fiendFiery1 = [
  '....kk............kk....',
  '...kggok..kkkk..koggk...',
  '...kooRkkkoOOokkKRook...',
  '....koorroGGGGoorrok....',
  '...kRoRRRRSSSSSRRRRoRk..',
  '..kRRrroSSSkkSSSorrrRRk.',
  '..kRRroooSSSSSSooorRRk..',
  '...kooRrrGGGGGGrrRook...',
  '..kggoRRRRRRRRRRRRoggk..',
  '...kkkRRRRRRRRRRRRkkk...',
  '....kRRRRoOOOOoRRRRk....',
  '...kRRok..kRRk..koRRk...',
  '..krrk....kxxk....krrk..',
  '..kkk......kk......kkk..',
];

const galeMaiden0 = [
  '.kkkk..............kkkk.',
  'kmmmmkk...kkkk...kkmmmmk',
  'kmmMMmmkmmMMMMmmkmmMMmmk',
  '.kmmMMkmSSSkkSSSmkMMmmk.',
  '..kmmmkSSkddddkSSkmmmk..',
  '...kkkmmSSSSSSSSmmkkk...',
  '....kmmMMWWWWWWMMmmk....',
  '...kmmmfMMWWWWMMfmmmk...',
  '..kmmff..kmmmmk..ffmmk..',
  '.kmmfk...kmmmmk...kfmmk.',
  '..kkk....kmffmk....kkk..',
  '........kmf..fmk........',
  '.......kffk..kffk.......',
  '.......kkk....kkk.......',
];
const galeMaiden1 = [
  '..kkkk............kkkk..',
  '.kmmmmkk..kkkk..kkmmmmk.',
  'kmmMMMmkmmMMMMmmkmMMMmmk',
  '.kmmMMkmSSSkkSSSmkMMmmk.',
  '..kmmmkSSkddddkSSkmmmk..',
  '...kkkmmSSSSSSSSmmkkk...',
  '...kmmmMMWWWWWWMMmmmk...',
  '..kmmmf.MMWWWWMM.fmmmk..',
  '.kmmff..kmmmmmmk..ffmmk.',
  '..kkk...kmmffmmk...kkk..',
  '.......kmmf..fmmk.......',
  '......kffk....kffk......',
  '......kkk......kkk......',
  '........................',
];

const thunderWolf0 = [
  '..kk...............kk...',
  '.kggk....kkkkk....kggk..',
  'kggGGk..kgggggk..kGGggk.',
  '.kgggkkkeekkeekkegggk...',
  '..kgggggGGGGGGGGggggk...',
  '.kggGgggeeeeeeeegggGggk.',
  'kggGkggggGGGGGGggggkGggk',
  '.kkk.kgggGGWWGGgggk.kkk.',
  '.....kgggkggggkgggk.....',
  '....kggGk.kggk.kGggk....',
  '...kgggk........kgggk...',
  '...kkkk..........kkkk...',
];
const thunderWolf1 = [
  '.kk.................kk..',
  'kggk.....kkkkk.....kggk.',
  '.kggGk..kgggggk..kGggk..',
  '..kgggkkkeekkeekkegggk..',
  '..kgggggGGGGGGGGggggk...',
  'kgggGgggeeeeeeeegggGgggk',
  '.kkkgggggGGGGGGgggggkkk.',
  '...kggGk.ggWWgg.kGggk...',
  '....kkk..kggggk..kkk....',
  '........kggkkggk........',
  '.......kggk..kggk.......',
  '.......kkk....kkk.......',
];

const flyWing0 = [
  '.kkkkk............kkkkk.',
  'kWWWWWkk..kkkk..kkWWWWwk',
  'kWWnnnnkWWggggWWknnnnWWk',
  '.kWWnnkWWeeWWeeWWknnWWk.',
  '..kWWwkWWWggggWWwkWWwk..',
  '...kkk.kWWnnnnWWk.kkk...',
  '.......kWWnnnnWWk.......',
  '........kWnnnnWk........',
  '.......kWWk..kWWk.......',
  '......kWWk....kWWk......',
  '......kkk......kkk......',
];
const flyWing1 = [
  '........................',
  '..kkkkk..........kkkkk..',
  '.kWWWWWk..kkkk..kWWWWwk.',
  'kWWnnnnnkWggggWkmnnnnWWk',
  '.kWWnnnkWWeeWWeeWWknnnk.',
  '..kkkkkWWWggggWWWkkkkk..',
  '.......kWWnnnnWWk.......',
  '........kWnnnnWk........',
  '.......kWWk..kWWk.......',
  '.......kkk....kkk.......',
  '........................',
];

const mirrorLady0 = [
  '......kkkkkkkkkkkk......',
  '.....kggWWWWWWWWggk.....',
  '....kgWWnnnnnnnnWWgk....',
  '...kgWnSSSSSSSSSSnWgk...',
  '...kgWnSSjjkkjjSSnWgk...',
  '...kgWnSSssssssSSnWgk...',
  '...kgWnllppppppIInWgk...',
  '...kgWnllppWWppIInWgk...',
  '...kgWnPPppppppPPnWgk...',
  '....kgWWnnnnnnnnWWgk....',
  '....kggGkkkkkkkkGggk....',
  '......kGGGGGGGGGGk......',
  '........kGGGGGGk........',
  '........kkkkkkkk........',
];
const mirrorLady1 = [
  '......kkkkkkkkkkkk......',
  '.....kggWWWWWWWWggk.....',
  '....kgWnnnnWWnnnnWgk....',
  '...kgWnSSSSSSSSSSnWgk...',
  '...kgWnSSjjkkjjSSnWgk...',
  '...kgWnSSssssssSSnWgk...',
  '...kgWnllppppppIInWgk...',
  '...kgWnllpWWWWpIInWgk...',
  '...kgWnPPppppppPPnWgk...',
  '....kgWnnnnWWnnnnWgk....',
  '....kggGkkkkkkkkGggk....',
  '......kGGGGGGGGGGk......',
  '........kGGGGGGk........',
  '........kkkkkkkk........',
];

const shieldAegis0 = [
  '..kkkk............kkkk..',
  '.kWWWWk..kkkkkk..kWWWWk.',
  '.kWnnWkkggggggggkkWnnWk.',
  '..kWWkggGGGGGGGGggkWWk..',
  '...kkgGGSSSkkSSSGGgkk...',
  '..kBbkGGSSSSSSSSGGkbBk..',
  '.kBBWukGGGggggGGGkuWBBk.',
  '.kBWWukgGGGGGGGGgkBWWBk.',
  '.kBWWukggGGWWGGggkBWWBk.',
  '..kBuukggGGGGGGggkuuBk..',
  '...kkuukgGGGGGGgkuukk...',
  '....kkuuukggggkuuukk....',
  '.....kkuuuukkkuuukk.....',
  '......kkkkkkkkkkkk......',
];
const shieldAegis1 = [
  '.kkkk..............kkkk.',
  'kWWWWk...kkkkkk...kWWWWk',
  '.kWnnWk.kggggggk.kWnnWk.',
  '..kWWkggGGGGGGGGggkWWk..',
  '...kkgGGSSSkkSSSGGgkk...',
  '..kBbkGGSSSSSSSSGGkbBk..',
  '.kBBWukGGGggggGGGkuWBBk.',
  '.kBWWukgGGGGGGGGgkBWWBk.',
  '.kBWWukggGGWWGGggkBWWBk.',
  '..kBuukggGGGGGGggkuuBk..',
  '...kkuukgGGGGGGgkuukk...',
  '....kkuuukggggkuuukk....',
  '.....kkuuuukkkuuukk.....',
  '......kkkkkkkkkkkk......',
];

const waterUndine0 = [
  '.......kkkkkkkkkk.......',
  '.....kkBBBBBBBBBBkk.....',
  '....kBBbbWWWWWWbbBBk....',
  '...kBBbeSSSSSSSSebBBk...',
  '...kBBbSSSkddkSSSbBBk...',
  '....kbbbbbSSSSbbbbbk....',
  '...kbbBBBBbbWWbbBBBBbk..',
  '..kbbBBuuuuBBBBuuuuBBbk.',
  '..kBbuuuuuuBBBBuuuuuubk.',
  '...kbbuuUUUUbbUUUUuubk..',
  '....kbuuUUUUbbUUUUubk...',
  '...kbbbuUUUukkkkuUUubbk.',
  '..kbbuuUUUuk....kUUuubbk',
  '..kkkkkkkkk......kkkkkkk',
];
const waterUndine1 = [
  '.......kkkkkkkkkk.......',
  '.....kkBBBBBBBBBBkk.....',
  '....kBBbWWWWWWWWbBBk....',
  '...kBBbeSSSSSSSSebBBk...',
  '...kBBbSSSkddkSSSbBBk...',
  '....kbbbbbSSSSbbbbbk....',
  '..kbbbBBBBbbWWbbBBBBbbk.',
  '.kbbBBuuuuuBBBBuuuuuBBbk',
  '..kBbuuuuuuBBBBuuuuuubk.',
  '...kbbuuUUUUbbUUUUuubk..',
  '....kbuuUUUUbbUUUUubk...',
  '..kbbbuuUUUukkkkuUUuubbk',
  '.kbbuuUUUuk......kUUuubk',
  '.kkkkkkkkk........kkkkkk',
];

const arrowHunter0 = [
  '.......kkkkkkkkkk.......',
  '......kIIIIIIIIIIk......',
  '.....kIIiiVVVViiIIk.....',
  '.....kIIieekkeeIIk......',
  '....kIIIivvvvvvIIIk.....',
  '...kVVkIivvvvvvIkgggg...',
  '..kVVk.kIIppppIIkggWWk..',
  '.kVVk..kIIIIIIIIkggggk..',
  '..kkk...kIIkkIIk..kkk...',
  '........kIIkkIIk........',
  '.......kVVk..kVVk.......',
  '.......kkk....kkk.......',
];
const arrowHunter1 = [
  '.......kkkkkkkkkk.......',
  '......kIIIIIIIIIIk......',
  '.....kIIiiVVVViiIIk.....',
  '.....kIIieekkeeIIk......',
  '....kIIIivvvvvvIIIk.....',
  '...kVVkIivvvvvvIkggggg..',
  '..kVVk.kIIppppIIkggWWWk.',
  '.kVVk..kIIIIIIIIkgggggk.',
  '..kkk...kIIkkIIk..kkkk..',
  '........kIIkkIIk........',
  '.......kVVk..kVVk.......',
  '.......kkk....kkk.......',
];

const freezeQueen0 = [
  '.....kk....kk....kk.....',
  '....kbbk..kbbk..kbbk....',
  '....kbWWkkbWWbkkWWbk....',
  '.....kbbSSSSSSSSbbk.....',
  '....kbbSSkddddkSSbbk....',
  '....kbbbSSSSSSSSbbbk....',
  '...kbbbBBbbWWbbBBbbbk...',
  '..kbbBBuuuuBBuuuuBBbbk..',
  '..kBbuuuuuuBBuuuuuubBk..',
  '...kkbuuUUUbbUUUuubkk...',
  '....kbbuUUUbbUUUubbk....',
  '...kbbuuUUUbbUUUuubbk...',
  '...kkkkkkkkkkkkkkkkkk...',
];
const freezeQueen1 = [
  '....kk.....kk.....kk....',
  '....kbbk..kbbk..kbbk....',
  '....kbWWkkbWWbkkWWbk....',
  '.....kbbSSSSSSSSbbk.....',
  '....kbbSSkddddkSSbbk....',
  '....kbbbSSSSSSSSbbbk....',
  '..kbbbbBBbbWWbbBBbbbbk..',
  '.kbbBBBuuuuBBuuuuBBBbbk.',
  '..kBbuuuuuuBBuuuuuubBk..',
  '...kkbuuUUUbbUUUuubkk...',
  '....kbbuUUUbbUUUubbk....',
  '...kbbuuUUUbbUUUuubbk...',
  '...kkkkkkkkkkkkkkkkkk...',
];

const waveSiren0 = [
  '.....kkkkkkkkkkkk.......',
  '...kkBBBBBBBBBBBBkk.....',
  '..kBBWWbbbbbbbbbbBBk....',
  '.kBWWbSSSSSSSSSSSSbBk...',
  '.kBbbSSkddkSSkddkSSbk...',
  '..kbbSSSSSSSSSSSSbbk....',
  '.kBBBBuuuBBBBBBuuuBBBk..',
  'kBBWWuuuBBBBBBBBuuuWWBk.',
  '.kkBBuuuuuBBBBuuuuuBBkk.',
  '..kBBuuuuUUUUUUuuuuBBk..',
  '.kBBBBuuUUUUUUUUuuBBBBk.',
  '.kkkkkkkkkkkkkkkkkkkkkk.',
];
const waveSiren1 = [
  '.....kkkkkkkkkkkk.......',
  '...kkBBBBBBBBBBBBkk.....',
  '..kBWWWbbbbbbbbbbWWk....',
  '.kBWWbSSSSSSSSSSSSbBk...',
  '.kBbbSSkddkSSkddkSSbk...',
  '..kbbSSSSSSSSSSSSbbk....',
  'kBBBBuuuBBBBBBBBuuuBBBBk',
  'kBBWuuuuBBBBBBBBuuuuWWBk',
  '.kkBBuuuuuBBBBuuuuuBBkk.',
  '..kBBuuuuUUUUUUuuuuBBk..',
  '.kBBBBuuUUUUUUUUuuBBBBk.',
  '.kkkkkkkkkkkkkkkkkkkkkk.',
];

const sandGenie0 = [
  '......kkkkkkkkkkkk......',
  '....kkGGGGggggGGGGkk....',
  '...kGGgWWWWWWWWWWgGGk...',
  '...kGggSSSkkkkeSSggGk...',
  '....kggSSSSSSSSSSggk....',
  '....kggGGyyyyyyGGggk....',
  '...kGGGyyyyggyyyyGGGk...',
  '....kGGyyyyyyyyyyGGk....',
  '.....kGGyyyyyyyyGGk.....',
  '......kGGyyyyyyGGk......',
  '.......kGGyyyyGGk.......',
  '........kGGyyGGk........',
  '.........kkkkkk.........',
];
const sandGenie1 = [
  '......kkkkkkkkkkkk......',
  '....kkGGGGggggGGGGkk....',
  '...kGGgWWWWWWWWWWgGGk...',
  '...kGggSSSkkkkeSSggGk...',
  '....kggSSSSSSSSSSggk....',
  '....kggGGyyyyyyGGggk....',
  '..kGGGGyyyyggyyyyGGGGk..',
  '...kGGGyyyyyyyyyyGGGk...',
  '.....kGGyyyyyyyyGGk.....',
  '......kGGyyyyyyGGk......',
  '.....kGGGyyyyyyGGGk.....',
  '.......kGGyyyyGGk.......',
  '........kkkkkkkk........',
];

const cloudSylph0 = [
  '.....kkkkkk..kkkkkk.....',
  '...kkWWWWWWkkWWWWWWkk...',
  '..kWWWWnnnnWWnnnnWWWWk..',
  '.kWWnnnSSSkkkkeSSnnnWWk.',
  '.kWWnnnSSSSSSSSSSnnnWWk.',
  '..kWWnnBBBBBBBBBBnnWWk..',
  '..kWWnnnnBBBBBBnnnnWWk..',
  '...kkWWWWnnnnnnWWWWkk...',
  '.....kkkkkkkkkkkkkk.....',
];
const cloudSylph1 = [
  '........................',
  '.....kkkkkk..kkkkkk.....',
  '...kkWWWWWWkkWWWWWWkk...',
  '..kWWWWnnnnWWnnnnWWWWk..',
  '.kWWnnnSSSkkkkeSSnnnWWk.',
  '.kWWnnnSSSSSSSSSSnnnWWk.',
  '..kWWnnBBBBBBBBBBnnWWk..',
  '..kWWnnnnBBBBBBnnnnWWk..',
  '...kkWWWWnnnnnnWWWWkk...',
];

const rainSprite0 = [
  '.......kkkkkkkkkk.......',
  '.....kkBBBBBBBBBBkk.....',
  '....kBBWWWWWWWWWWBBk....',
  '...kBWWuuuuuuuuuuWWBk...',
  '....kkkkkkkkkkkkkkkk....',
  '......kSSSkddkSSSk......',
  '.....kBBBBBBBBBBBBk.....',
  '....kBbuuuBBBBuuuBbk....',
  '.....kbbuuk..kuubbk.....',
  '....kbbk........kbbk....',
  '...kbbk..........kbbk...',
  '...kkk............kkk...',
];
const rainSprite1 = [
  '.......kkkkkkkkkk.......',
  '.....kkBBBBBBBBBBkk.....',
  '....kBBWWWWWWWWWWBBk....',
  '...kBWWuuuuuuuuuuWWBk...',
  '....kkkkkkkkkkkkkkkk....',
  '......kSSSkddkSSSk......',
  '.....kBBBBBBBBBBBBk.....',
  '....kBbuuuBBBBuuuBbk....',
  '.....kbbuuk..kuubbk.....',
  '...kbbk..........kbbk...',
  '..kbbk............kbbk..',
  '..kkk..............kkk..',
];

const erasePierrot0 = [
  '.......kkkkkkkkkk.......',
  '......kWWWWWWWWWWk......',
  '.....kWWnnnnnnnnWWk.....',
  '....kWWnkkkkkkkkknWWk...',
  '....kWWnkeekkkkeekWWk...',
  '....kWWnWWWWWWWWWWnWWk..',
  '...kWWnnnIIIIIIIIInnWWk.',
  '..kWWnIIIIIIIIIIIIIInWWk',
  '...kkIIIIIIIIIIIIIIIIkk.',
  '....kIIIk..kkkk..kIIIk..',
  '....kIIk..........kIIk..',
  '....kkk............kkk..',
];
const erasePierrot1 = [
  '.......kkkkkkkkkk.......',
  '......kWWWWWWWWWWk......',
  '.....kWWnnnnnnnnWWk.....',
  '....kWWnkkkkkkkkknWWk...',
  '....kWWnkeekkkkeekWWk...',
  '....kWWnWWWWWWWWWWnWWk..',
  '...kWWnnnIIIIIIIIInnWWk.',
  '..kWWnIIInnnWWnnnIIInWWk',
  '...kkIIIIIIIIIIIIIIIIkk.',
  '.....kIIk..kkkk..kIIk...',
  '....kIIk..........kIIk..',
  '....kkk............kkk..',
];

const fightBrawler0 = [
  '......kkkkkkkkkkkk......',
  '....kkRRRRRRRRRRRRkk....',
  '...kRRRRggggggggRRRRk...',
  '...kRRkSSSSSSSSSSkRRk...',
  '....kkSSkddkkddkSSkk....',
  '.....kSSssssssssSSk.....',
  '...kkRRRRWWWWWWWRRRRkk..',
  '.kSSkRRRRRRRRRRRRRRRkSSk',
  '.kddkRRRRggggggRRRRRkddk',
  '..kk.kRRRRRRRRRRRRRk.kk.',
  '.....kRRRRk..kRRRRk.....',
  '....kxxxxk....kxxxxk....',
  '....kkkkk......kkkkk....',
];
const fightBrawler1 = [
  '......kkkkkkkkkkkk......',
  '....kkRRRRRRRRRRRRkk....',
  '...kRRRRggggggggRRRRk...',
  '...kRRkSSSSSSSSSSkRRk...',
  '....kkSSkddkkddkSSkk....',
  '.....kSSssssssssSSk.....',
  '..kkRRRRRWWWWWWWRRRRRkk.',
  'kSSkRRRRRRRRRRRRRRRRkSSk',
  'kddkRRRRggggggggRRRRkddk',
  '.kk..kRRRRRRRRRRRRRk.kk.',
  '.....kRRRRk..kRRRRk.....',
  '....kxxxxk....kxxxxk....',
  '....kkkkk......kkkkk....',
];

const voiceSongstress0 = [
  '..kkk............kkk....',
  '.kgggk..kkkkkk..kgggk...',
  '.kgWWk.kVVVVVVk.kWWgk...',
  '..kkk.kVVSSSSSVVk.kkk...',
  '.....kVVSkddkSSVVk......',
  '.....kVVSSSSSSSSVk......',
  '....kVVVVppppppVVVVk....',
  '...kVVvvppppppppvvVVk...',
  '..kVVk.kVVppppVVk.kVVk..',
  '..kkk..kVVk..kVVk..kkk..',
  '.......kIIk..kIIk.......',
  '.......kkk....kkk.......',
];
const voiceSongstress1 = [
  '.kkk..............kkk...',
  'kgggk...kkkkkk...kgggk..',
  '.kWWk..kVVVVVVk..kWWk...',
  '..kkk.kVVSSSSSVVk.kkk...',
  '.....kVVSkddkSSVVk......',
  '.....kVVSSSSSSSSVk......',
  '....kVVVVppppppVVVVk....',
  '...kVVvvppppppppvvVVk...',
  '..kVVk.kVVppppVVk.kVVk..',
  '..kkk..kVVk..kVVk..kkk..',
  '.......kIIk..kIIk.......',
  '.......kkk....kkk.......',
];

const mistSpecter0 = [
  '......kkkkkkkkkk........',
  '....kkIIIIIIIIIIkk......',
  '...kIIiiVVVVVViiIIk.....',
  '..kIIivveekkkveevIIk....',
  '..kIIivvvvvvvvvvvIIk....',
  '..kIIivvvppppppvvIIk....',
  '..kIIivvvvvvvvvvvIIk....',
  '.kIIivvvVVvvvvVVvvIIk...',
  '.kIIvVVv..kIIk..vVVvIk..',
  '..kIk.kIk..kk..kIk.kIk..',
  '..kk...kk......kk...kk..',
];
const mistSpecter1 = [
  '......kkkkkkkkkk........',
  '....kkIIIIIIIIIIkk......',
  '...kIIiiVVVVVViiIIk.....',
  '..kIIivveekkkveevIIk....',
  '..kIIivvvvvvvvvvvIIk....',
  '..kIIivvvppppppvvIIk....',
  '..kIIivvvvvvvvvvvIIk....',
  '.kIIivvVVvvvvvvVVvIIk...',
  '.kIk.kVVv..kIIk..vVVk...',
  '......kIk...kk...kIk....',
  '......kk..........kk....',
];

const timeSage0 = [
  '.......kkkkkkkkkk.......',
  '.....kkGGGGggGGGGkk.....',
  '....kGGgWWWWWWWWgGGk....',
  '...kGgWWeekkeeeekWWgGk..',
  '...kGgWWWWggkkggWWWWgGk.',
  '..kkGGggggggGGggggggGGkk',
  '.kggGGyyyyGGGGGGyyyyGGgk',
  'kggGkkGGyGGWWWWGGyGGkGgk',
  '.kkk.kGGyyyyyyyyyyGGk.k.',
  '.....kGGGyyyyyyyyGGGk...',
  '....kGGGk........kGGGk..',
  '....kyyyk........kyyyk..',
  '....kkkkk........kkkkk..',
];
const timeSage1 = [
  '.......kkkkkkkkkk.......',
  '.....kkGGGGggGGGGkk.....',
  '....kGGgWWWWWWWWgGGk....',
  '...kGgWWeekkeeeekWWgGk..',
  '...kGgWWWWggkkggWWWWgGk.',
  '..kkGGggggggGGggggggGGkk',
  '.kggGGyyyyGGGGGGyyyyGGgk',
  'kggGkkGGyGGWWWWGGyGGkGgk',
  '.kkk.kGGyyyyyyyyyyGGk.k.',
  '.....kGGGyyyyyyyyGGGk...',
  '.....kGGGk......kGGGk...',
  '.....kyyyk......kyyyk...',
  '.....kkkkk......kkkkk...',
];

const woodDryad0 = [
  '....kkkkk......kkkkk....',
  '...kLLpppkkkkkkpppLLk...',
  '..kLpPPppMMMMMMppPPpLk..',
  '...kppPPmmSSSSmmPPppk...',
  '....kmmSSSkddkSSSmk.....',
  '....kmmSSSSSSSSSSmmk....',
  '...kmmmMMMMMMMMMMmmmk...',
  '..kmmffMMppppppMMffmmk..',
  '..kkk.kmmMMMMMMmmk.kkk..',
  '......kmmk....kmmk......',
  '.....kffk......kffk.....',
  '.....kkk........kkk.....',
];
const woodDryad1 = [
  '....kkkkk......kkkkk....',
  '...kLLpppkkkkkkpppLLk...',
  '..kLpPPppMMMMMMppPPpLk..',
  '...kppPPmmSSSSmmPPppk...',
  '....kmmSSSkddkSSSmk.....',
  '....kmmSSSSSSSSSSmmk....',
  '..kmmmmMMMMMMMMMMmmmmk..',
  '.kmmmffMMppppppMMffmmmk.',
  '..kkk.kmmMMMMMMmmk.kkk..',
  '......kmmk....kmmk......',
  '.....kffk......kffk.....',
  '.....kkk........kkk.....',
];

const shadowCloak0 = [
  '.......kkkkkkkkkk.......',
  '.....kkIIIIIIIIIIkk.....',
  '....kIIIIkkkkkkIIIIk....',
  '...kIIIkRReekkeRRkIIIk..',
  '...kIIIkkkkkkkkkkkIIIk..',
  '..kIIIIIiiVVVViiIIIIIk..',
  '..kIIIIiiVVVVVViiIIIIk..',
  '.kIIIIiiVVVVVVVViiIIIIk.',
  '.kIIIkIIkIIkkIIkIIkIIIk.',
  '..kkk.kIk..kk..kIk.kkk..',
  '......kk........kk......',
];
const shadowCloak1 = [
  '.......kkkkkkkkkk.......',
  '.....kkIIIIIIIIIIkk.....',
  '....kIIIIkkkkkkIIIIk....',
  '...kIIIkRReekkeRRkIIIk..',
  '...kIIIkkkkkkkkkkkIIIk..',
  '..kIIIIIiiVVVViiIIIIIk..',
  '.kIIIIIiiVVVVVViiIIIIIk.',
  '.kIIIIiiVVVVVVVViiIIIIk.',
  '..kIIkIIkIIkkIIkIIkIIk..',
  '...kk.kIk..kk..kIk.kk...',
  '......kk........kk......',
];

const sleepMoth0 = [
  '.kkkkk............kkkkk.',
  'keeeeekk...kk...kkeeeeek',
  'keebbbbekkggggkkebbbbeek',
  '.kebbbbmkmWWWWmkmbbbeek.',
  '..keeeemkmeeeemkmeeeek..',
  '...kkkkkmmWWWWmmkkkkk...',
  '.....kmmMMMMMMMMmmk.....',
  '....kmmbbmmmmmmbbmmk....',
  '.....kkkk......kkkk.....',
];
const sleepMoth1 = [
  '........................',
  '..kkkkk..........kkkkk..',
  '.keeeeek...kk...keeeeek.',
  'keebbbbekkggggkkebbbbeek',
  '.keeeemkmWWWWWWmkmeeek..',
  '..kkkkkmmmeeeemmmkkkkk..',
  '.....kmmMMMMMMMMmmk.....',
  '....kmmbbmmmmmmbbmmk....',
  '.....kkkk......kkkk.....',
];

const silentNun0 = [
  '.......kkkkkkkkkk.......',
  '.....kkTTTTTTTTTTkk.....',
  '....kTTWWWWWWWWWWTTk....',
  '...kTTWSSSSSSSSSSWTTk...',
  '...kTTWSSckkkkcSSWTTk...',
  '...kTTWSSSSSSSSSSWTTk...',
  '...kTTTTSSccccSSTTTTk...',
  '..kTTTTTCCCCCCCCCTTTTTk.',
  '..kTTTCCCCCCCCCCCCCTTk..',
  '...kTTTCCCCCCCCCCCTTk...',
  '...kTTCCCCCCCCCCCCTTk...',
  '....kkkkkkkkkkkkkkkk....',
];
const silentNun1 = [
  '.......kkkkkkkkkk.......',
  '.....kkTTTTTTTTTTkk.....',
  '....kTTWWWWWWWWWWTTk....',
  '...kTTWSSSSSSSSSSWTTk...',
  '...kTTWSSckkkkcSSWTTk...',
  '...kTTWSSSSSSSSSSWTTk...',
  '...kTTTTSSccccSSTTTTk...',
  '..kTTTTTCCCCCCCCCTTTTTk.',
  '..kTTTCCCCCCCCCCCCCTTk..',
  '...kTTTCCCCWWCCCCCTTk...',
  '...kTTCCCCCCCCCCCCTTk...',
  '....kkkkkkkkkkkkkkkk....',
];

const bubblesNymph0 = [
  '....kkk..........kkk....',
  '...kbWWk.kkkkkk.kWWbk...',
  '...kbbbkkBBBBBBkkbbbk...',
  '....kkBBSSSSSSSSBBkk....',
  '....kBBSSkddddkSSBBk....',
  '...kBBBSSSSSSSSSSBBBk...',
  '..kbWWBBBBppppBBBBWWbk..',
  '..kbbbBBBppppppBBBbbbk..',
  '...kkkBBBppppppBBBkkk...',
  '.....kBBk......kBBk.....',
  '....kbbk........kbbk....',
  '....kkk..........kkk....',
];
const bubblesNymph1 = [
  '...kkk............kkk...',
  '..kbWWk..kkkkkk..kWWbk..',
  '...kbbkkBBBBBBBBkkbbk...',
  '....kkBBSSSSSSSSBBkk....',
  '....kBBSSkddddkSSBBk....',
  '...kBBBSSSSSSSSSSBBBk...',
  '..kbbbBBBBppppBBBBbbbk..',
  '.kbWWkBBBppppppBBBkWWbk.',
  '..kkk.kBBppppppBBk.kkk..',
  '.....kBBk......kBBk.....',
  '....kbbk........kbbk....',
  '....kkk..........kkk....',
];

const mazeKeeper0 = [
  '.....kkkkkkkkkkkkkk.....',
  '....kVVVVVVVVVVVVVVk....',
  '...kVVggggggggggggVVk...',
  '...kVgVVVVkkkkVVVVgVk...',
  '...kVgVVeeekkeVVVVgVk...',
  '...kVgVVVVggggVVVVgVk...',
  '..kkVVggggVVVVggggVVkk..',
  '.kggVVVVVVggggVVVVVVggk.',
  '..kkVVVVggggggggVVVVkk..',
  '...kVVVVk......kVVVVk...',
  '...kIIIk........kIIIk...',
  '...kkkk..........kkkk...',
];
const mazeKeeper1 = [
  '.....kkkkkkkkkkkkkk.....',
  '....kVVVVVVVVVVVVVVk....',
  '...kVVggggggggggggVVk...',
  '...kVgVVVVkkkkVVVVgVk...',
  '...kVgVVVVekkeVVVVgVk...',
  '...kVgVVVVggggVVVVgVk...',
  '..kkVVggggVVVVggggVVkk..',
  '.kVVggggVVVVVVVVggggVVk.',
  '..kkVVVVggggggggVVVVkk..',
  '...kVVVVk......kVVVVk...',
  '...kIIIk........kIIIk...',
  '...kkkk..........kkkk...',
];

const jumpRabbit0 = [
  '....kkk..........kkk....',
  '...kWWwk........kwWWk...',
  '...kWLLwk.kkkk.kwLLWk...',
  '....kWWwkLLLLLLkwWWk....',
  '....kLLlpeeeeppelLLk....',
  '...kLLlppkkppkkpplLLk...',
  '..kLLlpppppppppppplLLk..',
  '..kLPppppPPPPPPppppPPk..',
  '..kWWkppppPPPPppppkWWk..',
  '...kk.kqqPPPPPPqqk.kk...',
  '......kWWk....kWWk......',
  '......kkk......kkk......',
];
const jumpRabbit1 = [
  '...kkk............kkk...',
  '..kWWwk..........kwWWk..',
  '..kWLLwk..kkkk..kwLLWk..',
  '...kWWwkLLLLLLLLkwWWk...',
  '....kLLlpeeeeppelLLk....',
  '...kLLlppkkppkkpplLLk...',
  '..kLLlpppppppppppplLLk..',
  '..kLPppppPPPPPPppppPPk..',
  '.kWWwkppppPPPPppppkwWWk.',
  '..kkk.kqqPPPPPPqqk.kkk..',
  '......kWWk....kWWk......',
  '......kkk......kkk......',
];

const dashGrimoire0 = [
  '...kkk............kkk...',
  '..kWWwk.kkkkkkkk.kwWWk..',
  '..kWWkkRRRRRRRRRRkkWWk..',
  '...kkRRggggggggggRRkk...',
  '...kRRgWWWWkkWWWWgRRk...',
  '...kRRgWWeeekkeWWgRRk...',
  '...kRRggggGGGGggggRRk...',
  '....kRRWWWWWWWWWWWRRk...',
  '....kRRnnnnnnnnnnnRRk...',
  '.....kRRRRRRRRRRRRRk....',
  '......kkkkkkkkkkkkk.....',
];
const dashGrimoire1 = [
  '..kkk..............kkk..',
  '.kWWwk..kkkkkkkk..kwWWk.',
  '.kWWwkkRRRRRRRRRRkkwWWk.',
  '..kkkRRggggggggggRRkkk..',
  '...kRRgWWWWkkWWWWgRRk...',
  '...kRRgWWeeekkeWWgRRk...',
  '...kRRggggGGGGggggRRk...',
  '....kRRWWWWWWWWWWWRRk...',
  '....kRRnnnnnnnnnnnRRk...',
  '.....kRRRRRRRRRRRRRk....',
  '......kkkkkkkkkkkkk.....',
];

const twinDolls0 = [
  '...kkkkkk......kkkkkk...',
  '..kLLLLLLk....kLLLLLLk..',
  '.kLLSSSSLLk..kLLSSSSLLk.',
  '.kLSSkkSSLk..kLSSkkSSLk.',
  '..kppPPppk....kppPPppk..',
  '..kPppppPk....kPppppPk..',
  '..kWWppWWk....kWWppWWk..',
  '...kk..kk......kk..kk...',
];
const twinDolls1 = [
  '..kkkkkk........kkkkkk..',
  '.kLLLLLLk......kLLLLLLk.',
  '.kLLSSSSLLk..kLLSSSSLLk.',
  '.kLSSkkSSLk..kLSSkkSSLk.',
  '..kppPPppk....kppPPppk..',
  '..kPppppPk....kPppppPk..',
  '..kWWppWWk....kWWppWWk..',
  '...kk..kk......kk..kk...',
];

const libraJudge0 = [
  '..kkkk....kkkk....kkkk..',
  '.kggggk..kWWWWk..kggggk.',
  '..kggk..kWSSSSWk..kggk..',
  '...kk..kWWccccWWk..kk...',
  '...kWWkkWWSSSSWWkkWWk...',
  '..kWWggkGGGGGGGGkggWWk..',
  '.kWWggGkGggggggGkGggWWk.',
  '..kkk..kGGGGGGGGk..kkk..',
  '.......kGGWWWWGGk.......',
  '.......kGGk..kGGk.......',
  '.......kyyk..kyyk.......',
  '.......kkk....kkk.......',
];
const libraJudge1 = [
  '.kkkk.....kkkk.....kkkk.',
  'kggggk...kWWWWk...kggggk',
  '..kggk..kWSSSSWk..kggk..',
  '...kk..kWWccccWWk..kk...',
  '..kWWWkkWWSSSSWWkkWWWk..',
  '.kWWgggkGGGGGGGGkgggWWk.',
  '..kkkgGkGggggggGkGgk.kk.',
  '.......kGGGGGGGGk.......',
  '.......kGGWWWWGGk.......',
  '.......kGGk..kGGk.......',
  '.......kyyk..kyyk.......',
  '.......kkk....kkk.......',
];

const loopWyrm0 = [
  '.....kkkkkkkkkkkkkk.....',
  '...kkmmmmmmmmmmmmmmkk...',
  '..kmmWWmmmmmmmmMMmmmmk..',
  '.kmmeemmmmkkkkmmMMmmmmk.',
  '.kmmmmmkk......kkMMmmmk.',
  '.kmmMMk..........kMMmmk.',
  '.kmmMMk..........kMMmmk.',
  '..kmmMMkk......kkMMmmk..',
  '...kmmMMMkkkkkkMMMmmk...',
  '....kmmMMMMMMMMMMmmk....',
  '.....kkkkkkkkkkkkkk.....',
];
const loopWyrm1 = [
  '.....kkkkkkkkkkkkkk.....',
  '...kkmmmmmmmmmmmmmmkk...',
  '..kmmWWmmMMmmMMmmMMmmk..',
  '.kmmeemmmmkkkkmmMMmmmmk.',
  '.kmmmmmkk......kkMMmmmk.',
  '.kmmMMk..........kMMmmk.',
  '.kmmMMk..........kMMmmk.',
  '..kmmMMkk......kkMMmmk..',
  '...kmmMMMkkkkkkMMMmmk...',
  '....kmmMMMMMMMMMMmmk....',
  '.....kkkkkkkkkkkkkk.....',
];

const bladeChampion0 = [
  '........kkkkkkkk........',
  '.......krrrrrrrrk.......',
  '......krRRRRRRRRrk......',
  '......kcckkkkkkcck......',
  '......kcceeeeeecck......',
  '.....krrRRRRRRRRrrk.....',
  '....krrccRRRRRRccrrk....',
  '...krrnccRRRRRRccnrrk.kW',
  '..kWcckrrGGGGGGrrkccWkWn',
  '..kCcckrrggggggrrkccCkWn',
  '...kkkkrrRRRRRRrrkkkkkgg',
  '......krrRk..kRrrk...kyk',
  '......kccCk..kCcck......',
  '.....kCCcck..kccCCk.....',
  '.....kkkkk....kkkkk.....',
];
const bladeChampion1 = [
  '........kkkkkkkk........',
  '.......krrrrrrrrk.......',
  '......krRRRRRRRRrk......',
  '......kcckkkkkkcck......',
  '......kcceeeeeecck......',
  '.....krrRRRRRRRRrrk.....',
  '....krrccRRRRRRccrrk..kW',
  '...krrnccRRRRRRccnrrk.Wn',
  '..kWcckrrGGGGGGrrkccWkWn',
  '..kCcckrrggggggrrkccCkgg',
  '...kkkkrrRRRRRRrrkkkkkyk',
  '......krrRk..kRrrk......',
  '......kccCk..kCcck......',
  '.....kCCcck..kccCCk.....',
  '.....kkkkk....kkkkk.....',
];

const sugarPixie0 = [
  '..kkk............kkk....',
  '.kWWwk...kkkk...kWWwk...',
  '.kWLLlkplLLLLlpkLLWWk...',
  '..kWWwkppLLLLppkWWwk....',
  '...kkkppkkSSkkppkkk.....',
  '.....kpSSkddkSSpk..kggk.',
  '.....kppSSSSSSppk..kWWk.',
  '....kppppPPPPppppk.kPPk.',
  '...kppWWWWWWWWWWppkkyk..',
  '....kppggWWWWggppk......',
  '.....kppk....kppk.......',
  '.....kkk......kkk.......',
];
const sugarPixie1 = [
  '.kkk..............kkk...',
  'kWWwk....kkkk....kWWwk..',
  '.kWLLlkplLLLLlpkLLWWk...',
  '..kWWwkppLLLLppkWWwk....',
  '...kkkppkkSSkkppkkk.....',
  '.....kpSSkddkSSpk..kWWk.',
  '.....kppSSSSSSppk..kggk.',
  '....kppppPPPPppppk.kPPk.',
  '...kppWWWWWWWWWWppkkyk..',
  '....kppggWWWWggppk......',
  '.....kppk....kppk.......',
  '.....kkk......kkk.......',
];

// Bosses (Larger SNES Bosses with 2-frame animations!)
const bossBlade0 = [
  '.........kkkkkkkkkkkk.........',
  '.......kkrrrrRRRRrrrrkk.......',
  '......krrccnnWWWWnnccrrk......',
  '.....krrccnkkkkkkkkncrrk......',
  '.....krrccnkeeeeeeknccrk......',
  '.....krrccnnnnnnnnnnccrk......',
  '...kkrrrRRRRRRRRRRRRRRrrrkk...',
  '..kccrrrRRggggggggggRRrrrcck..',
  '.kWccrrrRRccnnWWnnccRRrrrccWk.',
  'kCCckrrrRRccnnnnnnccRRrrrkCCCk',
  'kCCckrrrRRRRRRRRRRRRRRrrrkCCCk',
  '.kkk.krrrRRRRggggRRRRrrrk.kkk.',
  '.....krrccrrrRRRRrrrccrrk.....',
  '.....krrcck........kccrrk.....',
  '....krrccCk........kCccrrk....',
  '....kCCCCk..........kCCCCk....',
  '....kkkkkk..........kkkkkk....',
];
const bossBlade1 = [
  '.........kkkkkkkkkkkk.........',
  '.......kkrrrrRRRRrrrrkk.......',
  '......krrccnnWWWWnnccrrk......',
  '.....krrccnkkkkkkkkncrrk......',
  '.....krrccnkeeeeeeknccrk......',
  '.....krrccnnnnnnnnnnccrk......',
  '..kkkrrrRRRRRRRRRRRRRRrrrkkk..',
  '.kcccrrrRRggggggggggRRrrrccck.',
  'kWWccrrrRRccnnWWnnccRRrrrccWWk',
  'kCCckrrrRRccnnnnnnccRRrrrkCCCk',
  '.kk.krrrRRRRRRRRRRRRRRrrrk.kk.',
  '.....krrrRRRRggggRRRRrrrk.....',
  '.....krrccrrrRRRRrrrccrrk.....',
  '.....krrcck........kccrrk.....',
  '....krrccCk........kCccrrk....',
  '....kCCCCk..........kCCCCk....',
  '....kkkkkk..........kkkkkk....',
];

const bossStarDragon0 = [
  '...kkkk..................kkkk...',
  '..kggggk.....kkkkkk.....kggggk..',
  '.kggVVVgk...kVVVVVVk...kggVVggk.',
  'kggVVVVVgk.kVVeeekVk..kggVVVVggk',
  '.kggVVVVVgkVVVVVVVVVkgVVVVVVggk.',
  '..kggVVVVVVVVgggggVVVVVVVVggk...',
  '...kggVVVVVVgWWWWWgVVVVVVggk....',
  '....kVVVVVVVgWWgWWgVVVVVVVk.....',
  '.....kVVVVVVVgggggVVVVVVVk......',
  '....kVVVvvvvvvvvvvvvvvVVVk......',
  '...kVVVvvvvVVVVVVVVvvvvVVVk.....',
  '..kVVvVVk............kVVvVVk....',
  '.kVVkk..................kkVVk...',
];
const bossStarDragon1 = [
  '................................',
  '..kkkk.......kkkkkk.......kkkk..',
  '.kgggggk....kVVVVVVk....kgggggk.',
  'kggVVVVgk..kVVeeekVk...kggVVVVgk',
  '.kggVVVVVgkVVVVVVVVVkgVVVVVVggk.',
  '..kggVVVVVVVVgggggVVVVVVVVggk...',
  '...kggVVVVVVgWWWWWgVVVVVVggk....',
  '....kVVVVVVVgWWgWWgVVVVVVVk.....',
  '.....kVVVVVVVgggggVVVVVVVk......',
  '....kVVVvvvvvvvvvvvvvvVVVk......',
  '...kVVVvvvvVVVVVVVVvvvvVVVk.....',
  '...kVVvVVk..........kVVvVVk.....',
  '...kVVkk..............kkVVk.....',
];

const enemyDefs: Record<EnemyType, { f0: string[]; f1: string[]; map?: Record<string, string> }> = {
  // 18 Bullet Card Monsters
  ember_imp: { f0: fiendFiery0, f1: fiendFiery1 },
  gale_harpy: { f0: galeMaiden0, f1: galeMaiden1 },
  thunder_bird: { f0: thunderWolf0, f1: thunderWolf1 },
  aqua_serpent: { f0: waterUndine0, f1: waterUndine1 },
  shadow_archer: { f0: arrowHunter0, f1: arrowHunter1 },
  crimson_marksman: {
    f0: arrowHunter0,
    f1: arrowHunter1,
    map: { I: '#7f1d1d', i: '#b91c1c', V: '#ef4444', v: '#fca5a5', p: '#fbbf24' },
  },
  frost_banshee: { f0: freezeQueen0, f1: freezeQueen1 },
  glacier_yeti: {
    f0: cloudSylph0,
    f1: cloudSylph1,
    map: { B: '#67e8f9', W: '#ffffff', n: '#e0f2fe' },
  },
  abyssal_siren: { f0: waveSiren0, f1: waveSiren1 },
  sand_wraith: { f0: sandGenie0, f1: sandGenie1 },
  tempest_drake: {
    f0: galeMaiden0,
    f1: galeMaiden1,
    map: { m: '#6ee7b7', M: '#059669', f: '#064e3b', W: '#fde047' },
  },
  nimbus_serpent: { f0: cloudSylph0, f1: cloudSylph1 },
  pluvial_spirit: { f0: rainSprite0, f1: rainSprite1 },
  void_whisperer: { f0: erasePierrot0, f1: erasePierrot1 },
  brawler_oni: { f0: fightBrawler0, f1: fightBrawler1 },
  choir_phantom: { f0: voiceSongstress0, f1: voiceSongstress1 },

  // 17 Guardian Card Monsters
  shadow_wisp: { f0: flyWing0, f1: flyWing1 },
  stone_golem: { f0: shieldAegis0, f1: shieldAegis1 },
  mirror_phantom: { f0: mirrorLady0, f1: mirrorLady1 },
  mist_specter: { f0: mistSpecter0, f1: mistSpecter1 },
  clockwork_warden: { f0: timeSage0, f1: timeSage1 },
  flower_dryad: { f0: woodDryad0, f1: woodDryad1 },
  umbral_stalker: { f0: shadowCloak0, f1: shadowCloak1 },
  cloud_sylph: {
    f0: cloudSylph0,
    f1: cloudSylph1,
    map: { B: '#a5f3fc', W: '#f0f9ff', n: '#bae6fd' },
  },
  hypnos_moth: { f0: sleepMoth0, f1: sleepMoth1 },
  hush_nun: { f0: silentNun0, f1: silentNun1 },
  muse_banshee: {
    f0: voiceSongstress0,
    f1: voiceSongstress1,
    map: { V: '#db2777', I: '#831843', v: '#fbcfe8', p: '#f472b6' },
  },
  sakura_spirit: {
    f0: woodDryad0,
    f1: woodDryad1,
    map: { M: '#f472b6', m: '#fbcfe8', f: '#be185d', L: '#ffffff', p: '#ffe4f2', P: '#db2777' },
  },
  foam_nymph: { f0: bubblesNymph0, f1: bubblesNymph1 },
  labyrinth_keeper: { f0: mazeKeeper0, f1: mazeKeeper1 },
  phase_ghost: {
    f0: mistSpecter0,
    f1: mistSpecter1,
    map: { I: '#312e81', i: '#4338ca', V: '#a5b4fc', v: '#e0e7ff' },
  },
  vault_gargoyle: {
    f0: shieldAegis0,
    f1: shieldAegis1,
    map: { B: '#fbbf24', b: '#fef08a', u: '#92400e', W: '#ffffff', g: '#fde047', G: '#b45309' },
  },

  // 17 Enchant Card Monsters
  spring_slime: { f0: jumpRabbit0, f1: jumpRabbit1 },
  floating_grimoire: { f0: dashGrimoire0, f1: dashGrimoire1 },
  sugar_pixie: { f0: sugarPixie0, f1: sugarPixie1 },
  crimson_knight: { f0: bladeChampion0, f1: bladeChampion1 },
  starlight_moth: {
    f0: sleepMoth0,
    f1: sleepMoth1,
    map: { b: '#5eead4', m: '#0f766e', M: '#14b8a6', e: '#fef9c3' },
  },
  sun_paladin: {
    f0: bladeChampion0,
    f1: bladeChampion1,
    map: { r: '#fef08a', R: '#f59e0b', x: '#92400e', G: '#ffffff', g: '#fef9c3' },
  },
  titan_armor: {
    f0: bladeChampion0,
    f1: bladeChampion1,
    map: { r: '#fb923c', R: '#c2410c', x: '#7c2d12', G: '#fde047', g: '#fef08a' },
  },
  tiny_sprite: {
    f0: sugarPixie0,
    f1: sugarPixie1,
    map: { p: '#84cc16', P: '#4d7c0f', L: '#ecfccb', l: '#bef264' },
  },
  gemini_doll: { f0: twinDolls0, f1: twinDolls1 },
  kinetic_construct: {
    f0: mazeKeeper0,
    f1: mazeKeeper1,
    map: { V: '#0284c7', I: '#0c4a6e', g: '#7dd3fc' },
  },
  judge_statue: { f0: libraJudge0, f1: libraJudge1 },
  hourglass_shade: {
    f0: timeSage0,
    f1: timeSage1,
    map: { G: '#b45309', g: '#fef08a', y: '#78350f', W: '#e0f2fe' },
  },
  ouroboros_wyrm: { f0: loopWyrm0, f1: loopWyrm1 },
  mimic_puppet: {
    f0: erasePierrot0,
    f1: erasePierrot1,
    map: { I: '#7e22ce', W: '#fde047', n: '#d8b4fe' },
  },
  astral_scriber: {
    f0: dashGrimoire0,
    f1: dashGrimoire1,
    map: { R: '#1d4ed8', g: '#93c5fd', G: '#60a5fa' },
  },

  // 10 Bosses
  boss_blade_armor: { f0: bossBlade0, f1: bossBlade1 },
  boss_undine: { f0: waterUndine0, f1: waterUndine1 },
  boss_freeze: { f0: freezeQueen0, f1: freezeQueen1 },
  boss_earthy: {
    f0: bossBlade0,
    f1: bossBlade1,
    map: { r: '#fbbf24', R: '#92400e', x: '#451a03', g: '#fef08a', c: '#d97706' },
  },
  boss_illusion: {
    f0: waterUndine0,
    f1: waterUndine1,
    map: { b: '#fbcfe8', B: '#f472b6', u: '#be185d', U: '#831843' },
  },
  boss_wood_spirit: { f0: woodDryad0, f1: woodDryad1 },
  boss_chronos: { f0: timeSage0, f1: timeSage1 },
  boss_dark: { f0: shadowCloak0, f1: shadowCloak1 },
  boss_dream: {
    f0: sleepMoth0,
    f1: sleepMoth1,
    map: { e: '#f0abfc', b: '#a855f7', m: '#6b21a8', M: '#3b0764' },
  },
  boss_star_dragon: { f0: bossStarDragon0, f1: bossStarDragon1 },
};

const COSTUME_PALETTES: Record<CostumeId, Record<string, string>> = {
  pink_battle: {},
  red_cardcaptor: {
    L: '#ffe4e6',
    l: '#fecdd3',
    p: '#fb7185',
    P: '#e11d48',
    q: '#9f1239',
    W: '#ffffff',
    r: '#fef08a',
    R: '#f59e0b',
    x: '#b45309',
  },
  black_cat: {
    L: '#e2e8f0',
    l: '#cbd5e1',
    p: '#475569',
    P: '#1e293b',
    q: '#0f172a',
    W: '#fef08a',
    r: '#f472b6',
    R: '#db2777',
    x: '#831843',
  },
  royal_celestial: {
    L: '#fefce8',
    l: '#fef08a',
    p: '#60a5fa',
    P: '#2563eb',
    q: '#1e3a8a',
    W: '#fffbeb',
    r: '#fde047',
    R: '#eab308',
    x: '#a16207',
  },
  emerald_forest: {
    L: '#ecfdf5',
    l: '#a7f3d0',
    p: '#34d399',
    P: '#059669',
    q: '#064e3b',
    W: '#fef9c3',
    r: '#fde047',
    R: '#ca8a04',
    x: '#713f12',
  },
  frost_kimono: {
    L: '#ecfeff',
    l: '#bae6fd',
    p: '#38bdf8',
    P: '#0284c7',
    q: '#0c4a6e',
    W: '#ffffff',
    r: '#e0f2fe',
    R: '#7dd3fc',
    x: '#0369a1',
  },
  alice_wonderland: {
    L: '#eff6ff',
    l: '#bfdbfe',
    p: '#60a5fa',
    P: '#2563eb',
    q: '#1e3a8a',
    W: '#ffffff',
    r: '#f8fafc',
    R: '#3b82f6',
    x: '#1d4ed8',
  },
  sakura_cheongsam: {
    L: '#fdf2f8',
    l: '#fbcfe8',
    p: '#ec4899',
    P: '#be185d',
    q: '#881337',
    W: '#fef08a',
    r: '#fde047',
    R: '#db2777',
    x: '#831843',
  },
  angel_seraph: {
    L: '#ffffff',
    l: '#fef9c3',
    p: '#f8fafc',
    P: '#e2e8f0',
    q: '#94a3b8',
    W: '#fef08a',
    r: '#fde047',
    R: '#f472b6',
    x: '#db2777',
  },
  thunder_jester: {
    L: '#fefce8',
    l: '#fef08a',
    p: '#facc15',
    P: '#7c3aed',
    q: '#4c1d95',
    W: '#ffffff',
    r: '#fde047',
    R: '#a855f7',
    x: '#3b0764',
  },
  stellar_dreamer: {
    L: '#f5f3ff',
    l: '#e9d5ff',
    p: '#c084fc',
    P: '#7e22ce',
    q: '#3b0764',
    W: '#fef9c3',
    r: '#f0abfc',
    R: '#6366f1',
    x: '#312e81',
  },
  crimson_valkyrie: {
    L: '#fff1f2',
    l: '#fecdd3',
    p: '#fb7185',
    P: '#9f1239',
    q: '#4c0519',
    W: '#fde047',
    r: '#f59e0b',
    R: '#e11d48',
    x: '#450a0a',
  },
};

export type SpiritElementKind = 'fire' | 'wind' | 'water' | 'ice' | 'earth' | 'void' | 'star';

class SpriteLibrary {
  private initialized = false;
  public sakura: Record<string, DirectionalSprite> = {};
  public costumes: Record<CostumeId, Record<string, DirectionalSprite>> = {} as Record<
    CostumeId,
    Record<string, DirectionalSprite>
  >;
  public enemies: Partial<Record<EnemyType, AnimatedSpriteFrames>> = {};
  public spiritAngel!: DirectionalSprite;
  public elementSpirits: Record<SpiritElementKind, DirectionalSprite> = {} as Record<
    SpiritElementKind,
    DirectionalSprite
  >;
  public candle0!: HTMLCanvasElement;
  public candle1!: HTMLCanvasElement;
  public cardOrb!: HTMLCanvasElement;
  public hpOrb!: HTMLCanvasElement;
  public mpOrb!: HTMLCanvasElement;
  public coinOrb!: HTMLCanvasElement;
  public zoneTiles: Partial<Record<ZoneTheme, [HTMLCanvasElement, HTMLCanvasElement]>> = {};

  public init() {
    if (this.initialized) return;
    this.initialized = true;

    (Object.keys(COSTUME_PALETTES) as CostumeId[]).forEach((costumeId) => {
      const cmap = COSTUME_PALETTES[costumeId];
      this.costumes[costumeId] = {
        idle0: make32Dir(sakuraIdle0, cmap),
        idle1: make32Dir(sakuraIdle1, cmap),
        run0: make32Dir(sakuraRun0, cmap),
        run1: make32Dir(sakuraRun1, cmap),
        run2: make32Dir(sakuraRun2, cmap),
        jump: make32Dir(sakuraJump, cmap),
        attack: make32Dir(sakuraAttack, cmap),
      };
    });
    this.sakura = this.costumes.pink_battle;

    (Object.keys(enemyDefs) as EnemyType[]).forEach((key) => {
      const def = enemyDefs[key];
      this.enemies[key] = makeAnim(def.f0, def.f1, def.map);
    });

    // 32-bit Card Spirits (Materialize for Lv.9 Ultimate Spell Casts, then return to card)
    const spiritSilhouette = [
      '..kk........kk..',
      '.kWWk..kk..kWWk.',
      '.kWWwkggggkwWWk.',
      '..kWWkgeegkWWk..',
      '...kkkeWWekkk...',
      '..kWwkSSSSkwWk..',
      '..kWWksjjskWWk..',
      '...kkkpPPpkkk...',
      '...kLLpPPpLLk...',
      '..kLLppWWppLLk..',
      '...kppWWWWppk...',
      '....kPppppPk....',
      '.....kqPPqk.....',
      '......kggk......',
      '.......kk.......',
    ];
    this.spiritAngel = make32Dir(spiritSilhouette);
    this.elementSpirits = {
      fire: make32Dir(spiritSilhouette, {
        W: '#fef08a',
        w: '#fb923c',
        L: '#fed7aa',
        p: '#f97316',
        P: '#dc2626',
        q: '#7f1d1d',
        g: '#fde047',
      }),
      wind: make32Dir(spiritSilhouette, {
        W: '#ecfdf5',
        w: '#a7f3d0',
        L: '#d1fae5',
        p: '#34d399',
        P: '#10b981',
        q: '#047857',
        g: '#fef9c3',
      }),
      water: make32Dir(spiritSilhouette, {
        W: '#e0f2fe',
        w: '#7dd3fc',
        L: '#bae6fd',
        p: '#38bdf8',
        P: '#0284c7',
        q: '#1e3a8a',
        g: '#cffafe',
      }),
      ice: make32Dir(spiritSilhouette, {
        W: '#ffffff',
        w: '#cffafe',
        L: '#e0f2fe',
        p: '#67e8f9',
        P: '#06b6d4',
        q: '#155e75',
        g: '#e0f2fe',
      }),
      earth: make32Dir(spiritSilhouette, {
        W: '#fef3c7',
        w: '#fcd34d',
        L: '#fde68a',
        p: '#d97706',
        P: '#92400e',
        q: '#451a03',
        g: '#fbbf24',
      }),
      void: make32Dir(spiritSilhouette, {
        W: '#f3e8ff',
        w: '#d8b4fe',
        L: '#e9d5ff',
        p: '#a855f7',
        P: '#6b21a8',
        q: '#3b0764',
        g: '#f0abfc',
      }),
      star: make32Dir(spiritSilhouette, {
        W: '#fffbeb',
        w: '#fef08a',
        L: '#ffedf7',
        p: '#f472b6',
        P: '#db2777',
        q: '#9d174d',
        g: '#fde047',
      }),
    };

    this.candle0 = bake32Bit([
      '....eo....',
      '...eooo...',
      '...eogk...',
      '..kggggk..',
      '..kWWWWk..',
      '..kWnnWk..',
      '.kggggggk.',
      '..kGyyGk..',
      '..kkkkkk..',
    ]);

    this.candle1 = bake32Bit([
      '...eo.....',
      '..eooo....',
      '...eogk...',
      '..kggggk..',
      '..kWWWWk..',
      '..kWnnWk..',
      '.kggggggk.',
      '..kGyyGk..',
      '..kkkkkk..',
    ]);

    this.cardOrb = bake32Bit([
      '.kkkkkkkk.',
      'kggggggggk',
      'kgRWWWWrgk',
      'kgRgeegRgk',
      'kgRWWWWrgk',
      'kgPppppPgk',
      'kgGggggGgk',
      '.kkkkkkkk.',
    ]);

    this.hpOrb = bake32Bit([
      '..kkkkkk..',
      '.krrrrrrk.',
      'krWWrrrrRk',
      'krWrrrrRRk',
      '.krrRRRRk.',
      '..kkkkkk..',
    ]);

    this.mpOrb = bake32Bit([
      '..kkkkkk..',
      '.kBBBBBBk.',
      'kbWWBBBBuk',
      'kbWBBBBuuk',
      '.kBBUUUUk.',
      '..kkkkkk..',
    ]);

    this.coinOrb = bake32Bit([
      '..kkkkkk..',
      '.kggggggk.',
      'kgeeeeggGk',
      'kggGGGGyyk',
      '.kGyyyyGk.',
      '..kkkkkk..',
    ]);

    // 32-bit Animated 32x32 HD Tilesets for all 9 Castle Wings (frame0 & frame1)
    this.zoneTiles.courtyard = [
      this.bake32BitTile('courtyard', 0),
      this.bake32BitTile('courtyard', 1),
    ];
    this.zoneTiles.cathedral = [
      this.bake32BitTile('cathedral', 0),
      this.bake32BitTile('cathedral', 1),
    ];
    this.zoneTiles.undercroft = [
      this.bake32BitTile('undercroft', 0),
      this.bake32BitTile('undercroft', 1),
    ];
    this.zoneTiles.ice = [
      this.bake32BitTile('ice', 0),
      this.bake32BitTile('ice', 1),
    ];
    this.zoneTiles.desert = [
      this.bake32BitTile('desert', 0),
      this.bake32BitTile('desert', 1),
    ];
    this.zoneTiles.forest = [
      this.bake32BitTile('forest', 0),
      this.bake32BitTile('forest', 1),
    ];
    this.zoneTiles.clocktower = [
      this.bake32BitTile('clocktower', 0),
      this.bake32BitTile('clocktower', 1),
    ];
    this.zoneTiles.crypt = [
      this.bake32BitTile('crypt', 0),
      this.bake32BitTile('crypt', 1),
    ];
    this.zoneTiles.sanctum = [
      this.bake32BitTile('sanctum', 0),
      this.bake32BitTile('sanctum', 1),
    ];
  }

  private bake32BitTile(theme: ZoneTheme, frame: 0 | 1): HTMLCanvasElement {
    const palettes: Record<
      ZoneTheme,
      { base: string; mid: string; dark: string; hi: string; accent: string; mortar: string }
    > = {
      courtyard: { base: '#372b52', mid: '#2d2245', dark: '#211833', hi: '#6a5499', accent: '#f472b6', mortar: '#140d21' },
      cathedral: { base: '#3f2454', mid: '#321b45', dark: '#241233', hi: '#7c4ba1', accent: '#fde047', mortar: '#14091f' },
      undercroft: { base: '#1a3b59', mid: '#142f47', dark: '#0e2236', hi: '#38bdf8', accent: '#7dd3fc', mortar: '#081421' },
      ice: { base: '#1a4c69', mid: '#133b54', dark: '#0c2a3d', hi: '#67e8f9', accent: '#ffffff', mortar: '#071a26' },
      desert: { base: '#7a4a1f', mid: '#633a16', dark: '#4a290d', hi: '#e39e52', accent: '#fcd34d', mortar: '#291505' },
      forest: { base: '#214231', mid: '#193326', dark: '#11241a', hi: '#4ade80', accent: '#f472b6', mortar: '#09140e' },
      clocktower: { base: '#2c3954', mid: '#222c42', dark: '#171f30', hi: '#647aa6', accent: '#fbbf24', mortar: '#0d121c' },
      crypt: { base: '#251738', mid: '#1c102b', dark: '#13091f', hi: '#5a3985', accent: '#c084fc', mortar: '#09040f' },
      sanctum: { base: '#6e451e', mid: '#573414', dark: '#3d220a', hi: '#d99a4e', accent: '#fef08a', mortar: '#211104' },
    };
    const pal = palettes[theme];

    // Bake at 32x32 HD pixels for authentic 32-bit SNES architectural detailing
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, 32, 32);

    // Sub-block masonry shading & dithered stone texture
    const blocks = [
      { x: 1, y: 1, w: 14, h: 13 },
      { x: 17, y: 1, w: 14, h: 13 },
      { x: 0, y: 17, w: 7, h: 13 },
      { x: 9, y: 17, w: 14, h: 13 },
      { x: 25, y: 17, w: 7, h: 13 },
    ];
    for (const b of blocks) {
      ctx.fillStyle = pal.mid;
      ctx.fillRect(b.x, b.y + 3, b.w, b.h - 4);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(b.x, b.y, b.w, 2);
      ctx.fillRect(b.x, b.y, 1, b.h - 1);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(b.x, b.y + b.h - 2, b.w, 2);
      ctx.fillRect(b.x + b.w - 1, b.y + 1, 1, b.h - 1);
    }

    // Crisp recessed mortar joints
    ctx.fillStyle = pal.mortar;
    ctx.fillRect(0, 15, 32, 2);
    ctx.fillRect(0, 30, 32, 2);
    ctx.fillRect(15, 0, 2, 15);
    ctx.fillRect(31, 0, 1, 15);
    ctx.fillRect(7, 17, 2, 13);
    ctx.fillRect(23, 17, 2, 13);

    // Zone-specific 32-bit animated ornamentation
    if (theme === 'clocktower') {
      // Meshing bronze micro-gears & metallic rivets that tick between frames
      ctx.fillStyle = pal.accent;
      const shift = frame === 0 ? 0 : 1;
      ctx.fillRect(5 + shift, 5, 5, 5);
      ctx.fillRect(13 - shift, 21, 5, 5);
      ctx.fillStyle = pal.mortar;
      ctx.fillRect(7 + shift, 7, 1, 1);
      ctx.fillRect(15 - shift, 23, 1, 1);
    } else if (theme === 'undercroft' || theme === 'ice') {
      // Shimmering water caustics / crystalline facets
      ctx.fillStyle = pal.accent;
      const sx = frame === 0 ? 4 : 8;
      ctx.fillRect(sx, 5, 4, 1);
      ctx.fillRect(24 - sx, 22, 5, 1);
      if (theme === 'ice') {
        ctx.fillRect(frame === 0 ? 22 : 12, 8, 2, 2);
      }
    } else if (theme === 'crypt' || theme === 'sanctum') {
      // Glowing rune sigils pulsing softly between frames
      ctx.fillStyle = frame === 0 ? pal.accent : pal.hi;
      ctx.fillRect(6, 5, 4, 2);
      ctx.fillRect(7, 4, 2, 5);
      ctx.fillRect(14, 21, 4, 2);
      ctx.fillRect(15, 20, 2, 4);
    } else if (theme === 'forest' || theme === 'courtyard') {
      // Inlaid sakura blossom / mossy speckles
      ctx.fillStyle = pal.accent;
      ctx.fillRect(frame === 0 ? 4 : 5, 6, 2, 2);
      ctx.fillRect(18, frame === 0 ? 22 : 21, 2, 2);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(21, 5, 3, 2);
    } else if (theme === 'cathedral' || theme === 'desert') {
      // Gold filigree / carved solar glyph
      ctx.fillStyle = pal.accent;
      ctx.fillRect(6, 6, 4, 2);
      ctx.fillRect(14, 22, 4, 2);
      if (frame === 1) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(7, 6, 1, 1);
      }
    }

    return c;
  }
}

export const sprites = new SpriteLibrary();

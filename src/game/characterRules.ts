import type {
  CharacterAppearance,
  CharacterEyeColor,
  CharacterFaceExpression,
  CharacterGender,
  CharacterHairStyle,
  CharacterPantsStyle,
  CharacterShirtStyle,
  CharacterShoeStyle,
  CharacterSkinTone,
} from './types.ts';

export const CHARACTER_APPEARANCE_STORAGE_KEY = 'kfw2_character_appearance_v1';

export const SKIN_TONE_PALETTE: Record<
  CharacterSkinTone,
  { hex: string; shadowHex: string; lipHex: string; blushHex: string; labelTh: string; labelEn: string }
> = {
  fair: {
    hex: '#f6d6be',
    shadowHex: '#dfb195',
    lipHex: '#d5827a',
    blushHex: '#f4978e',
    labelTh: 'ผิวขาวอมชมพู',
    labelEn: 'Fair Ivory',
  },
  warm: {
    hex: '#eec1a0',
    shadowHex: '#d9a280',
    lipHex: '#c97b70',
    blushHex: '#e58a7b',
    labelTh: 'ผิวขาวเหลืองไทย',
    labelEn: 'Warm Peach',
  },
  tan: {
    hex: '#d29a70',
    shadowHex: '#b37952',
    lipHex: '#aa6358',
    blushHex: '#cc7464',
    labelTh: 'ผิวสองสีแทน',
    labelEn: 'Golden Tan',
  },
  deep: {
    hex: '#9c6644',
    shadowHex: '#7d4d30',
    lipHex: '#844b42',
    blushHex: '#a55c4e',
    labelTh: 'ผิวเข้มคม',
    labelEn: 'Rich Cocoa',
  },
};

export const EYE_COLOR_PALETTE: Record<
  CharacterEyeColor,
  { irisHex: string; outerHex: string; labelTh: string; labelEn: string }
> = {
  amber: { irisHex: '#6f4528', outerHex: '#24160e', labelTh: 'น้ำตาลอำพัน', labelEn: 'Warm Amber' },
  obsidian: { irisHex: '#1f2937', outerHex: '#090d14', labelTh: 'ดำคมเข้ม', labelEn: 'Obsidian' },
  sky: { irisHex: '#2563eb', outerHex: '#0f2966', labelTh: 'ฟ้าสดใส', labelEn: 'Sky Blue' },
  emerald: { irisHex: '#059669', outerHex: '#064e3b', labelTh: 'เขียวมรกต', labelEn: 'Emerald' },
  violet: { irisHex: '#7c3aed', outerHex: '#3b0764', labelTh: 'ม่วงอเมทิสต์', labelEn: 'Amethyst' },
};

export const FACE_EXPRESSION_OPTIONS: Array<{
  id: CharacterFaceExpression;
  labelTh: string;
  labelEn: string;
}> = [
  { id: 'confident', labelTh: 'เท่สุขุม', labelEn: 'Confident' },
  { id: 'happy', labelTh: 'ยิ้มสดใส + บลัชออน', labelEn: 'Bright Smile' },
  { id: 'cool', labelTh: 'สวมแว่นกันแดด', labelEn: 'Shades Cool' },
];

export const HAIR_STYLE_OPTIONS: Array<{
  id: CharacterHairStyle;
  labelTh: string;
  labelEn: string;
}> = [
  { id: 'undercut', labelTh: 'อันเดอร์คัตแสกกลาง', labelEn: 'Curtain Undercut' },
  { id: 'spiky', labelTh: 'ซอยสั้นตั้งเท่', labelEn: 'Textured Spiky' },
  { id: 'long_flow', labelTh: 'ผมยาวสลวย', labelEn: 'Long Flowing' },
  { id: 'ponytail', labelTh: 'มัดหางม้าสูง', labelEn: 'High Ponytail' },
  { id: 'bob', labelTh: 'บ๊อบสั้นน่ารัก', labelEn: 'Sleek Bob' },
];

export const HAIR_COLOR_SWATCHES: Array<{ hex: string; labelTh: string; labelEn: string }> = [
  { hex: '#151820', labelTh: 'ดำเงา', labelEn: 'Jet Black' },
  { hex: '#4a2c18', labelTh: 'น้ำตาลเข้ม', labelEn: 'Espresso' },
  { hex: '#c88d42', labelTh: 'บลอนด์ทอง', labelEn: 'Honey Blonde' },
  { hex: '#cbd5e1', labelTh: 'เทาเงิน', labelEn: 'Ash Silver' },
  { hex: '#ec4899', labelTh: 'ชมพูซากุระ', labelEn: 'Sakura Pink' },
  { hex: '#dc2626', labelTh: 'แดงไวน์', labelEn: 'Crimson Red' },
  { hex: '#2563eb', labelTh: 'น้ำเงินโคบอลต์', labelEn: 'Cobalt Blue' },
];

export const SHIRT_STYLE_OPTIONS: Array<{
  id: CharacterShirtStyle;
  labelTh: string;
  labelEn: string;
}> = [
  { id: 'tech_vest', labelTh: 'เสื้อกั๊กช่างเครื่องเสียง', labelEn: 'Audio Crew Vest' },
  { id: 'hoodie', labelTh: 'เสื้อฮู้ดสตรีท', labelEn: 'Street Hoodie' },
  { id: 'polo', labelTh: 'เสื้อโปโลคอปก', labelEn: 'Classic Polo' },
  { id: 'crop_jacket', labelTh: 'แจ็กเก็ตแฟชั่น', labelEn: 'Cropped Jacket' },
];

export const SHIRT_COLOR_SWATCHES: Array<{ hex: string; labelTh: string; labelEn: string }> = [
  { hex: '#f59e0b', labelTh: 'ส้มทองเครื่องไฟ', labelEn: 'Stage Amber' },
  { hex: '#ef4444', labelTh: 'แดงเรซซิ่ง', labelEn: 'Racing Red' },
  { hex: '#38bdf8', labelTh: 'ฟ้าสกาย', labelEn: 'Sky Cyan' },
  { hex: '#10b981', labelTh: 'เขียวมรกต', labelEn: 'Neon Mint' },
  { hex: '#a855f7', labelTh: 'ม่วงนีออน', labelEn: 'Studio Violet' },
  { hex: '#ec4899', labelTh: 'ชมพูสดใส', labelEn: 'Rose Pink' },
  { hex: '#f8fafc', labelTh: 'ขาวคลีน', labelEn: 'Pure White' },
  { hex: '#1e293b', labelTh: 'ดำกราไฟต์', labelEn: 'Graphite Black' },
];

export const PANTS_STYLE_OPTIONS: Array<{
  id: CharacterPantsStyle;
  labelTh: string;
  labelEn: string;
}> = [
  { id: 'cargo', labelTh: 'กางเกงคาร์โก้ช่าง', labelEn: 'Cargo Trousers' },
  { id: 'jeans', labelTh: 'กางเกงยีนส์ทรงสวย', labelEn: 'Denim Jeans' },
  { id: 'shorts', labelTh: 'กางเกงขาสั้นสปอร์ต', labelEn: 'Sport Shorts' },
  { id: 'skirt_leggings', labelTh: 'กระโปรงจีบ + ถุงน่อง', labelEn: 'Pleated Skirt' },
];

export const PANTS_COLOR_SWATCHES: Array<{ hex: string; labelTh: string; labelEn: string }> = [
  { hex: '#1c212b', labelTh: 'ดำชาร์โคล', labelEn: 'Charcoal' },
  { hex: '#1d4ed8', labelTh: 'ยีนส์น้ำเงิน', labelEn: 'Denim Blue' },
  { hex: '#374151', labelTh: 'เทาควันบุหรี่', labelEn: 'Slate Gray' },
  { hex: '#785a3a', labelTh: 'น้ำตาลกากี', labelEn: 'Khaki Tan' },
  { hex: '#be185d', labelTh: 'ชมพูเบอร์รี่', labelEn: 'Berry Rose' },
  { hex: '#f1f5f9', labelTh: 'ขาวครีม', labelEn: 'Off White' },
];

export const SHOE_STYLE_OPTIONS: Array<{
  id: CharacterShoeStyle;
  labelTh: string;
  labelEn: string;
}> = [
  { id: 'sneakers', labelTh: 'ผ้าใบสปอร์ต', labelEn: 'Sport Sneakers' },
  { id: 'hightops', labelTh: 'หุ้มข้อสตรีท', labelEn: 'High-Tops' },
  { id: 'boots', labelTh: 'บูทลุยงาน', labelEn: 'Work Boots' },
];

export const SHOE_COLOR_SWATCHES: Array<{ hex: string; labelTh: string; labelEn: string }> = [
  { hex: '#f8fafc', labelTh: 'ขาวคลีน', labelEn: 'Clean White' },
  { hex: '#111827', labelTh: 'ดำล้วน', labelEn: 'Stealth Black' },
  { hex: '#f59e0b', labelTh: 'เหลืองส้ม', labelEn: 'Amber Gold' },
  { hex: '#dc2626', labelTh: 'แดงสตรีท', labelEn: 'Street Red' },
  { hex: '#ec4899', labelTh: 'ชมพูพาสเทล', labelEn: 'Pastel Pink' },
  { hex: '#0284c7', labelTh: 'ฟ้าน้ำทะเล', labelEn: 'Ocean Blue' },
];

export const DEFAULT_MALE_APPEARANCE: CharacterAppearance = {
  gender: 'male',
  skinTone: 'warm',
  eyeColor: 'amber',
  faceExpression: 'confident',
  hairStyle: 'undercut',
  hairColor: '#151820',
  shirtStyle: 'tech_vest',
  shirtColor: '#f59e0b',
  pantsStyle: 'cargo',
  pantsColor: '#1c212b',
  shoeStyle: 'sneakers',
  shoeColor: '#f8fafc',
};

export const DEFAULT_FEMALE_APPEARANCE: CharacterAppearance = {
  gender: 'female',
  skinTone: 'fair',
  eyeColor: 'amber',
  faceExpression: 'happy',
  hairStyle: 'ponytail',
  hairColor: '#4a2c18',
  shirtStyle: 'crop_jacket',
  shirtColor: '#ec4899',
  pantsStyle: 'skirt_leggings',
  pantsColor: '#1c212b',
  shoeStyle: 'hightops',
  shoeColor: '#f8fafc',
};

export const DEFAULT_CHARACTER_APPEARANCE: CharacterAppearance = { ...DEFAULT_MALE_APPEARANCE };

const VALID_GENDERS = new Set<CharacterGender>(['male', 'female']);
const VALID_SKINS = new Set<CharacterSkinTone>(['fair', 'warm', 'tan', 'deep']);
const VALID_EYES = new Set<CharacterEyeColor>(['amber', 'obsidian', 'sky', 'emerald', 'violet']);
const VALID_EXPRESSIONS = new Set<CharacterFaceExpression>(['confident', 'happy', 'cool']);
const VALID_HAIRS = new Set<CharacterHairStyle>(['undercut', 'spiky', 'long_flow', 'ponytail', 'bob']);
const VALID_SHIRTS = new Set<CharacterShirtStyle>(['tech_vest', 'hoodie', 'polo', 'crop_jacket']);
const VALID_PANTS = new Set<CharacterPantsStyle>(['cargo', 'jeans', 'shorts', 'skirt_leggings']);
const VALID_SHOES = new Set<CharacterShoeStyle>(['sneakers', 'hightops', 'boots']);

function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  return fallback;
}

export function sanitizeCharacterAppearance(raw: unknown): CharacterAppearance {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const gender: CharacterGender = VALID_GENDERS.has(src.gender as CharacterGender)
    ? (src.gender as CharacterGender)
    : DEFAULT_CHARACTER_APPEARANCE.gender;
  const base = gender === 'female' ? DEFAULT_FEMALE_APPEARANCE : DEFAULT_MALE_APPEARANCE;

  return {
    gender,
    skinTone: VALID_SKINS.has(src.skinTone as CharacterSkinTone)
      ? (src.skinTone as CharacterSkinTone)
      : base.skinTone,
    eyeColor: VALID_EYES.has(src.eyeColor as CharacterEyeColor)
      ? (src.eyeColor as CharacterEyeColor)
      : base.eyeColor,
    faceExpression: VALID_EXPRESSIONS.has(src.faceExpression as CharacterFaceExpression)
      ? (src.faceExpression as CharacterFaceExpression)
      : base.faceExpression,
    hairStyle: VALID_HAIRS.has(src.hairStyle as CharacterHairStyle)
      ? (src.hairStyle as CharacterHairStyle)
      : base.hairStyle,
    hairColor: sanitizeHexColor(src.hairColor, base.hairColor),
    shirtStyle: VALID_SHIRTS.has(src.shirtStyle as CharacterShirtStyle)
      ? (src.shirtStyle as CharacterShirtStyle)
      : base.shirtStyle,
    shirtColor: sanitizeHexColor(src.shirtColor, base.shirtColor),
    pantsStyle: VALID_PANTS.has(src.pantsStyle as CharacterPantsStyle)
      ? (src.pantsStyle as CharacterPantsStyle)
      : base.pantsStyle,
    pantsColor: sanitizeHexColor(src.pantsColor, base.pantsColor),
    shoeStyle: VALID_SHOES.has(src.shoeStyle as CharacterShoeStyle)
      ? (src.shoeStyle as CharacterShoeStyle)
      : base.shoeStyle,
    shoeColor: sanitizeHexColor(src.shoeColor, base.shoeColor),
  };
}

export function loadCharacterAppearance(): CharacterAppearance {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(CHARACTER_APPEARANCE_STORAGE_KEY);
      if (raw) {
        return sanitizeCharacterAppearance(JSON.parse(raw));
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return { ...DEFAULT_CHARACTER_APPEARANCE };
}

export function saveCharacterAppearance(appearance: CharacterAppearance): CharacterAppearance {
  const clean = sanitizeCharacterAppearance(appearance);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CHARACTER_APPEARANCE_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage write failure
  }
  return clean;
}

export function switchGenderPresetAppearance(
  current: CharacterAppearance,
  nextGender: CharacterGender,
): CharacterAppearance {
  if (current.gender === nextGender) return current;
  if (nextGender === 'female') {
    return sanitizeCharacterAppearance({
      ...current,
      gender: 'female',
      hairStyle: current.hairStyle === 'undercut' || current.hairStyle === 'spiky' ? 'ponytail' : current.hairStyle,
      shirtStyle: current.shirtStyle === 'tech_vest' ? 'crop_jacket' : current.shirtStyle,
      pantsStyle: current.pantsStyle === 'cargo' ? 'skirt_leggings' : current.pantsStyle,
    });
  }
  return sanitizeCharacterAppearance({
    ...current,
    gender: 'male',
    hairStyle: current.hairStyle === 'ponytail' || current.hairStyle === 'long_flow' ? 'undercut' : current.hairStyle,
    shirtStyle: current.shirtStyle === 'crop_jacket' ? 'tech_vest' : current.shirtStyle,
    pantsStyle: current.pantsStyle === 'skirt_leggings' ? 'cargo' : current.pantsStyle,
  });
}

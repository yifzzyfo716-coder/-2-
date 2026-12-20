/**
 * Thai & English profanity filter.
 * Masks matched profane words using "#" characters (same length as matched token)
 * so chat stays clean without breaking non-profane words (e.g. "class", "asset").
 */

const THAI_PROFANITY_TERMS: readonly string[] = [
  'ไอ้เหี้ย',
  'อีเหี้ย',
  'ไอ้สัตว์',
  'อีสัตว์',
  'ไอ้สัส',
  'อีสัส',
  'ไอ้ควาย',
  'อีควาย',
  'ไอ้ห่า',
  'อีดอก',
  'ดอกทอง',
  'สันดาน',
  'ชาติชั่ว',
  'ระยำ',
  'จัญไร',
  'หน้าหี',
  'หีแตก',
  'เย็ดแม่',
  'เย็ดกัน',
  'ชักว่าว',
  'กะหรี่',
  'กระหรี่',
  'อีตัว',
  'ตอแหล',
  'ควย',
  'เหี้ย',
  'เชี่ย',
  'เxี้ย',
  'สัส',
  'สัด',
  'เย็ด',
  'แตด',
  'หำ',
  'แม่ง',
  'พ่อง',
  'มึง',
  'กู',
  'หี',
];

const ENGLISH_PROFANITY_TERMS: readonly string[] = [
  'motherfucker',
  'motherfucking',
  'fucker',
  'fucking',
  'fucked',
  'fuck',
  'bullshit',
  'shitty',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'dickhead',
  'dick',
  'pussy',
  'cock',
  'cunt',
  'whore',
  'slut',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'wtf',
  'stfu',
  'kuy',
  'hee',
  'yed',
  'sus',
];

const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF]/g;

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Sort longest first so multi-word phrases mask completely before substrings
const SORTED_THAI_TERMS = [...THAI_PROFANITY_TERMS].sort((a, b) => b.length - a.length);
const THAI_PROFANITY_RE = new RegExp(SORTED_THAI_TERMS.map(escapeRegExp).join('|'), 'gi');

const SORTED_ENGLISH_TERMS = [...ENGLISH_PROFANITY_TERMS].sort((a, b) => b.length - a.length);
const ENGLISH_PROFANITY_RE = new RegExp(
  `\\b(${SORTED_ENGLISH_TERMS.map(escapeRegExp).join('|')})\\b`,
  'gi',
);

export interface ProfanityFilterResult {
  text: string;
  censored: boolean;
  matchCount: number;
}

export function censorProfanity(rawInput: string): ProfanityFilterResult {
  if (typeof rawInput !== 'string' || rawInput.length === 0) {
    return { text: '', censored: false, matchCount: 0 };
  }

  let matchCount = 0;
  let working = rawInput.replace(ZERO_WIDTH_RE, '');

  working = working.replace(THAI_PROFANITY_RE, (match) => {
    matchCount += 1;
    return '#'.repeat(Math.max(1, [...match].length));
  });

  working = working.replace(ENGLISH_PROFANITY_RE, (match) => {
    matchCount += 1;
    return '#'.repeat(Math.max(1, match.length));
  });

  return {
    text: working,
    censored: matchCount > 0,
    matchCount,
  };
}

export function maskProfanityText(rawInput: string): string {
  return censorProfanity(rawInput).text;
}

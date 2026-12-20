import type {
  PlayerStoreEntitlements,
  ShopItemId,
  ShopPurchaseReceipt,
} from './types.ts';

export interface ShopCatalogItem {
  id: ShopItemId;
  name: string;
  englishName: string;
  priceBaht: number;
  category: 'cosmetic' | 'audio' | 'vehicle' | 'currency' | 'bundle';
  badge?: string;
  description: string;
  perks: string[];
  accentHex: string;
  grantMoney?: number;
  consumable?: boolean;
}

export const SHOP_ITEMS: readonly ShopCatalogItem[] = [
  {
    id: 'rainbow_nameplate',
    name: 'ป้ายชื่อสีรุ้ง',
    englishName: 'Rainbow Nameplate',
    priceBaht: 200,
    category: 'cosmetic',
    badge: 'ยอดนิยม',
    description: 'เปลี่ยนชื่อบนหัวตัวละคร 3D และในรายชื่อผู้เล่นออนไลน์ให้เป็นสีรุ้งไล่เฉดเรืองแสงโดดเด่นกว่าใคร',
    perks: [
      'ชื่อบนหัวตัวละคร 3D ไล่สีรุ้งอัตโนมัติตลอดเวลา',
      'แสดงชื่อสีรุ้งให้ผู้เล่นทุกคนในห้องออนไลน์เห็น',
      'ปลดล็อกใช้งานถาวรบนโปรไฟล์และเซฟเกม',
    ],
    accentHex: '#f472b6',
  },
  {
    id: 'bass_boost',
    name: 'บูทเบส',
    englishName: 'Bass Boost Pro',
    priceBaht: 110,
    category: 'audio',
    badge: 'สายเบส',
    description: 'ปลดล็อกระบบบูทเบส Custom Bass Boost ระดับ 0–10 ในมิกเซอร์ EQ เพิ่มแรงปะทะซับเบสเต็มพิกัด',
    perks: [
      'ปรับระดับบูทเบส 0/10 ถึง 10/10 ได้อย่างอิสระ',
      'เพิ่มแรงกระแทกซับเบส กล้องสั่นตามจังหวะ และควันท่อเครื่องปั่นไฟ',
      'ใช้ได้กับทุกเพลงและทุกชุดลำโพงที่วางในสนาม',
    ],
    accentHex: '#f59e0b',
  },
  {
    id: 'vip_golden_aura',
    name: 'มงกุฎทอง & ออร่า VIP',
    englishName: 'VIP Golden Crown & Aura',
    priceBaht: 450,
    category: 'cosmetic',
    badge: 'VIP',
    description: 'ประดับมงกุฎทองบนป้ายชื่อตัวละครพร้อมวงแหวนออร่าสีทองสุดหรูและยศ VIP ในเซิร์ฟเวอร์',
    perks: [
      'แสดงไอคอนมงกุฎทองบนหัวตัวละคร 3D และรายชื่อผู้เล่น',
      'เอฟเฟกต์ออร่าประกายทองรอบฐานตัวละคร',
      'ซิงค์สถานะ VIP กับเพื่อนในห้องออนไลน์',
    ],
    accentHex: '#eab308',
  },
  {
    id: 'vip_vehicle_pack',
    name: 'บัตรอู่รถซิ่ง VIP',
    englishName: 'VIP Vehicle Fleet Pass',
    priceBaht: 790,
    category: 'vehicle',
    badge: 'ลด 35%',
    description: 'รับส่วนลด 35% สำหรับประกอบรถเครื่องเสียงในอู่สร้างรถยนต์ พร้อมอัปเกรดเทอร์โบและความเร็ว +15%',
    perks: [
      'ลดราคาประกอบรถ Isuzu D-Max ทุกรุ่นในอู่ 35%',
      'เพิ่มกำลังเครื่องยนต์และความเร็วปลาย +15% ขณะขับขี่',
      'ปลดล็อกใช้งานถาวรทุกห้อง',
    ],
    accentHex: '#38bdf8',
  },
  {
    id: 'tycoon_cash_pack',
    name: 'ทุนตั้งวงเครื่องเสียง +$250,000',
    englishName: 'Sound Crew Fund +$250,000',
    priceBaht: 1200,
    category: 'currency',
    badge: 'ทุนใหญ่',
    description: 'รับเงินทุนในเกม +$250,000 ทันทีหลังตรวจสอบยอดสำเร็จ สำหรับจัดตู้ซับและเพาเวอร์แอมป์ชุดใหญ่',
    perks: [
      'เพิ่มเงินทุนในเกม +$250,000 ทันที',
      'สามารถซื้อซ้ำได้ทุกครั้งที่ต้องการขยายชุดเครื่องเสียง',
    ],
    accentHex: '#22c55e',
    grantMoney: 250_000,
    consumable: true,
  },
  {
    id: 'legend_bundle',
    name: 'บันเดิลตำนานเครื่องไฟครบเซ็ต',
    englishName: 'Legend All-Access Bundle',
    priceBaht: 2500,
    category: 'bundle',
    badge: 'ครบเซ็ต',
    description: 'รวมไอเทมระดับท็อปทุกอย่างไว้ในแพ็กเดียว ทั้งป้ายชื่อสีรุ้ง บูทเบส มงกุฎ VIP สิทธิ์อู่รถ และทุน $500,000',
    perks: [
      'ปลดล็อก ป้ายชื่อสีรุ้ง + บูทเบส + มงกุฎ VIP + สิทธิ์อู่รถ VIP',
      'แถมเงินทุนในเกมทันที +$500,000',
      'คุ้มค่าที่สุดสำหรับสายเครื่องเสียงตัวจริง',
    ],
    accentHex: '#a855f7',
    grantMoney: 500_000,
  },
];

export const DEFAULT_STORE_ENTITLEMENTS: PlayerStoreEntitlements = {
  rainbowNameplateUnlocked: false,
  bassBoostUnlocked: false,
  vipGoldenAuraUnlocked: false,
  vipVehiclePackUnlocked: false,
  purchasedItemIds: [],
  purchaseHistory: [],
};

export function createDefaultStoreEntitlements(): PlayerStoreEntitlements {
  return {
    rainbowNameplateUnlocked: false,
    bassBoostUnlocked: false,
    vipGoldenAuraUnlocked: false,
    vipVehiclePackUnlocked: false,
    purchasedItemIds: [],
    purchaseHistory: [],
  };
}

export function getShopItemById(id: string | undefined | null): ShopCatalogItem | undefined {
  if (!id) return undefined;
  return SHOP_ITEMS.find((item) => item.id === id);
}

export function isShopItemOwned(entitlements: PlayerStoreEntitlements, itemId: ShopItemId): boolean {
  if (itemId === 'rainbow_nameplate') return entitlements.rainbowNameplateUnlocked;
  if (itemId === 'bass_boost') return entitlements.bassBoostUnlocked;
  if (itemId === 'vip_golden_aura') return entitlements.vipGoldenAuraUnlocked;
  if (itemId === 'vip_vehicle_pack') return entitlements.vipVehiclePackUnlocked;
  if (itemId === 'legend_bundle') {
    return (
      entitlements.rainbowNameplateUnlocked &&
      entitlements.bassBoostUnlocked &&
      entitlements.vipGoldenAuraUnlocked &&
      entitlements.vipVehiclePackUnlocked &&
      entitlements.purchasedItemIds.includes('legend_bundle')
    );
  }
  return false;
}

/**
 * Extracts and validates a TrueMoney Gift Envelope URL or voucher code.
 * Rejects non-TrueMoney domains to ensure strict origin safety.
 */
export function parseTrueMoneyGiftInput(
  rawInput: unknown,
): { ok: true; voucherId: string; canonicalUrl: string } | { ok: false; reason: string } {
  if (typeof rawInput !== 'string') {
    return { ok: false, reason: 'กรุณากรอกลิงก์ซองของขวัญ TrueMoney' };
  }
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, reason: 'กรุณากรอกลิงก์ซองของขวัญ TrueMoney' };
  }

  let voucherId = '';
  if (/^[A-Za-z0-9]{12,64}$/.test(trimmed)) {
    voucherId = trimmed;
  } else {
    let normalizedUrl = trimmed;
    if (/^gift\.truemoney\.com\//i.test(normalizedUrl)) {
      normalizedUrl = `https://${normalizedUrl}`;
    }
    let parsed: URL;
    try {
      parsed = new URL(normalizedUrl);
    } catch {
      return {
        ok: false,
        reason: 'รูปแบบลิงก์ซอง TrueMoney ไม่ถูกต้อง (ตัวอย่าง: https://gift.truemoney.com/campaign/?v=...)',
      };
    }
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== 'https:' || (host !== 'gift.truemoney.com' && host !== 'www.gift.truemoney.com')) {
      return {
        ok: false,
        reason: 'ลิงก์ต้องมาจาก gift.truemoney.com เท่านั้น',
      };
    }
    const vParam = parsed.searchParams.get('v')?.trim() ?? '';
    if (!/^[A-Za-z0-9]{12,64}$/.test(vParam)) {
      return {
        ok: false,
        reason: 'ไม่พบรหัสซอง (v=) ที่ถูกต้องในลิงก์ TrueMoney',
      };
    }
    voucherId = vParam;
  }

  return {
    ok: true,
    voucherId,
    canonicalUrl: `https://gift.truemoney.com/campaign/?v=${voucherId}`,
  };
}

export function validateShopAmountInput(
  rawAmount: unknown,
  requiredPriceBaht: number,
): { ok: true; amountBaht: number } | { ok: false; reason: string } {
  const num = typeof rawAmount === 'number' ? rawAmount : Number(String(rawAmount ?? '').trim());
  if (!Number.isFinite(num) || num <= 0) {
    return { ok: false, reason: 'กรุณาระบุจำนวนเงินบาท (฿) ให้ถูกต้อง' };
  }
  const rounded = Math.round(num * 100) / 100;
  if (rounded < requiredPriceBaht) {
    return {
      ok: false,
      reason: `ยอดเงินที่ระบุ (฿${rounded.toLocaleString()}) น้อยกว่าราคาสินค้า (฿${requiredPriceBaht.toLocaleString()})`,
    };
  }
  return { ok: true, amountBaht: rounded };
}

export const MAX_SLIP_IMAGE_BYTES = 5 * 1024 * 1024;
export const MIN_SLIP_IMAGE_BYTES = 2048;

export function validateSlipImageDataUrl(
  rawDataUrl: unknown,
):
  | { ok: true; mimeType: 'image/png' | 'image/jpeg' | 'image/webp'; base64Data: string; byteLength: number }
  | { ok: false; reason: string } {
  if (typeof rawDataUrl !== 'string' || !rawDataUrl.trim()) {
    return { ok: false, reason: 'กรุณาแนบรูปภาพสลิป TrueMoney ก่อนกดชำระเงิน' };
  }
  const match = rawDataUrl
    .trim()
    .match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    return { ok: false, reason: 'รองรับเฉพาะไฟล์รูปภาพสลิป PNG, JPG หรือ WebP เท่านั้น' };
  }
  const rawMime = match[1].toLowerCase();
  const mimeType: 'image/png' | 'image/jpeg' | 'image/webp' =
    rawMime === 'image/jpg' ? 'image/jpeg' : (rawMime as 'image/png' | 'image/jpeg' | 'image/webp');
  const base64Data = match[2];
  const padding = base64Data.endsWith('==') ? 2 : base64Data.endsWith('=') ? 1 : 0;
  const approxBytes = Math.floor((base64Data.length * 3) / 4) - padding;
  if (approxBytes < MIN_SLIP_IMAGE_BYTES) {
    return { ok: false, reason: 'ไฟล์สลิปมีขนาดเล็กเกินไป กรุณาแนบสลิป TrueMoney ฉบับเต็ม' };
  }
  if (approxBytes > MAX_SLIP_IMAGE_BYTES) {
    return { ok: false, reason: 'ไฟล์สลิปมีขนาดใหญ่เกิน 5 MB กรุณาย่อขนาดภาพก่อนแนบ' };
  }

  return {
    ok: true,
    mimeType,
    base64Data,
    byteLength: approxBytes,
  };
}

/**
 * Inspects decoded binary header magic bytes so non-image payloads disguised as image data URLs are rejected.
 */
export function hasValidImageMagicBytes(
  bytes: Uint8Array,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp',
): boolean {
  if (bytes.length < 16) return false;
  if (mimeType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      bytes[0] === 0x52 && // R
      bytes[1] === 0x49 && // I
      bytes[2] === 0x46 && // F
      bytes[3] === 0x46 && // F
      bytes[8] === 0x57 && // W
      bytes[9] === 0x45 && // E
      bytes[10] === 0x42 && // B
      bytes[11] === 0x50 // P
    );
  }
  return false;
}

export function maskThaiPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D+/g, '');
  if (!/^0[689]\d{8}$/.test(digits)) return '';
  return `${digits.slice(0, 3)}-xxx-${digits.slice(6)}`;
}

export function sanitizeStoreEntitlements(raw: unknown): PlayerStoreEntitlements {
  const base = createDefaultStoreEntitlements();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<PlayerStoreEntitlements>;
  const validItemIds = new Set<ShopItemId>(SHOP_ITEMS.map((i) => i.id));
  const purchasedItemIds: ShopItemId[] = Array.isArray(obj.purchasedItemIds)
    ? Array.from(new Set(obj.purchasedItemIds.filter((id): id is ShopItemId => validItemIds.has(id as ShopItemId))))
    : [];
  const purchaseHistory: ShopPurchaseReceipt[] = Array.isArray(obj.purchaseHistory)
    ? obj.purchaseHistory
        .filter((r): r is ShopPurchaseReceipt => {
          if (!r || typeof r !== 'object') return false;
          return (
            typeof r.orderId === 'string' &&
            validItemIds.has(r.itemId as ShopItemId) &&
            typeof r.amountBaht === 'number' &&
            Number.isFinite(r.amountBaht) &&
            typeof r.voucherId === 'string' &&
            typeof r.verifiedAt === 'number'
          );
        })
        .map((r) => ({
          orderId: r.orderId,
          itemId: r.itemId,
          ...(typeof r.itemName === 'string' && r.itemName.trim() ? { itemName: r.itemName.trim() } : {}),
          amountBaht: r.amountBaht,
          voucherId: r.voucherId,
          ...(typeof r.txRef === 'string' && r.txRef.trim() ? { txRef: r.txRef.trim() } : {}),
          verifiedAt: r.verifiedAt,
        }))
        .slice(-30)
    : [];
  return {
    rainbowNameplateUnlocked: Boolean(obj.rainbowNameplateUnlocked),
    bassBoostUnlocked: Boolean(obj.bassBoostUnlocked),
    vipGoldenAuraUnlocked: Boolean(obj.vipGoldenAuraUnlocked),
    vipVehiclePackUnlocked: Boolean(obj.vipVehiclePackUnlocked),
    purchasedItemIds,
    purchaseHistory,
  };
}

export function applyShopEntitlementUnlock(
  current: PlayerStoreEntitlements,
  currentMoney: number,
  item: ShopCatalogItem,
  receipt: ShopPurchaseReceipt,
): { entitlements: PlayerStoreEntitlements; money: number } {
  const next: PlayerStoreEntitlements = {
    rainbowNameplateUnlocked:
      current.rainbowNameplateUnlocked || item.id === 'rainbow_nameplate' || item.id === 'legend_bundle',
    bassBoostUnlocked: current.bassBoostUnlocked || item.id === 'bass_boost' || item.id === 'legend_bundle',
    vipGoldenAuraUnlocked:
      current.vipGoldenAuraUnlocked || item.id === 'vip_golden_aura' || item.id === 'legend_bundle',
    vipVehiclePackUnlocked:
      current.vipVehiclePackUnlocked || item.id === 'vip_vehicle_pack' || item.id === 'legend_bundle',
    purchasedItemIds: current.purchasedItemIds.includes(item.id)
      ? [...current.purchasedItemIds]
      : [...current.purchasedItemIds, item.id],
    purchaseHistory: [...current.purchaseHistory.slice(-29), receipt],
  };
  const addedMoney = typeof item.grantMoney === 'number' && item.grantMoney > 0 ? item.grantMoney : 0;
  return {
    entitlements: next,
    money: currentMoney + addedMoney,
  };
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Copy,
  Crown,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Upload,
  Volume2,
  X,
  Zap,
} from './Icons';
import { pickLangText, t } from '../game/i18n';
import {
  SHOP_ITEMS,
  isShopItemOwned,
  parseTrueMoneyGiftInput,
  validateShopAmountInput,
  type ShopCatalogItem,
} from '../game/shopRules';
import type {
  LanguageCode,
  PlayerStoreEntitlements,
  ShopItemId,
  ShopPurchaseReceipt,
} from '../game/types';

interface ShopServerConfig {
  receiverConfigured: boolean;
  receiverMasked: string;
  slipAnalyzerReady: boolean;
}

interface StoreShopModalProps {
  lang?: LanguageCode;
  open: boolean;
  compactMobile?: boolean;
  money: number;
  entitlements: PlayerStoreEntitlements;
  onPurchaseVerified: (item: ShopCatalogItem, receipt: ShopPurchaseReceipt) => void;
  onClose: () => void;
}

interface LocalizedShopCopy {
  name: string;
  badge: string;
  description: string;
  perks: string[];
}

const SHOP_ITEM_TRANSLATIONS: Record<ShopItemId, Record<Exclude<LanguageCode, 'th'>, LocalizedShopCopy>> = {
  rainbow_nameplate: {
    en: {
      name: 'Rainbow Nameplate',
      badge: 'Popular',
      description: 'Turns your 3D character overhead name and online player list entry into a glowing rainbow gradient.',
      perks: [
        'Animated rainbow gradient overhead name in 3D world',
        'Visible in rainbow colors to all online players in room',
        'Permanently unlocked on profile and save files',
      ],
    },
    my: {
      name: 'သက်တံရောင် အမည်ပြား',
      badge: 'လူကြိုက်များ',
      description: '3D ဇာတ်ကောင်ခေါင်းပေါ်ရှိ အမည်နှင့် အွန်လိုင်းစာရင်းကို သက်တံရောင်တောက်ပစေသည်',
      perks: [
        '3D ဇာတ်ကောင်ခေါင်းပေါ်တွင် သက်တံရောင်ပြောင်းနေမည်',
        'အွန်လိုင်းအခန်းရှိ ကစားသမားအားလုံးမြင်ရမည်',
        'ပရိုဖိုင်နှင့် သိမ်းဆည်းမှုတွင် အမြဲတမ်းဖွင့်ထားမည်',
      ],
    },
    id: {
      name: 'Papan Nama Pelangi',
      badge: 'Populer',
      description: 'Mengubah nama di atas kepala karakter 3D dan daftar pemain online menjadi gradien pelangi menyala.',
      perks: [
        'Nama karakter 3D gradasi pelangi otomatis',
        'Terlihat berwarna pelangi oleh semua pemain online',
        'Terbuka permanen di profil dan file simpanan',
      ],
    },
    km: {
      name: 'ស្លាកឈ្មោះពណ៌ឥន្ទធនូ',
      badge: 'ពេញនិយម',
      description: 'ប្តូរឈ្មោះលើក្បាលតួអង្គ 3D និងក្នុងបញ្ជីអ្នកលេងអនឡាញទៅជាពណ៌ឥន្ទធនូភ្លឺចែងចាំង។',
      perks: [
        'ឈ្មោះលើក្បាលតួអង្គ 3D ប្តូរពណ៌ឥន្ទធនូស្វ័យប្រវត្តិ',
        'បង្ហាញពណ៌ឥន្ទធនូឱ្យអ្នកលេងទាំងអស់ឃើញក្នុងបន្ទប់អនឡាញ',
        'ដោះសោជាអចិន្ត្រៃយ៍លើប្រវត្តិរូប និងឯកសាររក្សាទុក',
      ],
    },
  },
  bass_boost: {
    en: {
      name: 'Bass Boost Pro',
      badge: 'Bass Head',
      description: 'Unlocks Custom Bass Boost Lv.0–10 in the EQ Mixer for massive sub-bass punch and vibration.',
      perks: [
        'Adjust Custom Bass Boost freely from 0/10 to 10/10',
        'Boosts sub impact, beat camera shake & generator smoke',
        'Works with all tracks and all speaker setups',
      ],
    },
    my: {
      name: 'ဘေ့စ်မြှင့်စနစ် Pro',
      badge: 'Bass Pro',
      description: 'EQ Mixer တွင် Custom Bass Boost အဆင့် 0–10 ကို ဖွင့်ပေးပြီး ဘေ့စ်အားကောင်းစေသည်',
      perks: [
        'Custom Bass Boost 0/10 မှ 10/10 အထိ စိတ်ကြိုက်ချိန်နိုင်',
        'ဘေ့စ်တုန်ခါမှု၊ ကင်မရာတုန်ခါမှုနှင့် မီးစက်မီးခိုးများ တိုးစေသည်',
        'သီချင်းအားလုံးနှင့် စပီကာအားလုံးတွင် သုံးနိုင်သည်',
      ],
    },
    id: {
      name: 'Bass Boost Pro',
      badge: 'Pecinta Bass',
      description: 'Membuka Custom Bass Boost Level 0–10 di Mixer EQ untuk hentakan sub-bass maksimal.',
      perks: [
        'Atur Custom Bass Boost bebas dari 0/10 hingga 10/10',
        'Meningkatkan dentuman sub, getar kamera & asap genset',
        'Berlaku untuk semua lagu dan semua set speaker',
      ],
    },
    km: {
      name: 'Bass Boost Pro',
      badge: 'ខ្សែបាសធ្ងន់',
      description: 'ដោះសោប្រព័ន្ធ Custom Bass Boost កម្រិត 0–10 នៅក្នុង Mixer EQ សម្រាប់បាសធ្ងន់ពេញទំហឹង។',
      perks: [
        'អាចកែសម្រួល Bass Boost ពី 0/10 ដល់ 10/10 ដោយសេរី',
        'បង្កើនកម្លាំងបាស ញ័រកាមេរ៉ាតាមចង្វាក់ និងផ្សែងម៉ាស៊ីនភ្លើង',
        'ប្រើបានជាមួយបទចម្រៀង និងឈុតឧបករណ៍បំពងសំឡេងទាំងអស់',
      ],
    },
  },
  vip_golden_aura: {
    en: {
      name: 'VIP Golden Crown & Aura',
      badge: 'VIP',
      description: 'Equips a Golden Crown above your 3D nameplate, luxury gold floor aura ring, and VIP rank.',
      perks: [
        'Displays Golden Crown badge above character & player list',
        'Luxury golden sparkle aura ring around your feet',
        'Syncs VIP status with all friends in online rooms',
      ],
    },
    my: {
      name: 'VIP ရွှေသရဖူ နှင့် ရွှေရောင်အလင်း',
      badge: 'VIP',
      description: 'ဇာတ်ကောင်ခေါင်းပေါ်တွင် ရွှေသရဖူနှင့် ခြေရင်းတွင် ရွှေရောင်အလင်းကွင်း VIP ဂုဏ်ပုဒ်ရရှိမည်',
      perks: [
        '3D ဇာတ်ကောင်နှင့် စာရင်းတွင် ရွှေသရဖူပြသမည်',
        'ဇာတ်ကောင်အောက်ခြေတွင် ရွှေရောင်အလင်းကွင်းတောက်ပမည်',
        'အွန်လိုင်းသူငယ်ချင်းများနှင့် VIP အဆင့်အတန်း စင့်ခ်လုပ်မည်',
      ],
    },
    id: {
      name: 'Mahkota Emas & Aura VIP',
      badge: 'VIP',
      description: 'Pasang Mahkota Emas di papan nama 3D dengan cincin aura emas mewah dan pangkat VIP di server.',
      perks: [
        'Ikon Mahkota Emas di karakter 3D & daftar pemain',
        'Efek cincin aura kilau emas di sekitar karakter',
        'Sinkronisasi status VIP dengan teman di ruang online',
      ],
    },
    km: {
      name: 'មកុដមាស & អូរ៉ា VIP',
      badge: 'VIP',
      description: 'បំពាក់មកុដមាសលើស្លាកឈ្មោះតួអង្គ 3D ជាមួយរង្វង់អូរ៉ាពណ៌មាស និងឋានៈ VIP ក្នុងម៉ាស៊ីនមេ។',
      perks: [
        'បង្ហាញរូបមកុដមាសលើក្បាលតួអង្គ 3D និងបញ្ជីអ្នកលេង',
        'មានពន្លឺអូរ៉ាពណ៌មាសជុំវិញតួអង្គ',
        'ធ្វើសមកាលកម្មស្ថានភាព VIP ជាមួយមិត្តភក្តិក្នុងបន្ទប់អនឡាញ',
      ],
    },
  },
  vip_vehicle_pack: {
    en: {
      name: 'VIP Vehicle Fleet Pass',
      badge: '35% OFF',
      description: 'Get 35% off all vehicle builds at the Car Workshop plus +15% turbo top speed & power upgrade.',
      perks: [
        '35% discount on every Isuzu D-Max build in Workshop',
        '+15% engine torque & top speed boost while driving',
        'Permanently unlocked across all rooms',
      ],
    },
    my: {
      name: 'VIP ကားဂိုဒေါင်လက်မှတ်',
      badge: '35% လျှော့',
      description: 'ကားတည်ဆောက်ခ ၃၅% လျှော့စျေးနှင့် တာဘိုအမြန်နှုန်း +၁၅% တိုးမြှင့်ခွင့်ရမည်',
      perks: [
        'ကားဂိုဒေါင်ရှိ Isuzu D-Max အားလုံး 35% လျှော့စျေး',
        'မောင်းနှင်စဉ် အင်ဂျင်အားနှင့် အမြန်နှုန်း +15% တိုးမည်',
        'အခန်းအားလုံးတွင် အမြဲတမ်းသုံးနိုင်သည်',
      ],
    },
    id: {
      name: 'Kartu Bengkel Mobil VIP',
      badge: 'Diskon 35%',
      description: 'Diskon 35% merakit truk audio di Bengkel Mobil plus upgrade turbo & kecepatan +15%.',
      perks: [
        'Diskon 35% untuk semua varian Isuzu D-Max di bengkel',
        'Tenaga mesin & kecepatan puncak +15% saat berkendara',
        'Terbuka permanen di semua ruang',
      ],
    },
    km: {
      name: 'ប័ណ្ណយានដ្ឋានរថយន្ត VIP',
      badge: 'បញ្ចុះ 35%',
      description: 'ទទួលបានការបញ្ចុះតម្លៃ 35% ក្នុងការដំឡើងរថយន្តបំពាក់សំឡេង ព្រមទាំងបង្កើនល្បឿន +15%។',
      perks: [
        'បញ្ចុះតម្លៃ 35% លើរថយន្ត Isuzu D-Max គ្រប់ម៉ូដែល',
        'បង្កើនកម្លាំងម៉ាស៊ីន និងល្បឿនអតិបរមា +15% ពេលបើកបរ',
        'ដោះសោជាអចិន្ត្រៃយ៍គ្រប់បន្ទប់',
      ],
    },
  },
  tycoon_cash_pack: {
    en: {
      name: 'Sound Crew Fund +$250,000',
      badge: 'Big Fund',
      description: 'Instantly receive +$250,000 in-game budget upon verification for massive subwoofer & amp rigs.',
      perks: [
        'Instant +$250,000 added to your in-game budget',
        'Repeatable purchase whenever you want to expand your rig',
      ],
    },
    my: {
      name: 'စပီကာအဖွဲ့ ရန်ပုံငွေ +$250,000',
      badge: 'ရန်ပုံငွေကြီး',
      description: 'စစ်ဆေးပြီးသည်နှင့် ဂိမ်းအတွင်း ငွေ +$250,000 ချက်ချင်းရရှိမည်',
      perks: [
        'ဂိမ်းအတွင်း ရန်ပုံငွေ +$250,000 ချက်ချင်းတိုးမည်',
        'စပီကာစနစ်တိုးချဲ့လိုတိုင်း ထပ်မံဝယ်ယူနိုင်သည်',
      ],
    },
    id: {
      name: 'Dana Kru Audio +$250.000',
      badge: 'Dana Besar',
      description: 'Langsung terima anggaran game +$250,000 setelah verifikasi untuk merakit rig sub & amp besar.',
      perks: [
        'Tambah dana dalam game +$250,000 secara instan',
        'Bisa dibeli berulang kali kapan saja',
      ],
    },
    km: {
      name: 'មូលនិធិក្រុមសំឡេង +$250,000',
      badge: 'ទុនធំ',
      description: 'ទទួលបានប្រាក់ក្នុងហ្គេម +$250,000 ភ្លាមៗបន្ទាប់ពីផ្ទៀងផ្ទាត់ជោគជ័យ សម្រាប់ទិញឈុតធុងសាប់ធំៗ។',
      perks: [
        'បន្ថែមប្រាក់ក្នុងហ្គេម +$250,000 ភ្លាមៗ',
        'អាចទិញម្តងទៀតបានគ្រប់ពេលដែលត្រូវការពង្រីកឈុត',
      ],
    },
  },
  legend_bundle: {
    en: {
      name: 'Legend All-Access Bundle',
      badge: 'All-In-One',
      description: 'Includes Rainbow Nameplate, Bass Boost Pro, VIP Crown & Aura, Vehicle Pass, plus +$500,000 cash.',
      perks: [
        'Unlocks Rainbow Nameplate + Bass Boost + VIP Crown + Vehicle Pass',
        'Bonus +$500,000 in-game budget immediately',
        'Best overall value for true sound system builders',
      ],
    },
    my: {
      name: 'Legend အပြည့်အစုံ ပက်ကေ့ချ်',
      badge: 'အပြည့်အစုံ',
      description: 'သက်တံရောင်အမည် + Bass Boost + VIP သရဖူ + ကားလျှော့စျေးနှင့် ငွေ +$500,000 အပြည့်ပါဝင်သည်',
      perks: [
        'သက်တံရောင်အမည် + Bass Boost + VIP သရဖူ + ကားVIP အားလုံးဖွင့်ပေးသည်',
        'ဂိမ်းငွေ +$500,000 ချက်ချင်းထည့်ပေးမည်',
        'အသံစနစ်ချစ်သူများအတွက် အတန်ဆုံးပက်ကေ့ချ်',
      ],
    },
    id: {
      name: 'Bundel Legenda Lengkap',
      badge: 'Paket Lengkap',
      description: 'Semua item premium: Papan Nama Pelangi, Bass Boost, Mahkota VIP, Kartu Bengkel & +$500.000.',
      perks: [
        'Buka Papan Nama Pelangi + Bass Boost + Mahkota VIP + Bengkel VIP',
        'Bonus dana game instan +$500,000',
        'Nilai terbaik untuk builder audio sejati',
      ],
    },
    km: {
      name: 'កញ្ចប់ជើងឯកប្រព័ន្ធសំឡេងពេញលេញ',
      badge: 'ពេញឈុត',
      description: 'រួមបញ្ចូលស្លាកឈ្មោះឥន្ទធនូ, Bass Boost, មកុដ VIP, ប័ណ្ណរថយន្ត VIP និងប្រាក់ +$500,000។',
      perks: [
        'ដោះសោ ស្លាកឥន្ទធនូ + Bass Boost + មកុដ VIP + ប័ណ្ណរថយន្ត VIP',
        'បន្ថែមប្រាក់ក្នុងហ្គេមភ្លាមៗ +$500,000',
        'តម្លៃសមរម្យបំផុតសម្រាប់អ្នកលេងប្រព័ន្ធសំឡេងពិតប្រាកដ',
      ],
    },
  },
};

function getLocalizedItem(item: ShopCatalogItem, lang: LanguageCode): LocalizedShopCopy {
  if (lang === 'th') {
    return {
      name: item.name,
      badge: item.badge || 'สินค้า',
      description: item.description,
      perks: item.perks,
    };
  }
  return SHOP_ITEM_TRANSLATIONS[item.id][lang];
}

function readFileAsDataUrl(file: File, errMsg: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error(errMsg));
      }
    };
    reader.onerror = () => reject(new Error(errMsg));
    reader.readAsDataURL(file);
  });
}

export const StoreShopModal: React.FC<StoreShopModalProps> = ({
  lang = 'th',
  open,
  compactMobile = false,
  money,
  entitlements,
  onPurchaseVerified,
  onClose,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<ShopItemId>('rainbow_nameplate');
  const [serverConfig, setServerConfig] = useState<ShopServerConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(false);

  const [declaredAmount, setDeclaredAmount] = useState<string>('200');
  const [giftLinkOrCode, setGiftLinkOrCode] = useState<string>('');
  const [envelopeConfirmed, setEnvelopeConfirmed] = useState<boolean>(false);
  const [slipImageDataUrl, setSlipImageDataUrl] = useState<string>('');
  const [slipFileName, setSlipFileName] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successReceipt, setSuccessReceipt] = useState<ShopPurchaseReceipt | null>(null);
  const [copiedLinkHint, setCopiedLinkHint] = useState<boolean>(false);

  const slipInputRef = useRef<HTMLInputElement | null>(null);

  const selectedItem = useMemo(
    () => SHOP_ITEMS.find((i) => i.id === selectedItemId) ?? SHOP_ITEMS[0],
    [selectedItemId],
  );
  const selectedItemLoc = useMemo(() => getLocalizedItem(selectedItem, lang), [selectedItem, lang]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setConfigLoading(true);
    fetch('/api/shop/config')
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setServerConfig({
          receiverConfigured: Boolean(data?.receiverConfigured),
          receiverMasked: typeof data?.receiverMasked === 'string' ? data.receiverMasked : '',
          slipAnalyzerReady: Boolean(data?.slipAnalyzerReady),
        });
      })
      .catch(() => {
        if (!cancelled) {
          setServerConfig({
            receiverConfigured: false,
            receiverMasked: '',
            slipAnalyzerReady: false,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setConfigLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handleSelectItem = (item: ShopCatalogItem) => {
    setSelectedItemId(item.id);
    setDeclaredAmount(String(item.priceBaht));
    setErrorMessage(null);
    setSuccessReceipt(null);
  };

  const localizeAmountError = (rawReason: string): string => {
    if (lang === 'th') return rawReason;
    if (rawReason.includes('น้อยกว่าราคาสินค้า')) {
      return `${pickLangText(lang, {
        th: 'ยอดเงินน้อยกว่าราคาสินค้า',
        en: 'Entered amount is less than item price',
        my: 'ထည့်ထားသောငွေပမာဏသည် ပစ္စည်းတန်ဖိုးထက်နည်းနေသည်',
        id: 'Nominal yang dimasukkan lebih kecil dari harga item',
        km: 'ចំនួនទឹកប្រាក់តិចជាងតម្លៃទំនិញ',
      })} (฿${selectedItem.priceBaht.toLocaleString()})`;
    }
    return pickLangText(lang, {
      th: rawReason,
      en: 'Please enter a valid THB (฿) amount',
      my: 'မှန်ကန်သော ထိုင်းဘတ် (฿) ပမာဏထည့်ပါ',
      id: 'Masukkan jumlah Baht (฿) yang valid',
      km: 'សូមបញ្ចូលចំនួនប្រាក់បាត (฿) ឱ្យបានត្រឹមត្រូវ',
    });
  };

  const localizeVoucherError = (rawReason: string): string => {
    if (lang === 'th') return rawReason;
    if (rawReason.includes('gift.truemoney.com เท่านั้น')) {
      return pickLangText(lang, {
        th: rawReason,
        en: 'Link must come from https://gift.truemoney.com only',
        my: 'လင့်ခ်သည် gift.truemoney.com မှသာ ဖြစ်ရမည်',
        id: 'Tautan harus berasal dari gift.truemoney.com',
        km: 'តំណភ្ជាប់ត្រូវតែមកពី gift.truemoney.com ប៉ុណ្ណោះ',
      });
    }
    if (rawReason.includes('รหัสซอง')) {
      return pickLangText(lang, {
        th: rawReason,
        en: 'Invalid or missing voucher code (v=) in TrueMoney link',
        my: 'TrueMoney လင့်ခ်ထဲတွင် အိတ်ကုဒ် (v=) မတွေ့ပါ',
        id: 'Kode voucher (v=) tidak ditemukan atau tidak valid',
        km: 'រកមិនឃើញលេខកូដអាំងប៉ាវ (v=) ត្រឹមត្រូវក្នុងតំណ TrueMoney',
      });
    }
    return pickLangText(lang, {
      th: rawReason,
      en: 'Please enter a valid TrueMoney Gift Envelope link or voucher code',
      my: 'TrueMoney လက်ဆောင်အိတ်လင့်ခ် သို့မဟုတ် ကုဒ်ထည့်ပါ',
      id: 'Masukkan tautan atau kode amplop hadiah TrueMoney yang valid',
      km: 'សូមបញ្ចូលតំណភ្ជាប់ ឬលេខកូដអាំងប៉ាវ TrueMoney ឱ្យបានត្រឹមត្រូវ',
    });
  };

  const handleSlipFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setErrorMessage(
        pickLangText(lang, {
          th: 'รองรับเฉพาะไฟล์รูปภาพสลิป PNG, JPG หรือ WebP เท่านั้น',
          en: 'Only PNG, JPG, or WebP slip image files are supported',
          my: 'PNG, JPG သို့ WebP ပုံဖိုင်များသာ ပံ့ပိုးသည်',
          id: 'Hanya mendukung file gambar slip PNG, JPG, atau WebP',
          km: 'គាំទ្រតែឯកសាររូបភាព PNG, JPG ឬ WebP ប៉ុណ្ណោះ',
        }),
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage(
        pickLangText(lang, {
          th: 'ขนาดไฟล์รูปสลิปต้องไม่เกิน 5 MB',
          en: 'Slip image file size must not exceed 5 MB',
          my: 'စလစ်ပုံဖိုင်အရွယ်အစား 5 MB ထက်မကျော်ရပါ',
          id: 'Ukuran file gambar slip maksimal 5 MB',
          km: 'ទំហំឯកសាររូបភាពមិនត្រូវលើស 5 MB ទេ',
        }),
      );
      return;
    }
    const readErr = pickLangText(lang, {
      th: 'ไม่สามารถอ่านไฟล์ภาพสลิปได้ กรุณาเลือกไฟล์ใหม่',
      en: 'Could not read slip image file. Please select another file.',
      my: 'စလစ်ပုံဖိုင် ဖတ်မရပါ — ဖိုင်အသစ်ရွေးပါ',
      id: 'Gagal membaca file gambar slip. Silakan pilih file lain.',
      km: 'មិនអាចអានឯកសាររូបភាពបានទេ សូមជ្រើសរើសឯកសារថ្មី។',
    });
    try {
      const dataUrl = await readFileAsDataUrl(file, readErr);
      setSlipImageDataUrl(dataUrl);
      setSlipFileName(file.name);
    } catch {
      setErrorMessage(readErr);
    }
  };

  const handleCopyTrueMoneyUrl = async () => {
    try {
      await navigator.clipboard.writeText('https://gift.truemoney.com/');
      setCopiedLinkHint(true);
      window.setTimeout(() => setCopiedLinkHint(false), 1800);
    } catch {
      // Ignore clipboard rejection in restricted frames
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessReceipt(null);

    if (isShopItemOwned(entitlements, selectedItem.id) && !selectedItem.consumable) {
      setErrorMessage(
        pickLangText(lang, {
          th: `คุณเป็นเจ้าของ "${selectedItemLoc.name}" อยู่แล้ว`,
          en: `You already own "${selectedItemLoc.name}"`,
          my: `သင်သည် "${selectedItemLoc.name}" ကို ပိုင်ဆိုင်ပြီးသားဖြစ်သည်`,
          id: `Anda sudah memiliki "${selectedItemLoc.name}"`,
          km: `អ្នកមាន "${selectedItemLoc.name}" រួចហើយ`,
        }),
      );
      return;
    }

    const amountCheck = validateShopAmountInput(declaredAmount, selectedItem.priceBaht);
    if (!amountCheck.ok) {
      setErrorMessage(localizeAmountError(amountCheck.reason));
      return;
    }

    const voucherCheck = parseTrueMoneyGiftInput(giftLinkOrCode);
    if (!voucherCheck.ok) {
      setErrorMessage(localizeVoucherError(voucherCheck.reason));
      return;
    }

    if (!envelopeConfirmed) {
      setErrorMessage(
        pickLangText(lang, {
          th: 'กรุณายืนยันการสร้างซอง TrueMoney ในขั้นตอนที่ 3 ก่อนกดชำระเงิน',
          en: 'Please confirm Step 3 checkbox before submitting payment',
          my: 'ငွေပေးချေခြင်းမပြုမီ အဆင့် ၃ အမှန်ခြစ်အတည်ပြုပါ',
          id: 'Harap centang konfirmasi Langkah 3 sebelum mengirim pembayaran',
          km: 'សូមធីកបញ្ជាក់ជំហានទី 3 មុនពេលបញ្ជូនការទូទាត់',
        }),
      );
      return;
    }

    if (!slipImageDataUrl) {
      setErrorMessage(
        pickLangText(lang, {
          th: 'กรุณาแนบภาพสลิป TrueMoney ในขั้นตอนที่ 4 ก่อนกดชำระเงิน',
          en: 'Please attach a TrueMoney slip image in Step 4 before submitting',
          my: 'ငွေပေးချေခြင်းမပြုမီ အဆင့် ၄ တွင် TrueMoney စလစ်ပုံထည့်ပါ',
          id: 'Harap lampirkan gambar slip TrueMoney di Langkah 4 terlebih dahulu',
          km: 'សូមភ្ជាប់រូបភាពបង្កាន់ដៃ TrueMoney ក្នុងជំហានទី 4 មុនពេលបញ្ជូន',
        }),
      );
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/shop/verify-truemoney', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedItem.id,
          declaredAmount: amountCheck.amountBaht,
          giftLinkOrCode: voucherCheck.canonicalUrl,
          slipImageDataUrl,
        }),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.ok || !data?.receipt) {
        setErrorMessage(
          typeof data?.error === 'string' && data.error && lang === 'th'
            ? data.error
            : pickLangText(lang, {
                th: 'ตรวจสอบซอง TrueMoney หรือสลิปไม่ผ่าน กรุณาตรวจสอบข้อมูลและยอดเงินอีกครั้ง',
                en: 'TrueMoney envelope or slip verification failed. Please check details and amount.',
                my: 'TrueMoney အိတ် သို့ စလစ်စစ်ဆေးမှု မအောင်မြင်ပါ — အချက်အလက်နှင့်ငွေပမာဏ ထပ်စစ်ပါ',
                id: 'Verifikasi amplop atau slip TrueMoney gagal. Silakan periksa detail & nominal.',
                km: 'ការផ្ទៀងផ្ទាត់អាំងប៉ាវ ឬបង្កាន់ដៃ TrueMoney បរាជ័យ សូមពិនិត្យព័ត៌មាន និងចំនួនទឹកប្រាក់ម្តងទៀត។',
              }),
        );
        return;
      }

      const verifiedReceipt: ShopPurchaseReceipt = {
        orderId: String(data.receipt.orderId),
        itemId: selectedItem.id,
        itemName: String(data.receipt.itemName || selectedItemLoc.name),
        amountBaht: Number(data.receipt.amountBaht) || amountCheck.amountBaht,
        voucherId: String(data.receipt.voucherId || voucherCheck.voucherId),
        verifiedAt: Number(data.receipt.verifiedAt) || Date.now(),
        txRef: typeof data.receipt.txRef === 'string' ? data.receipt.txRef : undefined,
      };
      setSuccessReceipt(verifiedReceipt);
      setGiftLinkOrCode('');
      setEnvelopeConfirmed(false);
      setSlipImageDataUrl('');
      setSlipFileName('');
      if (slipInputRef.current) slipInputRef.current.value = '';
      onPurchaseVerified(selectedItem, verifiedReceipt);
    } catch {
      setErrorMessage(
        pickLangText(lang, {
          th: 'ไม่สามารถเชื่อมต่อระบบตรวจสอบ TrueMoney ได้ กรุณาลองใหม่อีกครั้ง',
          en: 'Unable to connect to TrueMoney verification server. Please try again.',
          my: 'TrueMoney စစ်ဆေးရေးဆာဗာနှင့် ချိတ်ဆက်မရပါ — ထပ်မံကြိုးစားပါ',
          id: 'Tidak dapat terhubung ke server verifikasi TrueMoney. Silakan coba lagi.',
          km: 'មិនអាចភ្ជាប់ទៅប្រព័ន្ធផ្ទៀងផ្ទាត់ TrueMoney បានទេ សូមព្យាយាមម្តងទៀត។',
        }),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const isSelectedOwned = isShopItemOwned(entitlements, selectedItem.id);
  const amountValidation = validateShopAmountInput(declaredAmount, selectedItem.priceBaht);
  const voucherValidation = parseTrueMoneyGiftInput(giftLinkOrCode);

  const getCategoryIcon = (cat: ShopCatalogItem['category']) => {
    if (cat === 'audio') return <Volume2 className="w-4 h-4 text-amber-400" />;
    if (cat === 'vehicle') return <Zap className="w-4 h-4 text-sky-400" />;
    if (cat === 'currency') return <Coins className="w-4 h-4 text-emerald-400" />;
    if (cat === 'bundle') return <Crown className="w-4 h-4 text-purple-300" />;
    return <Sparkles className="w-4 h-4 text-pink-400" />;
  };

  return (
    <div
      data-testid="store-shop-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'storeBtnLabel')}
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm ${
        compactMobile ? 'p-1.5' : 'p-4'
      }`}
    >
      <div
        className={`w-full rounded-2xl bg-[#0e121a] border-2 border-amber-400/65 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${
          compactMobile ? 'max-w-2xl' : 'max-w-5xl'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#1a1220] via-[#131824] to-[#11151d] ${
            compactMobile ? 'px-3 py-2' : 'px-5 py-2.5'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/25 via-pink-500/25 to-sky-500/25 border border-amber-400/50 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className={`font-display font-bold text-white leading-tight truncate ${compactMobile ? 'text-sm' : 'text-lg'}`}>
                {pickLangText(lang, {
                  th: 'ร้านค้าพิเศษ (TrueMoney Wallet)',
                  en: 'Special Store (TrueMoney Wallet)',
                  my: 'အထူးဆိုင် (TrueMoney Wallet)',
                  id: 'Toko Spesial (TrueMoney Wallet)',
                  km: 'ហាងពិសេស (TrueMoney Wallet)',
                })}
              </h2>
              <p className={`${compactMobile ? 'text-[10px]' : 'text-xs'} text-slate-300 truncate`}>
                {pickLangText(lang, {
                  th: 'ป้ายชื่อสีรุ้ง · บูทเบส · สิทธิพิเศษ VIP · ตรวจสอบซองและสลิปจริง',
                  en: 'Rainbow Nameplate · Bass Boost · VIP Perks · Live Envelope & Slip Check',
                  my: 'သက်တံအမည် · ဘေ့စ်မြှင့် · VIP အခွင့်အရေး · အိတ်နှင့်စလစ်စစ်ဆေး',
                  id: 'Papan Nama Pelangi · Bass Boost · Fitur VIP · Verifikasi Amplop & Slip',
                  km: 'ស្លាកឥន្ទធនូ · បាសធ្ងន់ · សិទ្ធិ VIP · ផ្ទៀងផ្ទាត់អាំងប៉ាវ និងបង្កាន់ដៃពិត',
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] text-slate-400">{t(lang, 'hudBudget')}</p>
              <p className="font-mono-num font-bold text-amber-400 text-sm">${money.toLocaleString()}</p>
            </div>
            <button
              type="button"
              data-testid="store-shop-close-btn"
              onClick={onClose}
              aria-label={t(lang, 'saveCloseBtn')}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Content: Catalog Grid + 4-Step TrueMoney Verification Form */}
        <div className={`flex-1 overflow-y-auto panel-scroll ${compactMobile ? 'p-2.5' : 'p-3.5 sm:p-4'}`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Product Catalog List */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-200 tracking-wide">
                  {pickLangText(lang, {
                    th: 'รายการสินค้าในร้านค้า',
                    en: 'Store Items',
                    my: 'ဆိုင်တွင်းပစ္စည်းစာရင်း',
                    id: 'Daftar Item Toko',
                    km: 'បញ្ជីទំនិញក្នុងហាង',
                  })}
                </h3>
                <span className="text-[11px] text-slate-400 font-mono-num">
                  {pickLangText(lang, {
                    th: `ปลดล็อกแล้ว ${entitlements.purchasedItemIds.length} รายการ`,
                    en: `Unlocked ${entitlements.purchasedItemIds.length} items`,
                    my: `${entitlements.purchasedItemIds.length} ခု ဖွင့်ပြီး`,
                    id: `Terbuka ${entitlements.purchasedItemIds.length} item`,
                    km: `បានដោះសោ ${entitlements.purchasedItemIds.length} មុខ`,
                  })}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SHOP_ITEMS.map((item) => {
                  const selected = item.id === selectedItemId;
                  const owned = isShopItemOwned(entitlements, item.id);
                  const isRainbow = item.id === 'rainbow_nameplate' || item.id === 'legend_bundle';
                  const loc = getLocalizedItem(item, lang);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`store-item-${item.id}`}
                      onClick={() => handleSelectItem(item)}
                      className={`text-left rounded-xl p-3 border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        selected
                          ? 'bg-[#191f2e] border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
                          : 'bg-[#131722] border-white/12 hover:border-white/30 hover:bg-[#171c28]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="p-1.5 rounded-lg bg-black/40 border border-white/10 shrink-0">
                              {getCategoryIcon(item.category)}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-bold leading-snug ${
                                  isRainbow
                                    ? 'bg-gradient-to-r from-rose-400 via-amber-300 via-emerald-300 to-sky-400 bg-clip-text text-transparent'
                                    : 'text-white'
                                }`}
                              >
                                {loc.name}
                              </p>
                              <p className="text-[10px] text-slate-400 truncate">{item.englishName}</p>
                            </div>
                          </div>

                          <span className="font-mono-num font-bold text-sm text-amber-300 shrink-0">
                            ฿{item.priceBaht.toLocaleString()}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-300 leading-snug">{loc.description}</p>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-white/8">
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/8 border border-white/10"
                          style={{ color: item.accentHex }}
                        >
                          {loc.badge}
                        </span>
                        {owned && !item.consumable ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {pickLangText(lang, {
                              th: 'ปลดล็อกแล้ว',
                              en: 'Unlocked',
                              my: 'ဖွင့်ပြီး',
                              id: 'Terbuka',
                              km: 'បានដោះសោ',
                            })}
                          </span>
                        ) : (
                          <span className="text-[10px] text-amber-300 font-semibold">
                            {selected
                              ? pickLangText(lang, { th: 'กำลังเลือก', en: 'Selected', my: 'ရွေးထား', id: 'Dipilih', km: 'កំពុងជ្រើស' })
                              : pickLangText(lang, { th: 'เลือกซื้อ', en: 'Select', my: 'ရွေးဝယ်', id: 'Pilih', km: 'ជ្រើសរើស' })}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Verified Purchase Receipts History */}
              {entitlements.purchaseHistory.length > 0 && (
                <div className="rounded-xl bg-[#111520] border border-emerald-500/30 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {pickLangText(lang, {
                        th: 'ประวัติการชำระเงินที่ตรวจสอบผ่านแล้ว',
                        en: 'Verified Purchase History',
                        my: 'အတည်ပြုပြီး ဝယ်ယူမှုမှတ်တမ်း',
                        id: 'Riwayat Pembelian Terverifikasi',
                        km: 'ប្រវត្តិការទូទាត់ដែលបានផ្ទៀងផ្ទាត់',
                      })}
                    </span>
                  </div>
                  <div className="space-y-1 max-h-28 overflow-y-auto panel-scroll">
                    {entitlements.purchaseHistory
                      .slice()
                      .reverse()
                      .map((r) => (
                        <div
                          key={r.orderId}
                          className="flex items-center justify-between text-[11px] bg-black/30 rounded px-2 py-1 border border-white/8"
                        >
                          <span className="text-slate-200 truncate">
                            {r.itemName} · <span className="font-mono-num text-slate-400">{r.orderId}</span>
                          </span>
                          <span className="font-mono-num font-bold text-emerald-400 shrink-0">
                            ฿{r.amountBaht.toLocaleString()}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4-Step TrueMoney Verification Form */}
            <form
              data-testid="store-payment-form"
              onSubmit={handleSubmitPayment}
              className="lg:col-span-5 rounded-xl bg-[#131823] border border-amber-400/40 p-3 space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-2">
                {/* Selected Item Summary Banner */}
                <div className="rounded-lg bg-[#0b0f17] border border-white/10 p-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-400">
                      {pickLangText(lang, {
                        th: 'สินค้าที่เลือก',
                        en: 'Selected Item',
                        my: 'ရွေးထားသောပစ္စည်း',
                        id: 'Item Terpilih',
                        km: 'ទំនិញដែលបានជ្រើសរើស',
                      })}
                    </p>
                    <p className="text-sm font-bold text-white truncate">{selectedItemLoc.name}</p>
                    <ul className="mt-1 space-y-0.5">
                      {selectedItemLoc.perks.map((perk) => (
                        <li key={perk} className="text-[10px] text-slate-300 flex items-start gap-1">
                          <span className="text-emerald-400">•</span>
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="text-right shrink-0 pl-2 border-l border-white/10">
                    <p className="text-[10px] text-slate-400">
                      {pickLangText(lang, { th: 'ราคา', en: 'Price', my: 'စျေးနှုန်း', id: 'Harga', km: 'តម្លៃ' })}
                    </p>
                    <p className="font-mono-num text-xl font-bold text-amber-400">
                      ฿{selectedItem.priceBaht.toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Live Server Receiver Configuration Status */}
                <div
                  data-testid="store-server-status"
                  className={`rounded-lg px-2.5 py-1.5 border text-[11px] flex items-start gap-2 ${
                    configLoading
                      ? 'bg-slate-900/70 border-white/10 text-slate-300'
                      : serverConfig?.receiverConfigured
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-950/45 border-rose-500/50 text-rose-200'
                  }`}
                >
                  {serverConfig?.receiverConfigured ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 leading-snug">
                    {configLoading ? (
                      <span>
                        {pickLangText(lang, {
                          th: 'กำลังตรวจสอบสถานะการรับชำระเงิน TrueMoney Wallet...',
                          en: 'Checking TrueMoney Wallet receiver status...',
                          my: 'TrueMoney Wallet လက်ခံမှုအခြေအနေ စစ်ဆေးနေသည်...',
                          id: 'Memeriksa status penerima TrueMoney Wallet...',
                          km: 'កំពុងពិនិត្យស្ថានភាពទទួលប្រាក់ TrueMoney Wallet...',
                        })}
                      </span>
                    ) : serverConfig?.receiverConfigured ? (
                      <span>
                        {pickLangText(lang, {
                          th: 'ระบบรับซอง TrueMoney พร้อมตรวจสอบจริง (บัญชีปลายทาง:',
                          en: 'TrueMoney verification ready (Receiver:',
                          my: 'TrueMoney စစ်ဆေးမှုအသင့်ဖြစ်ပြီ (လက်ခံသူ:',
                          id: 'Verifikasi TrueMoney siap (Penerima:',
                          km: 'ប្រព័ន្ធផ្ទៀងផ្ទាត់ TrueMoney រួចរាល់ (គណនីទទួល:',
                        })}{' '}
                        <strong className="font-mono-num">{serverConfig.receiverMasked}</strong>)
                        {serverConfig.slipAnalyzerReady
                          ? pickLangText(lang, {
                              th: ' · ตรวจสอบสลิปอัตโนมัติ',
                              en: ' · Auto slip check',
                              my: ' · စလစ်အလိုအလျောက်စစ်',
                              id: ' · Cek slip otomatis',
                              km: ' · ផ្ទៀងផ្ទាត់បង្កាន់ដៃស្វ័យប្រវត្តិ',
                            })
                          : ''}
                      </span>
                    ) : (
                      <span>
                        {pickLangText(lang, {
                          th: 'เซิร์ฟเวอร์ยังไม่ได้ตั้งค่าเบอร์รับเงิน TrueMoney Wallet (TRUEMONEY_RECEIVER_PHONE) ระบบจะไม่อนุมัติการซื้อจนกว่าจะตั้งค่าและตรวจสอบซองจริงสำเร็จ',
                          en: 'Server receiver phone (TRUEMONEY_RECEIVER_PHONE) is not configured yet. Purchases require valid configuration and real envelope verification.',
                          my: 'ဆာဗာတွင် TrueMoney လက်ခံဖုန်းနံပါတ် (TRUEMONEY_RECEIVER_PHONE) မသတ်မှတ်ရသေးပါ — အစစ်အမှန်စစ်ဆေးပြီးမှ ဝယ်ယူခွင့်ပြုမည်',
                          id: 'Nomor penerima server (TRUEMONEY_RECEIVER_PHONE) belum dikonfigurasi. Pembelian memerlukan verifikasi amplop asli.',
                          km: 'ម៉ាស៊ីនមេមិនទាន់កំណត់លេខទទួលប្រាក់ TrueMoney Wallet (TRUEMONEY_RECEIVER_PHONE) នៅឡើយទេ។ ការទិញត្រូវការផ្ទៀងផ្ទាត់ពិតប្រាកដ។',
                        })}
                      </span>
                    )}
                  </div>
                </div>

                {/* STEP 1 */}
                <div className="rounded-lg bg-[#0d111a] border border-white/10 p-2 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-300">
                      {pickLangText(lang, {
                        th: '1. หาส่งซอง TrueMoney',
                        en: '1. Send TrueMoney Gift Envelope',
                        my: '၁. TrueMoney လက်ဆောင်အိတ်ပို့ပါ',
                        id: '1. Kirim Amplop Hadiah TrueMoney',
                        km: '1. ផ្ញើអាំងប៉ាវ TrueMoney',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyTrueMoneyUrl}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/8 hover:bg-white/15 border border-white/15 text-[10px] text-slate-200 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>
                        {copiedLinkHint
                          ? pickLangText(lang, { th: 'คัดลอกแล้ว', en: 'Copied!', my: 'ကူးယူပြီး', id: 'Disalin!', km: 'បានចម្លង!' })
                          : pickLangText(lang, { th: 'คัดลอกเว็บ TrueMoney', en: 'Copy TrueMoney URL', my: 'TrueMoney လင့်ခ်ကူးမည်', id: 'Salin URL TrueMoney', km: 'ចម្លងតំណ TrueMoney' })}
                      </span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {pickLangText(lang, {
                      th: 'เปิดแอป TrueMoney Wallet > เมนู ส่งซองของขวัญ เลือกแบ่งจำนวนเท่ากัน 1 คน',
                      en: 'Open TrueMoney Wallet > Send Gift Envelope > Equal Split for 1 person',
                      my: 'TrueMoney Wallet > Send Gift Envelope > ၁ ဦးတည်းအညီအမျှခွဲရန် ရွေးပါ',
                      id: 'Buka aplikasi TrueMoney Wallet > Amplop Hadiah > Bagi Rata untuk 1 orang',
                      km: 'បើកកម្មវិធី TrueMoney Wallet > ផ្ញើអាំងប៉ាវ > ជ្រើសរើសចែកស្មើគ្នាសម្រាប់ 1 នាក់',
                    })}
                    {serverConfig?.receiverMasked
                      ? ` (${serverConfig.receiverMasked})`
                      : ''}
                  </p>
                </div>

                {/* STEP 2 */}
                <div className="rounded-lg bg-[#0d111a] border border-white/10 p-2 space-y-1">
                  <label htmlFor="store-amount-input" className="block text-xs font-bold text-amber-300">
                    {pickLangText(lang, {
                      th: '2. ใส่ราคา (บาท)',
                      en: '2. Enter Amount (THB)',
                      my: '၂. ငွေပမာဏထည့်ပါ (ဘတ်)',
                      id: '2. Masukkan Nominal (THB)',
                      km: '2. បញ្ចូលតម្លៃ (បាត)',
                    })}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="store-amount-input"
                      data-testid="store-amount-input"
                      type="number"
                      min={selectedItem.priceBaht}
                      step="1"
                      value={declaredAmount}
                      onChange={(e) => {
                        setDeclaredAmount(e.target.value);
                        setErrorMessage(null);
                      }}
                      className="flex-1 px-2.5 py-1 rounded bg-[#070a10] border border-white/20 text-sm font-mono-num text-white focus:outline-none focus:border-amber-400"
                    />
                    <span className="text-xs font-bold text-slate-300 shrink-0">
                      {pickLangText(lang, {
                        th: `บาท (ขั้นต่ำ ฿${selectedItem.priceBaht})`,
                        en: `THB (min ฿${selectedItem.priceBaht})`,
                        my: `ဘတ် (အနည်းဆုံး ฿${selectedItem.priceBaht})`,
                        id: `THB (min ฿${selectedItem.priceBaht})`,
                        km: `បាត (យ៉ាងតិច ฿${selectedItem.priceBaht})`,
                      })}
                    </span>
                  </div>
                  {!amountValidation.ok && (
                    <p className="text-[10px] text-rose-400">{localizeAmountError(amountValidation.reason)}</p>
                  )}
                </div>

                {/* STEP 3 */}
                <div className="rounded-lg bg-[#0d111a] border border-white/10 p-2 space-y-1.5">
                  <label htmlFor="store-voucher-input" className="block text-xs font-bold text-amber-300">
                    {pickLangText(lang, {
                      th: '3. ยืนยันการสร้างซอง TrueMoney',
                      en: '3. Confirm TrueMoney Gift Link',
                      my: '၃. TrueMoney လက်ဆောင်အိတ်အတည်ပြုပါ',
                      id: '3. Konfirmasi Tautan Amplop TrueMoney',
                      km: '3. បញ្ជាក់តំណអាំងប៉ាវ TrueMoney',
                    })}
                  </label>
                  <input
                    id="store-voucher-input"
                    data-testid="store-voucher-input"
                    type="text"
                    value={giftLinkOrCode}
                    onChange={(e) => {
                      setGiftLinkOrCode(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="https://gift.truemoney.com/campaign/?v=..."
                    className="w-full px-2.5 py-1 rounded bg-[#070a10] border border-white/20 text-xs font-mono-num text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  {giftLinkOrCode.trim() && !voucherValidation.ok && (
                    <p className="text-[10px] text-rose-400">{localizeVoucherError(voucherValidation.reason)}</p>
                  )}
                  <label className="flex items-start gap-2 text-[11px] text-slate-200 cursor-pointer select-none leading-snug">
                    <input
                      data-testid="store-confirm-envelope-checkbox"
                      type="checkbox"
                      checked={envelopeConfirmed}
                      onChange={(e) => setEnvelopeConfirmed(e.target.checked)}
                      className="mt-0.5 accent-amber-400 cursor-pointer"
                    />
                    <span>
                      {pickLangText(lang, {
                        th: 'ยืนยันว่าได้สร้างซอง TrueMoney ยอดเงินครบถ้วนและคัดลอกลิงก์ซองถูกต้องแล้ว',
                        en: 'I confirm the TrueMoney envelope was created with full amount and valid link',
                        my: 'ငွေပမာဏအပြည့်ဖြင့် TrueMoney အိတ်ဖန်တီးပြီး လင့်ခ်မှန်ကန်ကြောင်း အတည်ပြုပါသည်',
                        id: 'Konfirmasi amplop TrueMoney telah dibuat dengan nominal penuh dan tautan benar',
                        km: 'បញ្ជាក់ថាបានបង្កើតអាំងប៉ាវ TrueMoney គ្រប់ចំនួន និងតំណត្រឹមត្រូវហើយ',
                      })}
                    </span>
                  </label>
                </div>

                {/* STEP 4 */}
                <div className="rounded-lg bg-[#0d111a] border border-white/10 p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-300">
                      {pickLangText(lang, {
                        th: '4. เมื่อกดชำระให้แนบสลิป TrueMoney',
                        en: '4. Attach TrueMoney Payment Slip',
                        my: '၄. ငွေပေးချေရန် TrueMoney စလစ်ပုံထည့်ပါ',
                        id: '4. Lampirkan Slip Pembayaran TrueMoney',
                        km: '4. ភ្ជាប់រូបបង្កាន់ដៃ TrueMoney ពេលទូទាត់',
                      })}
                    </span>
                    {slipFileName && (
                      <span className="text-[10px] text-emerald-300 truncate max-w-[140px]">{slipFileName}</span>
                    )}
                  </div>

                  <input
                    ref={slipInputRef}
                    data-testid="store-slip-file-input"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleSlipFileChange}
                    className="hidden"
                  />

                  <button
                    type="button"
                    data-testid="store-slip-upload-btn"
                    onClick={() => slipInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#182032] hover:bg-[#222c42] border border-sky-400/40 text-xs font-bold text-sky-200 cursor-pointer transition-colors"
                  >
                    <Upload className="w-4 h-4 text-sky-400" />
                    <span>
                      {slipImageDataUrl
                        ? pickLangText(lang, {
                            th: 'เปลี่ยนรูปสลิป TrueMoney',
                            en: 'Change TrueMoney Slip Image',
                            my: 'TrueMoney စလစ်ပုံပြောင်းမည်',
                            id: 'Ganti Gambar Slip TrueMoney',
                            km: 'ប្តូររូបបង្កាន់ដៃ TrueMoney',
                          })
                        : pickLangText(lang, {
                            th: 'แนบรูปภาพสลิป TrueMoney (PNG/JPG)',
                            en: 'Attach TrueMoney Slip Image (PNG/JPG)',
                            my: 'TrueMoney စလစ်ပုံထည့်မည် (PNG/JPG)',
                            id: 'Lampirkan Gambar Slip TrueMoney (PNG/JPG)',
                            km: 'ភ្ជាប់រូបភាពបង្កាន់ដៃ TrueMoney (PNG/JPG)',
                          })}
                    </span>
                  </button>

                  {slipImageDataUrl && (
                    <div className="rounded-lg overflow-hidden border border-white/15 bg-black/50 p-1.5 flex items-center gap-2.5">
                      <img
                        src={slipImageDataUrl}
                        alt="TrueMoney slip preview"
                        className="w-12 h-12 object-cover rounded border border-white/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-emerald-300 truncate">
                          {pickLangText(lang, {
                            th: 'แนบไฟล์สลิปพร้อมส่งตรวจสอบแล้ว',
                            en: 'Slip attached & ready to verify',
                            my: 'စလစ်ပုံထည့်ပြီး စစ်ဆေးရန်အသင့်',
                            id: 'Slip terlampir & siap diverifikasi',
                            km: 'បានភ្ជាប់បង្កាន់ដៃរួចរាល់សម្រាប់ផ្ទៀងផ្ទាត់',
                          })}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">{slipFileName}</p>
                      </div>
                    </div>
                  )}
                </div>

                {errorMessage && (
                  <div
                    data-testid="store-error-banner"
                    className="rounded-lg bg-rose-950/70 border border-rose-500/60 px-3 py-2 text-[11px] text-rose-200 leading-snug"
                  >
                    {errorMessage}
                  </div>
                )}

                {successReceipt && (
                  <div
                    data-testid="store-success-banner"
                    className="rounded-lg bg-emerald-950/70 border border-emerald-500/60 px-3 py-2 text-[11px] text-emerald-200 space-y-0.5"
                  >
                    <p className="font-bold flex items-center gap-1.5 text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      {pickLangText(lang, {
                        th: 'ตรวจสอบซอง TrueMoney และสลิปสำเร็จ!',
                        en: 'TrueMoney Envelope & Slip Verified!',
                        my: 'TrueMoney အိတ်နှင့်စလစ် စစ်ဆေးအောင်မြင်ပြီ!',
                        id: 'Amplop & Slip TrueMoney Terverifikasi!',
                        km: 'ផ្ទៀងផ្ទាត់អាំងប៉ាវ និងបង្កាន់ដៃ TrueMoney បានជោគជ័យ!',
                      })}
                    </p>
                    <p>
                      <strong>{successReceipt.itemName}</strong> (฿{successReceipt.amountBaht.toLocaleString()}) ·{' '}
                      <span className="font-mono-num">{successReceipt.orderId}</span>
                    </p>
                  </div>
                )}
              </div>

              <button
                type="submit"
                data-testid="store-submit-payment-btn"
                disabled={submitting || (isSelectedOwned && !selectedItem.consumable)}
                className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  submitting || (isSelectedOwned && !selectedItem.consumable)
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 hover:brightness-110 text-[#0b0d11] shadow-lg'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {submitting
                    ? pickLangText(lang, {
                        th: 'กำลังตรวจสอบซองและสลิป TrueMoney...',
                        en: 'Verifying TrueMoney envelope & slip...',
                        my: 'TrueMoney အိတ်နှင့်စလစ် စစ်ဆေးနေသည်...',
                        id: 'Memverifikasi amplop & slip TrueMoney...',
                        km: 'កំពុងផ្ទៀងផ្ទាត់អាំងប៉ាវ និងបង្កាន់ដៃ TrueMoney...',
                      })
                    : isSelectedOwned && !selectedItem.consumable
                      ? pickLangText(lang, {
                          th: 'ปลดล็อกสินค้านี้แล้ว',
                          en: 'Already Unlocked',
                          my: 'ဤပစ္စည်းကို ဖွင့်ပြီးသား',
                          id: 'Item Sudah Terbuka',
                          km: 'ទំនិញនេះត្រូវបានដោះសោរួចហើយ',
                        })
                      : `${pickLangText(lang, {
                          th: 'ยืนยันการชำระเงิน',
                          en: 'Verify & Pay',
                          my: 'ငွေပေးချေမှု အတည်ပြုမည်',
                          id: 'Konfirmasi Pembayaran',
                          km: 'បញ្ជាក់ការទូទាត់',
                        })} ฿${selectedItem.priceBaht.toLocaleString()}`}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

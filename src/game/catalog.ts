import type {
  ActiveWeather,
  AmpBand,
  AmpBandTotalsMap,
  AmpChannelVuStatus,
  AmpLoadZone,
  AmpSplitSelectableBand,
  AmpUnitAnalysis,
  AudioMeterSnapshot,
  BlueprintCableEdge,
  BlueprintSpeakerNode,
  BuildZoneKind,
  CableConnection,
  CharacterInventorySlotData,
  CharacterSlotNumber,
  CharacterSlotsMap,
  CreateServerPayload,
  DirectionalAudioSnapshot,
  DrumHitCadence,
  EqCurvePreset,
  InventoryMap,
  LedSignMode,
  MixerState,
  MusicCategory,
  PlacedSpeaker,
  RiceFieldShiftSummary,
  RiceHarvestGrade,
  RigPowerAmplification,
  SpawnedVehicleState,
  SpeakerBuildCheckoutDestination,
  SpeakerBuildCheckoutLineItem,
  SpeakerBuildCheckoutSummary,
  SpeakerCatalogItem,
  SpeakerCategory,
  SpeakerListenZone,
  VehicleCatalogItem,
  VehicleModelId,
  WarehouseQuietZoneStatus,
  WeatherMode,
  WorldTimeMode,
} from './types';

export const STARTING_MONEY = 25000;
export const PASSIVE_INCOME_AMOUNT = 20000;
export const PASSIVE_INCOME_INTERVAL_SEC = 900;
export const REFUND_RATIO = 0.85;
export const PLACEMENT_ERROR_SFX_URL =
  '/assets/aistudio/lesiakower-error-mistake-sound-effect-incorrect-answer-437420_97832b39.mp3';

export const SPEAKER_CATALOG: SpeakerCatalogItem[] = [
  // === SUBWOOFERS (ซับวูฟเฟอร์) ===
  {
    id: 'sub_dx_horn',
    name: 'DX-18 Folded Horn',
    thaiName: 'ตู้ซับ BV / DX ปากโค้ง 18"',
    category: 'sub',
    price: 2400,
    wattage: 1600,
    size: [0.92, 0.96, 1.05],
    description: 'ซับฮอร์นปากโค้ง เบสกระแทกไกล โครงพ่นสีระเบิดพร้อมโลโก้ DX',
    referenceImage: '/assets/aistudio/Screenshot_2026-05-15_151716_b72ed24e.png',
    accentHex: '#64748b',
  },
  {
    id: 'sub_wartech_nexon',
    name: 'Wartech Nexon 18"',
    thaiName: 'ตู้ซับ Wartech by Nexon 18"',
    category: 'sub',
    price: 2800,
    wattage: 1800,
    size: [0.96, 0.96, 1.02],
    description: 'ตะแกรงเหล็กหกเหลี่ยมข้างขวา เพลทโลหะ WARTECH & NEXON เบสแน่นลึก',
    referenceImage: '/assets/aistudio/image-3_34fd6c9c.png',
    accentHex: '#e2e8f0',
  },
  {
    id: 'sub_ch_gip',
    name: 'CH Audio GIP 21"',
    thaiName: 'ตู้ซับ CH Audio GIP น้ำเงิน 21"',
    category: 'sub',
    price: 3600,
    wattage: 2400,
    size: [1.12, 1.04, 1.08],
    description: 'ตู้สูตรสีน้ำเงินเข้มขอบดำ เพลททอง CHLaudio & GIP เบสลอยไกลสุดซอย',
    referenceImage: '/assets/aistudio/image-4_a0106e45.png',
    accentHex: '#2563eb',
  },
  {
    id: 'sub_meow_custom',
    name: 'Meow Custom 18"',
    thaiName: 'ตู้ซับแกะสลัก แมวเหมียว 18"',
    category: 'sub',
    price: 2600,
    wattage: 1700,
    size: [0.92, 0.98, 0.98],
    description: 'ตู้พ่นสีระเบิดแกะลายหน้าแมวเหมียว 3D รุ่นลิมิเต็ดสายประกวด',
    referenceImage: '/assets/aistudio/Screenshot_2026-05-15_151613_f986ed7f.png',
    accentHex: '#94a3b8',
  },
  {
    id: 'sub_uacoustic_satuk',
    name: 'U-Acoustic Satuk 18"',
    thaiName: 'ตู้ซับ U-Acoustic สตึก บุรีรัมย์',
    category: 'sub',
    price: 3100,
    wattage: 2000,
    size: [0.94, 1.02, 1.08],
    description: 'ตะแกรงเต็มหน้า 4 ช่อง โลโก้ U-ACOUSTIC แกะข้าง Made in Satuk Buriram',
    referenceImage: '/assets/aistudio/image-2_f1ed33df.png',
    accentHex: '#f8fafc',
  },
  {
    id: 'sub_bandpass_compact',
    name: 'Bandpass Dual-Port 15"',
    thaiName: 'ตู้ซับ Bandpass แนวนอน 15"',
    category: 'sub',
    price: 1950,
    wattage: 1200,
    size: [1.06, 0.68, 0.78],
    description: 'ตู้ซับแนวนอนพอร์ตคู่ ตะแกรงหกเหลี่ยม เสียงนุ่มลึก วางซ้อนง่าย',
    referenceImage: '/assets/aistudio/image-1_63ee37ec.png',
    accentHex: '#475569',
  },
  {
    id: 'sub_ekachai_cinema_18',
    name: 'Ekachai Cinema Vertical Sub 18"',
    thaiName: 'ตู้ซับหนังกลางแปลง เอกชัย ณัฐนันท์ 18"',
    category: 'sub',
    price: 3400,
    wattage: 2200,
    size: [1.06, 1.18, 0.94],
    description: 'ตู้ซับหนังกลางแปลงแนวตั้งช่องลมคู่ซ้าย-ครีบระบายเสียงภายใน โครงไม้พ่นดำดุดัน เบสลอยไกลสไตล์จอหนังกลางแปลง',
    referenceImage: '/assets/aistudio/FB_IMG_1793796030280_cba3289c.jpg',
    accentHex: '#64748b',
  },
  {
    id: 'sub_ekachai_deep_21',
    name: 'Ekachai Deep-Chamber Cinema Sub 21"',
    thaiName: 'ตู้ซับหนังกลางแปลง ช่องลมลึก 21"',
    category: 'sub',
    price: 4200,
    wattage: 2800,
    size: [1.14, 1.24, 1.08],
    description: 'ตู้ซับหนังกลางแปลงรุ่นลึกพิเศษ 21" ดอกคู่ห้องลมเฉียงพร้อมคานคาดแข็งแรง อัดกระเดื่องแน่นลึกสะเทือนทั้งลาน',
    referenceImage: '/assets/aistudio/FB_IMG_1793796036998_e16cd787.jpg',
    accentHex: '#78716c',
  },
  {
    id: 'sub_stom_zombie_21',
    name: 'STOM ZOMBIE 21" Bass Horn',
    thaiName: 'ตู้ซับ STOM ZOMBIE 21"',
    category: 'sub',
    price: 3900,
    wattage: 2600,
    size: [1.26, 0.72, 0.96],
    description: 'ตู้ซับ STOM SOUND SYSTEM รุ่น ZOMBIE 21" ไม้อัดแท้ 18 มม. ขอบเหล็ก 1.2 มม. ตะแกรงรังผึ้งคู่ซ้าย-ขวา โลโก้ปั๊มนูน ZOMBIE',
    referenceImage: '/assets/aistudio/FB_IMG_1793755223751_5e876b24.jpg',
    accentHex: '#84cc16',
  },
  {
    id: 'sub_green_chrome_21',
    name: 'Emerald Chrome-Bar Turbo Sub 21"',
    thaiName: 'ตู้ซับเขียว ตะแกรงสแตนเลส 21"',
    category: 'sub',
    price: 4400,
    wattage: 2900,
    size: [1.28, 0.76, 0.94],
    description: 'ตู้ซับข้างสีเขียวสะท้อนแสง ขอบอะลูมิเนียมเงิน ตะแกรงเส้นสแตนเลสแนวนอนโค้งกลาง พร้อมช่องลมครีบเฉียงด้านล่าง วางซ้อนสวยจัด',
    referenceImage: '/assets/aistudio/FB_IMG_1793755364303_07419264.jpg',
    accentHex: '#22c55e',
  },
  {
    id: 'sub_phitoon_inter_21',
    name: 'PHITOON INTER 21" Triple-Port Sub',
    thaiName: 'ตู้ซับ PHITOON INTER 21"',
    category: 'sub',
    price: 3800,
    wattage: 2500,
    size: [1.28, 0.72, 0.94],
    description: 'ตู้ซับ PHITOON INTER 21" แนวนอนพ่นสีระเบิดหยาบ ช่องลมเปิด 3 ชั้นซ้าย-ขวา เพลทกลางนูนอักษร PHITOON INTER เบสกระแทกจุกอก',
    referenceImage: '/assets/aistudio/FB_IMG_1793842970718_1270be28.jpg',
    accentHex: '#e2e8f0',
  },
  {
    id: 'sub_addnoey_impact_dual_12',
    name: 'Add Noey Dual 12" Impact Sub (กระแทกคู่)',
    thaiName: 'ตู้กระแทกคู่ 12" (เซ็ตแอดเนย)',
    category: 'sub',
    price: 3400,
    wattage: 2200,
    size: [1.68, 0.64, 0.86],
    description: 'ตู้ซับกระแทกคู่ 12 นิ้ว เซ็ตแอดเนย โชว์แม่เหล็กคู่หันหน้าพร้อมโครงหล่ออลูมิเนียม น็อตหกเหลี่ยมเงินรอบกรอบ และช่องพอร์ตกระแทกคู่ตรงกลาง โลโก้ Full SYSTEM',
    referenceImage: '/assets/aistudio/image_c7347828.png',
    accentHex: '#eab308',
  },
  {
    id: 'sub_addnoey_fad_dual_12',
    name: 'Add Noey Dual 12" Fad Bandpass Sub (ตู้ฟาด)',
    thaiName: 'ตู้ฟาด 12" (เซ็ตแอดเนย)',
    category: 'sub',
    price: 3100,
    wattage: 2000,
    size: [1.56, 0.56, 0.78],
    description: 'ตู้ฟาด 12 นิ้ว เซ็ตแอดเนย สูตรหน้าเปิดกลางขอบมน ดอกซับ 12" คู่หันหน้าชนกันในห้องลมพร้อมครีบกั้นกลาง อัดเบสแน่นลึกกระแทกจุกอก',
    referenceImage: '/assets/aistudio/image_c7347828.png',
    accentHex: '#f59e0b',
  },

  // === MIDS (เสียงกลาง) ===
  {
    id: 'mid_nexon_turbo_horn',
    name: 'Nexon Turbo Mid Horn',
    thaiName: 'ปากฮอร์นกลมขาว Nexon Turbo Mid',
    category: 'mid',
    price: 1750,
    wattage: 950,
    size: [0.68, 0.68, 0.62],
    description: 'ฮอร์นกลางไฟเบอร์สีขาวเงา โครงเหล็กกรงสีดำ ปลั๊กเฟส TURBO MID. NEXON พุ่งไกลสุดลาน',
    referenceImage: '/assets/aistudio/IMG_0964_fcd63dc7.png',
    accentHex: '#f8fafc',
  },
  {
    id: 'mid_sa_h514md_horn',
    name: 'SA H-514 MD 21" Mid Horn',
    thaiName: 'ปากฮอร์น 21" SA H-514 MD (เกลียว 2.5")',
    category: 'mid',
    price: 2150,
    wattage: 1150,
    size: [0.74, 0.74, 0.72],
    description: 'ปากฮอร์นกลางแหลม SA Standard Audio H-514 MD ขนาด 21 นิ้ว เกลียว 2.5 นิ้ว โครงเหล็กกรงสี่เหลี่ยมสีดำ พุ่งไกลคมชัด',
    referenceImage: '/assets/aistudio/IMG_0871_ca6f462a.jpeg',
    accentHex: '#e11d48',
  },
  {
    id: 'mid_sa_double_round_horn',
    name: 'SA Double Round Horn Cage 2x21"',
    thaiName: 'ฮอร์นปากกลม SA คู่ ในโครงเหล็ก',
    category: 'mid',
    price: 2650,
    wattage: 1400,
    size: [0.76, 1.38, 0.72],
    description: 'ชุดปากฮอร์นกลมสีขาวเงา SA ซ้อนคู่ 2 ปากในโครงเหล็กสีดำแข็งแรง เสียงกลางแหลมพุ่งไกลคมชัดสไตล์เครื่องไฟชุดใหญ่',
    referenceImage: '/assets/aistudio/Screenshot_2026-11-14-07-09-59-97_f69139cffc4d135a71392e13634f144a_182ace51.jpg',
    accentHex: '#ef4444',
  },
  {
    id: 'mid_tamumi_8inch',
    name: 'TAMUMI 8" Mid-Low Dual',
    thaiName: 'ตู้กลาง-แหลม 8" ตะมุตะมิ (หน้าแดง)',
    category: 'mid',
    price: 1350,
    wattage: 750,
    size: [0.84, 0.42, 0.44],
    description: 'ตู้มิดโล 8" คู่เอียงปีกสีแดงสด พร้อมแหลมจรวดอลูมิเนียมคู่ตรงกลาง เสียงใสจัดจ้าน',
    referenceImage: '/assets/aistudio/image-6_45c6eecc.png',
    accentHex: '#ef4444',
  },
  {
    id: 'mid_line_array',
    name: 'Line Array Dual 12"',
    thaiName: 'ตู้เสียงกลางแขวน Line Array 12" คู่',
    category: 'mid',
    price: 1850,
    wattage: 1000,
    size: [0.96, 0.44, 0.56],
    description: 'เสียงกลางพุ่งไกล คมชัด มีชุดแขวนข้างเหล็กซ้อนโค้งได้',
    accentHex: '#f59e0b',
  },
  {
    id: 'mid_pa_box',
    name: 'Thai PA Mid-High 15"',
    thaiName: 'ตู้เสียงกลาง PA 15" ปากฮอร์น',
    category: 'mid',
    price: 1450,
    wattage: 800,
    size: [0.64, 0.88, 0.58],
    description: 'ตู้เสียงกลางมาตรฐานงานวัด เสียงร้องเด่น ชัดเจนทุกย่านกลาง',
    accentHex: '#38bdf8',
  },
  {
    id: 'mid_horn_stack',
    name: 'Mid-Low Punch Horn 12"',
    thaiName: 'ตู้กลางแหลม ปากแตรกลาง 12"',
    category: 'mid',
    price: 1650,
    wattage: 900,
    size: [0.84, 0.62, 0.72],
    description: 'ตู้กลางปากฮอร์นเสริมมิดโลว์ กระเดื่องตึงแน่น',
    accentHex: '#fb923c',
  },
  {
    id: 'mid_addnoey_midlow_12',
    name: 'Add Noey Midlow 12" Ported Cabinet',
    thaiName: 'ตู้ Midlow 12" (เซ็ตแอดเนย)',
    category: 'mid',
    price: 1450,
    wattage: 850,
    size: [0.42, 0.54, 0.48],
    description: 'ตู้ Midlow 12 นิ้ว เซ็ตแอดเนย หน้าดอก 12" พร้อมดัสท์แคปโลโก้ Full SYSTEM และช่องพอร์ตลมสี่เหลี่ยมด้านล่าง เสริมมิดโลว์กระเดื่องแน่นวางเรียง 4 ใบพอดีฐานกระแทกคู่',
    referenceImage: '/assets/aistudio/image_c7347828.png',
    accentHex: '#eab308',
  },
  {
    id: 'mid_addnoey_martin_8',
    name: 'Add Noey Martin 8" Mid-High Cabinet',
    thaiName: 'ตู้ Martin 8" (เซ็ตแอดเนย)',
    category: 'mid',
    price: 1150,
    wattage: 650,
    size: [0.42, 0.42, 0.38],
    description: 'ตู้ Martin 8 นิ้ว เซ็ตแอดเนย ตู้กลางทรงสี่เหลี่ยมพอร์ตมุม 4 ด้าน ดอก 8" ดัสท์แคปโลโก้ Full SYSTEM เสียงกลางพุ่งคมชัด ซ้อนเรียงบน Midlow 12" ได้พอดี',
    referenceImage: '/assets/aistudio/image_c7347828.png',
    accentHex: '#cbd5e1',
  },

  // === HIGHS / TWEETERS (เสียงแหลม) ===
  {
    id: 'high_bullet_bar',
    name: 'Bullet Super-Tweeter 4x',
    thaiName: 'แผงแหลมจรวดอลูมิเนียม 4 ดอก',
    category: 'high',
    price: 950,
    wattage: 400,
    size: [0.82, 0.26, 0.34],
    description: 'แหลมจรวดหัวอลูมิเนียมเงา 4 ดอก ใสซิบไกลเป็นกิโล',
    accentHex: '#eab308',
  },
  {
    id: 'high_horn_flare',
    name: 'Sectoral Horn Driver',
    thaiName: 'ปากแตรแหลมคอมเพรสชั่นไดรเวอร์',
    category: 'high',
    price: 1150,
    wattage: 500,
    size: [0.74, 0.34, 0.48],
    description: 'ปากฮอร์นกระจายเสียงกว้างพิเศษ สำหรับวางยอดชุดเครื่องเสียง',
    accentHex: '#facc15',
  },

  // === FULL RANGE (ตู้ฟูลเรนจ์) ===
  {
    id: 'full_victory_max_onnut30',
    name: 'Victory Max Onnut 30 Full Range RGB',
    thaiName: 'ตู้ฟูลเรนจ์ VICTORY Max Onnut 30 (ไฟวงแหวนสีรุ้ง)',
    category: 'full_range',
    price: 3800,
    wattage: 2200,
    size: [1.38, 0.48, 0.46],
    description:
      'ตู้ลำโพง Full Range หน้ากากขาวขัดลาย VICTORY · Max Onnut 30 ดอกคู่โลโก้กอริลลา VICTORY พร้อมทวีตเตอร์แปดเหลี่ยมคู่และไฟวงแหวนสีรุ้งวนต่อเนื่อง',
    referenceImage: '/assets/aistudio/Screenshot_20261130_105427_TikTok_68836a40.png',
    accentHex: '#22d3ee',
  },

  // === AMPS (เพาเวอร์แอมป์) ===
  {
    id: 'amp_wartech_1500',
    name: 'Wartech Bipolar 1500',
    thaiName: 'เพาเวอร์แอมป์ Wartech Bipolar 1500',
    category: 'amp',
    price: 3200,
    wattage: 3600,
    size: [0.88, 0.22, 0.68],
    description: 'เพาเวอร์แอมป์สวิตชิ่งคลาส AB พร้อมครีบระบายความร้อนและไฟ VU LED คู่',
    referenceImage: '/assets/aistudio/Screenshot_2026-05-06_004240_37316b63.png',
    accentHex: '#22c55e',
  },
  {
    id: 'amp_wartech_cyber_td',
    name: 'Wartech Cyber TD',
    thaiName: 'เพาเวอร์แอมป์ Wartech Cyber TD',
    category: 'amp',
    price: 4200,
    wattage: 5600,
    size: [0.9, 0.24, 0.72],
    description: 'คลาส TD 2U หน้ากากตะแกรงข้าง จอไฟ LED กลางคู่ พร้อมวอลลุ่มวงแหวนฟ้า',
    referenceImage: '/assets/aistudio/IMG_7262_6c167b21.jpg',
    accentHex: '#06b6d4',
  },
  {
    id: 'amp_aek_ab1800',
    name: 'AEK AB-1800 Class AB',
    thaiName: 'เพาเวอร์แอมป์ AEK AB-1800',
    category: 'amp',
    price: 3100,
    wattage: 3800,
    size: [0.9, 0.28, 0.72],
    description: 'แอมป์ AEK Sound & Light หน้ากากตะแกรงตัว A สุดเอกลักษณ์ พร้อมเบรกเกอร์หน้าเครื่อง',
    referenceImage: '/assets/aistudio/IMG_20260526_214451_983171b6.jpg',
    accentHex: '#ef4444',
  },
  {
    id: 'amp_proeuro_ma3000',
    name: 'Proeuro Tech MA3000',
    thaiName: 'เพาเวอร์แอมป์ Proeuro Tech MA3000',
    category: 'amp',
    price: 3900,
    wattage: 4800,
    size: [0.9, 0.28, 0.74],
    description: 'แอมป์ 3U จอดิจิตอลสีฟ้าแสดงอุณหภูมิ-dB พร้อมหูหิ้วหน้าขนาดใหญ่',
    referenceImage: '/assets/aistudio/IMG_7264_daa75a66.jpg',
    accentHex: '#38bdf8',
  },
  {
    id: 'amp_proeuro_i2000b',
    name: 'PROEUROTECH I-2000B POWERAMP',
    thaiName: 'เพาเวอร์แอมป์ PROEUROTECH I-2000B (2000Wx2 8Ohm)',
    category: 'amp',
    price: 4350,
    wattage: 4000,
    size: [0.90, 0.24, 0.74],
    description:
      'เพาเวอร์แอมป์คลาส TD PROEUROTECH I-2000B ภาคจ่ายไฟหม้อแปลงทอรอยด์ 2000W x 2 @ 8 Ohm (เอไอ-ไพศาล) หน้ากากตะแกรงร่องลมเห็นหม้อแปลงทอรอยด์และฮีตซิงค์ด้านใน จอกลางไฟเขียว-เหลือง-แดงเต้นตามจังหวะเพลง พร้อมเสียงพัดลมสมจริง',
    referenceImage: '/assets/aistudio/gh_fcfb5088.jpg',
    accentHex: '#22c55e',
  },
  {
    id: 'amp_team_audio_4ch',
    name: 'Team Audio PRO 4-CH Class TD',
    thaiName: 'เพาเวอร์แอมป์ Team Audio 4-CH (ไฟ VU 4 แถว)',
    category: 'amp',
    price: 5400,
    wattage: 7600,
    size: [0.92, 0.3, 0.78],
    description:
      'เพาเวอร์แอมป์ 4 แชนแนล Team Audio หน้ากากตะแกรงหกเหลี่ยมคู่เห็นชุดพัดลมด้านใน แถบไฟไซอันด้านซ้าย โลโก้ TEAM แนวตั้ง-แนวนอน ไฟสถานะสีน้ำเงิน 8 ดวง พร้อมจอ LED VU 4 แถวตั้งอิสระ 14 ชั้น เต้นแยกย่าน Sub-Kick / Punch / Mid-Horn / High-Shaker ตามจังหวะเพลง',
    referenceImage: '/assets/aistudio/IMG_0941_36d8e551.jpeg',
    accentHex: '#38bdf8',
  },
  {
    id: 'amp_tdk_td26',
    name: 'TDK TD26 Class TD 18000W',
    thaiName: 'เพาเวอร์แอมป์ TDK TD26 (18000W)',
    category: 'amp',
    price: 5800,
    wattage: 10000,
    size: [0.92, 0.26, 0.76],
    description: 'เพาเวอร์แอมป์คลาส TD ขุมพลัง Bridge 18000W ช่องลมแนวตั้งคู่ อึดทนสายเบสโหด',
    referenceImage: '/assets/aistudio/IMG_0187_1a83b103.png',
    accentHex: '#f97316',
  },
  {
    id: 'amp_royal_k3600',
    name: 'Royal K3600 Power Amp',
    thaiName: 'เพาเวอร์แอมป์ Royal K3600',
    category: 'amp',
    price: 3500,
    wattage: 4200,
    size: [0.9, 0.28, 0.74],
    description: 'หน้าปัดอลูมิเนียมเงินขัดเงา ไฟ VU ทรงตัว V กลางเครื่อง ขับกลางแหลมใสกิ๊ง',
    referenceImage: '/assets/aistudio/Screenshot_20260705_064756_Google_b72794ba.jpg',
    accentHex: '#cbd5e1',
  },
  {
    id: 'amp_nps_pa2000',
    name: 'NPS Nong Sound PA2000',
    thaiName: 'เพาเวอร์แอมป์ NPS หนองซาวด์ PA2000',
    category: 'amp',
    price: 3400,
    wattage: 4000,
    size: [0.9, 0.3, 0.74],
    description: 'แอมป์ระดับตำนานหนังกลางแปลงไทย หน้ากากครีมทองสวิตช์แดง จอ VU เฉียงขวา',
    referenceImage: '/assets/aistudio/Messenger_creation_84228A53-3679-4C23-B0E6-CEABF73A7DFE_1faf9dcb.jpg',
    accentHex: '#fde047',
  },
  {
    id: 'amp_wartech_3600vz',
    name: 'Wartech Micro-Tech 3600VZ',
    thaiName: 'เพาเวอร์แอมป์ Wartech 3600VZ',
    category: 'amp',
    price: 4400,
    wattage: 5400,
    size: [0.9, 0.26, 0.74],
    description: 'ขอบหน้ากากสีเงินคาดดำ โลโก้ส้ม-เขียว WARTECH MICRO-TECH 3600VZ เบสหนักแน่น',
    referenceImage: '/assets/aistudio/a3afc8f405d4754cffd1ed1f1e615886_41a3f5f6.jpg',
    accentHex: '#fb923c',
  },
  {
    id: 'amp_tafn_q10004',
    name: 'TAFN Mega Q-10004 (4-CH)',
    thaiName: 'เพาเวอร์แอมป์ TAFN Mega Q-10004 (4CH)',
    category: 'amp',
    price: 4800,
    wattage: 6200,
    size: [0.9, 0.26, 0.74],
    description: 'เพาเวอร์แอมป์ 4 แชนแนล หน้ากากเทาเมทัลลิก ปรับแยก CH1–CH4 อิสระครบชุด',
    referenceImage: '/assets/aistudio/df35fe454af629df07bcc20e3e5f61c0_7c3900e1.png',
    accentHex: '#60a5fa',
  },
  {
    id: 'amp_heritage_ha6500',
    name: 'Heritage HA-6500 Gen.11 (4-CH)',
    thaiName: 'เพาเวอร์แอมป์ Heritage HA-6500 Gen.11',
    category: 'amp',
    price: 5600,
    wattage: 7200,
    size: [0.92, 0.34, 0.78],
    description: 'แท่นใหญ่ 4U 4 แชนแนล ช่องลมเฉียงคู่ จอไฟ VU 4 แถวสูงเด่น ตัวท็อปงานรถแห่',
    referenceImage: '/assets/aistudio/487239459_1143196897607128_1247884124409880108_n_205f190a.png',
    accentHex: '#22c55e',
  },
  {
    id: 'amp_heritage_ha3600',
    name: 'Heritage HA-3600 Gen.11 (4-CH)',
    thaiName: 'เพาเวอร์แอมป์ Heritage HA-3600 Gen.11',
    category: 'amp',
    price: 4600,
    wattage: 5800,
    size: [0.92, 0.32, 0.76],
    description: 'แอมป์ 4CH ตระกูล Gen.11 ไฟวงแหวนปุ่มสีฟ้า-เขียว จอ VU 4 แถว ขับกลางแหลมสุดคม',
    referenceImage: '/assets/aistudio/486765025_1142381884355296_8102435721938687284_n_49c89dcf.png',
    accentHex: '#3b82f6',
  },
  {
    id: 'amp_heritage_85k_pro',
    name: 'Heritage 8.5K PRO Flagship',
    thaiName: 'เพาเวอร์แอมป์ Heritage 8.5K PRO',
    category: 'amp',
    price: 6200,
    wattage: 8500,
    size: [0.94, 0.36, 0.8],
    description: 'เรือธง 4U 2 แชนแนล 8.5K PRO กำลังขับมหาศาล จอไฟ VU คู่สูงพร้อมปุ่ม MUTE แดง',
    referenceImage: '/assets/aistudio/565310869_1306822294577920_5671791667067336553_n_443bb6e1.png',
    accentHex: '#f59e0b',
  },
  {
    id: 'amp_wartech_8000rms',
    name: 'WARTECH 8000RMS Class TD',
    thaiName: 'เพาเวอร์แอมป์ WARTECH 8000RMS',
    category: 'amp',
    price: 5900,
    wattage: 8000,
    size: [0.92, 0.28, 0.76],
    description: 'เพาเวอร์แอมป์ 3U รุ่นใหญ่ WARTECH 8000RMS หูจับไฟเส้น LED สีฟ้าคู่ จอ VU 12 ชั้นตามจังหวะกระเดื่อง',
    referenceImage: '/assets/aistudio/images__24__8be28db5.jpeg',
    accentHex: '#38bdf8',
  },
  {
    id: 'amp_wartech_5000rms',
    name: 'WARTECH 5000RMS Pro Amp',
    thaiName: 'เพาเวอร์แอมป์ WARTECH 5000RMS',
    category: 'amp',
    price: 4500,
    wattage: 5000,
    size: [0.9, 0.26, 0.74],
    description: 'แอมป์รุ่นยอดนิยม WARTECH 5000RMS หูจับโค้งคาดเส้นแดง ช่องลมบน-ล่าง ไฟ LED คู่เต้นตามเบส',
    referenceImage: '/assets/aistudio/images__25__bde50644.jpeg',
    accentHex: '#ef4444',
  },
  {
    id: 'amp_wartech_3600rms',
    name: 'WARTECH BIPOLAR 3600 RMS',
    thaiName: 'เพาเวอร์แอมป์ WARTECH BIPOLAR 3600 RMS',
    category: 'amp',
    price: 4200,
    wattage: 3600,
    size: [0.90, 0.25, 0.74],
    description:
      'เพาเวอร์แอมป์ WARTECH POWERAMP TRANSISTOR BIPOLAR 3600 RMS by K.ENGINEER หน้าดำร่องลมบน-ล่าง สวิตช์ POWER ไฟแดง พร้อมไฟ VU คู่เขียว-แดง และไฟ PROTEC เขียว-แดงเต้นตามจังหวะเพลง',
    referenceImage: '/assets/aistudio/Screenshot_20261208_124627_TikTok_049bba7a.png',
    accentHex: '#f97316',
  },
  {
    id: 'amp_dv_88d_3500w',
    name: 'DV-88D 3500watts Class-D',
    thaiName: 'เพาเวอร์แอมป์ Class-D DV-88D 3500watts',
    category: 'amp',
    price: 2950,
    wattage: 3500,
    size: [0.84, 0.14, 0.44],
    description: 'เพาเวอร์แอมป์ Class-D 3500W ซิงค์ครีบดำยาวตลอดแท่น หัวท้ายอลูมิเนียมเงิน พร้อมไฟหน้าแท่นตามกระเดื่อง',
    referenceImage: '/assets/aistudio/images__26__b8acbad4.jpeg',
    accentHex: '#94a3b8',
  },
  {
    id: 'amp_praditcharoen_fet1000a',
    name: 'Praditcharoen FET-1000A Gold Series',
    thaiName: 'เพาเวอร์แอมป์ Praditcharoen FET-1000A',
    category: 'amp',
    price: 3600,
    wattage: 2000,
    size: [0.9, 0.26, 0.72],
    description: 'เพาเวอร์แอมป์ประดิษฐ์เจริญซาวด์ Gold Series รุ่น FET-1000A หน้าทองคลาสสิก ปุ่ม MASTER VOL กลาง พร้อมจอ LED Indicator Level Meter คู่',
    referenceImage: '/assets/aistudio/Screenshot_20261128_205039_Google_86d3192e.png',
    accentHex: '#eab308',
  },
  {
    id: 'amp_praditcharoen_turbo5500',
    name: 'Praditcharoen TURBO 5500',
    thaiName: 'เพาเวอร์แอมป์ ประดิษฐ์เจริญซาวด์ TURBO 5500',
    category: 'amp',
    price: 5600,
    wattage: 7200,
    size: [0.92, 0.30, 0.76],
    description:
      'เพาเวอร์แอมป์ ประดิษฐ์เจริญซาวด์ รุ่น TURBO 5500 แท่น 4U หน้าอลูมิเนียมเงินขัดลาย มือจับโครเมียมคู่ ตะแกรงช่องลม 4 ชั้น ปุ่มวอลลุ่ม CH1/CH2 คู่ พร้อมจอไฟขีดเดียว Peak Level Indicator กลางแท่นเด้งตามจังหวะเพลง',
    accentHex: '#ef4444',
  },
  {
    id: 'amp_chatri_sound_h',
    name: 'Chatri Sound C-9000 (Horizontal)',
    thaiName: 'เพาเวอร์แอมป์ ชาตรีซาวด์ (แนวนอน)',
    category: 'amp',
    price: 5600,
    wattage: 7200,
    size: [0.88, 0.22, 0.68],
    description: 'เพาเวอร์แอมป์ ชาตรี ซาวด์ (Chatri Sound) รุ่นแนวนอน แผงหน้าช่องลมตะแกรงตั้ง แถบเฉียงโลโก้ CR ไฟ VU Peak Hold เขียว-แดงสว่างตามจังหวะเพลง',
    referenceImage: '/assets/aistudio/Screenshot_20261129_205838_Google_d3672f3e.png',
    accentHex: '#10b981',
  },
  {
    id: 'amp_chatri_sound_v',
    name: 'Chatri Sound C-9000 (Vertical)',
    thaiName: 'เพาเวอร์แอมป์ ชาตรีซาวด์ (แนวตั้ง)',
    category: 'amp',
    price: 5600,
    wattage: 7200,
    size: [0.24, 0.78, 0.68],
    description: 'เพาเวอร์แอมป์ ชาตรี ซาวด์ (Chatri Sound) รุ่นแนวตั้งตั้งพื้น ไฟสถานะน้ำเงิน แถบเฉียงโลโก้ CR พร้อมไฟ VU Peak Hold เขียว-แดงสว่างตามจังหวะเพลง',
    referenceImage: '/assets/aistudio/Screenshot_20261129_205821_Google_dfcdd973.png',
    accentHex: '#06b6d4',
  },
  {
    id: 'amp_qsound_6500w',
    name: 'Q SOUND 6500W MARATHON High Current',
    thaiName: 'เพาเวอร์แอมป์ คิวซาวด์ Q SOUND 6500W MARATHON',
    category: 'amp',
    price: 5800,
    wattage: 6500,
    size: [0.92, 0.30, 0.78],
    description: 'เพาเวอร์แอมป์ คิวซาวด์ (Q SOUND HIGH CURRENT 6500W MARATHON) รุ่นใหญ่ 4U หูจับคู่ โลโก้ไฟกลางสีส้มแดง พร้อมไฟขีดเดี่ยว Peak Level Indicator เด้งตามจังหวะเบส',
    referenceImage: '/assets/aistudio/Screenshot_20261201_120026_Google_5973362d.png',
    accentHex: '#f59e0b',
  },
  {
    id: 'amp_taramps_hv160000',
    name: 'Taramps HV 160.000 (Class D Monoblock)',
    thaiName: 'เพาเวอร์แอมป์ Taramps HV 160.000 (160,000W RMS)',
    category: 'amp',
    price: 24900,
    wattage: 160000,
    size: [1.24, 0.22, 0.58],
    description: 'เพาเวอร์แอมป์คลาส D โมโนบล็อก (1 แชนเนล) High Voltage ระดับแข่งขัน กำลังขับสูงสุด 160,000W RMS ตัวถังอลูมิเนียมครีบระบายความร้อน แถบแดง-ดำโลโก้ Taramps พัดลมคู่หมุนจริง ช่องต่อ Speaker +/- และไฟสถานะ HV / ON / CLIPPING / PROTECTION',
    referenceImage: '/assets/aistudio/HV-160.000-0.5-Ohm-2_9adf9ed8.jpg',
    accentHex: '#ef4444',
  },
  {
    id: 'amp_rack_4u',
    name: 'Touring Amp Rack 4U',
    thaiName: 'แร็คแอมป์ + ครอสโอเวอร์ 4U',
    category: 'amp',
    price: 4900,
    wattage: 6400,
    size: [0.92, 0.72, 0.76],
    description: 'แร็คไม้ขอบอลูมิเนียมบรรจุเพาเวอร์แอมป์คู่และปลั๊กไฟพร้อมลุยงานวัด',
    accentHex: '#10b981',
  },

  // === OTHER / MIC RACKS & PRE-AMPS (ไมค์ลอย / ปรีมิกซ์) ===
  {
    id: 'other_soundvision_su990d',
    name: 'Soundvision SU-990D Mic Rack',
    thaiName: 'แร็คไมค์ลอย Soundvision SU-990D (4 เสา)',
    category: 'other',
    price: 2200,
    wattage: 200,
    size: [0.84, 0.42, 0.56],
    description: 'แร็คไมค์ลอย UHF คู่ในกล่องแร็คอลูมิเนียม เสาอากาศสูง 4 เสา จอ LCD น้ำเงินคู่',
    referenceImage: '/assets/aistudio/images_2_173f252f.jpg',
    accentHex: '#38bdf8',
  },
  {
    id: 'other_microtech_mt777s',
    name: 'Micro Tech MT-777S Rack Case',
    thaiName: 'แร็คไมค์ลอย Micro Tech MT-777S + ลิ้นชัก',
    category: 'other',
    price: 2600,
    wattage: 250,
    size: [0.86, 0.58, 0.6],
    description: 'กล่องแร็ค 4U พร้อมเครื่องรับไมค์ลอย MT-777S เสา 4 ต้น + ลิ้นชักเก็บไมค์มีกุญแจล็อก',
    referenceImage: '/assets/aistudio/k8_9794874d.jpg',
    accentHex: '#60a5fa',
  },
  {
    id: 'other_heritage_h2020',
    name: 'Heritage H2020 Control Amplifier',
    thaiName: 'ปรีมิกซ์ Heritage H2020 (คุมซับ-กลาง-แหลม)',
    category: 'other',
    price: 2900,
    wattage: 350,
    size: [0.9, 0.28, 0.62],
    description: 'ปรีมิกซ์แยกความถี่ H2020 ช่องไมค์ 6 ช่อง + ปุ่มแยก SUB / MID / HORN / HIGH ครบมือ',
    referenceImage: '/assets/aistudio/image-5_fb32c67c.png',
    accentHex: '#3b82f6',
  },
  {
    id: 'other_suttirax_precross',
    name: 'Suttirax Sound Pre-Crossover 4-Way',
    thaiName: 'ปรีครอส ระบบเสียงสุดที่รักซาวด์ (Suttirax Sound)',
    category: 'other',
    price: 3800,
    wattage: 450,
    size: [0.92, 0.22, 0.56],
    description: 'ปรีครอสแยกความถี่ 4 ทาง ระบบเสียงสุดที่รักซาวด์ (suttirax sound Tel:083-0879509) สวิตช์โยกสีน้ำเงิน/เหลือง/แดง/ขาว 12 ปุ่มปรับ ไฟ Power สีชมพูม่วง พร้อมไฟ VU เขียว-แดงแบบไฟน้ำขีดเดียวตามจังหวะเพลงสไตล์ Q Sound',
    referenceImage: '/assets/aistudio/Screenshot_20261219_213452_Facebook_9a8d6d6e.png',
    accentHex: '#f97316',
  },

  // === DECORATIONS (ของตกแต่ง & ไฟเวที) ===
  {
    id: 'deco_led_par_stage',
    name: 'A-URANUS LED Stage Par RDM',
    thaiName: 'ไฟเวที LED เปลี่ยนสีสว่าง (Par RDM)',
    category: 'decorations',
    price: 1200,
    wattage: 350,
    size: [0.46, 0.48, 0.34],
    description: 'ไฟพาร์เวที LED 36 ดวง พร้อมขาตั้งคู่ สว่างจัดจ้าน ผสมสีและเปลี่ยนสีวนลื่นไหลตั้งได้ทั้งในโกดังและลานงาน',
    referenceImage: '/assets/aistudio/th-11134207-81ztc-mr1g3nzosidd5a_4e43cf09.jpeg',
    accentHex: '#22c55e',
  },
  {
    id: 'deco_moving_beam',
    name: 'Mini Moving Head Beam Light',
    thaiName: 'ไฟบีม Moving Head หมุนส่ายเปลี่ยนสี',
    category: 'decorations',
    price: 2200,
    wattage: 500,
    size: [0.44, 0.68, 0.40],
    description: 'ไฟบีมหัวส่าย Moving Head จอดิจิทัล หมุนแพน-ทิลท์ไปมาต่อเนื่องพร้อมลำแสงบีมเปลี่ยนสีวนตลอดเวลา',
    referenceImage: '/assets/aistudio/images__23__edb4aff4.jpeg',
    accentHex: '#f59e0b',
  },
  {
    id: 'deco_outdoor_cinema_screen',
    name: 'Outdoor Cinema Screen + Thai Flag',
    thaiName: 'จอหนังกลางแปลงพร้อมธงชาติไทยสะบัด',
    category: 'decorations',
    price: 4800,
    wattage: 800,
    size: [5.4, 3.9, 1.65],
    description: 'จอหนังกลางแปลงโครงเหล็กทรัสต์พร้อมเชือกขึงสมอบก อัปโหลดภาพขึ้นจอเองได้ (เฉพาะเจ้าของจอ) และเสาธงชาติไทยสะบัดพลิ้วตามลม',
    referenceImage: '/assets/aistudio/Screenshot_2026-07-05_172842_09fd3b17.png',
    accentHex: '#ef4444',
  },
  {
    id: 'deco_thai_flag',
    name: 'Waving Thai National Flag Pole',
    thaiName: 'เสาธงชาติไทยสะบัดพลิ้ว (ธงไตรรงค์)',
    category: 'decorations',
    price: 900,
    wattage: 0,
    size: [0.9, 4.2, 0.9],
    description: 'เสาธงสเตนเลสฐานปูนหัวทองเหลือง ประดับธงชาติไทยไตรรงค์ผ้าพลิ้วสะบัดตามแรงลมจริง',
    referenceImage: '/assets/aistudio/Screenshot_2026-07-05_172842_09fd3b17.png',
    accentHex: '#2563eb',
  },
  {
    id: 'deco_folding_x_table',
    name: 'Folding X-Truss Sound Table',
    thaiName: 'โต๊ะพับขาไขว้ X-Stand วางแอมป์ / มิกเซอร์',
    category: 'decorations',
    price: 1100,
    wattage: 0,
    size: [1.38, 0.88, 0.66],
    description: 'โต๊ะวางเครื่องเสียงพับได้หน้าปูพรมดำ ขาโครงเหล็กชุบโครเมียมไขว้ X-Brace พร้อมยางรองพื้น 6 จุด',
    referenceImage: '/assets/aistudio/images__27__bb9dee9a.jpeg',
    accentHex: '#cbd5e1',
  },
  {
    id: 'deco_truss_stage_stairs',
    name: 'Modular Aluminum Truss Stage Platform (with 4-Step Stairs)',
    thaiName: 'ฐานเวทีอะลูมิเนียมทรัสต์พร้อมบันได 4 ขั้น',
    category: 'decorations',
    price: 6800,
    wattage: 0,
    size: [4.0, 0.72, 2.5],
    description:
      'ฐานเวทีคอนเสิร์ตอะลูมิเนียมทรัสต์แบบโมดูลาร์ หน้าเวทีแผ่นกันลื่นสีดำแบ่งตาราง 4x2 ขอบเฟรมอะลูมิเนียมเงิน ขากากบาททรัสต์พร้อมจานปรับระดับและบันไดทางขึ้น 4 ขั้น (วางตู้ซับ-แอมป์บนเวทีและยืดขนาด X/Y/Z ได้)',
    referenceImage: '/assets/aistudio/___________1__2f848d70.webp',
    accentHex: '#cbd5e1',
    stretchable: true,
  },
  {
    id: 'deco_folding_x_stage',
    name: 'Portable Folding X-Brace Stage Platform',
    thaiName: 'ฐานเวทีพับได้ขาไขว้ X-Brace (Riser)',
    category: 'decorations',
    price: 3900,
    wattage: 0,
    size: [2.6, 0.64, 1.35],
    description:
      'ฐานเวทีพับได้อเนกประสงค์ หน้าเวทีสีดำด้านเรียบหรู โครงขาอะลูมิเนียมเรียวบางพร้อมกากบาทพับ X-Brace น้ำหนักเบา (วางเครื่องเสียงบนเวทีและยืดขนาด X/Y/Z ได้)',
    referenceImage: '/assets/aistudio/images__30__a09c7f80.jpeg',
    accentHex: '#94a3b8',
    stretchable: true,
  },
  {
    id: 'deco_vu_tick_tower',
    name: '12-Tick Drum & Bass LED Tower',
    thaiName: 'ไฟนับขีดตามจังหวะกลอง-เบส (12 ขีด)',
    category: 'decorations',
    price: 850,
    wattage: 0,
    size: [0.56, 1.85, 0.40],
    description: 'เสาไฟนับขีด LED 12 ระดับ (เขียว-ทอง-แดง) ตรวจจับเฉพาะเสียงตีกลองและเบสล้วน ตัดเสียงร้องและดนตรีแหลมออกทั้งหมด',
    accentHex: '#22c55e',
  },
  {
    id: 'deco_single_tick_bar',
    name: 'Single Solo Beat Bar LED',
    thaiName: 'ไฟขีดเดียวเดี่ยวตามจังหวะกลอง-เบส',
    category: 'decorations',
    price: 650,
    wattage: 0,
    size: [0.92, 0.26, 0.24],
    description: 'ไฟนีออนขีดเดียวเดี่ยวๆ ตั้งพื้นหรือวางบนตู้แร็ค กะพริบตามจังหวะตีกลองกระเดื่องและเบสล้วน ไม่มีเสียงร้องปน',
    accentHex: '#00e5ff',
  },
  {
    id: 'deco_praditcharoen_pm2009',
    name: 'Praditcharoen P.M.2009 Pre-Amp (Peak Hold)',
    thaiName: 'ปรีแอมป์ Praditcharoen P.M.2009 (ไฟขีดเดียว Peak Hold)',
    category: 'decorations',
    price: 2400,
    wattage: 0,
    size: [0.92, 0.34, 0.56],
    description: 'ปรีแอมป์ครอสโอเวอร์ Praditcharoen P.M.2009 4G Slide Control หมวดของตกแต่ง จอไฟขีดเดียว Peak Level Indicator (Peak Hold) แยกตอบสนอง 4 แถบ: LO กลอง-เบส, ML ดนตรี, MH เสียงร้อง-ไมค์, HI เสียงเขย่าดนตรี',
    referenceImage: '/assets/aistudio/Screenshot_20261128_205154_Google_66aeecc2.png',
    accentHex: '#38bdf8',
  },
  {
    id: 'deco_aeksound_fir26',
    name: 'AEKSOUND FIR26 Digital Processor',
    thaiName: 'ครอสโอเวอร์ดิจิทัล AEKSOUND FIR26 (ไฟจังหวะ)',
    category: 'decorations',
    price: 2400,
    wattage: 0,
    size: [0.92, 0.14, 0.44],
    description: 'เครื่องปรุงเสียงดิจิทัล AEKSOUND FIR26 หมวดของตกแต่ง หน้าจอ LCD เรืองแสงพร้อมไฟระดับสัญญาณ INPUT A/B และ OUTPUT 1-6 เต้นตามย่านเสียงเพลง',
    referenceImage: '/assets/aistudio/FB_IMG_1794202793104_ed607d27.jpg',
    accentHex: '#38bdf8',
  },
  {
    id: 'deco_aek_pla225',
    name: 'AEK Sound PLA 225 Rack Power Plug',
    thaiName: 'ปลั๊กไฟแร็ค AEK Sound รุ่น PLA 225',
    category: 'decorations',
    price: 1100,
    wattage: 0,
    size: [0.92, 0.14, 0.36],
    description: 'ปลั๊กไฟติดแร็ค AEK Sound รุ่น PLA 225 หมวดของตกแต่ง หน้ากากตะแกรงแดง-เหลือง โลโก้ AEK พร้อมเมนเบรกเกอร์ฟ้าและช่องปลั๊กด้านหลัง 8 ช่อง (CH1-CH8)',
    referenceImage: '/assets/aistudio/rn_image_picker_lib_temp_f31f5384-80aa-4b7b-862f-51b1390a5097_b4fed930.jpg',
    accentHex: '#f59e0b',
  },
  {
    id: 'deco_white_crowd_barrier',
    name: 'White Steel Crowd Control Barrier (Mojo Style)',
    thaiName: 'แผงกั้นจราจร/ฝูงชนสีขาว (ทรงโมโจไม่มีล้อ)',
    category: 'decorations',
    price: 550,
    wattage: 0,
    size: [2.25, 1.08, 0.54],
    description: 'แผงกั้นฝูงชนและจราจรท่อเหล็กทำสีขาวแบบไม่มีล้อ ขอบโค้งบน ซี่แนวตั้ง 7 ซี่ ขาตั้งโค้งรูปตัว U/L เชื่อมค้ำแข็งแรง พร้อมขอเกี่ยวด้านข้างสำหรับต่อพ่วงหลายแผง',
    referenceImage: '/assets/aistudio/image0_1a0b28f2.jpg',
    accentHex: '#e2e8f0',
  },
  {
    id: 'deco_led_marquee_sign',
    name: 'RGB LED Scrolling Marquee Sign',
    thaiName: 'ป้ายตัวอักษรไฟวิ่ง LED สีรุ้ง',
    category: 'decorations',
    price: 3800,
    wattage: 0,
    size: [3.4, 0.92, 0.22],
    description:
      'ป้ายตัวอักษรไฟวิ่ง LED แผงดำขอบอะลูมิเนียมเงิน ใส่ข้อความได้ตามต้องการ (ไม่เกิน 24 ตัวอักษร) พร้อมไฟวิ่งสีรุ้งและขอบไฟกระพริบ RGB',
    referenceImage: '/assets/aistudio/IMG_0833_e349e983.jpeg',
    accentHex: '#22c55e',
  },
  {
    id: 'deco_nexon_wartech_neon_sign',
    name: 'Nexon Wartech 3D Neon Sign',
    thaiName: 'ป้ายไฟ Nexon Wartech (ตัวอักษร 3D เรืองแสง)',
    category: 'decorations',
    price: 3600,
    wattage: 0,
    size: [2.8, 1.32, 0.24],
    description:
      'ป้ายไฟอะคริลิก 3D NEXON WARTECH ตัวอักษร NE-ON สีขาวสว่าง ตัว X ปีกคู่สีแดงเรืองแสงพาดยาว และอักษร WARTECH สีเหลืองทองเปล่งประกายส้มตามจังหวะเพลง',
    referenceImage: '/assets/aistudio/image_286c7f53.png',
    accentHex: '#ef4444',
    stretchable: true,
  },
  {
    id: 'deco_aek_sound_3d_sign',
    name: 'AEK Sound & Light 3D Neon Sign',
    thaiName: 'ป้ายไฟ AEK Sound & Light (3D เรืองแสง)',
    category: 'decorations',
    price: 3800,
    wattage: 0,
    size: [3.2, 1.85, 0.28],
    description:
      'ป้ายไฟอะคริลิก 3D AEK Sound & Light ฉากหลังวงรีดำขอบโลหะเงา วงแหวนและริ้วเปลวไฟสีเหลือง-ส้มโอบด้านซ้าย ตัวอักษรเอียง 3 มิติขอบโครเมียม A (เหลือง) E (ส้ม) K (แดง) พร้อมคำว่า Sound & Light เรืองแสงตามจังหวะเพลง',
    referenceImage: '/assets/aistudio/images__32__e5b8635f.jpeg',
    accentHex: '#facc15',
    stretchable: true,
  },
  {
    id: 'deco_neon_sign_chanchai_wartech',
    name: 'Chanchai Wartech Neon Sign (Green)',
    thaiName: 'ป้ายข้อความไฟ "ชาญชัย วอร์เทค" (สีเขียวนีออน)',
    category: 'decorations',
    price: 3200,
    wattage: 0,
    size: [3.6, 0.96, 0.24],
    description:
      'ป้ายข้อความไฟนีออนบนโครงทรัสอลูมิเนียม "ชาญชัย วอร์เทค" ตัวอักษรดำขอบท่อนีออนสีเขียวสว่างเจิดจ้า พร้อมไฟเรืองแสงตามจังหวะเพลง',
    referenceImage: '/assets/aistudio/Screenshot_20261220_111138_TikTok_96b0154c.png',
    accentHex: '#22ff4a',
    stretchable: true,
  },
  {
    id: 'deco_neon_sign_film_fourth',
    name: 'Film & Fourth Neon Sign (Purple/Blue)',
    thaiName: 'ป้ายข้อความไฟ "★ ฟิล์ม & โฟร์ท ★" (ม่วง-น้ำเงินนีออน)',
    category: 'decorations',
    price: 3500,
    wattage: 0,
    size: [3.8, 1.02, 0.26],
    description:
      'ป้ายข้อความไฟนีออนบนโครงทรัส "★ ฟิล์ม & โฟร์ท ★" อักษรม่วงขอบขาวนีออนสว่าง พร้อมดาว 5 แฉกและเครื่องหมาย & สีน้ำเงินขอบขาว และไฟส่องขึ้นสีชมพูขาวด้านล่าง',
    referenceImage: '/assets/aistudio/Screenshot_20261220_110611_TikTok_903b28d5.png',
    accentHex: '#c084fc',
    stretchable: true,
  },
  {
    id: 'deco_neon_sign_wairun_furniture',
    name: 'Wairun Furniture Neon Sign (Pink/Green)',
    thaiName: 'ป้ายข้อความไฟ "วัยรุ่น เฟอร์นิเจอร์" (ชมพู-เขียวนีออน)',
    category: 'decorations',
    price: 3600,
    wattage: 0,
    size: [4.2, 0.96, 0.26],
    description:
      'ป้ายข้อความไฟนีออนทรงเอียงบนโครงทรัส "วัยรุ่น เฟอร์นิเจอร์" แบ่ง 2 สี คำว่า "วัยรุ่น" ชมพูฮอตพิงก์ขอบขาว และ "เฟอร์นิเจอร์" เขียวมรกตขอบนีออนสว่างตามจังหวะเพลง',
    referenceImage: '/assets/aistudio/Screenshot_20261220_110720_TikTok_f9dce274.png',
    accentHex: '#f472b6',
    stretchable: true,
  },
  {
    id: 'deco_ugy25ks_generator',
    name: 'UGY25KS Silent Diesel Generator',
    thaiName: 'เครื่องปั่นไฟ UGY25KS (มีเสียง+ควันท่อตามเบส)',
    category: 'decorations',
    price: 4200,
    wattage: 0,
    size: [1.56, 1.06, 0.84],
    description: 'เครื่องปั่นไฟดีเซล UGY25KS ตู้เก็บเสียงสีฟ้าอมเขียว-เทา อิงเครื่องไฟจริง มีเสียงเครื่องยนต์ปั่นไฟรอบตัวและควันดำพุ่งจากท่อไอเสียตามความหนักของเบส',
    referenceImage: '/assets/aistudio/IMG_0870_d357dd36.webp',
    accentHex: '#06b6d4',
  },
  // === RAINBOW BEAT-REACTIVE LED STAGE LIGHTS (ไฟตามจังหวะสีรุ้ง) ===
  {
    id: 'deco_butterfly_rainbow_led',
    name: 'Butterfly Bat-Wing Rainbow Beat LED',
    thaiName: 'ไฟผีเสื้อ LED ตามจังหวะสีรุ้ง',
    category: 'decorations',
    price: 2600,
    wattage: 0,
    size: [1.18, 0.90, 0.18],
    description: 'แผงไฟผีเสื้อปีกค้างคาวกรอบดำ ขอบปีกชมพู-แดงพร้อมเส้นลำแสงสีรุ้งกระจายจากกลางแผง เต้นกะพริบตามจังหวะเบสและดนตรี',
    referenceImage: '/assets/aistudio/Screenshot_20261122_235850_TikTok_58879155.png',
    accentHex: '#ec4899',
  },
  {
    id: 'deco_horizontal_rainbow_led',
    name: 'Horizontal Radial Spoke Rainbow LED',
    thaiName: 'ไฟแนวนอน LED แฉกสีรุ้งตามจังหวะ',
    category: 'decorations',
    price: 3200,
    wattage: 0,
    size: [2.10, 0.72, 0.18],
    description: 'แผงไฟแนวนอนขนาดใหญ่ วงแหวน LED คู่ตรงกลางพร้อมเส้นลำแสงกางซ้าย-ขวา เต้นไล่เฉดสีรุ้งตามจังหวะเสียงเพลง',
    referenceImage: '/assets/aistudio/Screenshot_20261122_235828_TikTok_956bb18a.png',
    accentHex: '#38bdf8',
  },
  {
    id: 'deco_rainbow_starburst_bar',
    name: 'Rainbow Starburst Wheel LED Panel',
    thaiName: 'ไฟแฉกดาวกระจาย LED สีรุ้งตามจังหวะ',
    category: 'decorations',
    price: 2900,
    wattage: 0,
    size: [1.24, 1.24, 0.18],
    description: 'แผงไฟดาวกระจาย 16 แฉกทรงกลมบนเฟรมเวที ไล่คลื่นสีรุ้งหมุนวนและระเบิดแสงตามจังหวะกระเดื่องเบส',
    accentHex: '#f59e0b',
  },
  {
    id: 'deco_rainbow_equalizer_wall',
    name: '16-Band Rainbow Spectrum LED Wall',
    thaiName: 'แผงไฟ EQ สเปกตรัม 16 แถวสีรุ้งตามจังหวะ',
    category: 'decorations',
    price: 3400,
    wattage: 0,
    size: [1.68, 0.96, 0.20],
    description: 'แผงไฟอีควอไลเซอร์ 16 คอลัมน์สีรุ้งเต็มแผง กระโดดขึ้นลงเรียลไทม์ตามคลื่นเสียง Sub, Mid และ High',
    accentHex: '#22d3ee',
  },
  {
    id: 'deco_rainbow_laser_scanner',
    name: 'Quad-Head Rainbow Scanner Truss Bar',
    thaiName: 'ไฟบาร์สแกน 4 หัวลำแสงสีรุ้งตามจังหวะ',
    category: 'decorations',
    price: 2800,
    wattage: 0,
    size: [1.14, 0.44, 0.34],
    description: 'ชุดไฟสแกนบีม 4 หัวพร้อมคานแขวน ยิงลำแสงสีรุ้งส่ายซ้าย-ขวาและสลับสีตามจังหวะเพลง',
    accentHex: '#a855f7',
  },
  // === RAHAM PRO SPEAKERS — ANIMATED 3D DRIVERS (ดอกลำโพงขยับได้) ===
  {
    id: 'deco_driver_kingkong_tweeter',
    name: 'RAHAM Super Hi-Tweeter KINGKONG 156x20',
    thaiName: 'ดอกทวีตเตอร์แหลมจาน KINGKONG 156x20',
    category: 'decorations',
    price: 750,
    wattage: 0,
    size: [0.30, 0.30, 0.24],
    description: 'แหลมจาน Super Hi-Tweeter วอยซ์ 62mm แม่เหล็ก 156x20mm หัวเฟสปลั๊กโครเมียมเงา ขยับตามจังหวะแหลม',
    referenceImage: '/assets/aistudio/43fb582f21f0d44d24dfcc65db5c75b7_62ba16c5.webp',
    accentHex: '#e2e8f0',
  },
  {
    id: 'deco_driver_12_ndl76',
    name: 'RAHAM 12" NDL76 Neodymium',
    thaiName: 'ดอกลำโพง 12" NDL76 แม่เหล็กนีโอดิเมียม',
    category: 'decorations',
    price: 2350,
    wattage: 0,
    size: [0.42, 0.44, 0.30],
    description: 'ดอก 12 นิ้ว แม่เหล็ก Neodymium น้ำหนักเบา วอยซ์ 3 นิ้ว โครงดำก้านคู่ ขยับพลิ้วตามจังหวะ',
    referenceImage: '/assets/aistudio/70396eddd9d9b42ce2de91abbcd845a4_defaf615.webp',
    accentHex: '#94a3b8',
  },
  {
    id: 'deco_driver_12_honey_ml800',
    name: 'RAHAM 12" HONEY ML800 200x20',
    thaiName: 'ดอกลำโพง 12" HONEY ML800 (200x20mm)',
    category: 'decorations',
    price: 1950,
    wattage: 0,
    size: [0.42, 0.44, 0.30],
    description: 'ดอกมิดโลว์ 12 นิ้ว แม่เหล็ก 200x20mm 1 ชั้น วอยซ์ 3 นิ้ว 800W MAX โครงหล่อดำ',
    referenceImage: '/assets/aistudio/cf0194f11aea161caf4ba28458b95233_e42b4370.webp',
    accentHex: '#f59e0b',
  },
  {
    id: 'deco_driver_12_aunew_midlow',
    name: 'RAHAM 12" AUNEW MID LOW 180x25',
    thaiName: 'ดอกลำโพง 12" AUNEW MID LOW (ส้มปัดเงา)',
    category: 'decorations',
    price: 3900,
    wattage: 0,
    size: [0.42, 0.44, 0.30],
    description: 'ดอกมิดโลว์ 12 นิ้ว โครงหล่อส้มก้านร่องปัดเงา แม่เหล็ก 180x25mm วอยซ์ 3 นิ้ว 500W',
    referenceImage: '/assets/aistudio/867cf98532fb06816c6e6c59f489c0fe_91f53fe9.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_12_new_alpha',
    name: 'RAHAM 12" NEW ALPHA 220x40',
    thaiName: 'ดอกลำโพง 12" NEW ALPHA (220x40mm)',
    category: 'decorations',
    price: 3300,
    wattage: 0,
    size: [0.42, 0.44, 0.32],
    description: 'ดอกมิดเบส 12 นิ้ว แม่เหล็กใหญ่ 220x40mm วอยซ์ 4 นิ้ว โครงหล่อดำ ขยับแรง',
    referenceImage: '/assets/aistudio/f426977688390e8c940bdd7398c84dae_cbf34d2e.webp',
    accentHex: '#64748b',
  },
  {
    id: 'deco_driver_12_new_alpha_plus',
    name: 'RAHAM 12" NEW ALPHA PLUS 220x40 Carbon',
    thaiName: 'ดอกลำโพง 12" NEW ALPHA PLUS ส้มเคฟล่า',
    category: 'decorations',
    price: 4000,
    wattage: 0,
    size: [0.42, 0.44, 0.32],
    description: 'ดอกมิดเบส 12 นิ้ว หน้าเคฟล่าคาร์บอน แม่เหล็ก 220x40mm วอยซ์ 4 นิ้ว โครงส้มเด่น',
    referenceImage: '/assets/aistudio/12cf1897ef45d0a19b45d58f226dfa7d_175f7530.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_12_midbass_280',
    name: 'RAHAM 12" MIDBASS 12-280 (280x30)',
    thaiName: 'ดอกลำโพง 12" MIDBASS 12-280 แม่เหล็ก 280',
    category: 'decorations',
    price: 4900,
    wattage: 0,
    size: [0.44, 0.46, 0.34],
    description: 'ดอกมิดเบสโหด 12 นิ้ว แม่เหล็กยักษ์ 280x30mm วอยซ์ 5 นิ้ว โครงดำเข้ม',
    referenceImage: '/assets/aistudio/6ed4694ad056269d48a319c51d5e2585_512798e7.webp',
    accentHex: '#94a3b8',
  },
  {
    id: 'deco_driver_12_top_roar',
    name: 'RAHAM 12" TOP ROAR 12 (280x30x2)',
    thaiName: 'ดอกลำโพง 12" TOP ROAR แม่เหล็ก 280 สองชั้น',
    category: 'decorations',
    price: 5800,
    wattage: 0,
    size: [0.44, 0.46, 0.36],
    description: 'ดอกมิดเบส 12 นิ้ว แม่เหล็ก 280x30mm 2 ชั้นเต็ม วอยซ์ 5 นิ้ว โครงดำตูดเงา',
    referenceImage: '/assets/aistudio/e2274146e9fab16bd9f12b3b13d83d8f_5cd83038.webp',
    accentHex: '#ef4444',
  },
  {
    id: 'deco_driver_15_mid_low_180',
    name: 'RAHAM 15" MID LOW 180x25',
    thaiName: 'ดอกลำโพง 15" MID LOW (180x25mm)',
    category: 'decorations',
    price: 1950,
    wattage: 0,
    size: [0.50, 0.52, 0.34],
    description: 'ดอกมิดโลว์ 15 นิ้ว แม่เหล็ก 180x25mm วอยซ์ 3 นิ้ว 800W โครงดำเงางาม',
    referenceImage: '/assets/aistudio/dd856786cd89dd12743ba6a18e397e7d_932d3664.webp',
    accentHex: '#38bdf8',
  },
  {
    id: 'deco_driver_15_raptor15',
    name: 'RAHAM 15" RAPTOR15 220x25',
    thaiName: 'ดอกลำโพง 15" RAPTOR15 (220x25mm)',
    category: 'decorations',
    price: 2900,
    wattage: 0,
    size: [0.50, 0.52, 0.34],
    description: 'ดอก 15 นิ้ว รุ่น RAPTOR15 แม่เหล็ก 220x25mm วอยซ์ 4 นิ้ว 1200W โครงสีเทาเมทัลลิก',
    referenceImage: '/assets/aistudio/f96f3695fc3281b9a4f90ad94f84a97d_03b252a8.webp',
    accentHex: '#94a3b8',
  },
  {
    id: 'deco_driver_15_new_alpha',
    name: 'RAHAM 15" NEW ALPHA 15 (220x40)',
    thaiName: 'ดอกลำโพง 15" NEW ALPHA 15 (220x40mm)',
    category: 'decorations',
    price: 3500,
    wattage: 0,
    size: [0.50, 0.52, 0.35],
    description: 'ดอกมิดเบส 15 นิ้ว แม่เหล็ก 220x40mm วอยซ์ 4 นิ้ว โครงดำแข็งแกร่ง',
    referenceImage: '/assets/aistudio/75ad72f2535737a60f5319ded520ac58_c7a37857.webp',
    accentHex: '#64748b',
  },
  {
    id: 'deco_driver_15_220x20x2',
    name: 'RAHAM 15" 220x20x2 Orange Slotted',
    thaiName: 'ดอกลำโพง 15" แม่เหล็ก 220x20 สองชั้น ส้มปัดเงา',
    category: 'decorations',
    price: 4000,
    wattage: 0,
    size: [0.50, 0.52, 0.36],
    description: 'ดอก 15 นิ้ว โครงส้มก้านร่องปัดเงา แม่เหล็ก 220x20mm 2 ชั้น วอยซ์ 4 นิ้ว 1600W',
    referenceImage: '/assets/aistudio/918539c8ee6ff7fd8fa13a6925866d61_9f5f83ad.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_15_new_alpha_plus',
    name: 'RAHAM 15" NEW ALPHA PLUS 220x40 Carbon',
    thaiName: 'ดอกลำโพง 15" NEW ALPHA PLUS เคฟล่า',
    category: 'decorations',
    price: 4500,
    wattage: 0,
    size: [0.50, 0.52, 0.36],
    description: 'ดอกมิดเบส 15 นิ้ว หน้ากระดาษเคฟล่าคาร์บอน แม่เหล็ก 220x40mm วอยซ์ 4 นิ้ว 1600W',
    referenceImage: '/assets/aistudio/cc59d4633a8f63bfdc59b787ca7944c7_7d58c9e3.webp',
    accentHex: '#cbd5e1',
  },
  {
    id: 'deco_driver_15_roar15',
    name: 'RAHAM 15" ROAR 15 (280x30)',
    thaiName: 'ดอกลำโพง 15" ROAR 15 (280x30mm)',
    category: 'decorations',
    price: 5500,
    wattage: 0,
    size: [0.52, 0.54, 0.37],
    description: 'ดอก 15 นิ้ว ROAR 15 แม่เหล็ก 280x30mm วอยซ์ 5 นิ้ว หน้าคาร์บอน โครงดำดุ',
    referenceImage: '/assets/aistudio/eac5184f03cdfe00bbe2e7a45bba564b_2fd0fcca.webp',
    accentHex: '#f59e0b',
  },
  {
    id: 'deco_driver_15_kingkong15',
    name: 'RAHAM 15" KINGKONG 15 (300x60)',
    thaiName: 'ดอกลำโพง 15" KINGKONG 15 แม่เหล็ก 300x60',
    category: 'decorations',
    price: 7500,
    wattage: 0,
    size: [0.52, 0.54, 0.39],
    description: 'ดอกมิดเบส 15 นิ้ว KINGKONG แม่เหล็กยักษ์ 300x60mm วอยซ์ 6 นิ้ว กระดาษคาร์บอน',
    referenceImage: '/assets/aistudio/480fe2095c73d05761e496f99871c384_cb143da1.webp',
    accentHex: '#ef4444',
  },
  {
    id: 'deco_driver_18_raptor18',
    name: 'RAHAM 18" RAPTOR 18 (220x25)',
    thaiName: 'ดอกซับ 18" RAPTOR 18 โครงส้ม (220x25mm)',
    category: 'decorations',
    price: 3000,
    wattage: 0,
    size: [0.60, 0.62, 0.38],
    description: 'ดอกซับ 18 นิ้ว โครงส้มเงางาม แม่เหล็ก 220x25mm วอยซ์ 4 นิ้ว ช่วงชักสวย',
    referenceImage: '/assets/aistudio/0d4ab410c8ad8dedf42aeb9c4bfeca39_89449bc4.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_18_alpha_gen1',
    name: 'RAHAM 18" ALPHA GEN 1 (220x20x2)',
    thaiName: 'ดอกซับ 18" ALPHA GEN 1 ส้ม (220x20x2)',
    category: 'decorations',
    price: 3800,
    wattage: 0,
    size: [0.60, 0.62, 0.39],
    description: 'ดอกซับ 18 นิ้ว ALPHA GEN 1 โครงส้ม แม่เหล็ก 220x20mm 2 ชั้น วอยซ์ 4 นิ้ว 1600W',
    referenceImage: '/assets/aistudio/240f61c4896747529c1d136f88e56e2c_10f9f176.webp',
    accentHex: '#ea580c',
  },
  {
    id: 'deco_driver_18_firm',
    name: 'RAHAM 18" FIRM (220x20x2)',
    thaiName: 'ดอกซับ 18" FIRM โครงดำ (220x20 สองชั้น)',
    category: 'decorations',
    price: 3900,
    wattage: 0,
    size: [0.60, 0.62, 0.39],
    description: 'ดอกซับ 18 นิ้ว FIRM โครงดำ แม่เหล็ก 220x20mm 2 ชั้น วอยซ์ 4 นิ้ว 1800W',
    referenceImage: '/assets/aistudio/8668e416b2779be7d283a62250861432_7878b993.webp',
    accentHex: '#fb923c',
  },
  {
    id: 'deco_driver_18_new_alpha',
    name: 'RAHAM 18" NEW ALPHA (220x20x2)',
    thaiName: 'ดอกซับ 18" NEW ALPHA โครงส้ม (220x20x2)',
    category: 'decorations',
    price: 3900,
    wattage: 0,
    size: [0.60, 0.62, 0.39],
    description: 'ดอกซับ 18 นิ้ว NEW ALPHA โครงส้ม แม่เหล็ก 220x20mm 2 ชั้น วอยซ์ 4 นิ้ว 1600W',
    referenceImage: '/assets/aistudio/d66aac18b86ee8f28050a5084a94e9d8_c10199c2.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_18_alpha_plus',
    name: 'RAHAM 18" ALPHA PLUS (220x20x2)',
    thaiName: 'ดอกซับ 18" ALPHA PLUS ส้มแดง (220x20x2)',
    category: 'decorations',
    price: 4200,
    wattage: 0,
    size: [0.60, 0.62, 0.39],
    description: 'ดอกซับ 18 นิ้ว ALPHA PLUS โครงส้มแดง แม่เหล็ก 220x20mm 2 ชั้น วอยซ์ 4 นิ้ว',
    referenceImage: '/assets/aistudio/6e56b2c21d78bcb1ba47b29d7b03b651_70d00e5a.webp',
    accentHex: '#ef4444',
  },
  {
    id: 'deco_driver_18_newtron_254',
    name: 'RAHAM 18" NEWTRON 254x25',
    thaiName: 'ดอกซับ 18" NEWTRON (254x25mm)',
    category: 'decorations',
    price: 4200,
    wattage: 0,
    size: [0.60, 0.62, 0.40],
    description: 'ดอกซับ 18 นิ้ว NEWTRON โครงส้ม-คอปเปอร์ แม่เหล็ก 254x25mm วอยซ์ 5 นิ้ว',
    referenceImage: '/assets/aistudio/9b3cde0e5339f019708f191515232897_6e2c228a.webp',
    accentHex: '#ea580c',
  },
  {
    id: 'deco_driver_18_roar_280',
    name: 'RAHAM 18" ROAR (280x30)',
    thaiName: 'ดอกซับ 18" ROAR โครงส้ม (280x30mm)',
    category: 'decorations',
    price: 4900,
    wattage: 0,
    size: [0.60, 0.62, 0.40],
    description: 'ดอกซับ 18 นิ้ว ROAR แม่เหล็ก 280x30mm วอยซ์ 5 นิ้ว 1800W โครงส้มเด่น',
    referenceImage: '/assets/aistudio/da57d5706c8a154a280c3be2ffbf62ed_1dbcf210.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_18_220x20x3',
    name: 'RAHAM 18" Triple-Stack 220x20x3',
    thaiName: 'ดอกซับ 18" แม่เหล็ก 3 ชั้น (220x20x3)',
    category: 'decorations',
    price: 5000,
    wattage: 0,
    size: [0.60, 0.62, 0.43],
    description: 'ดอกซับ 18 นิ้ว โครงส้ม แม่เหล็ก 220x20mm หนา 3 ชั้น ตูดโครเมียมเงา วอยซ์ 4 นิ้ว',
    referenceImage: '/assets/aistudio/fcd364c702c7788ed3714e88f99ce79c_653e83e3.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_18_newtron_250x2',
    name: 'RAHAM 18" NEWTRON 250x25x2',
    thaiName: 'ดอกซับ 18" NEWTRON แม่เหล็ก 250 สองชั้น',
    category: 'decorations',
    price: 5500,
    wattage: 0,
    size: [0.60, 0.62, 0.42],
    description: 'ดอกซับ 18 นิ้ว NEWTRON โครงส้ม แม่เหล็ก 250x25mm 2 ชั้น วอยซ์ 5 นิ้ว',
    referenceImage: '/assets/aistudio/40ce21f69c2a01962e8e4ba072f1cf39_951c4d5c.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_18_allnew_roar_carbon',
    name: 'RAHAM 18" ALL NEW ROAR CARBON (280x30)',
    thaiName: 'ดอกซับ 18" ALL NEW ROAR CARBON เคฟล่า',
    category: 'decorations',
    price: 5800,
    wattage: 0,
    size: [0.60, 0.62, 0.41],
    description: 'ดอกซับ 18 นิ้ว กระดาษคาร์บอนเคฟล่า โครงส้ม แม่เหล็ก 280x30mm วอยซ์ 5 นิ้ว',
    referenceImage: '/assets/aistudio/3ce683f604e60983313568e0d9b19122_3d91dfe3.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_18_super_bass_300x2',
    name: 'RAHAM 18" SUPER BASS 300x25x2',
    thaiName: 'ดอกซับ 18" SUPER BASS 300x25 สองชั้น',
    category: 'decorations',
    price: 8500,
    wattage: 0,
    size: [0.62, 0.64, 0.44],
    description: 'ดอกซับ 18 นิ้ว กระดาษแนววัยรุ่นอินโดเคลือบกันน้ำขอบเย็บ แม่เหล็ก 300x25mm 2 ชั้น วอยซ์ 6 นิ้ว',
    referenceImage: '/assets/aistudio/5cb3e892c9f8f5d86e541a02f3f5bc58_f89555fc.webp',
    accentHex: '#dc2626',
  },
  {
    id: 'deco_driver_21_alpha_gen1',
    name: 'RAHAM 21" ALPHA GEN 1 (220x20x2)',
    thaiName: 'ดอกซับยักษ์ 21" ALPHA GEN 1 (220x20x2)',
    category: 'decorations',
    price: 4000,
    wattage: 0,
    size: [0.68, 0.70, 0.44],
    description: 'ดอกซับ 21 นิ้ว โครงส้มแดง ALPHA GEN 1 แม่เหล็ก 220x20mm 2 ชั้น วอยซ์ 4 นิ้ว',
    referenceImage: '/assets/aistudio/10234ef7fd6973aa958030104f019b88_b26d9cc0.webp',
    accentHex: '#ef4444',
  },
  {
    id: 'deco_driver_21_new_alpha',
    name: 'RAHAM 21" NEW ALPHA (220x20x2)',
    thaiName: 'ดอกซับยักษ์ 21" NEW ALPHA (220x20x2)',
    category: 'decorations',
    price: 4200,
    wattage: 0,
    size: [0.68, 0.70, 0.44],
    description: 'ดอกซับ 21 นิ้ว โครงส้ม NEW ALPHA แม่เหล็ก 220x20mm 2 ชั้น วอยซ์ 4 นิ้ว',
    referenceImage: '/assets/aistudio/d538e038f3f6782e552c7671eed06968_065a3b70.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_21_roar_280',
    name: 'RAHAM 21" ROAR Lathe Work (280x30)',
    thaiName: 'ดอกซับยักษ์ 21" ROAR งานกลึง (280x30mm)',
    category: 'decorations',
    price: 5500,
    wattage: 0,
    size: [0.68, 0.70, 0.45],
    description: 'ดอกซับ 21 นิ้ว รุ่น ROAR งานกลึง แม่เหล็ก 280x30mm 1 ชั้น วอยซ์ 5 นิ้ว โครงส้ม',
    referenceImage: '/assets/aistudio/b40a28e2a0be4524945c2caf1d237ab3_e1dd50fd.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_21_250x2',
    name: 'RAHAM 21" Dual-Magnet 250x25x2',
    thaiName: 'ดอกซับยักษ์ 21" แม่เหล็ก 250x25 สองชั้น',
    category: 'decorations',
    price: 6000,
    wattage: 0,
    size: [0.68, 0.70, 0.46],
    description: 'ดอกซับ 21 นิ้ว โครงส้ม แม่เหล็ก 250x25mm 2 ชั้น วอยซ์ 5 นิ้ว ช่วงชักแน่น',
    referenceImage: '/assets/aistudio/c7d0d4c4cd290e502bdb53fc96f97c66_6b05abf9.webp',
    accentHex: '#ea580c',
  },
  {
    id: 'deco_driver_21_roar_280x2',
    name: 'RAHAM 21" ROAR Lathe Work (280x30x2)',
    thaiName: 'ดอกซับยักษ์ 21" ROAR งานกลึง 280 สองชั้น',
    category: 'decorations',
    price: 7000,
    wattage: 0,
    size: [0.68, 0.70, 0.47],
    description: 'ดอกซับ 21 นิ้ว รุ่น ROAR แม่เหล็ก 280x30mm 2 ชั้น วอยซ์ 5 นิ้ว โครงส้ม',
    referenceImage: '/assets/aistudio/3b43aad0ae52be394db33f998fd388ae_901d7d33.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_21_top_road',
    name: 'RAHAM 21" TOP ROAD 21 (280x30x2)',
    thaiName: 'ดอกซับยักษ์ 21" TOP ROAD 21 (280x30x2)',
    category: 'decorations',
    price: 7000,
    wattage: 0,
    size: [0.68, 0.70, 0.47],
    description: 'ดอกซับ 21 นิ้ว TOP ROAD 21 โครงส้ม แม่เหล็ก 280x30mm 2 ชั้น วอยซ์ 5 นิ้ว',
    referenceImage: '/assets/aistudio/210753010b68f8538bab8e2fa82a7cc7_d1bb9ed7.webp',
    accentHex: '#f97316',
  },
  {
    id: 'deco_driver_21_300x60',
    name: 'RAHAM 21" Subwoofer 300x60x2',
    thaiName: 'ดอกซับยักษ์ 21" แม่เหล็ก 300x60 สองชั้น',
    category: 'decorations',
    price: 7900,
    wattage: 0,
    size: [0.70, 0.72, 0.48],
    description: 'ดอกซับ 21 นิ้ว โครงดำ แม่เหล็ก 300x60mm 2 ชั้น วอยซ์ 6 นิ้ว',
    referenceImage: '/assets/aistudio/d338d0f156beb063fafc4975a8f551e9_1ac4419b.webp',
    accentHex: '#f59e0b',
  },
  {
    id: 'deco_driver_21_kingkong_300x75',
    name: 'RAHAM 21" KINGKONG 300x75 (3000W)',
    thaiName: 'ดอกซับยักษ์ 21" KINGKONG 300x75 (3000W)',
    category: 'decorations',
    price: 9800,
    wattage: 0,
    size: [0.70, 0.72, 0.50],
    description: 'ดอกซับ 21 นิ้ว KINGKONG แม่เหล็ก 300x75mm วอยซ์ 6 นิ้ว 3000W โครงดำสุดแกร่ง',
    referenceImage: '/assets/aistudio/03f9d4f0ca606c52aeac0023e3ea2747_e8e5d30a.webp',
    accentHex: '#f59e0b',
  },
  {
    id: 'deco_driver_21_carbon_380x30',
    name: 'RAHAM 21" CARBON PAPER 380x30 (4000W)',
    thaiName: 'ดอกซับตัวท็อป 21" CARBON PAPER 380x30 (4000W)',
    category: 'decorations',
    price: 12900,
    wattage: 0,
    size: [0.72, 0.74, 0.52],
    description: 'ดอกซับตัวท็อป 21 นิ้ว หน้าเคฟล่าคาร์บอน แม่เหล็กมโหฬาร 380x30mm วอยซ์ 7 นิ้ว 4000W MAX',
    referenceImage: '/assets/aistudio/366af67e36bc9fafe00d7a507e01969e_9b0c3c85.webp',
    accentHex: '#ef4444',
  },

  // === BLOCKS (บล็อกพาร์ทโครงสร้าง — ยืดขนาด X/Y/Z ได้อิสระ) ===
  {
    id: 'block_steel_truss',
    name: 'Modular Steel Truss Block',
    thaiName: 'บล็อกโครงเหล็กทรัสต์ (ยืดขนาด X/Y/Z ได้)',
    category: 'blocks',
    price: 450,
    wattage: 0,
    size: [1.0, 1.0, 1.0],
    description: 'โครงเหล็กทรัสต์ชุบซิงค์สำหรับต่อคอกรถ แร็คแขวนลำโพง และเวที ยืดปรับขนาด X/Y/Z ได้อิสระ',
    accentHex: '#94a3b8',
    stretchable: true,
  },
  {
    id: 'block_diamond_plate_deck',
    name: 'Aluminum Diamond Plate Deck',
    thaiName: 'แผ่นพื้นตีนเป็ดอลูมิเนียม (ยืดขนาดได้)',
    category: 'blocks',
    price: 380,
    wattage: 0,
    size: [1.4, 0.22, 1.4],
    description: 'แผ่นพื้นเหล็กตีนเป็ดกันลื่นสำหรับปูแท่นวางตู้ซับท้ายกระบะหรือพื้นเวที ยืดขนาด X/Y/Z ได้อิสระ',
    accentHex: '#cbd5e1',
    stretchable: true,
  },
  {
    id: 'block_stage_riser',
    name: 'Heavy Speaker Riser Block',
    thaiName: 'แท่นรองตู้ลำโพง / บล็อกเวที (ยืดขนาดได้)',
    category: 'blocks',
    price: 520,
    wattage: 0,
    size: [1.2, 0.65, 1.2],
    description: 'บล็อกแท่นรองพ่นสีระเบิดขอบอลูมิเนียมเสริมความสูงชุดเครื่องเสียง ยืดขนาด X/Y/Z ได้อิสระ',
    accentHex: '#f59e0b',
    stretchable: true,
  },
  {
    id: 'block_acrylic_neon_frame',
    name: 'Acrylic Neon Light Frame',
    thaiName: 'กรอบป้ายไฟอะคริลิกนีออน (ยืดขนาดได้)',
    category: 'blocks',
    price: 680,
    wattage: 0,
    size: [1.2, 0.9, 0.25],
    description: 'แผงเฟรมป้ายไฟ LED นีออนสำหรับแต่งซุ้มหลังคารถแห่และเวที ยืดขนาด X/Y/Z ได้อิสระ',
    accentHex: '#ec4899',
    stretchable: true,
  },
  {
    id: 'block_scaffolding',
    name: 'Steel Construction Scaffolding Frame',
    thaiName: 'นั่งร้านเหล็กมาตรฐาน (ซ้อนตู้ได้ · ยืดขนาดได้)',
    category: 'blocks',
    price: 650,
    wattage: 0,
    size: [1.45, 1.75, 1.25],
    description: 'โครงนั่งร้านเหล็กสีน้ำเงินเข้มพร้อมกากบาทชุบซิงค์และขั้นบันไดสองข้าง สำหรับตั้งซ้อนวางตู้ลำโพง/เวที ยืดปรับขนาด X/Y/Z ได้อิสระ',
    referenceImage: '/assets/aistudio/l_1443633326_cd5f6169.png',
    accentHex: '#1e3a8a',
    stretchable: true,
  },
];

export const CATEGORY_LABELS: Record<SpeakerCategory, { th: string; en: string; my: string; id: string; km: string }> = {
  sub: { th: 'ซับวูฟเฟอร์', en: 'Subwoofer', my: 'ဆပ်ဝူဖာ (Sub)', id: 'Subwoofer', km: 'ធុងសាប់បាស (Sub)' },
  mid: { th: 'เสียงกลาง', en: 'Mid Range', my: 'မစ်ဒ် (Mid)', id: 'Midrange', km: 'សំឡេងកណ្តាល (Mid)' },
  high: { th: 'เสียงแหลม', en: 'Tweeter', my: 'ဟိုင်း (Tweeter)', id: 'Tweeter', km: 'សំឡេងស្រួច (Tweeter)' },
  full_range: { th: 'Full Range', en: 'Full Range', my: 'Full Range', id: 'Full Range', km: 'Full Range' },
  amp: { th: 'เพาเวอร์แอมป์', en: 'Power Amp', my: 'ပါဝါအမ်ပ် (Amp)', id: 'Power Amp', km: 'អាំភ្លី (Power Amp)' },
  other: { th: 'ไมค์ / ปรีแอมป์', en: 'Mic & Preamp', my: 'မိုက် / ပရီအမ်ပ်', id: 'Mik & Preamp', km: 'មីក្រូហ្វូន / ព្រីអាំភ្លី' },
  decorations: { th: 'Decorations', en: 'Decorations', my: 'အလှဆင်ပစ္စည်း', id: 'Dekorasi', km: 'គ្រឿងតុបតែង' },
  blocks: { th: 'บล็อกพาร์ท', en: 'Blocks', my: 'ဘလောက်/စင်', id: 'Blok Rangka', km: 'ប្លុកគ្រោងដែក' },
};

export interface MusicTrackItem {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  category: MusicCategory;
  type: 'file' | 'synth';
  url?: string;
}

export const MUSIC_CATEGORY_LABELS: Record<MusicCategory | 'all', { th: string; en: string; my: string; id: string; km: string; desc: string }> = {
  all: { th: 'ทั้งหมด', en: 'All', my: 'အားလုံး', id: 'Semua', km: 'ទាំងអស់', desc: 'รวมทุกแนวเพลง' },
  custom: {
    th: 'Custom · Nyxx_sound61 (รับทำเพลง ใน Discord เท่านั้น)',
    en: 'Custom · Nyxx_sound61 (Discord Music Commission Only)',
    my: 'Custom · Nyxx_sound61 (Discord တွင်သာ သီချင်းအပ်နှံရန်)',
    id: 'Custom · Nyxx_sound61 (Khusus Pesan Lagu di Discord)',
    km: 'Custom · Nyxx_sound61 (ទទួលធ្វើភ្លេងក្នុង Discord ប៉ុណ្ណោះ)',
    desc: 'หมวดหมู่ Custom สำหรับ Nyxx_sound61 รับทำเพลง ใน Discord เท่านั้น',
  },
  burmese_sound: { th: 'ซาวด์พม่า', en: 'Myanmar Sound', my: 'မြန်မာဆောင်းဒ် (Burmese Sound)', id: 'Musik Myanmar', km: 'ភ្លេងភូមា (Myanmar)', desc: 'ซาวด์เช็ค & รีมิกซ์พม่า 3ช่า มอน' },
  indo_sound: { th: 'ซาวด์อินโด (Cek Sound)', en: 'Indo Cek Sound', my: 'အင်ဒို ဆောင်းဒ်ချက် (Cek Sound)', id: 'Cek Sound Indonesia', km: 'ភ្លេងសាកបាសឥណ្ឌូ (Cek Sound)', desc: 'ซาวด์เช็คอินโดนีเซีย เบส Horeg สั่นกระจก (Penggetar Kaca)' },
  battle_mix: { th: 'แบทเทิลมิกซ์ (Battle Mix)', en: 'Battle Mix / SPL', my: 'ဘက်တယ်မစ် (Battle Mix)', id: 'Battle Mix / SPL', km: 'បទប្រកួតបាស (Battle Mix)', desc: 'เพลงบังคับงานประชันเครื่องเสียง & Battle Mix เบสหนัก' },
  dance_edm: { th: 'เพลงแดนซ์ / ตื๊ด', en: 'Dance / EDM', my: 'ဒန့်စ် / EDM', id: 'Dance / EDM', km: 'ភ្លេងរាំ / EDM', desc: 'เพลงแดนซ์ตื๊ดๆ โจ๊ะมันส์ๆ เปิดลั่นทุ่ง' },
  movie_sound: { th: 'ซาวด์หนังกลางแปลง', en: 'Movie Sound', my: 'ရုပ်ရှင်ဆောင်းဒ်', id: 'Sound Layar Tancap', km: 'សំឡេងកុនខ្នាតធំ', desc: 'ซาวด์หนังกลางแปลง รถแห่ และสามช่าภาพยนตร์' },
  soundcheck: { th: 'สายตื๊ด / ซาวด์เช็ค', en: 'Soundcheck', my: 'ဆောင်းဒ်ချက် (EDM)', id: 'Soundcheck', km: 'សំឡេងសាកបាស (Soundcheck)', desc: 'เบสหนัก EDM & แดนซ์ทดสอบตู้' },
  lukthung: { th: 'ลูกทุ่ง / สามช่า', en: 'Lukthung / Samcha', my: 'လုခ်ထွန်း / ၃ ချက်', id: 'Lukthung / Samcha', km: 'លូកធុង / សាមឆា', desc: 'งานวัด รถแห่ งานบวช อีสาน' },
  rock_pop: { th: 'สากล / ร็อก / ป๊อป', en: 'Inter / Rock / Pop', my: 'နိုင်ငံတကာ / ရော့ခ် / ပေါ့ပ်', id: 'Internasional / Rock / Pop', km: 'អន្តរជាតិ / រ៉ុក / ប៉ុប', desc: 'เพลงสากล ร็อกคลาสสิก และเพลงไทยเปิดฟังชิลล์และมันส์' },
  synth: { th: 'ซาวด์เช็ค Synth', en: 'Synth Test', my: 'Synth ဘေ့စ်စမ်း', id: 'Uji Bass Synth', km: 'សាកបាស Synth', desc: 'เสียงสังเคราะห์จูนครอสโอเวอร์' },
  christmas: {
    th: '❄️ เทศกาลคริสต์มาส',
    en: '❄️ Christmas Festival',
    my: '❄️ ခရစ္စမတ်ပွဲတော်',
    id: '❄️ Festival Natal',
    km: '❄️បុណ្យណូអែល',
    desc: 'เพลงคริสต์มาส บรรยากาศหิมะตกและลานสเก็ตน้ำแข็ง',
  },
};

export const OFFICIAL_DISCORD_INVITE_URL = 'https://discord.gg/AuYdJnXeXN';
export const OFFICIAL_DISCORD_TITLE_TH = 'กลุ่มเป็นทางการเครื่องไฟวัยรุ่น 2';
export const OFFICIAL_DISCORD_DM_REPORT_TH = '📜 ติดต่อ DM แจ้งปัญหา เกมบั๊ก เครื่องไฟวัยรุ่น 2 🛎️';

export const MUSIC_TRACKS: MusicTrackItem[] = [
  // === TikTok 2026 Alu Giang Remix ===
  {
    id: 'tiktok_2026_alu_giang_remix',
    title: '🔥 รวมเพลงแดนซ์มันส์ๆ ดีเจรีมิกซ์เบสหนัก ฟังยาวไม่มีเบื่อ กำลังฮิตใน TikTok 2026',
    artist: 'Alu Giang · TikTok 2026 Remix',
    bpm: 138,
    category: 'dance_edm',
    type: 'file',
    url: '/assets/aistudio/___________________________________________________________________TikTok_2026___Alu_Giang_102b8635.mp3',
  },
  // === ❄️ เทศกาลคริสต์มาส ===
  {
    id: 'tanasa_together_christmas_mv',
    title: 'ของขวัญที่ดีที่สุดคือเรามีกัน (Together) [Official MV]',
    artist: 'TANASA · Christmas Special',
    bpm: 120,
    category: 'christmas',
    type: 'file',
    url: '/assets/aistudio/TANASA_-__________________________Together___Official_MV__0bc20b57.mp3',
  },
  {
    id: 'first_light_of_christmas_acoustic',
    title: 'First Light of Christmas',
    artist: 'Christmas Winter Collection',
    bpm: 110,
    category: 'christmas',
    type: 'file',
    url: '/assets/aistudio/First_Light_of_Christmas_bb744711.mp3',
  },

  // === Custom · Nyxx_sound61 (รับทำเพลง ใน Discord เท่านั้น) ===
  {
    id: 'movie_sound_90s_nyxx_custom',
    title: 'ซาวด์หนัง 90 ยุค เบสแน่น ๆ',
    artist: 'Nyxx_sound61 · รับทำเพลง ใน Discord เท่านั้น',
    bpm: 134,
    category: 'custom',
    type: 'file',
    url: '/assets/aistudio/__________90_______________9245e857.mp3',
  },

  // === ซาวด์พม่า (Burmese Sound) ===
  {
    id: 'tzmm_dj_chan_htike_remix',
    title: 'TZMM — DJ CHAN HTIKE REMIX (ซาวด์พม่า)',
    artist: 'DJ CHAN HTIKE · TZMM Sound',
    bpm: 134,
    category: 'burmese_sound',
    type: 'file',
    url: '/assets/aistudio/TZMM._DJ_CHAN_HTIKE_REMIX_____________________febc1af4.mp3',
  },
  {
    id: 'new_mon_3cha_mix_2025_dj_pg_remix',
    title: 'New Mon 3Cha Mix 2025 — DJ PG Remix VSA HK',
    artist: 'DJ PG Remix · VSA HK',
    bpm: 136,
    category: 'burmese_sound',
    type: 'file',
    url: '/assets/aistudio/___________________________New_Mon_3Cha_Mix_2025_DJ_PG_Remix_VSA_HK_c39b4bcf.mp3',
  },
  {
    id: 'mon_music_3cha_battle_mix_dj_rock_2019',
    title: 'Mon Music DJ 3CHA BATTLE MIX (Remix 2019)',
    artist: 'DJ ROCK ညာ',
    bpm: 136,
    category: 'burmese_sound',
    type: 'file',
    url: '/assets/aistudio/Mon_Music_Dj_3CHA_BATTLE_MIX_DJ_ROCK___Remix_2019_23f6fd17.mp3',
  },
  {
    id: 'baby_bad_bad_battle_mix_dj_thu',
    title: 'Baby Bad Bad (Battle Mix)',
    artist: 'DJ THU REMIX',
    bpm: 138,
    category: 'burmese_sound',
    type: 'file',
    url: '/assets/aistudio/Baby_Bad_Bad___BATTLE_MIX_BY_DJ_THU_REMIX_____24f22ea9.mp3',
  },
  {
    id: 'sound_mid_low_battle_mix_2021_no22_dj_min_thu',
    title: 'SOUND MID LOW BATTLE MIX 2021 NO.22',
    artist: 'DJ MIN THU',
    bpm: 138,
    category: 'burmese_sound',
    type: 'file',
    url: '/assets/aistudio/SOUND_MID_LOW_BATTLE_MIX_2021_NO.22__DJ_MIN_THU__a30a7ec3.mp3',
  },
  {
    id: 'abl_boys_dj_cham_remix',
    title: 'ABL BOYS (Battle Bass Mix)',
    artist: 'ABL BOY · DJ Cham Remix',
    bpm: 134,
    category: 'burmese_sound',
    type: 'file',
    url: '/assets/aistudio/ABL_BOYS_b18b3e59.mp3',
  },

  // === ซาวด์อินโด (Indo Cek Sound / Horeg) ===
  {
    id: 'dj_cek_sound_penggetar_kaca_v4_talango',
    title: 'DJ Cek Sound Penggetar Kaca V4 (Full Bass Glerr)',
    artist: 'Talango Music Production',
    bpm: 134,
    category: 'indo_sound',
    type: 'file',
    url: '/assets/aistudio/DJ_CEK_SOUND_PENGGETAR_KACA_V4_FULL_BASS_GLERR_BY_TALANGO_MUSIK_96557817.mp3',
  },
  {
    id: 'dj_cek_sound_bass_middle_super_jernih_eva',
    title: 'DJ Cek Sound Penggetar Kaca (Bass Middle Super Jernih)',
    artist: 'Eva Revolution Production',
    bpm: 134,
    category: 'indo_sound',
    type: 'file',
    url: '/assets/aistudio/DJ_CEK_SOUND___PENGGETAR_KACA___BASS_MIDDLE_SUPER_JERNIH_9358018e.mp3',
  },
  {
    id: 'dance_slowbass_horeg_terbaru',
    title: 'DANCE SLOWBASS หลังคาสั่น — HOREG TERBARU',
    artist: 'Horeg Terbaru · Slowbass Battle',
    bpm: 112,
    category: 'indo_sound',
    type: 'file',
    url: '/assets/aistudio/DANCE_SLOWBASS____________HOREG_TERBARU_3dbcd4f4.mp3',
  },
  {
    id: 'indihome_paket_phoenix_full',
    title: 'IndiHome Paket Phoenix (Tarik Ubur-Ubur) Full Version',
    artist: 'Ayun Hendro & Gank · Indo Funkot Remix',
    bpm: 134,
    category: 'indo_sound',
    type: 'file',
    url: '/assets/aistudio/IndiHome_Paket_Phoenix_full_version_174b68ae.mp3',
  },

  // === แบทเทิลมิกซ์ / ประชันเครื่องเสียง (Battle Mix / SPL) ===
  {
    id: 'hislerim_kharisma_audio_battle_spl_db',
    title: 'Hislerim — เพลงบังคับงาน Demo Audio Battle SPL dB',
    artist: 'Kharisma Audio Bondowoso · Jember DJ Remix',
    bpm: 132,
    category: 'battle_mix',
    type: 'file',
    url: '/assets/aistudio/HISLERIM_-_________________DEMO_AUDIO_BATTLE_SPL_DB_63c163bc.mp3',
  },
  {
    id: 'battle_mix_dj_saithiha_basspower',
    title: 'Battle Mix (Bass Power ⚡) — DJ Saithiha Remix',
    artist: 'DJ Saithiha Remix · Bass Power',
    bpm: 136,
    category: 'battle_mix',
    type: 'file',
    url: '/assets/aistudio/Battle_Mix_______________DJ_SAITHIHA_REMIX___basspower__fyp_84db8e52.mp3',
  },

  // === เพลงแดนซ์ / ตื๊ด (Dance / EDM) ===
  {
    id: 'song_with_the_snake_dance_mix',
    title: 'เพลงที่มันมีงูออกมา (ฟังดีดี ระวังงูฉก)',
    artist: 'สายตื๊ด Non-Stop Dance Mix',
    bpm: 140,
    category: 'dance_edm',
    type: 'file',
    url: '/assets/aistudio/______________________________________f838ca3c.mp3',
  },
  {
    id: 'nobra_nora_bustek_lu_remix',
    title: 'โนบรา - โนราห์ บัสเทค (ลู่รีมิกซ์)',
    artist: 'ลู่รีมิกซ์ (Lu Remix)',
    bpm: 134,
    category: 'dance_edm',
    type: 'file',
    url: '/assets/aistudio/_____-________________________39f4b5e3.mp3',
  },
  {
    id: 'disco_dance_music_1_8m_views_megamix',
    title: 'Disco Dance Music [1.8M Views] Non-Stop สายตื๊ด',
    artist: 'DJ Janelle Marshack · DJ Jordan Remix',
    bpm: 138,
    category: 'dance_edm',
    type: 'file',
    url: '/assets/aistudio/_Disco_Dance_Music__1.8M_Views___________________________________________________________9e1dd78e.mp3',
  },
  {
    id: 'itim_skibidi_juepak',
    title: 'ไอติม (Skibidi) — JUEPAK [Official MV]',
    artist: 'JUEPAK · สายตื๊ด Dance Mix',
    bpm: 136,
    category: 'dance_edm',
    type: 'file',
    url: '/assets/aistudio/_______Skibidi__-_JUEPAK__OFFICIAL_MV__1932a569.mp3',
  },
  {
    id: 'chadow_dj_kung_dance_mix',
    title: 'ไม่ใช่ตุ๊กตาบาร์บี้ (Chadow) — DJ.Kung Dance Mix',
    artist: 'Chadow · DJ.Kung Dance Remix',
    bpm: 136,
    category: 'dance_edm',
    type: 'file',
    url: '/assets/aistudio/______________________Chadow____DJ.Kung_Dance___2997bc77.mp3',
  },
  {
    id: 'dj_lawey_p1_motor_dance_remix',
    title: 'สายตื๊ดโจ๊ะเบสหนัก — DJ Lawey x P1 Motor Remix',
    artist: 'DJ Lawey · P1 Motor',
    bpm: 136,
    category: 'dance_edm',
    type: 'file',
    url: '/assets/aistudio/___________________________________________________________c33d239d.mp3',
  },

  // === ซาวด์หนังกลางแปลง (Movie Sound) ===
  {
    id: 'chatree_sound_cinema_236',
    title: 'เพลงซาวด์หนังกลางแปลง สไตล์ ชาตรีซาวด์ #236',
    artist: 'ชาตรีซาวด์',
    bpm: 136,
    category: 'movie_sound',
    type: 'file',
    url: '/assets/aistudio/________________________________________236_6d040926.mp3',
  },
  {
    id: 'sorson_singburi_made_in_thailand_usa_remix',
    title: 'ส.สน สิงห์บุรี ภาพยนตร์ — เมด อิน ไทยแลนด์ from U.S.A Remix',
    artist: 'ส.สน สิงห์บุรี ภาพยนตร์',
    bpm: 134,
    category: 'movie_sound',
    type: 'file',
    url: '/assets/aistudio/_._______________________________________from_U.S.A_remix_5c9fce70.mp3',
  },
  {
    id: 'yodrak_sound_cinema_max_bass',
    title: 'ยอดรัก สลักใจ (ซาวด์) เปิดเบสให้สุดเปิดให้ไฟแดงหลุดไปเลย!!',
    artist: 'ยอดรัก สลักใจ · ซาวด์หนังกลางแปลง',
    bpm: 134,
    category: 'movie_sound',
    type: 'file',
    url: '/assets/aistudio/_________________________________________________________327df796.mp3',
  },
  {
    id: 'djkotsr_movie_sound_e_be_yub_146',
    title: 'ซาวด์หนังรีมิกซ์ E BE YUB [146]',
    artist: 'DJKOT.SR',
    bpm: 146,
    category: 'movie_sound',
    type: 'file',
    url: '/assets/aistudio/_DJKOT.SR___________________E_BE_YUB__146__d08a49ca.mp3',
  },

  // === สายตื๊ด / ซาวด์เช็ค / EDM ===
  {
    id: 'boonlert_studio_sound_demo_05',
    title: 'SOUND DEMO ซาวด์ทดสอบเครื่องเสียง [Boonlert Studio] 05',
    artist: 'Boonlert Studio · สามง่ามท่าโบสถ์',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/SOUND_DEMO_________________________Boonlert_Studio__05_150f63f6.mp3',
  },
  {
    id: 'macarena_sound_check',
    title: 'Macarena Sound Check — DJ Christian Nayve',
    artist: 'Sound Check Mix',
    bpm: 132,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Macarena_Sound_Check_-_Dj_Christian_Nayve__mp3cut.net__0d62453f.mp3',
  },
  {
    id: 'sansound',
    title: 'SANSOUND (เบสหนักสายตื๊ด)',
    artist: 'Sound System Bass',
    bpm: 140,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/SANSOUND_1ff326a3.mp3',
  },
  {
    id: 'ragatak_90s_battle',
    title: 'Sound Ragatak 90s Battle Mix — UTS Sound',
    artist: 'UTS Sound System',
    bpm: 138,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/SOUND_RAGATAK_90S_BATTLE_MIX_-_UTS_SOUND_SYSTEM__1__5197790c.mp3',
  },
  {
    id: 'chill_bass_vol53',
    title: 'เบสนุ่มๆ Chill Hip-Hop & Dance Remix Vol.53',
    artist: 'HIP-HOP POP R&B Mix',
    bpm: 128,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/___________Chill_Music_Playlist_HIP-HOP_POP_R_B______________________VOL.53___128kbit_AAC___cut_198sec__d3580ea3.mp3',
  },
  {
    id: 'nothing_to_lose',
    title: 'Nothing To Lose (Melodic Bass EDM)',
    artist: 'Club Bass Session',
    bpm: 130,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Nothing_to_lose_7af53613.mp3',
  },
  {
    id: 'dj_shell_hai_pi_dai_ko',
    title: 'DJ เชลล์ มิกซ์รถบัส — ให้ปี้ได้ก่อ (ขุนแผนสุพรรณ)',
    artist: 'DJ เชลล์ ไข่เค็ม',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/DJ_______________-____________________-_YouTube__96kbit_AAC__252c0bf5.mp3',
  },
  {
    id: 'bright_digital_hook',
    title: 'Bright Digital Hook',
    artist: 'usesuno.com (OST)',
    bpm: 126,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Bright_Digital_Hook_-_usesuno.com_352162dc.mp3',
  },
  {
    id: 'dj_trap_dont_let_me_down',
    title: "YANG KALIAN CARI DJ TRAP DON'T LET ME DOWN — Bass Brutal",
    artist: '20PROJECT TikTok Bass',
    bpm: 138,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/YANG_KALIAN_CARI_DJ_TRAP_DON_T_LET_ME_DOWN_-_VIRAL_TIKTOK_BASS_BRUTAL_BY_20PROJECT_9c665a75.mp3',
  },
  {
    id: 'dj_min_thu_sound_chot',
    title: 'DJ MIN THU REMIX ซาวด์ไฟช็อต',
    artist: 'DJ MIN THU Remix',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/DJ_MIN_THU_REMIX_____________1fb1a01d.mp3',
  },
  {
    id: 'sound_demo_most_wanted',
    title: 'Sound Demo ทดสอบระบบเสียงที่ทุกคนตามหา',
    artist: 'Sound Demo Lab',
    bpm: 132,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Sound_demo________________________6b1bd939.mp3',
  },
  {
    id: 'technic_sound_yodrak',
    title: 'TECHNIC SOUND ซาวด์ทดสอบระบบเสียง ยอดรัก สลักใจ',
    artist: 'Technic Sound',
    bpm: 135,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/TECHNIC_SOUND_____________________________5ce339bb.mp3',
  },
  {
    id: 'sound_90s_rare',
    title: 'ซาวด์ 90s เก่าๆ หายาก',
    artist: 'Retro 90s Sound System',
    bpm: 134,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/_____90s___________3fe2bf7a.mp3',
  },
  {
    id: 'mrsun_drum_test_2024',
    title: 'ซาวด์กลองลองเสียง!! ลำโพง MR.SUN แดนซ์สายตื๊ด 2024',
    artist: 'MR.SUN Dance 2024',
    bpm: 140,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/______________________________MR.SUN________________2024_7e93a28a.mp3',
  },
  {
    id: 'hislerim_mid_bass_kung_mix',
    title: 'ซาวด์เทสเครื่องเสียง HISLERIM [MID BASS] เบสหนักๆ 2023',
    artist: 'KUNG MIX By West Voice',
    bpm: 132,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/______________________HISLERIM___MID_BASS____________2023___KUNG_MIX___By_West_Voice_modify_31d8d185.mp3',
  },
  {
    id: 'wartech_show_sound',
    title: 'ซาวด์เปิดโชว์วอร์เทค',
    artist: 'Wartech Audio Showcase',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/___________________88c272a9.mp3',
  },
  {
    id: 'kao_soundcheck_8',
    title: 'Kao Soundcheck 8 — ซาวด์เช็คเบสหนัก',
    artist: 'Kao Soundcheck',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Kao_soundcheck8_1e361d4e.mp3',
  },
  {
    id: 'no_coke_wartech',
    title: 'No Coke — Wartech Soundcheck (Reggae Dancehall)',
    artist: 'Wartech Audio',
    bpm: 108,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/No_coke_wartech_a0116eca.mp3',
  },
  {
    id: 'bun_chuang_ruea_savannakhet_dj_nicky',
    title: 'บุญช่วงเรือสะหวันนะเขต มื้อที่ 2 — DJ NICKY & Mc SERTH SPR',
    artist: 'DJ NICKY · Thepphonexay',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/___________________________________________2_DJ_NICKY_-_Mc_SERTH_SPR___Thepphonexay___mp3cut.net__a828378a.mp3',
  },
  {
    id: 'rak_toem_pro_dj_bim_777',
    title: 'รักเติมโปร (สายปาร์ตี้ TikTok) — DJ BiM 777',
    artist: 'DJ BiM 777',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/_____________________toktok_______________________dj_BiM_777_-_Dj_BiM_777_1d30eee6.mp3',
  },
  {
    id: 'norah_indo_style_rutremix',
    title: 'โนราห์ — INDO STYLE RUTREMIX (TikTok)',
    artist: 'RUTREMIX Indo Style',
    bpm: 134,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/_______-_INDO_STYLE_RUTREMIX____________tiktok_04f55ed2.mp3',
  },
  {
    id: 'o_o_o_dance_prani_dj_gk_bass_boom',
    title: 'โอโอโอ แดนซ์ ปรานี (Bass Boosted) — DJ GK Remix',
    artist: 'DJ Bass Boom GK',
    bpm: 132,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/vidssave.com____________________bass_boosted_by_dj_gk_remix_dj_bass_boom_GKdj_bass_boom_GK___TikTok__128KBPS_1971da8f.mp3',
  },
  {
    id: 'khao_lue_wa_jao_edm_havana',
    title: 'เขาลือว่าเจ้านั้นเป็นสาวแล้ว x Havana EDM Remix',
    artist: 'รถแห่ EDM Remix',
    bpm: 130,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/noname_179c4c56.m4a',
  },
  {
    id: 'system_brazil_battle_mode',
    title: 'SYSTEM บราซิลบัทเทิล — DJ Christian Nayve (Battle Mode)',
    artist: 'DJ Christian Nayve · Battle Mix',
    bpm: 138,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/SYSTEM_______________e447e10a.m4a',
  },
  {
    id: 'sia_bali_dj_phet',
    title: 'เสี่ยบาหลี — ดีเจป๋าเพชร Official',
    artist: 'ดีเจป๋าเพชร Official',
    bpm: 132,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/___________b96b732e.m4a',
  },
  {
    id: 'phone_ringing_soundcheck_sfx',
    title: 'เสียงเรียกเข้าโทรศัพท์ (Phone Ringing Sound Check)',
    artist: 'Dragon Studio Sound FX',
    bpm: 120,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/dragon-studio-phone-ringing-382734_5284fb88.m4a',
  },
  {
    id: 'yipun_ma_laeo_pao_remix',
    title: 'ญี่ปุ่นมาแล้ว (TikTok Remix) — Pao Remix',
    artist: 'Pao Remix · TikTok Bass',
    bpm: 138,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/________TikTok_________________-_____________________V.________________Pao_Remix_83cabf12.mp3',
  },
  {
    id: 'battle_mix_dj_min_thu',
    title: 'Battle Mix — DJ MIN THU Remix',
    artist: 'DJ MIN THU · Team Battle',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Battle_mix_by_DJ_MIN_THU____aef312db.mp3',
  },
  {
    id: 'shafa_audio_obat_ngamuk',
    title: 'DJ Cek Sound Enaknya Bikin Ketagihan — Shafa Audio x Obat Ngamuk',
    artist: 'Shafa Audio Bondowoso · Obat Ngamuk Musik',
    bpm: 132,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/DJ_CEK_SOUND_ENAKNYA_BIKIN_KETAGIHAN_-_SHAFA_AUDIO_-_OBAT_NGAMUK_MUSIK_51ca5c41.mp3',
  },
  {
    id: 'lamphun_7_provinces_bass_100m',
    title: "ซาวด์เช็คเบส 100 ล้าน ลำพูน 7 จังหวัด (Don't Let Me Down)",
    artist: 'MC รถเครื่องเสียงภาคเหนือ · สวนน้ำเดอะซัน ลำพูน',
    bpm: 128,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/____________________________________________________7________________14be271a.mp3',
  },
  {
    id: 'el_gallinero_djtal_uts',
    title: 'El Gallinero (DJTAL Remix) — UTS Sound',
    artist: 'DJTAL Remix · UTS Sound System',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/______________________El_Gallinero_-__DJTAL_REMIX___-_UTS_SOUND_By________________422149c0.mp3',
  },
  {
    id: 'jeng_sound_remix_114',
    title: 'ซาวด์เช็คสายตื๊ด 114 — BY DJ เจ๋ง Remix',
    artist: 'DJ เจ๋ง Sound Remix',
    bpm: 140,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/_______________________114______________________________________________BY_JENG_SOUN_8ccdae1a.mp3',
  },
  {
    id: 'dj_cek_sound_bass_opening_talango',
    title: 'DJ Cek Sound Bass Opening Penggetar Kaca',
    artist: 'Talango Music Production',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/DJ_CEK_SOUND_BASS_OPENING_PENGGETAR_KACA_BY_TALANGO_MUSIK_5d58cecb.mp3',
  },
  {
    id: 'dj_sub_woofer_bass_getarkan_dada_allkens',
    title: 'DJ Subwoofer Bass Cocok Buat Getarkan Dada',
    artist: 'Allkens Production BNP · Basnation Remix',
    bpm: 132,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/DJ_SUB_WOFER_BASS_COCOK_BUAT_GETARKAN_DADA_44465cec.mp3',
  },
  {
    id: 'nhac_test_loa_speaker_test_edm',
    title: 'Nhạc Test Loa (ซาวด์เทสลำโพง EDM Bass)',
    artist: 'Sound Test Crew · Vinahouse Bass',
    bpm: 132,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Nh_c_test_loa________c48d71c1.mp3',
  },

  // === ลูกทุ่ง / อีสาน / สามช่า ===
  {
    id: 'ngan_taeng_khon_jon',
    title: 'งานแต่งคนจน — ท็อป มอซอ (Cover สด)',
    artist: 'COVER @ อ.น้ำขุ่น จ.อุบลฯ',
    bpm: 118,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/___________-___________COVER____.______.____24cdaff9.mp3',
  },
  {
    id: 'kham_won_kon_la',
    title: 'คำวอนก่อนลา (รำวงสามช่า เครื่องเป่า)',
    artist: 'ลูกทุ่งสามช่างานวัด',
    bpm: 136,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/_______________ef2e6a5d.mp3',
  },
  {
    id: 'num_noi_la_buat',
    title: 'หนุ่มน้อยลาบวช (ลูกทุ่งงานบวช)',
    artist: 'แห่นาควัดโคกนาว',
    bpm: 112,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/___________-1_ede06925.mp3',
  },
  {
    id: 'phet_ruang_nai_salum',
    title: 'สาวสลัม / เพชรร่วงในสลัม — ทศพล หิมพานต์',
    artist: 'Official Karaoke Classic',
    bpm: 122,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/_______________________________________Official_Karaoke_-1_b325fe40.mp3',
  },
  {
    id: 'lan_the_sa_thuean',
    title: 'สาวลั่นทม / ลานเทสะเทือน',
    artist: 'ลูกทุ่งคลาสสิก',
    bpm: 92,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/____________85ea8d94.mp3',
  },
  {
    id: 'rok_pralat_oi_puat_fan',
    title: 'โรคประหลาด (โอ๊ย ปวดฟัน / อยากแต่งงาน) — เอกราช สุวรรณภูมิ',
    artist: 'ชุด เจียละออ 10 [Official MV]',
    bpm: 138,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/___________-___________________________10__Official_MV_-1_e3484904.mp3',
  },
  {
    id: 'yam_yak_yodrak',
    title: 'ยามยาก (จนเอ๊ยจนยาก) — ยอดรัก สลักใจ',
    artist: 'ลูกทุ่งคลาสสิก [Official MV]',
    bpm: 86,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/_______-____________Official_MV_2cd83c80.mp3',
  },
  {
    id: 'yak_mi_khu_suksan',
    title: 'อยากมีคู่ (หมอจ๋าดูดวงชะตาให้ที) — สุขสันต์ วันสว่าง',
    artist: 'ลูกทุ่งโจ๊ะงานวัด',
    bpm: 116,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/___________________________d2202690.mp3',
  },
  {
    id: 'plop_jai_nak_yui',
    title: 'ปลอบใจนาค — ยุ้ย ญาติเยอะ (ชุด คู่บุญงานบวช)',
    artist: 'Official Karaoke งานบวช',
    bpm: 104,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/__________-_________________________________Official_Karaoke__4062bd80.mp3',
  },
  {
    id: 'thahan_akat_khat_rak_mix',
    title: 'ซาวด์ ทหารอากาศขาดรัก — ยอดรัก Mix',
    artist: 'ยอดรัก สามช่า Mix',
    bpm: 134,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/___________________-______Mix_19a4a032.mp3',
  },
  {
    id: 'ao_nae_yodrak_mix',
    title: 'ซาวด์ เอาแน่ — ยอดรัก มันส์ๆ MIX',
    artist: 'ยอดรัก 3 ช่า MIX',
    bpm: 138,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/__________-___________MIX_5ab9dcc7.mp3',
  },
  {
    id: 'jub_nong_jim',
    title: 'จูบน้องจิ๋ม (ลูกทุ่งโจ๊ะๆ)',
    artist: 'ลูกทุ่งสามช่าคลาสสิก',
    bpm: 116,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/____________8872f3bb.mp3',
  },
  {
    id: 'dance_hello_1234_kaew_lod_fah',
    title: 'ฮัลโหล 1234 แหล่ลองไมค์ — แก้วลอดฟ้า (แดนซ์หมอลำซิ่ง)',
    artist: 'แก้วลอดฟ้า รถแห่ TikTok',
    bpm: 136,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/________________1234__________________________________tiktok_464a205d.mp3',
  },
  {
    id: 'phro_phi_rak_jing_namthip',
    title: 'เพราะพี่รักจริง — น้ำทิพย์ กุสุมา [รถแห่ทีมออดิโอหน่วยที่ 4]',
    artist: 'Born Live Production',
    bpm: 134,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/________________-_________________b84188f7.m4a',
  },
  {
    id: 'mak_ai_lai_ili_kaem_live',
    title: 'มักอ้ายหลายอีหลี (แสดงสดหมอลำซิ่ง) — น้องแก้ม ปนัดดา',
    artist: 'หมอลำซิ่งแสดงสด',
    bpm: 132,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/trim.C1E54D7D-2A44-45B0-BE4F-220B65E0833D.MOV_e05578b3.m4a',
  },
  {
    id: 'morlam_ban_satang_pluakdaeng',
    title: 'มาใหม่!! หมอลำ (คนล้นแน่นมาก) งานบ้านสตางค์ ปลวกแดง',
    artist: 'อภินันท์ หมอลำแสดงสด',
    bpm: 136,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/_______________________________________________________________a810570c.m4a',
  },
  {
    id: 'khao_jam_ver2026_sad',
    title: 'ข้าวจ้ำ (Ver.2026) — แซดอลงกรณ์ ไทรถแห่ COVER',
    artist: 'ThiLordHae | ไทรถแห่',
    bpm: 134,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/________Ver.2026__-_____8bfbe1fc.m4a',
  },
  {
    id: 'poet_jai_sao_tae_ann',
    title: 'เปิดใจสาวแต้ — Cover by แอน อาทิตติยา',
    artist: 'SixtyNine Band [69 mystation]',
    bpm: 134,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/______________Cover_by________3669a6db.m4a',
  },
  {
    id: 'mai_chai_ban_rao_tai_orathai',
    title: 'ไม่ใช่บ้านเรา — ต่าย อรทัย',
    artist: 'เพื่อนคลายเหงา-KK',
    bpm: 88,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/_________________________70aac51b.m4a',
  },
  {
    id: 'tha_paeng_ro_jane_jao_kha',
    title: 'ทาแป้งรอ — เจนเจ้าค่ะ ไทรถแห่ Cover [แสดงสด]',
    artist: 'ไทรถแห่ OFFICIAL',
    bpm: 136,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/_________-____________________ffb06f9c.m4a',
  },
  {
    id: 'lam_tang_wai_jimmy_live2024',
    title: 'ลำตังหวาย (ລຳຕັງຫວາຍ) — จิมมี่ สิทธิพล แสดงสดเต็มวง',
    artist: 'Official Live Music 2024',
    bpm: 132,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/____________________-________________________official_live_music2024_01c03eab.m4a',
  },
  {
    id: 'lukthung_soft_bass_ep7',
    title: 'ลูกทุ่งจูนเบสนุ่มๆ เสียงละมุนหู [EP7]',
    artist: 'Hi-Res Bass (เฉพาะใส่หูฟัง)',
    bpm: 122,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/_________________________________________EP7__________________128k_bfacdc84.m4a',
  },
  {
    id: 'khuen_wan_loy_krathong_won_mae_khongkha',
    title: 'คืนวันลอยกระทง (วอนแม่คงคา) [Official MV]',
    artist: 'ลูกทุ่งคลาสสิก [Official MV]',
    bpm: 74,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/______________________________OFFICIAL_MV__a84dd169.mp3',
  },
  {
    id: 'ro_phi_thi_nakhon_phanom_tai_orathai',
    title: 'รอพี่ที่นครพนม — ต่าย อรทัย [Official MV]',
    artist: 'ต่าย อรทัย (Tai Orathai · Grammy Gold)',
    bpm: 92,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/_______________-____________OFFICIAL_MV__ceaa028b.mp3',
  },
  {
    id: 'severina_italiana_3cha_sisaket_radio',
    title: 'Italiana (3CHA Thai Remix) — Severina',
    artist: '3CHA Project · Sisaket Radio',
    bpm: 134,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/_THAIREMIX_Severina_-_Italiana_3CHA_PROJECT_SISAKET_RADIO_9ee7e223.mp3',
  },
  {
    id: 'meri_kratae_kratai_rsiam',
    title: 'เมรี — กระแต - กระต่าย อาร์สยาม [Official MV]',
    artist: 'กระแต & กระต่าย อาร์สยาม (R-Siam)',
    bpm: 134,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/____________-_________________Official_MV__c4f09786.mp3',
  },

  // === ร็อกไทย / เพื่อชีวิต / เพลงซึ้ง ===
  {
    id: 'khon_mai_kap_ruea_tiktok',
    title: 'ขอนไม้กับเรือ (Version TikTok)',
    artist: 'ร็อกเพื่อชีวิต TikTok',
    bpm: 78,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/___________-_version_TikTok_4bca93da.mp3',
  },
  {
    id: 'ska_variety_mocca',
    title: 'SKA VARIETY — มอคค่าการ์เด้น (สกา / เร็กเก้)',
    artist: 'Mocca Garden',
    bpm: 144,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/SKA_VARIETY_26b1685f.mp3',
  },
  {
    id: 'khwam_rak_yak_khiao',
    title: 'ความรักของยักษ์เขียว — เดี๋ยว ไออุ่น',
    artist: 'ร็อกไทยสายโชว์เสียงร้อง',
    bpm: 116,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/_____________________-_______________5f9d04f9.mp3',
  },
  {
    id: 'riang_khwam_rueang_mae',
    title: 'เรียงความเรื่องแม่',
    artist: 'เพลงซึ้งฟังสบาย',
    bpm: 84,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/___________________8ef24e31.mp3',
  },
  {
    id: 'stay_with_me_track',
    title: 'Stay With Me',
    artist: 'Melodic Pop / Chill',
    bpm: 118,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/Stay_With_Me_a6d47dc3.mp3',
  },
  {
    id: 'pap_beatband_flower_indo_funky',
    title: 'ฟาวเวอร์ (Flower) — P.A.P BEATBAND ft. N/A (Indo Style Funky)',
    artist: 'P.A.P BEATBAND · อำนาจเจริญเรดิโอ',
    bpm: 128,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/P.A.P_BEATBAND_-__________ft._N_A_INDO_STYLE_BOATFVNKY____________________amnatcharoenradio_7f5d8795.mp3',
  },
  {
    id: 'loop_bunsunan_asia7',
    title: 'Loop (ฉันจึงวนกลับมา) — Bunsunan | ASIA7',
    artist: 'Komodo Studio · Ma-Ha KHAO',
    bpm: 104,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/21_5_69__1__e71da087.m4a',
  },
  {
    id: 'nid_noi_bunsunan_joey',
    title: 'นิดหน่อย — Bunsunan | โจอี้ ภูวศิษฐ์',
    artist: 'Komodo Studio · Ma-Ha KHAO',
    bpm: 112,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/21_5_69__2__cef0aebe.m4a',
  },
  {
    id: 'nee_hang_bunsunan_khiankhai',
    title: 'หนีห่าง — Bunsunan | เขียนไข และ วานิช',
    artist: 'Komodo Studio · Ma-Ha KHAO',
    bpm: 96,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/21_5_69__3__e23f289f.m4a',
  },
  {
    id: 'klang_rak_bunsunan',
    title: 'คลั่งรัก — Bunsunan | บุญสุนันท์',
    artist: 'Komodo Studio · Ma-Ha KHAO',
    bpm: 116,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/21_5_69__8__2e78b766.m4a',
  },
  {
    id: 'muea_thuk_khon_phop_freehand',
    title: 'เมื่อถูกค้นพบ',
    artist: 'FREEHAND',
    bpm: 78,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/______________-_FREEHAND_1902d3e5.mp3',
  },
  {
    id: 'eagles_hotel_california',
    title: 'Hotel California (Official Audio)',
    artist: 'Eagles · Classic Rock',
    bpm: 75,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/Eagles_-_Hotel_California__Official_Audio__0b111007.mp3',
  },
  {
    id: 'akon_smack_that_youngxs_2k27_weerapat_rmx',
    title: 'Smack That (TikTok 2K27 แดนซ์ฮิต) — Akon x YOUNGXS',
    artist: 'Weerapat Remix (WEERAPAT RMX zZz)',
    bpm: 138,
    category: 'rock_pop',
    type: 'file',
    url: '/assets/aistudio/___________tiktok___AKON_SMACK_THAT_YOUNGXS___2K27_V.______WEERAPAT_RMX_zZz_57cdcc23.mp3',
  },

  // === ซาวด์เช็ค Synth ===
  {
    id: 'rot_hae_bass',
    title: 'รถแห่เบสหนัก 140 BPM',
    artist: 'Wat Khok Nao Sound',
    bpm: 140,
    category: 'synth',
    type: 'synth',
  },
  {
    id: 'sub_check_sweep',
    title: 'ซาวด์เช็ค Sub Test 38Hz',
    artist: 'Crossover Lab',
    bpm: 118,
    category: 'synth',
    type: 'synth',
  },
  {
    id: 'mor_lam_electro',
    title: 'หมอลำซิ่ง Electro Groove',
    artist: 'Buriram Bass Crew',
    bpm: 134,
    category: 'synth',
    type: 'synth',
  },
  {
    id: 'sound_check_v3_y2mate',
    title: 'Sound Check V3 (ซาวด์เช็คชุดใหญ่)',
    artist: 'Boonlert Studio & Sound Check',
    bpm: 132,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Y2Mate.is_-_SOUND_CHECK_V3_41caed75.mp3',
  },
  {
    id: 'sound_demo_5_hswmkb3rrka',
    title: 'เพลงเดโม่ ทดสอบเครื่องเสียง (5)',
    artist: 'Boonlert Studio',
    bpm: 130,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/_____________________________5___HsWmKb3RRkA__39bffec4.mp3',
  },
  {
    id: 'lok_bai_ti_2_dance_3cha_dj_gez',
    title: 'เพลง โลกใบที่2 แดนช์ ★ 3ช่า มันๆ (TikTok 2026)',
    artist: 'DJ GEZ MUSIC',
    bpm: 142,
    category: 'dance_edm',
    type: 'file',
    url: '/assets/aistudio/_____________2_________3___________________tiktok_2026___DJ_GEZ_MUSIC__J7DPDAJyHCI__bf5dd40f.mp3',
  },
  {
    id: 'slow_blues_version_ai_cover_bass',
    title: 'Slow Blues Version (AI Cover Bass Cek Sound)',
    artist: 'Slow Bass Session',
    bpm: 95,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Y2Mate.is_-_-____Slow_Blues_Version___AI_Cover_BASS_CEK_SOUND__SLOW_BASS_29724625.mp3',
  },
  {
    id: 'hai_kerry_ma_song_dai_bo_bell_nipada',
    title: 'ให้เคอรี่มาส่งได้บ่ — เบลล์ นิภาดา [MUSIC VIDEO]',
    artist: 'เบลล์ นิภาดา · Grammy Gold',
    bpm: 124,
    category: 'lukthung',
    type: 'file',
    url: '/assets/aistudio/____________________-______________MUSIC_VIDEO__05c0f005.mp3',
  },
  {
    id: 'team_ngan_ya_ue_inter_tam_ma_tam_to',
    title: 'ทีมงานอย่าอื้อ อินเตอร์ตำมาตำโต๋',
    artist: 'ทีมงานรถแห่ Sound System',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/_______________________________02ffd173.mp3',
  },
  {
    id: 'jeng_sound_153_original_sound',
    title: 'เพลงซาวด์หนังกลางแปลง 153 ซาวด์มันๆ (Original Sound) ซาวด์เบสหนัก สไตล์ดุดัน',
    artist: 'JENGSOUND · ซาวด์เบสหนักสไตล์ดุดัน',
    bpm: 136,
    category: 'movie_sound',
    type: 'file',
    url: '/assets/aistudio/______________________153___________original_sound_________________________BY_JENGSOUND_2c80f8aa.mp3',
  },
  {
    id: 'sound_64_to_the_beat_nu_inter',
    title: 'เพลงซาวด์ #64 - TO THE BEAT (Original)',
    artist: 'Nu-INTER Feat. Mike Sound',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/___________64_-_TO_THE_BEAT__Original___Nu-INTER_Feat._Mike_Sound__63cf2e11.mp3',
  },
  {
    id: 'piu_piu_piu_sound_effect',
    title: 'Piu Piu Piu (ซาวด์เอฟเฟกต์เบสแน่น)',
    artist: 'Sound Effect Lab',
    bpm: 130,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/Piu_Piu_Piu_b7ab45ca.mp3',
  },
  {
    id: 'movie_sound_002_bass_heavy',
    title: 'เพลงซาวด์หนังกลางแปลง #002 (เบสแน่น มาแรง)',
    artist: 'Movie Sound System 002',
    bpm: 134,
    category: 'movie_sound',
    type: 'file',
    url: '/assets/aistudio/_______________________002____________________________________________________________ca77c76c.mp3',
  },
  {
    id: 'raham_pro_speakers_edm_bass',
    title: 'ลำโพงระห่ำ Raham Pro Speakers (EDM Bass Cek Sound)',
    artist: 'Raham Pro Speakers · EDM Bass',
    bpm: 136,
    category: 'soundcheck',
    type: 'file',
    url: '/assets/aistudio/________________Raham_Pro_Speakers___EDM_BASS_CEK_SOUND_2c133855.mp3',
  },
];



export interface CreditsTeamMember {
  role: string;
  name: string;
  fullLabel: string;
  avatar: string;
  accent: string;
  badgeImage?: string;
  badgeAlt?: string;
}

export const CREDITS_TEAM: CreditsTeamMember[] = [
  {
    role: 'Developed by',
    name: 'Nut_ZAa',
    fullLabel: 'Developed by Nut_ZAa',
    avatar: '/assets/aistudio/cac661e9a598735ef920a27289f38e0f_tplv-tiktokx-cropcenter-q_300_300_q70_9cfd93d2.jpeg',
    accent: '#f59e0b',
  },
  {
    role: 'Game developer by',
    name: 'nyxx._sound61',
    fullLabel: 'Game developer by nyxx._sound61',
    avatar: '/assets/aistudio/FB_IMG_1794594505247_27acbf72.jpg',
    accent: '#38bdf8',
  },
  {
    role: 'Admin & Edit by',
    name: 'ส.สตางค์ อินเตอร์',
    fullLabel: 'Admin & Edit by ส.สตางค์ อินเตอร์',
    avatar: '/assets/aistudio/e5795e8ebd028a1663ae474bbb70518c_tplv-tiktokx-cropcenter-q_300_300_q70_4f691137.jpeg',
    accent: '#22c55e',
  },
  {
    role: 'แอดมิน & เจ้าของแมพลั่นทุ่ง',
    name: 'เนยเลิฟเวอร์ 🧈',
    fullLabel: 'แอดมิน & เจ้าของแมพลั่นทุ่ง - เนยเลิฟเวอร์ 🧈',
    avatar: '/assets/aistudio/4158e7b5b0defabc868f4cfff0fb0be2_tplv-tiktokx-cropcenter-q_300_300_q70_aba17279.jpeg',
    badgeImage: '/assets/aistudio/KuyRai_975ae69a.png',
    badgeAlt: 'ลั่นทุ่ง SS2',
    accent: '#f472b6',
  },
];

export function getCatalogItem(id: string): SpeakerCatalogItem | undefined {
  return SPEAKER_CATALOG.find((item) => item.id === id);
}

/**
 * Shared deterministic centerlines for the interconnected rural road network:
 * - Yard South Link Road (z = 15, x: -430..14) connecting West Map Edge <-> Wat Road <-> Yard <-> Beach Road <-> Park Road
 * - Wat Khok Nao Road (NW across Canal Bridge 1 & Canal Bridge 2 all the way to Far Wat Khok Nao & North Map Edge z = -470)
 * - Public Park Road (Warehouse Yard -> Park -> East Map Edge x = 430, plus South Link to Beach & North Tunnel Bypass)
 * - North-West Road Tunnel Bypass (z = -95, strict 56.8m outside Warehouse North Wall, linking Park <-> Wat Road <-> West/East Borders)
 * - Beach Road & Coastal East-West Highway (z = 182, x: -420..420)
 */
export function watRoadCenterX(z: number): number {
  // Collinear straight corridor across Canal Bridge 1 AND 16m approach tangents (z: -156 .. -254)
  if (z <= -156 && z >= -254) {
    return CANAL_BRIDGE_LAYOUT.centerX;
  }
  if (z > -156) {
    // Smooth C1 Hermite transition from warehouse south-west junction (x = -34 at z = 10..15) to bridge 1 axis (x = -116 at z = -156)
    const u = Math.max(0, Math.min(1, (10 - z) / 166));
    const smoothU = u * u * (3 - 2 * u);
    const waveEnv = Math.sin(u * Math.PI);
    return -34 - smoothU * 82 + waveEnv * waveEnv * Math.sin(u * Math.PI * 2) * 5.5;
  }
  if (z > -270) {
    // Smooth C1 Hermite curve from Bridge 1 axis (-116 at z = -254) to Bridge 2 axis (-132 at z = -270)
    const v = Math.max(0, Math.min(1, (-254 - z) / 16));
    const smoothV = v * v * (3 - 2 * v);
    return -116 - smoothV * 16;
  }
  // Collinear straight corridor across Canal Bridge 2 (z: -278..-326), past huge Wat Khok Nao (-395), and out to North Map Border (-470)
  return CANAL2_BRIDGE_LAYOUT.centerX;
}

export function beachRoadCenterX(z: number): number {
  const tBeach = Math.max(0, Math.min(1, (z - 14) / 205));
  return 8 + Math.sin(tBeach * Math.PI * 1.65) * 26 + tBeach * 10;
}

export function canalCenterZ(x: number): number {
  return -205 + Math.sin((x + 116) * 0.014) * 5.5;
}

export function canal2CenterZ(x: number): number {
  return -302 + Math.sin((x + 132) * 0.018) * 3.8;
}

export const CANAL_RIVER_LAYOUT = {
  centerZ: -205,
  halfWidth: 15,
  waterSurfaceY: -0.72,
  bedDepthY: -3.2,
} as const;

export const CANAL_BRIDGE_LAYOUT = {
  centerX: -116,
  rampSouthZ: -172,
  spanStartZ: -188,
  spanEndZ: -222,
  rampNorthZ: -238,
  deckWidth: 8.6,
  deckY: 2.5,
} as const;

export const CANAL2_RIVER_LAYOUT = {
  centerZ: -302,
  halfWidth: 11,
  waterSurfaceY: -0.72,
  bedDepthY: -2.8,
} as const;

export const CANAL2_BRIDGE_LAYOUT = {
  centerX: -132,
  rampSouthZ: -278,
  spanStartZ: -290,
  spanEndZ: -314,
  rampNorthZ: -326,
  deckWidth: 8.8,
  deckY: 2.2,
} as const;

export const ROAD_TUNNEL_LAYOUT = {
  centerZ: -95,
  startX: -28,
  endX: 28,
  width: 9.6,
  height: 5.8,
  parkSpineX: 108,
  coastalHighwayZ: 182,
  yardCrossZ: 15,
  minMapX: -430,
  maxMapX: 430,
  minMapZ: -470,
} as const;

export function bridgeDeckHeightAt(z: number): number {
  const { rampSouthZ, spanStartZ, spanEndZ, rampNorthZ, deckY } = CANAL_BRIDGE_LAYOUT;
  if (z <= spanStartZ && z >= spanEndZ) {
    return deckY;
  }
  if (z > spanStartZ && z <= rampSouthZ) {
    const t = Math.max(0, Math.min(1, (rampSouthZ - z) / (rampSouthZ - spanStartZ)));
    return deckY * t * t * (3 - 2 * t);
  }
  if (z < spanEndZ && z >= rampNorthZ) {
    const t = Math.max(0, Math.min(1, (z - rampNorthZ) / (spanEndZ - rampNorthZ)));
    return deckY * t * t * (3 - 2 * t);
  }
  return 0;
}

export function bridge2DeckHeightAt(z: number): number {
  const { rampSouthZ, spanStartZ, spanEndZ, rampNorthZ, deckY } = CANAL2_BRIDGE_LAYOUT;
  if (z <= spanStartZ && z >= spanEndZ) {
    return deckY;
  }
  if (z > spanStartZ && z <= rampSouthZ) {
    const t = Math.max(0, Math.min(1, (rampSouthZ - z) / (rampSouthZ - spanStartZ)));
    return deckY * t * t * (3 - 2 * t);
  }
  if (z < spanEndZ && z >= rampNorthZ) {
    const t = Math.max(0, Math.min(1, (z - rampNorthZ) / (spanEndZ - rampNorthZ)));
    return deckY * t * t * (3 - 2 * t);
  }
  return 0;
}

export function isPointOnCanalBridge(x: number, z: number): boolean {
  return (
    Math.abs(x - CANAL_BRIDGE_LAYOUT.centerX) <= CANAL_BRIDGE_LAYOUT.deckWidth * 0.5 &&
    z <= CANAL_BRIDGE_LAYOUT.rampSouthZ &&
    z >= CANAL_BRIDGE_LAYOUT.rampNorthZ
  );
}

export function isPointOnCanal2Bridge(x: number, z: number): boolean {
  return (
    Math.abs(x - CANAL2_BRIDGE_LAYOUT.centerX) <= CANAL2_BRIDGE_LAYOUT.deckWidth * 0.5 &&
    z <= CANAL2_BRIDGE_LAYOUT.rampSouthZ &&
    z >= CANAL2_BRIDGE_LAYOUT.rampNorthZ
  );
}

/**
 * Distant Public Park (สวนสาธารณะ) spawn point, far from the speaker warehouse (~134m away)
 */
export const PUBLIC_PARK_LAYOUT = {
  centerX: 108,
  centerZ: 42,
  radius: 42,
  spawnX: 108,
  spawnZ: 66,
  spawnRotY: Math.PI, // Facing North (-Z) toward BOTH endless spinning logo monuments
  logoX: 100.2,
  logoZ: 42,
  logo2X: 115.8,
  logo2Z: 42,
} as const;

export function isPointInsidePublicPark(x: number, z: number): boolean {
  return Math.hypot(x - PUBLIC_PARK_LAYOUT.centerX, z - PUBLIC_PARK_LAYOUT.centerZ) <= PUBLIC_PARK_LAYOUT.radius;
}

/**
 * Distant Audio Equipment Shop (ร้านขายเครื่องเสียง) located far East of the speaker warehouse (~250m away)
 * along the East Park Extension Road (z = 42), facing South (+Z) toward the road.
 */
export const AUDIO_SHOP_LAYOUT = {
  centerX: 246,
  centerZ: 20,
  width: 22,
  depth: 18,
  minX: 235,
  maxX: 257,
  minZ: 11,
  maxZ: 29,
  floorY: 0.25,
  wallHeight: 5.4,
  doorMinX: 243.5,
  doorMaxX: 248.5,
  doorZ: 29,
  spawnX: 246,
  spawnZ: 37.5,
  spawnRotY: Math.PI,
  counterX: 246,
  counterZ: 15.8,
  radioX: 244.4,
  radioY: 1.16,
  radioZ: 15.8,
  sellerX: 246,
  sellerZ: 13.8,
} as const;

export function isPointInsideAudioShop(x: number, z: number): boolean {
  return (
    x >= AUDIO_SHOP_LAYOUT.minX + 0.2 &&
    x <= AUDIO_SHOP_LAYOUT.maxX - 0.2 &&
    z >= AUDIO_SHOP_LAYOUT.minZ + 0.2 &&
    z <= AUDIO_SHOP_LAYOUT.maxZ - 0.2
  );
}

/**
 * Surrounding roadside commercial district plaza flanking the Audio Equipment Shop:
 * - 7-Eleven Convenience Store on the West (x = 205, xSpan 196..214 — 21m clear separation from Audio Shop [235..257])
 * - 3-Unit 3-Story Thai Commercial Shophouses (อาคารพาณิชย์) on the East (x = 290, xSpan 278..302 — 21m clear separation)
 * - Paved Parking Lot, planter trees, street lamps & props linking directly to East Park Road (z = 42)
 */
export const COMMERCIAL_DISTRICT_LAYOUT = {
  minX: 180,
  maxX: 318,
  minZ: 2,
  maxZ: 40,
  sevenElevenX: 205,
  sevenElevenZ: 18,
  sevenElevenW: 18,
  sevenElevenD: 14,
  sevenElevenFloorY: 0.22,
  sevenElevenDoorW: 3.6,
  sevenElevenDoorZ: 25,
  shophouseX: 290,
  shophouseZ: 18,
  shophouseW: 24,
  shophouseD: 13,
} as const;

export function isPointInCommercialDistrict(x: number, z: number, margin = 0): boolean {
  return (
    x >= COMMERCIAL_DISTRICT_LAYOUT.minX - margin &&
    x <= COMMERCIAL_DISTRICT_LAYOUT.maxX + margin &&
    z >= COMMERCIAL_DISTRICT_LAYOUT.minZ - margin &&
    z <= COMMERCIAL_DISTRICT_LAYOUT.maxZ + margin
  );
}

export function isPointInsideSevenEleven(x: number, z: number): boolean {
  const halfW = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenW / 2;
  const halfD = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenD / 2;
  return (
    x >= COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX - halfW + 0.22 &&
    x <= COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX + halfW - 0.22 &&
    z >= COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ - halfD + 0.22 &&
    z <= COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ + halfD - 0.22
  );
}

/**
 * Made-to-Order Thai Restaurant District (ร้านอาหารตามสั่ง · ใหญ่ๆเล็กๆ + ทางเข้า/ทางออก + ป้ายไวนิลยับๆ)
 * Placed far East/South of East Park Extension Road (z = 42), >310m away from the Vehicle Build Warehouse (-88, -24).
 */
export const MADE_TO_ORDER_RESTAURANT_LAYOUT = {
  bannerImagePath: '/assets/aistudio/file_00000000d1dc82118635ab8072d8da00_cb7529ae.png',
  centerX: 220,
  centerZ: 68,
  width: 22,
  depth: 14,
  minX: 209,
  maxX: 231,
  minZ: 61,
  maxZ: 75,
  floorY: 0.24,
  wallHeight: 4.5,
  entranceMinX: 212.5,
  entranceMaxX: 217.5,
  entranceCenterX: 215,
  exitMinX: 222.5,
  exitMaxX: 227.5,
  exitCenterX: 225,
  doorZ: 61,
  // Small outdoor roadside stall & seating zone ("โซนเล็กๆ") right beside the large hall
  kioskMinX: 196,
  kioskMaxX: 207.5,
  kioskMinZ: 61,
  kioskMaxZ: 74,
  compoundMinX: 192,
  compoundMaxX: 236,
  compoundMinZ: 46,
  compoundMaxZ: 80,
  spawnX: 217,
  spawnZ: 47.5,
  spawnRotY: 0, // Facing South (+Z) straight at Entrance, Exit, Large Hall, Small Stall & Wrinkled Vinyl Banners
} as const;

export function isPointInRestaurantDistrict(x: number, z: number, margin = 0): boolean {
  const L = MADE_TO_ORDER_RESTAURANT_LAYOUT;
  return (
    x >= L.compoundMinX - margin &&
    x <= L.compoundMaxX + margin &&
    z >= L.compoundMinZ - margin &&
    z <= L.compoundMaxZ + margin
  );
}

export function isPointInsideRestaurantHall(x: number, z: number): boolean {
  const L = MADE_TO_ORDER_RESTAURANT_LAYOUT;
  return (
    x >= L.minX + 0.25 &&
    x <= L.maxX - 0.25 &&
    z >= L.minZ + 0.25 &&
    z <= L.maxZ - 0.25
  );
}

export interface SevenElevenSensorSnapshot {
  inside: boolean;
  nearSensor: boolean;
  doorOpenTarget: number;
  shouldTriggerChime: boolean;
  distToDoor: number;
}

/**
 * Pure automatic sliding-door & infrared motion sensor state solver for 7-Eleven.
 * Detects when a player approaches or passes through the doorway sensor beam,
 * opens the sliding glass doors, and emits a chime trigger with anti-spam cooldown.
 */
export function evaluateSevenElevenDoorSensor(
  x: number,
  z: number,
  wasNearSensor: boolean,
  nowMs: number,
  lastChimeMs: number,
  cooldownMs = 3600,
): SevenElevenSensorSnapshot {
  const doorX = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX;
  const doorZ = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenDoorZ;
  const halfDoor = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenDoorW / 2;
  const dx = Math.max(0, Math.abs(x - doorX) - halfDoor * 0.7);
  const dz = Math.abs(z - doorZ);
  const distToDoor = Math.hypot(dx, dz);

  const inside = isPointInsideSevenEleven(x, z);
  const nearSensor = Math.abs(x - doorX) <= halfDoor + 1.45 && dz <= 3.45;
  const doorOpenTarget = nearSensor ? 1 : 0;
  const shouldTriggerChime =
    nearSensor && !wasNearSensor && nowMs - lastChimeMs >= cooldownMs;

  return {
    inside,
    nearSensor,
    doorOpenTarget,
    shouldTriggerChime,
    distToDoor: Number(distToDoor.toFixed(2)),
  };
}

/**
 * Outdoor Boonterm (ตู้บุญเติม) top-up kiosk placement immediately on the right side
 * of the 7-Eleven sliding glass doors on the front raised sidewalk apron.
 */
export const BOONTERM_LAYOUT = {
  worldX: COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX + 2.85,
  worldY: COMMERCIAL_DISTRICT_LAYOUT.sevenElevenFloorY,
  worldZ: COMMERCIAL_DISTRICT_LAYOUT.sevenElevenDoorZ + 0.62,
  localX: 2.85,
  localZ: COMMERCIAL_DISTRICT_LAYOUT.sevenElevenD / 2 + 0.62,
  width: 0.72,
  depth: 0.94,
} as const;

/**
 * Pure proximity fade for 7-Eleven indoor air conditioner hum (`bretbernhoft-air-conditioner-02`).
 * Fades smoothly up across the automatic doorway threshold (z = 25..28.2) and holds full hum indoors,
 * fading down smoothly back to 0 when walking outside.
 */
export function computeSevenElevenAcPresence(
  x: number,
  z: number,
): {
  inside: boolean;
  acGain: number;
  natureDuckFactor: number;
} {
  const inside = isPointInsideSevenEleven(x, z);
  if (inside) {
    // Deeper inside store -> full hum; right inside entrance -> smooth transition from doorway
    const depthInside = Math.max(0, COMMERCIAL_DISTRICT_LAYOUT.sevenElevenDoorZ - z);
    const acGain = Number(Math.min(1, 0.78 + Math.min(1, depthInside / 3.2) * 0.22).toFixed(3));
    return {
      inside: true,
      acGain,
      natureDuckFactor: Number((1 - acGain * 0.86).toFixed(3)),
    };
  }

  const doorX = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX;
  const doorZ = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenDoorZ;
  const halfDoor = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenDoorW / 2;
  const dxDoor = Math.max(0, Math.abs(x - doorX) - halfDoor);
  const dzDoor = z >= doorZ ? z - doorZ : doorZ - z;
  const distFromDoor = Math.hypot(dxDoor, dzDoor);

  if (z >= doorZ - 0.4 && z <= doorZ + 3.4 && distFromDoor < 3.4) {
    const t = Math.max(0, Math.min(1, 1 - distFromDoor / 3.4));
    const smooth = t * t * (3 - 2 * t) * 0.65;
    return {
      inside: false,
      acGain: Number(smooth.toFixed(3)),
      natureDuckFactor: Number((1 - smooth * 0.86).toFixed(3)),
    };
  }

  return {
    inside: false,
    acGain: 0,
    natureDuckFactor: 1,
  };
}

/**
 * Computes outdoor tropical nature/bird ambience target gain [0..1],
 * active during gameplay outdoors and smoothly ducked inside 7-Eleven, Audio Shop, or loud speaker rigs.
 */
export function computeNatureAmbienceGain(params: {
  inGameplay: boolean;
  muted: boolean;
  sevenAcGain: number;
  audioShopGain: number;
  rigPlaying: boolean;
  rigSpatialGain: number;
}): number {
  if (!params.inGameplay || params.muted) return 0;
  const sevenDuck = Math.max(0.14, 1 - Math.max(0, Math.min(1, params.sevenAcGain)) * 0.86);
  const shopDuck = Math.max(0.18, 1 - Math.max(0, Math.min(1, params.audioShopGain)) * 0.82);
  const rigDuck = params.rigPlaying
    ? Math.max(0.24, 1 - Math.max(0, Math.min(1, params.rigSpatialGain)) * 0.76)
    : 1;
  return Number((0.42 * Math.min(sevenDuck, shopDuck) * rigDuck).toFixed(3));
}


/**
 * Pure cloth-wrinkle displacement solver for the hanging storefront vinyl banner (ป้ายไวนิลยับๆ).
 * Coordinates u in [0, 1] left->right, v in [0, 1] bottom->top.
 * Top corners/grommets stay taut at z = 0 while fabric drapes with diagonal creases and breeze ripples.
 */
export function computeVinylBannerVertexOffset(
  u: number,
  v: number,
): { dx: number; dy: number; dz: number } {
  const cu = Math.max(0, Math.min(1, u));
  const cv = Math.max(0, Math.min(1, v));
  // Top edge is tied at 5 grommets (u = 0, 0.25, 0.5, 0.75, 1.0); sag peaks between grommets & near bottom
  const topGrommetWave = Math.abs(Math.sin(cu * Math.PI * 4));
  const looseness = 0.22 + (1 - cv) * 0.78;
  const diagonalFold1 = Math.sin((cu * 3.8 + cv * 2.1) * Math.PI) * 0.042;
  const diagonalFold2 = Math.sin((cu * 6.5 - cv * 3.4) * Math.PI) * 0.026;
  const verticalRipple = Math.sin(cu * Math.PI * 7.0 + 0.5) * 0.022 * topGrommetWave;
  const bellySag = Math.sin(cv * Math.PI) * Math.sin(cu * Math.PI) * 0.032;
  const dz = (diagonalFold1 + diagonalFold2 + verticalRipple + bellySag) * looseness;
  // Subtle gravity drape downward between top tie-cords
  const dy = -0.045 * topGrommetWave * (0.35 + 0.65 * (1 - cv)) - 0.025 * Math.sin(cu * Math.PI) * cv;
  // Slight horizontal pinch near top edge
  const dx = Math.sin(cu * Math.PI * 2) * 0.015 * (1 - cv);
  return { dx, dy, dz };
}

/**
 * Computes smooth entrance/interior proximity fade for the Audio Equipment Shop radio ("Café Mellow").
 * Returns proximityGain in [0, 1] (0 far outside, smoothly fading up through doorway and peaking near counter radio).
 */
export function computeAudioShopPresence(
  x: number,
  z: number,
): {
  inside: boolean;
  proximityGain: number;
  bgmDuckFactor: number;
  distToRadio: number;
} {
  const inside = isPointInsideAudioShop(x, z);
  const distToRadio = Math.hypot(x - AUDIO_SHOP_LAYOUT.radioX, z - AUDIO_SHOP_LAYOUT.radioZ);

  if (inside) {
    // Inside showroom: minimum 0.70 near walls/doorway, smoothly rising to 1.0 near counter radio
    const radioBoost = Math.max(0, Math.min(1, 1 - Math.max(0, distToRadio - 3.0) / 11.5));
    const proximityGain = Number((0.70 + radioBoost * 0.30).toFixed(3));
    return {
      inside: true,
      proximityGain,
      bgmDuckFactor: Number((1 - proximityGain * 0.88).toFixed(3)),
      distToRadio: Number(distToRadio.toFixed(2)),
    };
  }

  // Smooth doorway exterior fade across open threshold (z = 29..33.5 within entrance corridor)
  const dxDoor = x < AUDIO_SHOP_LAYOUT.doorMinX
    ? AUDIO_SHOP_LAYOUT.doorMinX - x
    : x > AUDIO_SHOP_LAYOUT.doorMaxX
      ? x - AUDIO_SHOP_LAYOUT.doorMaxX
      : 0;
  const dzDoor = z > AUDIO_SHOP_LAYOUT.doorZ
    ? z - AUDIO_SHOP_LAYOUT.doorZ
    : z < AUDIO_SHOP_LAYOUT.minZ
      ? AUDIO_SHOP_LAYOUT.minZ - z
      : 0;
  const distFromDoorway = Math.hypot(dxDoor, dzDoor);

  if (z >= AUDIO_SHOP_LAYOUT.doorZ - 0.5 && distFromDoorway < 4.5) {
    const t = Math.max(0, Math.min(1, 1 - distFromDoorway / 4.5));
    const smooth = t * t * (3 - 2 * t) * 0.68;
    return {
      inside: false,
      proximityGain: Number(smooth.toFixed(3)),
      bgmDuckFactor: Number((1 - smooth * 0.88).toFixed(3)),
      distToRadio: Number(distToRadio.toFixed(2)),
    };
  }

  return {
    inside: false,
    proximityGain: 0,
    bgmDuckFactor: 1,
    distToRadio: Number(distToRadio.toFixed(2)),
  };
}

/**
 * Deterministic roadside utility pole coordinates strictly outside the 6.8m-wide
 * Wat Khok Nao asphalt road + steel guardrails (+6.2m lateral offset from road centerline)
 */
export function getWatRoadsidePoleCoords(): Array<[number, number]> {
  const zList = [4, -22, -50, -78, -108, -134, -158, -256, -274, -334, -362, -390, -422, -452];
  return zList.map((z) => [Number((watRoadCenterX(z) + 6.2).toFixed(2)), z]);
}

/**
 * Roadside layout for Huge Relocated Wat Na Khok (วัดโคกนาวขนาดใหญ่) beyond BOTH canal bridges at z = -395,
 * strictly WEST of the road (ข้างถนน) with a vast open Audio Demo Grounds & grand Thai Sala pavilion.
 */
export const WAT_NA_KHOK_LAYOUT = {
  entranceZ: -395,
  // Ornate temple archway gate (ซุ้มประตูวัดนาโคก) beside the road, facing East (+X) toward the road
  gateX: -152,
  gateZ: -395,
  gateRotY: Math.PI / 2,
  // Huge 116m (X) x 124m (Z) temple compound & open Audio Demo Grounds centered behind the gate, facing East (+X)
  complexX: -224,
  complexZ: -395,
  complexRotY: Math.PI / 2,
  // World-space bounding box of the expanded 116m (X) x 124m (Z) temple courtyard & open demo grounds
  minX: -282,
  maxX: -166,
  minZ: -457,
  maxZ: -333,
  // Exact concrete slab surface elevations matching worldBuilder meshes
  courtyardFloorY: 0.24,
  drivewayFloorY: 0.2,
  drivewayMinX: -169,
  drivewayMaxX: -129,
  drivewayHalfWidthZ: 5.8,
  // Wide-open Audio Demo Plaza right inside the front courtyard (50m x 110m flat stone ground)
  demoPlazaX: -195,
  demoPlazaZ: -395,
  // Large open-air Thai Sala pavilion flanking the open demo grounds
  salaX: -206,
  salaZ: -435,
} as const;

export function isPointInsideWatNaKhokCompound(x: number, z: number): boolean {
  return (
    x >= WAT_NA_KHOK_LAYOUT.minX &&
    x <= WAT_NA_KHOK_LAYOUT.maxX &&
    z >= WAT_NA_KHOK_LAYOUT.minZ &&
    z <= WAT_NA_KHOK_LAYOUT.maxZ
  );
}

export function isPointOnWatNaKhokDriveway(x: number, z: number): boolean {
  return (
    x >= WAT_NA_KHOK_LAYOUT.drivewayMinX &&
    x <= WAT_NA_KHOK_LAYOUT.drivewayMaxX &&
    Math.abs(z - WAT_NA_KHOK_LAYOUT.gateZ) <= WAT_NA_KHOK_LAYOUT.drivewayHalfWidthZ
  );
}

/**
 * Natural Rear Canal Channel behind Wat Na Khok (WEST of the temple's rear perimeter wall at minX = -282).
 */
export const WAT_REAR_RIVER_LAYOUT = {
  riverCenterXBase: -339,
  riverHalfWidth: 18,
  riverWaterSurfaceY: -0.62,
  riverBedDepthY: -2.35,
  riverMinZ: -472,
  riverMaxZ: -294,
} as const;

export function rearRiverCenterX(z: number): number {
  return WAT_REAR_RIVER_LAYOUT.riverCenterXBase + Math.sin((z + 395) * 0.028) * 3.5;
}

/**
 * Coordinates for Roadside 4-Tube LED Poles (IMG_0769: ไฟหลัก 4 หลอด — Yellow/Cyan/Magenta/Green)
 * lining the Wat road corridor.
 */
export function getRoadsideFourTubeLightCoords(): Array<[number, number]> {
  const coords: Array<[number, number]> = [];
  // Along East & West shoulders of Wat Road approaching & passing Wat Na Khok
  const watRoadZs = [-138, -162, -252, -272, -334, -354, -374, -416, -436, -456];
  for (const z of watRoadZs) {
    const cx = watRoadCenterX(z);
    coords.push([Number((cx + 4.9).toFixed(2)), z]);
    if (z <= -334 && z >= -456) {
      coords.push([Number((cx - 4.9).toFixed(2)), z]);
    }
  }
  return coords;
}

/**
 * Coordinates for Scenic LED Palm Light Towers (IMG_0770: ไฟปาล์ม) placed purely for beauty
 * along the roadside beside the Wat Na Khok perimeter wall (ข้างถนนข้างกำแพงวัด), outside the temple.
 */
export function getWatWallPalmLightCoords(): Array<[number, number]> {
  return [
    [-158, -448],
    [-158, -428],
    [-158, -410],
    [-158, -380],
    [-158, -362],
    [-158, -342],
    [-182, -329],
    [-208, -329],
  ];
}

/**
 * Rural Village (หมู่บ้านชนบทหน้าวัดโคกนาว) located East across the Wat Road from Wat Khok Nao,
 * plus the Lattice PA Speaker Tower (หอกระจายข่าวตามสาย) set just outside the village edge.
 */
export const RURAL_VILLAGE_LAYOUT = {
  minX: -118,
  maxX: -64,
  minZ: -434,
  maxZ: -354,
  centerX: -91,
  centerZ: -394,
  spawnX: -43,
  spawnZ: -356,
  spawnRotY: -2.42,
  chickenZoneCenterX: -82,
  chickenZoneCenterZ: -386,
  chickenZoneInnerRadius: 20,
  chickenZoneOuterRadius: 56,
} as const;

export const PA_SPEAKER_TOWER_LAYOUT = {
  x: -50,
  z: -406,
  height: 12.6,
  padHalfSize: 1.05,
  guyRadius: 6.4,
  audibleMaxDist: 175,
  // Daily 08:00 and 18:00 Thailand Flag & National Anthem broadcast schedule (in minutes of day)
  morningScheduleMinutes: 8 * 60, // 08:00 (480)
  eveningScheduleMinutes: 18 * 60, // 18:00 (1080)
  // Audio clip duration ~78 seconds -> 1.35 in-game broadcast trigger window
  broadcastWindowMinutes: 1.5,
} as const;

export function isPointInRuralVillageZone(x: number, z: number, margin = 0): boolean {
  const inVillage =
    x >= RURAL_VILLAGE_LAYOUT.minX - margin &&
    x <= RURAL_VILLAGE_LAYOUT.maxX + margin &&
    z >= RURAL_VILLAGE_LAYOUT.minZ - margin &&
    z <= RURAL_VILLAGE_LAYOUT.maxZ + margin;
  const inEntranceApron =
    x >= -68 - margin &&
    x <= -34 + margin &&
    z >= -420 - margin &&
    z <= -346 + margin;
  const nearTower =
    Math.hypot(x - PA_SPEAKER_TOWER_LAYOUT.x, z - PA_SPEAKER_TOWER_LAYOUT.z) <=
    PA_SPEAKER_TOWER_LAYOUT.guyRadius + 6 + margin;
  return inVillage || inEntranceApron || nearTower;
}

/**
 * Computes smooth spatial gain [0..1] for village chicken ambience ("เสียงไก่ในหมู่บ้าน").
 * Fades smoothly up inside the village chicken zone and fades smoothly down to 0 when leaving.
 */
export function computeChickenAmbienceGain(params: {
  x: number;
  z: number;
  inGameplay: boolean;
  muted?: boolean;
}): number {
  if (!params.inGameplay || params.muted) return 0;
  const dist = Math.hypot(
    params.x - RURAL_VILLAGE_LAYOUT.chickenZoneCenterX,
    params.z - RURAL_VILLAGE_LAYOUT.chickenZoneCenterZ,
  );
  if (dist <= RURAL_VILLAGE_LAYOUT.chickenZoneInnerRadius) return 1;
  if (dist >= RURAL_VILLAGE_LAYOUT.chickenZoneOuterRadius) return 0;
  const t =
    1 -
    (dist - RURAL_VILLAGE_LAYOUT.chickenZoneInnerRadius) /
      (RURAL_VILLAGE_LAYOUT.chickenZoneOuterRadius - RURAL_VILLAGE_LAYOUT.chickenZoneInnerRadius);
  // Smoothstep falloff so entering/leaving the zone fades organically
  return Number((t * t * (3 - 2 * t)).toFixed(4));
}

export interface VillageBathingJarSpot {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  lidStyle: 'zinc' | 'wood';
  slabOrigin: boolean;
}

/**
 * Outdoor bathing water jars (โอ่งอาบน้ำ / โอ่งมังกรปิดฝาโอ่ง) beside the 4 rural village stilt houses.
 * Paired on concrete wash slabs so players see realistic glazed jars with fitted lids that vibrate
 * and chatter whenever placed speakers play music nearby.
 */
export const VILLAGE_BATHING_JAR_SPOTS: readonly VillageBathingJarSpot[] = [
  { id: 'jar_h1_main', x: -107.4, z: -412.6, radius: 0.45, height: 0.88, lidStyle: 'zinc', slabOrigin: true },
  { id: 'jar_h1_side', x: -106.35, z: -412.85, radius: 0.36, height: 0.74, lidStyle: 'wood', slabOrigin: false },
  { id: 'jar_h2_main', x: -79.4, z: -414.5, radius: 0.45, height: 0.88, lidStyle: 'zinc', slabOrigin: true },
  { id: 'jar_h2_side', x: -78.35, z: -414.75, radius: 0.36, height: 0.74, lidStyle: 'wood', slabOrigin: false },
  { id: 'jar_h3_main', x: -102.6, z: -377.4, radius: 0.45, height: 0.88, lidStyle: 'zinc', slabOrigin: true },
  { id: 'jar_h3_side', x: -101.55, z: -377.15, radius: 0.36, height: 0.74, lidStyle: 'wood', slabOrigin: false },
  { id: 'jar_h4_main', x: -71.8, z: -377.8, radius: 0.45, height: 0.88, lidStyle: 'zinc', slabOrigin: true },
  { id: 'jar_h4_side', x: -70.75, z: -378.05, radius: 0.36, height: 0.74, lidStyle: 'wood', slabOrigin: false },
];

export interface VillageJarSpeakerInput {
  x: number;
  z: number;
  wattage: number;
  category: SpeakerCategory;
}

export interface VillageJarLidPose {
  intensity: number;
  offsetY: number;
  tiltX: number;
  tiltZ: number;
  yawJitter: number;
}

/**
 * Pure beat-reactive physics solver for village bathing water jar lids (ฝาโอ่งสั่นตามเบส).
 * Returns exact zero rest pose when silent or when no active speakers are within acoustic range,
 * and lively rim-bounce + chatter tilt when speakers play bass nearby.
 */
export function computeVillageJarLidVibration(params: {
  jarX: number;
  jarZ: number;
  jarIndex: number;
  speakers: readonly VillageJarSpeakerInput[];
  isPlaying: boolean;
  sub: number;
  kick?: number;
  drum?: number;
  kickHit?: boolean;
  bassPunchBoost?: number;
  bassBoostActive?: boolean;
  elapsedSec: number;
}): VillageJarLidPose {
  if (!params.isPlaying || params.speakers.length === 0) {
    return { intensity: 0, offsetY: 0, tiltX: 0, tiltZ: 0, yawJitter: 0 };
  }

  const subEnergy = Math.max(
    params.sub || 0,
    (params.kick ?? 0) * 1.15,
    (params.drum ?? 0) * 0.7,
    params.kickHit ? 0.92 : 0,
  );
  if (subEnergy <= 0.015) {
    return { intensity: 0, offsetY: 0, tiltX: 0, tiltZ: 0, yawJitter: 0 };
  }

  let strongest = 0;
  let secondarySum = 0;
  for (const sp of params.speakers) {
    const catWeight =
      sp.category === 'sub'
        ? 1.35
        : sp.category === 'full_range'
          ? 1.05
          : sp.category === 'mid'
            ? 0.62
            : sp.category === 'amp'
              ? 0.28
              : sp.category === 'high'
                ? 0.18
                : 0;
    if (catWeight <= 0) continue;

    const dist = Math.hypot(sp.x - params.jarX, sp.z - params.jarZ);
    if (dist >= 42) continue;

    const distFactor =
      dist <= 2.2 ? 1.0 : Math.pow(Math.max(0, 1 - (dist - 2.2) / 39.8), 1.65);
    const wattFactor = 0.78 + Math.min(0.85, Math.sqrt(Math.max(200, sp.wattage) / 1800) * 0.42);
    const contrib = catWeight * distFactor * wattFactor;
    if (contrib > strongest) {
      secondarySum += strongest * 0.25;
      strongest = contrib;
    } else {
      secondarySum += contrib * 0.25;
    }
  }

  const spatialBass = Math.min(1.85, strongest + secondarySum);
  if (spatialBass <= 0.02) {
    return { intensity: 0, offsetY: 0, tiltX: 0, tiltZ: 0, yawJitter: 0 };
  }

  const ampFactor =
    Math.min(1.45, 0.85 + (Math.max(1, params.bassPunchBoost ?? 1) - 1) * 0.25) *
    (params.bassBoostActive ? 1.25 : 1.0);
  const rawIntensity = spatialBass * subEnergy * ampFactor;
  const intensity = Math.max(0, Math.min(1.35, rawIntensity));
  if (intensity <= 0.015) {
    return { intensity: 0, offsetY: 0, tiltX: 0, tiltZ: 0, yawJitter: 0 };
  }

  const phase = params.elapsedSec * (34 + (params.jarIndex % 5) * 3.9) + params.jarIndex * 1.85;
  const chatter =
    Math.abs(Math.sin(phase)) * 0.6 + Math.abs(Math.sin(phase * 1.73 + 0.9)) * 0.4;
  const kickLift = params.kickHit ? 0.016 * Math.min(1.2, spatialBass) : 0;

  return {
    intensity: Number(intensity.toFixed(4)),
    offsetY: Number(Math.min(0.056, intensity * (0.008 + chatter * 0.025) + kickLift).toFixed(4)),
    tiltX: Number((Math.sin(phase * 1.15) * intensity * 0.095).toFixed(4)),
    tiltZ: Number((Math.cos(phase * 1.42 + 0.7) * intensity * 0.105).toFixed(4)),
    yawJitter: Number((Math.sin(phase * 0.85 + 2.1) * intensity * 0.06).toFixed(4)),
  };
}

export const THAILAND_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Returns real Thailand wall-clock time (Asia/Bangkok, UTC+7 year-round, no DST).
 */
export function getThailandTimeInfo(nowMs: number = Date.now()): {
  minutesOfDay: number;
  hours: number;
  minutes: number;
  seconds: number;
  formattedHhMm: string;
  formattedHhMmSs: string;
} {
  const thDate = new Date(nowMs + THAILAND_UTC_OFFSET_MS);
  const hours = thDate.getUTCHours();
  const minutes = thDate.getUTCMinutes();
  const seconds = thDate.getUTCSeconds();
  const ms = thDate.getUTCMilliseconds();
  const minutesOfDay = hours * 60 + minutes + (seconds + ms / 1000) / 60;
  const hhStr = String(hours).padStart(2, '0');
  const mmStr = String(minutes).padStart(2, '0');
  const ssStr = String(seconds).padStart(2, '0');
  return {
    minutesOfDay,
    hours,
    minutes,
    seconds,
    formattedHhMm: `${hhStr}:${mmStr}`,
    formattedHhMmSs: `${hhStr}:${mmStr}:${ssStr}`,
  };
}

/**
 * Evaluates daily 08:00 & 18:00 Thailand Time (UTC+7) National Anthem PA Tower broadcast status,
 * exact broadcast elapsed seconds offset, distance attenuation, and outdoor valley echo wet mix.
 */
export function evaluatePaTowerBroadcast(params: {
  timeOfDayMinutes: number;
  listenerX: number;
  listenerZ: number;
  manualOverrideActive?: boolean;
  muted?: boolean;
}): {
  scheduledSlot: 'morning_0800' | 'evening_1800' | null;
  shouldPlay: boolean;
  distance: number;
  spatialGain: number;
  echoWetMix: number;
  lowpassHz: number;
  formattedTime: string;
  elapsedBroadcastSec: number;
} {
  const normMin = ((params.timeOfDayMinutes % 1440) + 1440) % 1440;
  const hh = Math.floor(normMin / 60);
  const mm = Math.floor(normMin % 60);
  const formattedTime = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  const inMorningWindow =
    normMin >= PA_SPEAKER_TOWER_LAYOUT.morningScheduleMinutes &&
    normMin < PA_SPEAKER_TOWER_LAYOUT.morningScheduleMinutes + PA_SPEAKER_TOWER_LAYOUT.broadcastWindowMinutes;
  const inEveningWindow =
    normMin >= PA_SPEAKER_TOWER_LAYOUT.eveningScheduleMinutes &&
    normMin < PA_SPEAKER_TOWER_LAYOUT.eveningScheduleMinutes + PA_SPEAKER_TOWER_LAYOUT.broadcastWindowMinutes;

  const scheduledSlot: 'morning_0800' | 'evening_1800' | null = inMorningWindow
    ? 'morning_0800'
    : inEveningWindow
      ? 'evening_1800'
      : null;

  const elapsedBroadcastSec =
    scheduledSlot === 'morning_0800'
      ? Math.max(0, Number(((normMin - PA_SPEAKER_TOWER_LAYOUT.morningScheduleMinutes) * 60).toFixed(2)))
      : scheduledSlot === 'evening_1800'
        ? Math.max(0, Number(((normMin - PA_SPEAKER_TOWER_LAYOUT.eveningScheduleMinutes) * 60).toFixed(2)))
        : 0;

  const dist = Math.hypot(
    params.listenerX - PA_SPEAKER_TOWER_LAYOUT.x,
    params.listenerZ - PA_SPEAKER_TOWER_LAYOUT.z,
  );
  const shouldPlay = !params.muted && Boolean(scheduledSlot || params.manualOverrideActive);

  if (!shouldPlay || dist >= PA_SPEAKER_TOWER_LAYOUT.audibleMaxDist) {
    return {
      scheduledSlot,
      shouldPlay,
      distance: Number(dist.toFixed(2)),
      spatialGain: 0,
      echoWetMix: 0.34,
      lowpassHz: 6200,
      formattedTime,
      elapsedBroadcastSec,
    };
  }

  // Horn speakers project far across the rural valley with slight high-frequency air roll-off & outdoor echo
  const normDist = Math.max(0, Math.min(1, dist / PA_SPEAKER_TOWER_LAYOUT.audibleMaxDist));
  const attenuation = Math.pow(1 - normDist, 1.35);
  const spatialGain = Number(Math.max(0.04, Math.min(1, attenuation)).toFixed(4));
  // Further away from the elevated horn speakers -> higher echo-to-dry ratio & softer highs (outdoor air absorption)
  const echoWetMix = Number((0.26 + normDist * 0.42).toFixed(3));
  const lowpassHz = Math.round(9200 - normDist * 6600);

  return {
    scheduledSlot,
    shouldPlay,
    distance: Number(dist.toFixed(2)),
    spatialGain,
    echoWetMix,
    lowpassHz,
    formattedTime,
    elapsedBroadcastSec,
  };
}

export const LOCOMOTION_SPEED_CONFIG = {
  walkMaxSpeed: 4.6,
  sprintMaxSpeed: 10.4,
  sprintFovBoost: 6.2,
  groundAccel: 20,
  airAccel: 7.5,
} as const;

// Significantly enlarged translucent red build zone matching the 46m x 26m open-bay speaker warehouse
export const WAREHOUSE_BUILD_ZONE = {
  minX: -21.6,
  maxX: 21.6,
  minZ: -35.6,
  maxZ: -12.0,
  centerX: 0,
  centerZ: -23.8,
  width: 43.2,
  depth: 23.6,
  height: 6.2,
  floorY: 0.35,
} as const;

// Full enlarged warehouse concrete pad & structure footprint
export const WAREHOUSE_FOOTPRINT = {
  minX: -24.2,
  maxX: 24.2,
  minZ: -38.2,
  maxZ: -10.5,
} as const;

export const WAREHOUSE_CENTER_BANNER_LAYOUT = {
  x: 0,
  y: 8.55,
  z: -24,
  width: 13.8,
  height: 4.65,
  imagePath: '/assets/aistudio/1791672030144_aafc4077.jpeg',
} as const;

// Front concrete yard & doorway apron outside the Speaker Warehouse (quiet/mute zone & no-speaker-placement zone)
export const WAREHOUSE_FRONT_YARD_BOUNDS = {
  minX: -29.0,
  maxX: 29.0,
  minZ: -12.0,
  maxZ: 19.5,
} as const;

export function isPointInWarehouseBuildZone(x: number, z: number): boolean {
  return (
    x >= WAREHOUSE_BUILD_ZONE.minX &&
    x <= WAREHOUSE_BUILD_ZONE.maxX &&
    z >= WAREHOUSE_BUILD_ZONE.minZ &&
    z <= WAREHOUSE_BUILD_ZONE.maxZ
  );
}

export function isPointInsideWarehouse(x: number, z: number): boolean {
  return (
    x >= WAREHOUSE_FOOTPRINT.minX &&
    x <= WAREHOUSE_FOOTPRINT.maxX &&
    z >= WAREHOUSE_FOOTPRINT.minZ &&
    z <= WAREHOUSE_FOOTPRINT.maxZ
  );
}

export function isPointInWarehouseFrontYard(x: number, z: number): boolean {
  return (
    x >= WAREHOUSE_FRONT_YARD_BOUNDS.minX &&
    x <= WAREHOUSE_FRONT_YARD_BOUNDS.maxX &&
    z > WAREHOUSE_BUILD_ZONE.maxZ &&
    z <= WAREHOUSE_FRONT_YARD_BOUNDS.maxZ
  );
}

export function isPointInWarehouseQuietZone(x: number, z: number): boolean {
  return isPointInsideWarehouse(x, z) || isPointInWarehouseFrontYard(x, z);
}

export function evaluateWarehouseQuietZone(x: number, z: number): WarehouseQuietZoneStatus {
  const inWarehouse = isPointInsideWarehouse(x, z);
  const inFrontYard = isPointInWarehouseFrontYard(x, z);
  return {
    inQuietZone: inWarehouse || inFrontYard,
    inFrontYard,
    inWarehouse,
  };
}

/**
 * Returns sampled road centerlines across ALL interconnected roads & tunnel routes
 * for verifying connectivity and ensuring zero intrusion into WAREHOUSE_FOOTPRINT.
 */
export function getAllRoadPolylines(): Record<string, Array<[number, number]>> {
  const watPts: Array<[number, number]> = [];
  for (let z = 15; z >= ROAD_TUNNEL_LAYOUT.minMapZ; z -= 10) {
    watPts.push([Number(watRoadCenterX(z).toFixed(2)), z]);
  }
  if (watPts[watPts.length - 1][1] !== ROAD_TUNNEL_LAYOUT.minMapZ) {
    watPts.push([Number(watRoadCenterX(ROAD_TUNNEL_LAYOUT.minMapZ).toFixed(2)), ROAD_TUNNEL_LAYOUT.minMapZ]);
  }
  const beachPts: Array<[number, number]> = [];
  for (let z = 15; z <= 216; z += 12) {
    beachPts.push([Number(beachRoadCenterX(z).toFixed(2)), z]);
  }
  const parkWestPts: Array<[number, number]> = [
    [12, 16],
    [36, 24.9],
    [60, 33.8],
    [82, 42],
  ];
  const parkEastPts: Array<[number, number]> = [];
  for (let x = 134; x <= ROAD_TUNNEL_LAYOUT.maxMapX; x += 24) {
    parkEastPts.push([x, 42]);
  }
  if (parkEastPts[parkEastPts.length - 1][0] !== ROAD_TUNNEL_LAYOUT.maxMapX) {
    parkEastPts.push([ROAD_TUNNEL_LAYOUT.maxMapX, 42]);
  }
  const parkNorthTunnelPts: Array<[number, number]> = [
    [108, 16],
    [108, -24],
    [108, -64],
    [108, -95],
    [64, -95],
    [28, -95],
    [0, -95],
    [-28, -95],
    [Number(watRoadCenterX(-95).toFixed(2)), -95],
  ];
  const parkToBeachPts: Array<[number, number]> = [];
  for (let z = 68; z <= ROAD_TUNNEL_LAYOUT.coastalHighwayZ; z += 18) {
    parkToBeachPts.push([108, z]);
  }
  const coastalHighwayPts: Array<[number, number]> = [];
  for (let x = ROAD_TUNNEL_LAYOUT.minMapX; x <= ROAD_TUNNEL_LAYOUT.maxMapX; x += 28) {
    coastalHighwayPts.push([x, ROAD_TUNNEL_LAYOUT.coastalHighwayZ]);
  }
  if (coastalHighwayPts[coastalHighwayPts.length - 1][0] !== ROAD_TUNNEL_LAYOUT.maxMapX) {
    coastalHighwayPts.push([ROAD_TUNNEL_LAYOUT.maxMapX, ROAD_TUNNEL_LAYOUT.coastalHighwayZ]);
  }
  const yardWestBorderPts: Array<[number, number]> = [
    [14, ROAD_TUNNEL_LAYOUT.yardCrossZ],
    [-34, ROAD_TUNNEL_LAYOUT.yardCrossZ],
    [-120, ROAD_TUNNEL_LAYOUT.yardCrossZ],
    [-260, ROAD_TUNNEL_LAYOUT.yardCrossZ],
    [ROAD_TUNNEL_LAYOUT.minMapX, ROAD_TUNNEL_LAYOUT.yardCrossZ],
  ];
  const tunnelWestNorthEdgePts: Array<[number, number]> = [
    [108, -95],
    [240, -95],
    [ROAD_TUNNEL_LAYOUT.maxMapX, -95],
  ];
  const tunnelFarWestPts: Array<[number, number]> = [
    [Number(watRoadCenterX(-95).toFixed(2)), -95],
    [-240, -95],
    [ROAD_TUNNEL_LAYOUT.minMapX, -95],
  ];
  return {
    watRoad: watPts,
    beachRoad: beachPts,
    parkWest: parkWestPts,
    parkEast: parkEastPts,
    parkNorthTunnel: parkNorthTunnelPts,
    parkToBeach: parkToBeachPts,
    coastalHighway: coastalHighwayPts,
    yardWestBorder: yardWestBorderPts,
    tunnelEastBorder: tunnelWestNorthEdgePts,
    tunnelWestBorder: tunnelFarWestPts,
  };
}

export function isPointNearAnyRoadCorridor(x: number, z: number, margin = 6.5): boolean {
  // Wat Khok Nao road (z: 18 .. -472)
  if (z <= 18 && z >= -472 && Math.abs(x - watRoadCenterX(z)) <= margin) return true;
  // Beach road (z: 14 .. 216)
  if (z >= 14 && z <= 216 && Math.abs(x - beachRoadCenterX(z)) <= margin) return true;
  // Park West connector (12,16) -> (66,42)
  if (x >= 10 && x <= 70 && z >= 8 && z <= 52) {
    const connZ = 16 + ((x - 10) / 60) * 26;
    if (Math.abs(z - connZ) <= margin) return true;
  }
  // Park East extension (150..435, z = 42)
  if (x >= 146 && x <= 438 && Math.abs(z - 42) <= margin) return true;
  // Park North-South Spine (x = 108, z = -98 .. 184) excluding central park monument circle
  if (Math.abs(x - PUBLIC_PARK_LAYOUT.centerX) <= margin && z >= -98 && z <= 186) return true;
  // Tunnel Bypass Corridor East-West (z = -95, x = -435 .. 435)
  if (Math.abs(z - ROAD_TUNNEL_LAYOUT.centerZ) <= margin && x >= -435 && x <= 435) return true;
  // South Yard Cross-Avenue & West Map Edge Road (z = 15, x = -435 .. 16)
  if (Math.abs(z - ROAD_TUNNEL_LAYOUT.yardCrossZ) <= margin && x >= -435 && x <= 16) return true;
  // Beach Coastal Highway East-West (z = 182, x = -435 .. 435)
  if (Math.abs(z - ROAD_TUNNEL_LAYOUT.coastalHighwayZ) <= margin && x >= -435 && x <= 435) return true;
  // Audio Equipment Shop & surrounding Commercial District (7-Eleven, Shophouses, Parking Lot)
  if (isPointInCommercialDistrict(x, z, 3)) {
    return true;
  }
  // Made-to-Order Restaurant District (ร้านอาหารตามสั่ง) South of East Park Road
  if (isPointInRestaurantDistrict(x, z, 3)) {
    return true;
  }
  return false;
}

/**
 * Deterministic terrain height function shared across physics, world building,
 * bridge decks, river canal beds, tunnel corridors, public park, and unit tests.
 */
export function groundHeightAt(x: number, z: number): number {
  // Raised concrete workshop floor inside the enlarged 46m x 26m speaker warehouse
  if (Math.abs(x) <= 23.6 && z >= -37.6 && z <= -10.8) {
    return WAREHOUSE_BUILD_ZONE.floorY;
  }
  // Level flat collar surrounding the entire Speaker Warehouse & front concrete yard (prevents hill mesh triangles poking into interior/edges)
  if (Math.abs(x) <= 38 && z >= -50 && z <= 24) {
    return 0;
  }

  // Raised concrete workshop floor & smooth front drive-out apron for the Vehicle Build Warehouse (centerX = -88, z = -24)
  if (x >= -105.6 && x <= -70.4 && z >= -37.6 && z <= -10.8) {
    return VEHICLE_BUILD_ZONE.floorY;
  }
  if (x >= -106.5 && x <= -69.5 && z > -10.8 && z <= -8.6) {
    const tRampVeh = 1 - (z - -10.8) / 2.2;
    return VEHICLE_BUILD_ZONE.floorY * Math.max(0, Math.min(1, tRampVeh));
  }
  // Level flat collar surrounding the entire Vehicle Warehouse footprint (prevents hill mesh triangles poking into interior corners)
  if (x >= -122 && x <= -54 && z >= -52 && z <= 17) {
    return 0;
  }

  // Elevated showroom slab & smooth front entrance ramp for the Audio Equipment Shop (ร้านขายเครื่องเสียง)
  if (
    x >= AUDIO_SHOP_LAYOUT.minX &&
    x <= AUDIO_SHOP_LAYOUT.maxX &&
    z >= AUDIO_SHOP_LAYOUT.minZ &&
    z <= AUDIO_SHOP_LAYOUT.maxZ
  ) {
    return AUDIO_SHOP_LAYOUT.floorY;
  }
  if (
    x >= AUDIO_SHOP_LAYOUT.doorMinX - 1.2 &&
    x <= AUDIO_SHOP_LAYOUT.doorMaxX + 1.2 &&
    z > AUDIO_SHOP_LAYOUT.maxZ &&
    z <= AUDIO_SHOP_LAYOUT.maxZ + 1.8
  ) {
    const tRamp = 1 - (z - AUDIO_SHOP_LAYOUT.maxZ) / 1.8;
    return AUDIO_SHOP_LAYOUT.floorY * Math.max(0, Math.min(1, tRamp));
  }
  // Walkable raised tiled floor & smooth automatic-door entrance ramp for 7-Eleven
  const s7HalfW = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenW / 2;
  const s7HalfD = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenD / 2;
  const s7MinX = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX - s7HalfW;
  const s7MaxX = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX + s7HalfW;
  const s7MinZ = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ - s7HalfD;
  const s7MaxZ = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ + s7HalfD;
  if (x >= s7MinX && x <= s7MaxX && z >= s7MinZ && z <= s7MaxZ) {
    return COMMERCIAL_DISTRICT_LAYOUT.sevenElevenFloorY;
  }
  if (
    x >= COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX - 2.6 &&
    x <= COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX + 2.6 &&
    z > s7MaxZ &&
    z <= s7MaxZ + 1.8
  ) {
    const tRamp7 = 1 - (z - s7MaxZ) / 1.8;
    return COMMERCIAL_DISTRICT_LAYOUT.sevenElevenFloorY * Math.max(0, Math.min(1, tRamp7));
  }

  if (isPointInCommercialDistrict(x, z, 4) || (x >= 176 && x <= 324 && z >= 0 && z <= 46)) {
    return 0;
  }

  // Elevated main dining hall floor & smooth Entrance / Exit ramps for Made-to-Order Restaurant (ร้านอาหารตามสั่ง)
  const RL = MADE_TO_ORDER_RESTAURANT_LAYOUT;
  if (x >= RL.minX && x <= RL.maxX && z >= RL.minZ && z <= RL.maxZ) {
    return RL.floorY;
  }
  if (
    ((x >= RL.entranceMinX - 0.8 && x <= RL.entranceMaxX + 0.8) ||
      (x >= RL.exitMinX - 0.8 && x <= RL.exitMaxX + 0.8)) &&
    z >= RL.minZ - 1.8 &&
    z < RL.minZ
  ) {
    const tRampRest = 1 - (RL.minZ - z) / 1.8;
    return RL.floorY * Math.max(0, Math.min(1, tRampRest));
  }
  if (isPointInRestaurantDistrict(x, z, 4)) {
    return 0;
  }

  // Walkable & drivable West Arch Bridge leading past the Vehicle Warehouse to the Golden Rice Field (z = 15, x = -124..-192)
  if (isPointOnRiceFieldBridge(x, z)) {
    return riceFieldBridgeDeckHeightAt(x);
  }

  // Level terraced golden rice paddy work zone & entrance apron immediately west of the bridge
  if (isPointInRiceFieldWorkZone(x, z, 8)) {
    return 0;
  }

  // Carved irrigation stream running beneath the West Rice-Field Bridge around x = -158
  if (
    z >= RICE_FIELD_BRIDGE_LAYOUT.streamMinZ &&
    z <= RICE_FIELD_BRIDGE_LAYOUT.streamMaxZ &&
    Math.abs(x - RICE_FIELD_BRIDGE_LAYOUT.streamCenterX) < RICE_FIELD_BRIDGE_LAYOUT.streamHalfWidth + 6.5
  ) {
    const sDist = Math.abs(x - RICE_FIELD_BRIDGE_LAYOUT.streamCenterX);
    const tBank = Math.max(
      0,
      Math.min(1, (RICE_FIELD_BRIDGE_LAYOUT.streamHalfWidth + 6.5 - sDist) / 8.5),
    );
    const smoothStream = tBank * tBank * (3 - 2 * tBank);
    return smoothStream * RICE_FIELD_BRIDGE_LAYOUT.streamBedDepthY;
  }

  // Walkable raised concrete bridge deck & ramps spanning Canal 1 (z = -205)
  if (isPointOnCanalBridge(x, z)) {
    return bridgeDeckHeightAt(z);
  }

  // Walkable raised concrete bridge deck & ramps spanning Canal 2 (z = -302)
  if (isPointOnCanal2Bridge(x, z)) {
    return bridge2DeckHeightAt(z);
  }

  // Carved rear river canal behind Wat Na Khok flowing North-South along x ~ -339 (connecting into Canal 2)
  if (
    x < -314 &&
    z >= WAT_REAR_RIVER_LAYOUT.riverMinZ &&
    z <= WAT_REAR_RIVER_LAYOUT.riverMaxZ
  ) {
    const rcx = rearRiverCenterX(z);
    const rDist = Math.abs(x - rcx);
    if (rDist < WAT_REAR_RIVER_LAYOUT.riverHalfWidth + 6.5) {
      const tBank = Math.max(
        0,
        Math.min(1, (WAT_REAR_RIVER_LAYOUT.riverHalfWidth + 6.5 - rDist) / 8.5),
      );
      const smoothRearRiver = tBank * tBank * (3 - 2 * tBank);
      return smoothRearRiver * WAT_REAR_RIVER_LAYOUT.riverBedDepthY;
    }
  }

  // Carved river/canal 1 channel crossing the valley around z = -205
  const riverZ = canalCenterZ(x);
  const riverDist = Math.abs(z - riverZ);
  if (riverDist < CANAL_RIVER_LAYOUT.halfWidth + 5) {
    const tBank = Math.max(0, Math.min(1, (CANAL_RIVER_LAYOUT.halfWidth + 5 - riverDist) / 7.5));
    const smoothRiver = tBank * tBank * (3 - 2 * tBank);
    return smoothRiver * CANAL_RIVER_LAYOUT.bedDepthY;
  }

  // Carved river/canal 2 channel crossing farther north around z = -302 before huge Wat Khok Nao
  const river2Z = canal2CenterZ(x);
  const river2Dist = Math.abs(z - river2Z);
  if (river2Dist < CANAL2_RIVER_LAYOUT.halfWidth + 4.5) {
    const tBank2 = Math.max(0, Math.min(1, (CANAL2_RIVER_LAYOUT.halfWidth + 4.5 - river2Dist) / 6.5));
    const smoothRiver2 = tBank2 * tBank2 * (3 - 2 * tBank2);
    return smoothRiver2 * CANAL2_RIVER_LAYOUT.bedDepthY;
  }

  // Flat Public Park plaza & central monument grounds
  const distFromPark = Math.hypot(x - PUBLIC_PARK_LAYOUT.centerX, z - PUBLIC_PARK_LAYOUT.centerZ);
  if (distFromPark <= PUBLIC_PARK_LAYOUT.radius + 3) {
    return 0;
  }

  // Flat enlarged warehouse plaza & connecting driveway
  const distFromYard = Math.hypot(x * 0.72, (z + 2) * 0.85);
  if (distFromYard < 32) return 0;

  let roadFlatten = 0;
  const applyFlattenCorridor = (dist: number, flatHalfW: number, blendOuter: number): number | null => {
    if (dist <= flatHalfW) return 0;
    if (dist < blendOuter) {
      const t = (blendOuter - dist) / (blendOuter - flatHalfW);
      roadFlatten = Math.max(roadFlatten, t * t * (3 - 2 * t));
    }
    return null;
  };

  // Connector road from central yard (12, 16) out East to the expanded Public Park (66, 42)
  if (x >= 10 && x <= 70 && z >= 8 && z <= 52) {
    const tConn = Math.max(0, Math.min(1, (x - 10) / 60));
    const connZ = 16 + tConn * 26;
    if (applyFlattenCorridor(Math.abs(z - connZ), 4.8, 14) === 0) return 0;
  }

  // Park East extension (x: 146..438, z = 42)
  if (x >= 146 && x <= 438) {
    if (applyFlattenCorridor(Math.abs(z - 42), 4.8, 14) === 0) return 0;
  }

  // Park North-South spine (x = 108, z = -98 .. 184) linking Park <-> Tunnel Corridor & Park <-> Beach Highway
  if (z >= -98 && z <= 186) {
    if (applyFlattenCorridor(Math.abs(x - PUBLIC_PARK_LAYOUT.centerX), 4.8, 14) === 0) return 0;
  }

  // North-West Road Tunnel & Perimeter Corridor (z = -95, x = -435 .. 435)
  if (x >= -435 && x <= 435) {
    if (applyFlattenCorridor(Math.abs(z - ROAD_TUNNEL_LAYOUT.centerZ), 5.6, 15) === 0) return 0;
  }

  // South Yard Cross-Avenue & West Map Edge Road (z = 15, x = -435 .. 16)
  if (x >= -435 && x <= 16) {
    if (applyFlattenCorridor(Math.abs(z - ROAD_TUNNEL_LAYOUT.yardCrossZ), 4.8, 14) === 0) return 0;
  }

  // Beach Coastal East-West Highway (z = 182, x = -435 .. 435)
  if (x >= -435 && x <= 435) {
    if (applyFlattenCorridor(Math.abs(z - ROAD_TUNNEL_LAYOUT.coastalHighwayZ), 4.8, 14) === 0) return 0;
  }

  // Raised concrete courtyard & entrance driveway at Huge Wat Na Khok (checked BEFORE road corridor so concrete slab isn't sunk to y=0)
  if (isPointInsideWatNaKhokCompound(x, z)) {
    return WAT_NA_KHOK_LAYOUT.courtyardFloorY;
  }
  if (isPointOnWatNaKhokDriveway(x, z)) {
    return WAT_NA_KHOK_LAYOUT.drivewayFloorY;
  }

  // Extended curved Wat Khok Nao rural asphalt road corridor (z: 18..-472)
  if (z < 18 && z > -472) {
    const roadCenterX = watRoadCenterX(z);
    if (applyFlattenCorridor(Math.abs(x - roadCenterX), 5.4, 18) === 0) return 0;
  }

  // Long curved rural asphalt road corridor heading South to the Beach (z: 14..185)
  if (z > 14 && z <= 185) {
    const beachX = beachRoadCenterX(z);
    if (applyFlattenCorridor(Math.abs(x - beachX), 4.8, 16) === 0) return 0;
  }

  // Level perimeter shoulder outside Huge Wat Na Khok courtyard & Rural Village
  if (
    x >= WAT_NA_KHOK_LAYOUT.minX - 4 &&
    x <= WAT_NA_KHOK_LAYOUT.gateX + 24 &&
    z >= WAT_NA_KHOK_LAYOUT.minZ - 4 &&
    z <= WAT_NA_KHOK_LAYOUT.maxZ + 4
  ) {
    return 0;
  }
  if (isPointInRuralVillageZone(x, z, 6)) {
    return 0;
  }
  const distFromTemple = Math.hypot((x - (WAT_NA_KHOK_LAYOUT.complexX + 18)) * 0.72, (z - WAT_NA_KHOK_LAYOUT.complexZ) * 0.78);
  if (distFromTemple < 110) {
    roadFlatten = Math.max(roadFlatten, Math.min(1, (110 - distFromTemple) / 24));
  }
  const distFromVillage = Math.hypot((x - -75) * 0.75, (z - RURAL_VILLAGE_LAYOUT.centerZ) * 0.8);
  if (distFromVillage < 62) {
    roadFlatten = Math.max(roadFlatten, Math.min(1, (62 - distFromVillage) / 18));
  }

  // Far southern sandy beach slope (z > 188)
  if (z > 188) {
    const t = Math.min(1, (z - 188) / 52);
    const smoothT = t * t * (3 - 2 * t);
    const dune = Math.sin(x * 0.045) * 0.35 * (1 - smoothT);
    return -1.55 * smoothT + dune;
  }

  // Wide rolling meadow & pine forest hills across the expanded map (smoothly blended outside both Speaker & Vehicle Warehouses)
  const distFromVehYard = Math.hypot((x - VEHICLE_WAREHOUSE_LAYOUT.centerX) * 0.72, (z - VEHICLE_WAREHOUSE_LAYOUT.centerZ) * 0.78);
  const effectiveYardDist = Math.min(distFromYard, distFromVehYard);
  const blend = Math.min(1, Math.max(0, (effectiveYardDist - 32) / 24));
  const smoothBlend = blend * blend * (3 - 2 * blend);

  const hills =
    Math.sin(x * 0.022) * Math.cos(z * 0.022) * 3.1 +
    Math.sin(x * 0.055 + z * 0.042) * 0.85 +
    Math.cos(x * 0.014 - z * 0.018) * 2.2;

  // Distant mountain rim outside the playable map
  const edgeDist = Math.hypot(x, z);
  const rim = edgeDist > 425 && z < 150 ? Math.pow((edgeDist - 425) / 85, 1.55) * 14 : 0;

  const rawY = Math.max(-0.2, hills * smoothBlend + rim);
  return rawY * (1 - roadFlatten);
}

export const STOCK_BUY_QUANTITIES = [1, 2, 3, 4] as const;
export type StockBuyQuantity = (typeof STOCK_BUY_QUANTITIES)[number];

/**
 * Pure domain logic helpers for buying into inventory (stock 1-4), placing from inventory
 * anywhere outside the warehouse, moving, connecting, deleting, and DSP calculations
 */
export function canPurchaseItem(
  money: number,
  catalogId: string,
  quantity = 1,
): { ok: boolean; price: number; quantity: number; reason?: string } {
  const item = getCatalogItem(catalogId);
  if (!item) return { ok: false, price: 0, quantity: 0, reason: 'ไม่พบรุ่นอุปกรณ์นี้' };
  const safeQty = Math.max(1, Math.min(4, Math.floor(quantity)));
  const totalPrice = item.price * safeQty;
  if (money < totalPrice) {
    return {
      ok: false,
      price: totalPrice,
      quantity: safeQty,
      reason: `เงินไม่เพียงพอ (ต้องใช้ $${totalPrice.toLocaleString()} สำหรับ ${safeQty} ตัว)`,
    };
  }
  return { ok: true, price: totalPrice, quantity: safeQty };
}

export function getTotalInventoryCount(inventory: InventoryMap): number {
  let total = 0;
  for (const qty of Object.values(inventory)) {
    if (qty > 0) total += qty;
  }
  return total;
}

export function applyBuyToInventory(
  money: number,
  inventory: InventoryMap,
  catalogId: string,
  quantity = 1,
): { money: number; inventory: InventoryMap; ok: boolean; quantity: number; totalPrice: number; reason?: string } {
  const check = canPurchaseItem(money, catalogId, quantity);
  if (!check.ok) {
    return { money, inventory, ok: false, quantity: check.quantity, totalPrice: check.price, reason: check.reason };
  }
  const nextCount = (inventory[catalogId] ?? 0) + check.quantity;
  return {
    money: money - check.price,
    inventory: { ...inventory, [catalogId]: nextCount },
    ok: true,
    quantity: check.quantity,
    totalPrice: check.price,
  };
}

/**
 * Pure helper for $20,000 passive income every 15 minutes (900 seconds).
 */
export function stepPassiveIncomeTimer(
  money: number,
  elapsedSec: number,
  dtSec: number,
): { money: number; nextElapsedSec: number; payouts: number; addedMoney: number } {
  const safeDt = Math.max(0, Number.isFinite(dtSec) ? dtSec : 0);
  const totalSec = Math.max(0, elapsedSec) + safeDt;
  const payouts = Math.floor(totalSec / PASSIVE_INCOME_INTERVAL_SEC);
  const nextElapsedSec = totalSec - payouts * PASSIVE_INCOME_INTERVAL_SEC;
  const addedMoney = payouts * PASSIVE_INCOME_AMOUNT;
  return {
    money: money + addedMoney,
    nextElapsedSec,
    payouts,
    addedMoney,
  };
}

export function applyPlaceFromInventory(
  inventory: InventoryMap,
  speakers: PlacedSpeaker[],
  newSpeaker: PlacedSpeaker,
): { inventory: InventoryMap; speakers: PlacedSpeaker[]; ok: boolean; reason?: string } {
  const owned = inventory[newSpeaker.catalogId] ?? 0;
  if (owned <= 0) {
    return { inventory, speakers, ok: false, reason: 'ยังไม่มีรุ่นนี้ในช่องเก็บของ กรุณากดซื้อก่อน' };
  }
  if (speakers.some((s) => s.id === newSpeaker.id)) {
    return { inventory, speakers, ok: false, reason: 'ID ซ้ำ' };
  }
  const nextInv = { ...inventory };
  if (owned <= 1) {
    delete nextInv[newSpeaker.catalogId];
  } else {
    nextInv[newSpeaker.catalogId] = owned - 1;
  }
  return {
    inventory: nextInv,
    speakers: [...speakers, newSpeaker],
    ok: true,
  };
}

export function applyReturnSpeakerToInventory(
  inventory: InventoryMap,
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
  speakerId: string,
): { inventory: InventoryMap; speakers: PlacedSpeaker[]; cables: CableConnection[]; returnedCatalogId?: string } {
  const target = speakers.find((s) => s.id === speakerId);
  if (!target) return { inventory, speakers, cables };
  return {
    inventory: { ...inventory, [target.catalogId]: (inventory[target.catalogId] ?? 0) + 1 },
    speakers: speakers.filter((s) => s.id !== speakerId),
    cables: cables.filter((c) => c.fromId !== speakerId && c.toId !== speakerId),
    returnedCatalogId: target.catalogId,
  };
}

export function applyPurchase(
  money: number,
  speakers: PlacedSpeaker[],
  newSpeaker: PlacedSpeaker,
): { money: number; speakers: PlacedSpeaker[]; ok: boolean; reason?: string } {
  const check = canPurchaseItem(money, newSpeaker.catalogId);
  if (!check.ok) return { money, speakers, ok: false, reason: check.reason };
  if (speakers.some((s) => s.id === newSpeaker.id)) {
    return { money, speakers, ok: false, reason: 'ID ซ้ำ' };
  }
  return {
    money: money - check.price,
    speakers: [...speakers, newSpeaker],
    ok: true,
  };
}

export function applyDeleteSpeaker(
  money: number,
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
  speakerId: string,
): { money: number; speakers: PlacedSpeaker[]; cables: CableConnection[]; refund: number } {
  const target = speakers.find((s) => s.id === speakerId);
  if (!target) return { money, speakers, cables, refund: 0 };
  const item = getCatalogItem(target.catalogId);
  const refund = item ? Math.round(item.price * REFUND_RATIO) : 0;
  return {
    money: money + refund,
    speakers: speakers.filter((s) => s.id !== speakerId),
    cables: cables.filter((c) => c.fromId !== speakerId && c.toId !== speakerId),
    refund,
  };
}

export function applySellFromInventory(
  money: number,
  inventory: InventoryMap,
  catalogId: string,
  quantity = 1,
): {
  money: number;
  inventory: InventoryMap;
  refund: number;
  soldQuantity: number;
  ok: boolean;
  reason?: string;
} {
  const item = getCatalogItem(catalogId);
  const owned = inventory[catalogId] ?? 0;
  if (!item || owned <= 0) {
    return {
      money,
      inventory,
      refund: 0,
      soldQuantity: 0,
      ok: false,
      reason: 'ไม่มีอุปกรณ์รุ่นนี้ในคลังสำหรับขายคืน',
    };
  }
  const sellQty = Math.min(owned, Math.max(1, Math.floor(quantity)));
  const unitRefund = Math.round(item.price * REFUND_RATIO);
  const refund = unitRefund * sellQty;
  const nextInv = { ...inventory };
  if (owned - sellQty <= 0) {
    delete nextInv[catalogId];
  } else {
    nextInv[catalogId] = owned - sellQty;
  }
  return {
    money: money + refund,
    inventory: nextInv,
    refund,
    soldQuantity: sellQty,
    ok: true,
  };
}

export function applyPackAllSpeakersToInventory(
  inventory: InventoryMap,
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
  ownerId?: string,
  clientId?: string,
  onlinePlayerIds?: ReadonlySet<string>,
): {
  inventory: InventoryMap;
  speakers: PlacedSpeaker[];
  cables: CableConnection[];
  packedIds: string[];
  packedCount: number;
  ok: boolean;
  reason?: string;
} {
  const filterOwner = Boolean(ownerId || clientId);
  const ownedSpeakers = filterOwner
    ? speakers.filter((s) => isSpeakerOwner(s, ownerId || 'local', clientId, onlinePlayerIds))
    : speakers;

  if (ownedSpeakers.length === 0) {
    return {
      inventory,
      speakers,
      cables,
      packedIds: [],
      packedCount: 0,
      ok: false,
      reason: 'ยังไม่มีลำโพงของคุณในฉากสำหรับเก็บเข้าคลัง',
    };
  }

  const nextInv: InventoryMap = { ...inventory };
  const packedIds: string[] = [];
  for (const sp of ownedSpeakers) {
    packedIds.push(sp.id);
    nextInv[sp.catalogId] = (nextInv[sp.catalogId] ?? 0) + 1;
  }
  const packedIdSet = new Set(packedIds);
  const remainingSpeakers = speakers.filter((s) => !packedIdSet.has(s.id));
  const remainingCables = cables.filter(
    (c) => !packedIdSet.has(c.fromId) && !packedIdSet.has(c.toId),
  );

  return {
    inventory: nextInv,
    speakers: remainingSpeakers,
    cables: remainingCables,
    packedIds,
    packedCount: packedIds.length,
    ok: true,
  };
}

export function applyMoveSpeaker(
  speakers: PlacedSpeaker[],
  speakerId: string,
  delta: { dx?: number; dy?: number; dz?: number; dRotY?: number },
): PlacedSpeaker[] {
  return speakers.map((s) => {
    if (s.id !== speakerId) return s;
    const nextX = Math.max(-460, Math.min(460, Number((s.x + (delta.dx ?? 0)).toFixed(3))));
    const nextZ = Math.max(-465, Math.min(265, Number((s.z + (delta.dz ?? 0)).toFixed(3))));
    const minGround = groundHeightAt(nextX, nextZ);
    const nextY = Math.max(minGround, Math.min(minGround + 12, Number((s.y + (delta.dy ?? 0)).toFixed(3))));
    const nextRotY = s.rotY + (delta.dRotY ?? 0);
    return { ...s, x: nextX, y: nextY, z: nextZ, rotY: nextRotY };
  });
}

export function applyConnectSpeakers(
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
  fromId: string,
  toId: string,
  ownerId: string,
): { cables: CableConnection[]; added?: CableConnection; reason?: string } {
  if (fromId === toId) return { cables, reason: 'ไม่สามารถต่อสายเข้าตู้เดียวกันได้' };
  const a = speakers.find((s) => s.id === fromId);
  const b = speakers.find((s) => s.id === toId);
  if (!a || !b) return { cables, reason: 'ไม่พบตู้ลำโพงต้นทางหรือปลายทาง' };
  const exists = cables.some(
    (c) => (c.fromId === fromId && c.toId === toId) || (c.fromId === toId && c.toId === fromId),
  );
  if (exists) return { cables, reason: 'เชื่อมต่อสายสัญญาณคู่นี้ไว้แล้ว' };
  const added: CableConnection = {
    id: `cab_${fromId}_${toId}`,
    fromId,
    toId,
    ownerId,
  };
  return { cables: [...cables, added], added };
}

/**
 * Returns the set of speaker IDs that are powered by at least one Amp
 * directly or chained through Speakon cables.
 */
export function getPoweredSpeakerIds(
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
): Set<string> {
  const ampIds = new Set<string>();
  for (const sp of speakers) {
    const item = getCatalogItem(sp.catalogId);
    if (item?.category === 'amp') ampIds.add(sp.id);
  }
  const powered = new Set<string>(ampIds);
  const queue = Array.from(ampIds);
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const cab of cables) {
      if (cab.fromId === curr && !powered.has(cab.toId)) {
        powered.add(cab.toId);
        queue.push(cab.toId);
      } else if (cab.toId === curr && !powered.has(cab.fromId)) {
        powered.add(cab.fromId);
        queue.push(cab.fromId);
      }
    }
  }
  return powered;
}

export function computeSystemMetrics(
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
): { totalWatts: number; poweredCount: number; ampCount: number; subCount: number } {
  const powered = getPoweredSpeakerIds(speakers, cables);
  let totalWatts = 0;
  let ampCount = 0;
  let subCount = 0;
  for (const sp of speakers) {
    const item = getCatalogItem(sp.catalogId);
    if (!item) continue;
    if (item.category === 'amp') ampCount++;
    if (item.category === 'sub') subCount++;
    if (powered.has(sp.id) && item.category !== 'amp') {
      totalWatts += item.wattage;
    }
  }
  return {
    totalWatts,
    poweredCount: Math.max(0, powered.size - ampCount),
    ampCount,
    subCount,
  };
}

export const DEFAULT_BASE_SPEAKER_DB = 15.0;
export const DEFAULT_SPEAKER_STACK_MULTIPLIER = 3.5;

export function sanitizeBaseSpeakerDb(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_BASE_SPEAKER_DB;
  return Number(Math.max(5, Math.min(35, n)).toFixed(2));
}

export function sanitizeSpeakerStackMultiplier(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_SPEAKER_STACK_MULTIPLIER;
  return Number(Math.max(0.5, Math.min(12, n)).toFixed(2));
}

export const CUSTOM_BASS_BOOST_PRICE = 15000;
export const CUSTOM_BASS_BOOST_MAX_LEVEL = 10;

export type IntroVideoStage = 'playing_video' | 'holding' | 'speaking' | 'fading';

export const INTRO_VIDEO_URL = '/assets/aistudio/copy_C3A83E0D-97D8-4C6C-8961-698D0D745EDE_26b4b41c.mp4';
export const INTRO_WELCOME_VOICE_URL = '/assets/aistudio/Generated_Audio_November_28__2026_-_4_53PM_cabad9a5.wav';
export const INTRO_HOLD_BEFORE_VOICE_MS = 950;
export const INTRO_VOICE_FALLBACK_MS = 3200;

export function getNextIntroVideoStage(
  current: IntroVideoStage,
  event: 'video_ended' | 'hold_elapsed' | 'voice_ended' | 'fade_completed',
): IntroVideoStage | 'done' {
  if (current === 'playing_video' && event === 'video_ended') return 'holding';
  if (current === 'holding' && event === 'hold_elapsed') return 'speaking';
  if (current === 'speaking' && event === 'voice_ended') return 'fading';
  if (current === 'fading' && event === 'fade_completed') return 'done';
  return current;
}

export function clampCustomBassBoostLevel(level: unknown, unlocked: boolean): number {
  if (!unlocked) return 0;
  const n = typeof level === 'number' ? Math.round(level) : Number(level);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(CUSTOM_BASS_BOOST_MAX_LEVEL, n));
}

export function applyBuyCustomBassBoost(
  money: number,
  alreadyUnlocked: boolean,
): { ok: boolean; money: number; unlocked: boolean; price: number; reason?: string } {
  if (alreadyUnlocked) {
    return {
      ok: false,
      money,
      unlocked: true,
      price: 0,
      reason: 'ปลดล็อก Custom Bass Boost ไปแล้ว',
    };
  }
  if (money < CUSTOM_BASS_BOOST_PRICE) {
    return {
      ok: false,
      money,
      unlocked: false,
      price: CUSTOM_BASS_BOOST_PRICE,
      reason: `เงินไม่พอสำหรับ Custom Bass Boost (ต้องใช้ $${CUSTOM_BASS_BOOST_PRICE.toLocaleString()})`,
    };
  }
  return {
    ok: true,
    money: money - CUSTOM_BASS_BOOST_PRICE,
    unlocked: true,
    price: CUSTOM_BASS_BOOST_PRICE,
  };
}

export function sanitizeMixerState(mixer: MixerState): MixerState {
  const rawManual = mixer.manualOpenBands;
  const manualOpenBands =
    rawManual && typeof rawManual === 'object'
      ? {
          ...(typeof rawManual.low === 'boolean' ? { low: rawManual.low } : {}),
          ...(typeof rawManual.mid === 'boolean' ? { mid: rawManual.mid } : {}),
          ...(typeof rawManual.high === 'boolean' ? { high: rawManual.high } : {}),
        }
      : undefined;
  const hasManualKeys = Boolean(
    manualOpenBands &&
      (manualOpenBands.low !== undefined ||
        manualOpenBands.mid !== undefined ||
        manualOpenBands.high !== undefined),
  );
  const customUnlocked = Boolean(mixer.customBassBoostUnlocked);
  const customLevel = clampCustomBassBoostLevel(mixer.customBassBoostLevel, customUnlocked);
  return {
    ...mixer,
    masterVolume: Math.max(0, Math.min(1, mixer.masterVolume)),
    bassGain: Math.max(-12, Math.min(12, mixer.bassGain)),
    midGain: Math.max(-12, Math.min(12, mixer.midGain)),
    trebleGain: Math.max(-12, Math.min(12, mixer.trebleGain)),
    subCrossoverHz: Math.max(50, Math.min(220, mixer.subCrossoverHz)),
    highCrossoverHz: Math.max(1800, Math.min(7500, mixer.highCrossoverHz)),
    customBassBoostUnlocked: customUnlocked,
    customBassBoostLevel: customLevel,
    baseSpeakerDB: sanitizeBaseSpeakerDb(mixer.baseSpeakerDB ?? DEFAULT_BASE_SPEAKER_DB),
    speakerStackMultiplier: sanitizeSpeakerStackMultiplier(
      mixer.speakerStackMultiplier ?? DEFAULT_SPEAKER_STACK_MULTIPLIER,
    ),
    eqCurveGains: sanitizeEqCurveGains(mixer.eqCurveGains),
    ...(hasManualKeys ? { manualOpenBands } : { manualOpenBands: undefined }),
  };
}

/**
 * Pure rule: music cannot be played until at least 1 audio speaker cabinet (excluding decorative lights) is placed in the scene.
 */
export function canPlayMusicWithSpeakers(
  speakers: PlacedSpeaker[],
): { ok: boolean; reason?: string } {
  const audioSpeakers = (speakers ?? []).filter((s) => {
    const cat = getCatalogItem(s.catalogId)?.category;
    return cat !== 'decorations' && cat !== 'blocks';
  });
  if (audioSpeakers.length === 0) {
    return {
      ok: false,
      reason: 'ยังไม่มีลำโพงวางในฉาก! กรุณาซื้อและวางลำโพงอย่างน้อย 1 ตู้ก่อนเปิดเพลง',
    };
  }
  return { ok: true };
}

/**
 * Pure 3D directional acoustic dispersion model for placed speakers:
 * - No audio speakers placed -> gain = 0 (silent)
 * - Behind speaker (frontDot ~ -1) -> quiet & muffled (directivity ~ 0.22, lowpass ~ 1400 Hz)
 * - Left / Right sides (frontDot ~ 0) -> clearer & louder (directivity ~ 0.68, lowpass ~ 6800 Hz)
 * - Directly in front (frontDot ~ +1) -> full clarity & punch (directivity ~ 1.00, lowpass ~ 18000 Hz)
 */
export function computeDirectionalSpeakerAudio(
  listenerPos: { x: number; z: number },
  speakers: PlacedSpeaker[],
): DirectionalAudioSnapshot {
  const audioSpeakers = (speakers ?? []).filter((s) => {
    const cat = getCatalogItem(s.catalogId)?.category;
    return cat !== 'decorations' && cat !== 'blocks';
  });
  if (audioSpeakers.length === 0) {
    return {
      hasSpeakers: false,
      distance: 999,
      frontDot: 0,
      directivity: 0,
      gain: 0,
      lowpassHz: 800,
      zone: 'none',
    };
  }

  let bestGain = -1;
  let bestDist = 999;
  let bestDot = 0;
  let bestDirectivity = 0.22;

  for (const sp of audioSpeakers) {
    const dx = listenerPos.x - sp.x;
    const dz = listenerPos.z - sp.z;
    const dist = Math.hypot(dx, dz);

    // Speaker front grille/horn points along local +Z, so world forward is (sin(rotY), cos(rotY))
    const fwdX = Math.sin(sp.rotY);
    const fwdZ = Math.cos(sp.rotY);

    const frontDot = dist < 0.05 ? 1.0 : Math.max(-1, Math.min(1, (fwdX * dx + fwdZ * dz) / dist));

    // Piecewise linear cardioid directivity:
    // frontDot = -1 (behind) -> 0.22
    // frontDot =  0 (left/right side) -> 0.68
    // frontDot = +1 (directly in front) -> 1.00
    const directivity =
      frontDot >= 0
        ? 0.68 + 0.32 * frontDot
        : 0.22 + 0.46 * (frontDot + 1);

    const distGain = Math.max(0.18, Math.min(1.0, 1 / (1 + Math.max(0, dist - 5.5) * 0.024)));
    const combinedGain = distGain * directivity;

    if (combinedGain > bestGain) {
      bestGain = combinedGain;
      bestDist = dist;
      bestDot = frontDot;
      bestDirectivity = directivity;
    }
  }

  const zone: SpeakerListenZone =
    bestDot > 0.38 ? 'front' : bestDot >= -0.38 ? 'side' : 'behind';

  // High-frequency acoustic shadowing behind the cabinet vs full clarity in front
  const lowpassHz =
    bestDot >= 0
      ? Math.round(6800 + bestDot * 11200)
      : Math.round(1400 + (bestDot + 1) * 5400);

  return {
    hasSpeakers: true,
    distance: Number(bestDist.toFixed(2)),
    frontDot: Number(bestDot.toFixed(3)),
    directivity: Number(bestDirectivity.toFixed(3)),
    gain: Number(Math.max(0, Math.min(1, bestGain)).toFixed(3)),
    lowpassHz,
    zone,
  };
}

/**
 * Pure kick-drum onset & transient detector for bass-drum camera sync.
 * Tracks kick-band FFT energy (~40-115 Hz) against an adaptive rolling average
 * and triggers a decaying 0..1 envelope whenever a sharp kick drum transient strikes.
 */
export interface KickDetectorState {
  rollingAvg: number;
  prevEnergy: number;
  envelope: number;
  lastHitMs: number;
  sustainedSub?: number;
  sustainedHoldMs?: number;
  recentHitEnergy?: number;
  valleyEnergy?: number;
  drumRollingAvg?: number;
  prevDrumEnergy?: number;
  drumEnvelope?: number;
  lastDrumHitMs?: number;
  recentDrumHitEnergy?: number;
  drumValleyEnergy?: number;
  lastAnyHitMs?: number;
  prevHitIntervalMs?: number;
  recentHitTimestamps?: number[];
  hitCount?: number;
}

export function createKickDetectorState(): KickDetectorState {
  return {
    rollingAvg: 0.08,
    prevEnergy: 0,
    envelope: 0,
    lastHitMs: -1000,
    sustainedSub: 0,
    sustainedHoldMs: 0,
    recentHitEnergy: 0,
    valleyEnergy: 0,
    drumRollingAvg: 0.06,
    prevDrumEnergy: 0,
    drumEnvelope: 0,
    lastDrumHitMs: -1000,
    recentDrumHitEnergy: 0,
    drumValleyEnergy: 0,
    lastAnyHitMs: -1000,
    prevHitIntervalMs: 0,
    recentHitTimestamps: [],
    hitCount: 0,
  };
}

export function shouldSynthesizeFallbackBeat(params: {
  hasRunningAnalyser: boolean;
  audioPlaying: boolean;
  isFileTrack: boolean;
  peak: number;
  kickEnergy: number;
  msSinceLastHit: number;
  beatSec: number;
}): { fullFallback: boolean; overdueAssist: boolean } {
  // Never fabricate fake BPM pulses during live WebAudio FFT analysis — let real bass & slow/rapid drum hits drive VU directly.
  if (params.hasRunningAnalyser && params.audioPlaying) {
    return { fullFallback: false, overdueAssist: false };
  }
  const fullFallback = !params.hasRunningAnalyser && (params.audioPlaying || !params.isFileTrack);
  return { fullFallback, overdueAssist: false };
}

/**
 * Computes percussive drum transient flux (snare, tom, stick attack) while rejecting steady vocal singing.
 * Compares frame-to-frame positive spectral flux in percussive drum bands (95-215 Hz & 1800-6500 Hz)
 * against steady vocal formant energy (260-1700 Hz).
 */
export function computePercussiveDrumFlux(
  currBins: ArrayLike<number>,
  prevBins: ArrayLike<number>,
  hzPerBin: number,
): { drumSnapEnergy: number; vocalBandEnergy: number } {
  const len = Math.min(currBins.length, prevBins.length);
  if (len <= 4 || !Number.isFinite(hzPerBin) || hzPerBin <= 0) {
    return { drumSnapEnergy: 0, vocalBandEnergy: 0 };
  }

  const bodyStart = Math.max(2, Math.floor(95 / hzPerBin));
  const bodyEnd = Math.min(len - 1, Math.max(bodyStart + 1, Math.ceil(215 / hzPerBin)));
  const vocalStart = Math.max(bodyEnd + 1, Math.floor(260 / hzPerBin));
  const vocalEnd = Math.min(len - 1, Math.max(vocalStart + 2, Math.ceil(1700 / hzPerBin)));
  const snareStart = Math.max(vocalEnd + 1, Math.floor(1800 / hzPerBin));
  const snareEnd = Math.min(len - 1, Math.max(snareStart + 4, Math.ceil(6500 / hzPerBin)));

  let bodyFluxSum = 0;
  let bodyFluxMax = 0;
  let bodyActiveBins = 0;
  for (let i = bodyStart; i <= bodyEnd; i++) {
    const c = (currBins[i] ?? 0) / 255;
    const p = (prevBins[i] ?? 0) / 255;
    const cv = c < 0.045 ? 0 : c;
    const pv = p < 0.045 ? 0 : p;
    const d = Math.max(0, cv - pv);
    bodyFluxSum += d;
    if (d > bodyFluxMax) bodyFluxMax = d;
    if (d >= 0.04) bodyActiveBins++;
  }
  const bodyCount = Math.max(1, bodyEnd - bodyStart + 1);
  const bodyFluxAvg = bodyFluxSum / bodyCount;
  const bodySpread = bodyActiveBins / bodyCount;

  let vocalSum = 0;
  let vocalMax = 0;
  for (let i = vocalStart; i <= vocalEnd; i++) {
    const c = (currBins[i] ?? 0) / 255;
    const cv = c < 0.045 ? 0 : c;
    vocalSum += cv;
    if (cv > vocalMax) vocalMax = cv;
  }
  const vocalAvg = vocalSum / Math.max(1, vocalEnd - vocalStart + 1);
  const vocalBandEnergy = Math.min(1, vocalMax * 0.42 + vocalAvg * 0.58);

  let snareFluxSum = 0;
  let snareFluxMax = 0;
  let snareActiveBins = 0;
  for (let i = snareStart; i <= snareEnd; i++) {
    const c = (currBins[i] ?? 0) / 255;
    const p = (prevBins[i] ?? 0) / 255;
    const cv = c < 0.045 ? 0 : c;
    const pv = p < 0.045 ? 0 : p;
    const d = Math.max(0, cv - pv);
    snareFluxSum += d;
    if (d > snareFluxMax) snareFluxMax = d;
    if (d >= 0.038) snareActiveBins++;
  }
  const snareCount = Math.max(1, snareEnd - snareStart + 1);
  const snareFluxAvg = snareFluxSum / snareCount;
  const snareSpread = snareActiveBins / snareCount;

  // Reject smooth singing vibrato / consonant swells that lack simultaneous broadband percussive snap
  const hasBroadbandSnap = (snareSpread >= 0.14 && snareFluxAvg >= 0.025) || (bodySpread >= 0.22 && bodyFluxAvg >= 0.032);
  if (vocalBandEnergy > 0.16 && !hasBroadbandSnap) {
    return { drumSnapEnergy: 0, vocalBandEnergy };
  }

  const bodyScore = Math.min(1, bodyFluxMax * 1.45 + bodyFluxAvg * 3.4);
  const snareScore = Math.min(1, snareFluxMax * 1.35 + snareFluxAvg * 4.2);
  const combined = Math.min(1, Math.max(bodyScore * 0.65 + snareScore * 0.6, snareScore * 0.92, bodyScore * 0.88));
  const drumSnapEnergy = combined < 0.06 ? 0 : Number(combined.toFixed(3));
  return { drumSnapEnergy, vocalBandEnergy: Number(vocalBandEnergy.toFixed(3)) };
}

/**
 * Separates P.M.2009 mid/high spectrum into:
 * - musicEnergy (ML "ดนตรี"): lower-mid chord/bassline/guitar/keyboard body (100-420 Hz) + rhythmic instrument flux (420-1650 Hz)
 * - vocalEnergy (MH "เสียงร้อง"): human singing formant core (320-2600 Hz) + vocal presence (2600-4200 Hz)
 * - shakerEnergy (HI "เสียงเขย่าดนตรี"): high-frequency shaker / tambourine / ching / hi-hat energy & shake flux (4200-14500 Hz)
 */
export function computePm2009SpectralBands(
  currBins: ArrayLike<number>,
  prevBins: ArrayLike<number>,
  hzPerBin: number,
): { musicEnergy: number; vocalEnergy: number; shakerEnergy: number } {
  const len = Math.min(currBins.length, prevBins.length);
  if (len <= 6 || !Number.isFinite(hzPerBin) || hzPerBin <= 0) {
    return { musicEnergy: 0, vocalEnergy: 0, shakerEnergy: 0 };
  }

  // 1. Instrument bed (100-340 Hz) + mid instrument chord flux (340-1650 Hz)
  const instLowStart = Math.max(2, Math.floor(100 / hzPerBin));
  const instLowEnd = Math.min(len - 1, Math.max(instLowStart + 1, Math.ceil(340 / hzPerBin)));
  const instMidStart = Math.max(instLowEnd + 1, Math.floor(340 / hzPerBin));
  const instMidEnd = Math.min(len - 1, Math.max(instMidStart + 2, Math.ceil(1650 / hzPerBin)));

  let instLowSum = 0;
  let instLowMax = 0;
  let instLowFluxSum = 0;
  for (let i = instLowStart; i <= instLowEnd; i++) {
    const c = (currBins[i] ?? 0) / 255;
    const p = (prevBins[i] ?? 0) / 255;
    const cv = c < 0.045 ? 0 : c;
    const pv = p < 0.045 ? 0 : p;
    instLowSum += cv;
    if (cv > instLowMax) instLowMax = cv;
    instLowFluxSum += Math.max(0, cv - pv);
  }
  const instLowCount = Math.max(1, instLowEnd - instLowStart + 1);
  const instLowAvg = instLowSum / instLowCount;
  const instLowFluxAvg = instLowFluxSum / instLowCount;
  const instLowScore = Math.min(1, instLowMax * 0.44 + instLowAvg * 0.56 + instLowFluxAvg * 1.4);

  let instMidSum = 0;
  let instMidFluxSum = 0;
  let instMidActiveFluxBins = 0;
  for (let i = instMidStart; i <= instMidEnd; i++) {
    const c = (currBins[i] ?? 0) / 255;
    const p = (prevBins[i] ?? 0) / 255;
    const cv = c < 0.045 ? 0 : c;
    const pv = p < 0.045 ? 0 : p;
    const d = Math.max(0, cv - pv);
    instMidSum += cv;
    instMidFluxSum += d;
    if (d >= 0.065) instMidActiveFluxBins++;
  }
  const instMidCount = Math.max(1, instMidEnd - instMidStart + 1);
  const instMidAvg = instMidSum / instMidCount;
  const instMidFluxAvg = instMidFluxSum / instMidCount;
  const instMidFluxSpread = instMidActiveFluxBins / instMidCount;

  // 2. Vocal formant core (320-2600 Hz) + vocal articulation presence (2600-4200 Hz)
  const vocalStart = Math.max(2, Math.floor(320 / hzPerBin));
  const vocalEnd = Math.min(len - 1, Math.max(vocalStart + 2, Math.ceil(2600 / hzPerBin)));
  const presStart = Math.max(vocalEnd + 1, Math.floor(2600 / hzPerBin));
  const presEnd = Math.min(len - 1, Math.max(presStart + 1, Math.ceil(4200 / hzPerBin)));

  let vocalSum = 0;
  let vocalMax = 0;
  let vocalActiveBins = 0;
  for (let i = vocalStart; i <= vocalEnd; i++) {
    const c = (currBins[i] ?? 0) / 255;
    const cv = c < 0.045 ? 0 : c;
    vocalSum += cv;
    if (cv > vocalMax) vocalMax = cv;
    if (cv >= 0.14) vocalActiveBins++;
  }
  const vocalCount = Math.max(1, vocalEnd - vocalStart + 1);
  const vocalAvg = vocalSum / vocalCount;
  const vocalDensity = vocalActiveBins / vocalCount;

  let presSum = 0;
  let presMax = 0;
  for (let i = presStart; i <= presEnd; i++) {
    const c = (currBins[i] ?? 0) / 255;
    const cv = c < 0.045 ? 0 : c;
    presSum += cv;
    if (cv > presMax) presMax = cv;
  }
  const presAvg = presSum / Math.max(1, presEnd - presStart + 1);
  const vocalPresence = Math.min(1, presMax * 0.4 + presAvg * 0.6);

  // Vocal clarity emphasizes sustained/modulated harmonic formants vs flat low chord bed
  const rawVocal = vocalMax * 0.48 + vocalAvg * 0.52 + vocalPresence * 0.22;
  const vocalClarity =
    vocalAvg > 0.08 && instLowAvg < vocalAvg * 0.55
      ? Math.min(1.22, 1.0 + (vocalAvg - instLowAvg) * 0.45)
      : vocalDensity >= 0.12
        ? 1.0
        : 0.78;
  const vocalScore = Math.min(1, rawVocal * vocalClarity);

  // If pure singing without lower-mid instrument bed or sharp rhythmic chord hits, keep musicEnergy quiet
  const hasInstrumentAccompaniment =
    instLowScore >= 0.12 ||
    instLowAvg >= 0.08 ||
    (instMidFluxSpread >= 0.16 && instMidFluxAvg >= 0.065);
  const musicScore = hasInstrumentAccompaniment
    ? Math.min(1, Math.max(instLowScore * 1.08, instLowScore * 0.58 + instMidAvg * 0.46 + instMidFluxAvg * 2.4))
    : 0;

  // 3. Shaker / Tambourine / Hi-hat rhythmic shake band (4200-14500 Hz)
  const shakerStart = Math.max(presEnd + 1, Math.floor(4200 / hzPerBin));
  const shakerEnd = Math.min(len - 1, Math.max(shakerStart + 3, Math.ceil(14500 / hzPerBin)));
  let shakerSum = 0;
  let shakerMax = 0;
  let shakerFluxSum = 0;
  let shakerFluxMax = 0;
  let shakerFluxActiveBins = 0;
  for (let i = shakerStart; i <= shakerEnd; i++) {
    const c = (currBins[i] ?? 0) / 255;
    const p = (prevBins[i] ?? 0) / 255;
    const cv = c < 0.04 ? 0 : c;
    const pv = p < 0.04 ? 0 : p;
    const d = Math.max(0, cv - pv);
    shakerSum += cv;
    if (cv > shakerMax) shakerMax = cv;
    shakerFluxSum += d;
    if (d > shakerFluxMax) shakerFluxMax = d;
    if (d >= 0.03) shakerFluxActiveBins++;
  }
  const shakerCount = Math.max(1, shakerEnd - shakerStart + 1);
  const shakerAvg = shakerSum / shakerCount;
  const shakerFluxAvg = shakerFluxSum / shakerCount;
  const shakerFluxSpread = shakerFluxActiveBins / shakerCount;
  const shakerLevel = Math.min(1, shakerMax * 0.42 + shakerAvg * 0.58);
  const shakerTransient = Math.min(1, shakerFluxMax * 1.35 + shakerFluxAvg * 4.8);
  const hasShakerShake =
    shakerLevel >= 0.06 || (shakerFluxSpread >= 0.1 && shakerTransient >= 0.12);
  const shakerScore = hasShakerShake
    ? Math.min(1, Math.max(shakerTransient * 0.96, shakerLevel * 0.88 + shakerTransient * 0.45))
    : 0;

  return {
    musicEnergy: musicScore < 0.045 ? 0 : Number(musicScore.toFixed(3)),
    vocalEnergy: vocalScore < 0.045 ? 0 : Number(vocalScore.toFixed(3)),
    shakerEnergy: shakerScore < 0.045 ? 0 : Number(shakerScore.toFixed(3)),
  };
}

export function classifyDrumHitCadence(
  recentHitTimestamps: number[],
  nowMs: number,
  prevHitIntervalMs = 0,
): DrumHitCadence {
  const recent = recentHitTimestamps.filter((ts) => nowMs - ts <= 3200);
  if (recent.length === 0) return 'idle';
  const rapidWindow = recent.filter((ts) => nowMs - ts <= 700);
  if (rapidWindow.length >= 3) return 'rapid';
  for (let i = 1; i < rapidWindow.length; i++) {
    if (rapidWindow[i] - rapidWindow[i - 1] <= 260) {
      return 'rapid';
    }
  }
  if (prevHitIntervalMs >= 800 || (recent.length === 1 && nowMs - recent[0] >= 750)) {
    return 'slow';
  }
  return 'normal';
}

export function isVocalOnlyMeter(meter: AudioMeterSnapshot): boolean {
  if (meter.vocalOnly) return true;
  const sub = Math.max(0, Math.min(1, Number.isFinite(meter.sub) ? meter.sub : 0));
  const kick = Math.max(0, Math.min(1, typeof meter.kick === 'number' && Number.isFinite(meter.kick) ? meter.kick : 0));
  const drum = Math.max(0, Math.min(1, typeof meter.drum === 'number' && Number.isFinite(meter.drum) ? meter.drum : 0));
  const sustainedSub = Math.max(
    0,
    Math.min(1, typeof meter.sustainedSub === 'number' && Number.isFinite(meter.sustainedSub) ? meter.sustainedSub : 0),
  );
  return (
    sub < 0.06 &&
    kick < 0.06 &&
    !meter.kickHit &&
    drum < 0.07 &&
    !meter.drumHit &&
    sustainedSub < 0.12
  );
}

export function stepKickDetector(
  state: KickDetectorState,
  kickBandEnergy: number,
  nowMs: number,
  dtSec: number,
  subBandEnergy?: number,
  drumSnapEnergyInput?: number,
): {
  state: KickDetectorState;
  kick: number;
  kickHit: boolean;
  sustainedSub: number;
  drum: number;
  drumHit: boolean;
  drumCadence: DrumHitCadence;
  drumHitCount: number;
} {
  const energy = Math.max(0, Math.min(1, Number.isFinite(kickBandEnergy) ? kickBandEnergy : 0));
  const subEnergy = Math.max(
    energy,
    Math.min(1, typeof subBandEnergy === 'number' && Number.isFinite(subBandEnergy) ? subBandEnergy : energy),
  );
  const drumSnap = Math.max(
    0,
    Math.min(1, typeof drumSnapEnergyInput === 'number' && Number.isFinite(drumSnapEnergyInput) ? drumSnapEnergyInput : 0),
  );
  const safeDt = Math.max(0.001, Math.min(0.1, Number.isFinite(dtSec) ? dtSec : 0.016));

  // Brisk decay envelope between drum hits so amp VU meters drop & snap clearly on slow or fast beats
  let nextEnvelope = state.envelope * Math.exp(-safeDt * 16.5);
  if (nextEnvelope < 0.01) nextEnvelope = 0;

  let nextDrumEnvelope = (state.drumEnvelope ?? 0) * Math.exp(-safeDt * 18.0);
  if (nextDrumEnvelope < 0.01) nextDrumEnvelope = 0;

  // Sustained long-bass ("เบสลากยาวๆ") detector: only engages when heavy low-end holds >= 140ms continuously
  const prevHoldMs = Math.max(0, state.sustainedHoldMs ?? 0);
  const prevSustained = Math.max(0, Math.min(1, state.sustainedSub ?? 0));
  let nextHoldMs = prevHoldMs;
  let nextSustainedSub = prevSustained;
  if (subEnergy >= 0.5) {
    nextHoldMs = Math.min(2000, prevHoldMs + safeDt * 1000);
    if (nextHoldMs >= 140) {
      const targetSustain = Math.min(1, Math.max(0.76, (subEnergy - 0.36) / 0.44));
      nextSustainedSub = prevSustained + (targetSustain - prevSustained) * Math.min(1, safeDt * 10);
    }
  } else {
    nextHoldMs = Math.max(0, prevHoldMs - safeDt * 2400);
    nextSustainedSub = Math.max(0, prevSustained - safeDt * 3.2);
    if (nextSustainedSub < 0.02) nextSustainedSub = 0;
  }

  // Kick-drum threshold + rapid-hit valley re-attack + slow-hit baseline adaptation
  const prevRecentHit = (state.recentHitEnergy ?? 0) * Math.exp(-safeDt * 2.2);
  let nextValley = Math.min(state.valleyEnergy ?? energy, energy);
  const threshold = Math.min(0.75, Math.max(0.085, state.rollingAvg * 1.18 + 0.028));
  const risingEdge = energy - state.prevEnergy > 0.012 || energy > threshold * 1.06;
  const rapidReattack =
    (prevRecentHit - nextValley >= 0.06 || nextValley <= prevRecentHit * 0.72) &&
    energy - nextValley >= 0.045 &&
    energy - state.prevEnergy > 0.008 &&
    energy >= 0.13;
  const cooldownReady = nowMs - state.lastHitMs >= 62;
  const strongSustainedBeat = energy >= 0.9 && nowMs - state.lastHitMs >= 320;

  let kickHit = false;
  let nextLastHitMs = state.lastHitMs;
  let nextRecentHit = prevRecentHit;
  if (((energy >= threshold && risingEdge) || rapidReattack || strongSustainedBeat) && cooldownReady) {
    kickHit = true;
    nextLastHitMs = nowMs;
    nextRecentHit = Math.max(energy, prevRecentHit * 0.65);
    nextValley = energy;
    nextEnvelope = Math.max(nextEnvelope, Math.min(1, 0.72 + energy * 0.42));
  }

  // Snare / Tom / Percussion drum transient detector (independent of sub-bass so drum fills register cleanly)
  const prevDrumAvg = state.drumRollingAvg ?? 0.06;
  const prevDrumE = state.prevDrumEnergy ?? 0;
  const prevDrumRecent = (state.recentDrumHitEnergy ?? 0) * Math.exp(-safeDt * 2.6);
  let nextDrumValley = Math.min(state.drumValleyEnergy ?? drumSnap, drumSnap);
  const drumThreshold = Math.min(0.72, Math.max(0.11, prevDrumAvg * 1.2 + 0.045));
  const drumRising = drumSnap - prevDrumE > 0.016 || drumSnap > drumThreshold * 1.08;
  const drumRapidReattack =
    (prevDrumRecent - nextDrumValley >= 0.06 || nextDrumValley <= prevDrumRecent * 0.7) &&
    drumSnap - nextDrumValley >= 0.05 &&
    drumSnap - prevDrumE > 0.01 &&
    drumSnap >= 0.14;
  const drumCooldownReady = nowMs - (state.lastDrumHitMs ?? -1000) >= 62;

  let snareHit = false;
  let nextLastDrumHitMs = state.lastDrumHitMs ?? -1000;
  let nextDrumRecent = prevDrumRecent;
  if (((drumSnap >= drumThreshold && drumRising) || drumRapidReattack) && drumCooldownReady) {
    snareHit = true;
    nextLastDrumHitMs = nowMs;
    nextDrumRecent = Math.max(drumSnap, prevDrumRecent * 0.65);
    nextDrumValley = drumSnap;
    nextDrumEnvelope = Math.max(nextDrumEnvelope, Math.min(1, 0.66 + drumSnap * 0.4));
  }

  // Track rolling averages: fast downward adaptation during slow/quiet gaps so slow drum hits never get missed
  const clampedAvgInput = Math.min(0.78, energy);
  const alpha =
    clampedAvgInput > state.rollingAvg ? Math.min(0.28, safeDt * 3.4) : Math.min(0.45, safeDt * 4.5);
  const nextRollingAvg = state.rollingAvg + (clampedAvgInput - state.rollingAvg) * alpha;

  const clampedDrumAvgInput = Math.min(0.75, drumSnap);
  const drumAlpha =
    clampedDrumAvgInput > prevDrumAvg ? Math.min(0.26, safeDt * 3.2) : Math.min(0.45, safeDt * 4.5);
  const nextDrumRollingAvg = prevDrumAvg + (clampedDrumAvgInput - prevDrumAvg) * drumAlpha;

  const drumHit = kickHit || snareHit;
  const prevAnyHitMs = state.lastAnyHitMs ?? -1000;
  let nextLastAnyHitMs = prevAnyHitMs;
  let nextPrevHitIntervalMs = state.prevHitIntervalMs ?? 0;
  let nextHitCount = state.hitCount ?? 0;
  const nextTimestamps = (state.recentHitTimestamps ?? []).filter((ts) => nowMs - ts <= 4000);
  if (drumHit) {
    const isSameCompoundStrike = prevAnyHitMs >= 0 && nowMs - prevAnyHitMs < 48;
    if (!isSameCompoundStrike) {
      if (prevAnyHitMs >= 0) {
        nextPrevHitIntervalMs = nowMs - prevAnyHitMs;
      }
      nextHitCount += 1;
      nextTimestamps.push(nowMs);
      if (nextTimestamps.length > 24) {
        nextTimestamps.splice(0, nextTimestamps.length - 24);
      }
    }
    nextLastAnyHitMs = nowMs;
  }

  const drumCadence = classifyDrumHitCadence(nextTimestamps, nowMs, nextPrevHitIntervalMs);
  const roundedKick = Number(nextEnvelope.toFixed(3));
  const roundedDrum = Number(Math.max(nextEnvelope, nextDrumEnvelope).toFixed(3));
  const roundedSustained = Number(nextSustainedSub.toFixed(3));

  return {
    state: {
      rollingAvg: nextRollingAvg,
      prevEnergy: energy,
      envelope: nextEnvelope,
      lastHitMs: nextLastHitMs,
      sustainedSub: roundedSustained,
      sustainedHoldMs: nextHoldMs,
      recentHitEnergy: nextRecentHit,
      valleyEnergy: nextValley,
      drumRollingAvg: nextDrumRollingAvg,
      prevDrumEnergy: drumSnap,
      drumEnvelope: nextDrumEnvelope,
      lastDrumHitMs: nextLastDrumHitMs,
      recentDrumHitEnergy: nextDrumRecent,
      drumValleyEnergy: nextDrumValley,
      lastAnyHitMs: nextLastAnyHitMs,
      prevHitIntervalMs: nextPrevHitIntervalMs,
      recentHitTimestamps: nextTimestamps,
      hitCount: nextHitCount,
    },
    kick: roundedKick,
    kickHit,
    sustainedSub: roundedSustained,
    drum: roundedDrum,
    drumHit,
    drumCadence,
    drumHitCount: nextHitCount,
  };
}

export const AMP_SPLIT_SELECTABLE_BANDS: AmpSplitSelectableBand[] = ['mid', 'horn', 'high'];

const VALID_AMP_BANDS = new Set<AmpBand>(['low', 'mid', 'horn', 'high', 'mid_high', 'full_range']);

export function getDefaultAmpBands(catalogId: string): AmpBand[] {
  if (
    catalogId === 'amp_tdk_td26' ||
    catalogId === 'amp_wartech_8000rms' ||
    catalogId === 'amp_heritage_85k_pro'
  ) {
    return ['low'];
  }
  if (catalogId === 'amp_royal_k3600' || catalogId === 'amp_wartech_1500') {
    return ['mid_high'];
  }
  if (catalogId === 'amp_rack_4u') {
    return ['full_range'];
  }
  return ['low'];
}

export function sanitizeAmpBands(raw: unknown, _catalogId = 'amp_wartech_5000rms'): AmpBand[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [];
  }
  const filtered: AmpBand[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string' && VALID_AMP_BANDS.has(entry as AmpBand)) {
      const b = entry as AmpBand;
      if (!filtered.includes(b)) filtered.push(b);
    }
  }
  if (filtered.length === 0) return [];

  const splitChosen = filtered.filter(
    (b): b is AmpSplitSelectableBand => b === 'mid' || b === 'horn' || b === 'high',
  );
  if (splitChosen.length >= 2) {
    return splitChosen.slice(0, 2);
  }
  return [filtered[0]];
}

/**
 * Multi-select Split-Channel Band Toggle Logic:
 * - Unassigned amps start with [] (no band active, VU lights off, sound muted until chosen).
 * - Clicking the sole active band toggles it OFF back to [].
 * - Single modes (`low`, `mid_high`, `full_range`) clear any dual split pair and become active solo.
 * - Split-capable bands (`mid`, `horn`, `high`) can combine any 2 simultaneously (e.g. `mid + high`, `mid + horn`, `horn + high`).
 * - Clicking an already-selected band in dual mode deselects it and restores 100% RMS to the remaining band.
 */
export function toggleAmpBandSelection(currentBands: AmpBand[], clickedBand: AmpBand): AmpBand[] {
  const safeCurrent = sanitizeAmpBands(currentBands);
  if (safeCurrent.length === 0) {
    return [clickedBand];
  }
  if (safeCurrent.length === 1 && safeCurrent[0] === clickedBand) {
    return [];
  }
  const isSplitClick = clickedBand === 'mid' || clickedBand === 'horn' || clickedBand === 'high';
  if (!isSplitClick) {
    return [clickedBand];
  }

  const currentSplitOnly = safeCurrent.every(
    (b) => b === 'mid' || b === 'horn' || b === 'high',
  );
  if (!currentSplitOnly) {
    return [clickedBand];
  }

  if (safeCurrent.includes(clickedBand)) {
    return safeCurrent.filter((b) => b !== clickedBand);
  }

  if (safeCurrent.length === 1) {
    return [safeCurrent[0], clickedBand];
  }

  // Already has 2 split bands selected: replace second with new choice to keep valid dual pair
  return [safeCurrent[0], clickedBand];
}

export function getSpeakerDefaultBands(catalogId: string): AmpBand[] {
  const item = getCatalogItem(catalogId);
  if (!item) return [];
  if (item.category === 'sub') return ['low'];
  if (item.category === 'mid') {
    if (
      item.id === 'mid_nexon_turbo_horn' ||
      item.id === 'mid_sa_h514md_horn' ||
      item.id === 'mid_sa_double_round_horn' ||
      item.id === 'mid_horn_stack'
    ) {
      return ['mid', 'horn'];
    }
    return ['mid'];
  }
  if (item.category === 'high') {
    if (item.id === 'high_horn_flare') {
      return ['horn', 'high'];
    }
    return ['high'];
  }
  if (item.category === 'full_range') {
    return ['full_range'];
  }
  return [];
}

export function getSpeakerEffectiveBands(sp: PlacedSpeaker): AmpBand[] {
  const item = getCatalogItem(sp.catalogId);
  if (!item) return [];
  if (item.category === 'amp') {
    return sanitizeAmpBands(sp.ampBands, sp.catalogId);
  }
  if (
    item.category === 'sub' ||
    item.category === 'mid' ||
    item.category === 'high' ||
    item.category === 'full_range'
  ) {
    const explicit = sanitizeAmpBands(sp.ampBands, sp.catalogId);
    return explicit.length > 0 ? explicit : getSpeakerDefaultBands(sp.catalogId);
  }
  return [];
}

function getBandBucketsForBands(bands: AmpBand[]): Set<keyof AmpBandTotalsMap> {
  const totals: AmpBandTotalsMap = { Low: 0, Mid: 0, Horn: 0, High: 0 };
  for (const b of bands) {
    distributeAmpBandRms(totals, b, 1);
  }
  const buckets = new Set<keyof AmpBandTotalsMap>();
  if (totals.Low > 0) buckets.add('Low');
  if (totals.Mid > 0) buckets.add('Mid');
  if (totals.Horn > 0) buckets.add('Horn');
  if (totals.High > 0) buckets.add('High');
  return buckets;
}

export function applyUpdateSpeakerAmpBands(
  speakers: PlacedSpeaker[],
  speakerId: string,
  clickedBand: AmpBand,
): { speakers: PlacedSpeaker[]; updated?: PlacedSpeaker } {
  let updated: PlacedSpeaker | undefined;
  const next = speakers.map((sp) => {
    if (sp.id !== speakerId) return sp;
    const item = getCatalogItem(sp.catalogId);
    if (!item) return sp;
    if (item.category === 'amp') {
      const current = sanitizeAmpBands(sp.ampBands, sp.catalogId);
      const nextBands = toggleAmpBandSelection(current, clickedBand);
      updated = { ...sp, ampBands: nextBands };
      return updated;
    }
    if (
      item.category === 'sub' ||
      item.category === 'mid' ||
      item.category === 'high' ||
      item.category === 'full_range'
    ) {
      const current = getSpeakerEffectiveBands(sp);
      const toggled = toggleAmpBandSelection(current, clickedBand);
      const nextBands = toggled.length > 0 ? toggled : [clickedBand];
      updated = { ...sp, ampBands: nextBands };
      return updated;
    }
    return sp;
  });
  return { speakers: next, updated };
}

/**
 * Automatically connects Speakon cables between a mode-configured Amp and matching
 * Speakers (or vice versa) sharing at least one frequency bucket (Low / Mid / Horn / High).
 */
export function autoConnectMatchingRigCables(
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
  triggerSpeakerId: string,
  actorOwnerId: string,
  actorClientId?: string,
): { cables: CableConnection[]; added: CableConnection[] } {
  const trigger = speakers.find((s) => s.id === triggerSpeakerId);
  if (!trigger) return { cables, added: [] };
  const triggerItem = getCatalogItem(trigger.catalogId);
  if (!triggerItem) return { cables, added: [] };
  const triggerBands = getSpeakerEffectiveBands(trigger);
  if (triggerBands.length === 0) return { cables, added: [] };

  const triggerBuckets = getBandBucketsForBands(triggerBands);
  let nextCables = cables;
  const added: CableConnection[] = [];

  for (const peer of speakers) {
    if (peer.id === trigger.id) continue;
    if (!isSpeakerOwner(peer, actorOwnerId, actorClientId)) continue;
    const peerItem = getCatalogItem(peer.catalogId);
    if (!peerItem) continue;

    if (triggerItem.category === 'amp') {
      if (
        peerItem.category !== 'sub' &&
        peerItem.category !== 'mid' &&
        peerItem.category !== 'high' &&
        peerItem.category !== 'full_range'
      ) {
        continue;
      }
    } else if (
      triggerItem.category === 'sub' ||
      triggerItem.category === 'mid' ||
      triggerItem.category === 'high' ||
      triggerItem.category === 'full_range'
    ) {
      if (peerItem.category !== 'amp') continue;
    } else {
      continue;
    }

    const peerBands = getSpeakerEffectiveBands(peer);
    if (peerBands.length === 0) continue;
    const peerBuckets = getBandBucketsForBands(peerBands);
    let sharesBand = false;
    for (const b of triggerBuckets) {
      if (peerBuckets.has(b)) {
        sharesBand = true;
        break;
      }
    }
    if (!sharesBand) continue;

    const fromId = triggerItem.category === 'amp' ? trigger.id : peer.id;
    const toId = triggerItem.category === 'amp' ? peer.id : trigger.id;
    const res = applyConnectSpeakers(speakers, nextCables, fromId, toId, actorOwnerId);
    if (res.added) {
      nextCables = res.cables;
      added.push(res.added);
    }
  }

  return { cables: nextCables, added };
}

export function formatAmpBandLabel(band: AmpBand): string {
  switch (band) {
    case 'low':
      return 'Low';
    case 'mid':
      return 'Mid';
    case 'horn':
      return 'Horn';
    case 'high':
      return 'High';
    case 'mid_high':
      return 'MidHigh';
    case 'full_range':
      return 'FullRange';
  }
}

export function classifyAmpLoadZone(loadRatio: number): {
  zone: AmpLoadZone;
  overdriveAmount: number;
  headroomOutputScale: number;
  vuResponseSpeed: number;
} {
  if (!Number.isFinite(loadRatio) || loadRatio <= 0) {
    return {
      zone: 'underpowered_headroom',
      overdriveAmount: 0,
      headroomOutputScale: 0.72,
      vuResponseSpeed: 0.48,
    };
  }
  if (loadRatio <= 0.65) {
    // Amp has abundant reserve power -> VU climbs slowly below halfway, clean sound at slightly lower output
    const t = Math.max(0, Math.min(1, loadRatio / 0.65));
    return {
      zone: 'underpowered_headroom',
      overdriveAmount: 0,
      headroomOutputScale: Number((0.68 + t * 0.14).toFixed(3)),
      vuResponseSpeed: Number((0.36 + t * 0.24).toFixed(3)),
    };
  }
  if (loadRatio <= 1.0) {
    // Optimal green/yellow headroom zone -> cleanest fullest sound!
    const t = (loadRatio - 0.65) / 0.35;
    return {
      zone: 'optimal',
      overdriveAmount: 0,
      headroomOutputScale: Number((0.92 + t * 0.08).toFixed(3)),
      vuResponseSpeed: Number((0.88 + t * 0.16).toFixed(3)),
    };
  }
  if (loadRatio < 1.5) {
    // Overdrive -> hits red easily, audible clip/distortion
    const t = (loadRatio - 1.0) / 0.5;
    return {
      zone: 'overdrive',
      overdriveAmount: Number((0.28 + t * 0.42).toFixed(3)),
      headroomOutputScale: Number((1.02 + t * 0.05).toFixed(3)),
      vuResponseSpeed: Number((1.18 + t * 0.24).toFixed(3)),
    };
  }
  // Severe clip (>= 1.5) -> VU pegged full red, heavy distortion
  const extra = Math.min(1, (loadRatio - 1.5) / 1.0);
  return {
    zone: 'severe_clip',
    overdriveAmount: Number((0.78 + extra * 0.22).toFixed(3)),
    headroomOutputScale: 1.08,
    vuResponseSpeed: 1.55,
  };
}

export function getSingleSpeakerBaseDb(
  item: SpeakerCatalogItem,
  baseSpeakerDB = DEFAULT_BASE_SPEAKER_DB,
): number {
  const safeBase = sanitizeBaseSpeakerDb(baseSpeakerDB);
  if (item.category === 'amp' || item.category === 'decorations' || item.category === 'blocks' || item.category === 'other') {
    return 0;
  }
  const tierOffset =
    item.wattage >= 2000
      ? 2.0
      : item.wattage >= 1600
        ? 1.5
        : item.wattage >= 1000
          ? 1.0
          : item.wattage >= 600
            ? 0.5
            : 0;
  return Number((safeBase + tierOffset).toFixed(2));
}

export function computeSpeakerStackCeiling(
  speakerCount: number,
  loudestSingleSpeakerDB: number,
  speakerStackMultiplier = DEFAULT_SPEAKER_STACK_MULTIPLIER,
): number {
  const n = Math.max(0, Math.floor(speakerCount));
  if (n <= 0 || loudestSingleSpeakerDB <= 0) return 0;
  const mult = sanitizeSpeakerStackMultiplier(speakerStackMultiplier);
  const stackBonus = n <= 1 ? 0 : mult * Math.log10(n);
  return Number((loudestSingleSpeakerDB + stackBonus).toFixed(2));
}

export function computeLiveMusicScaledDb(params: {
  maxPossibleDB: number;
  meter: AudioMeterSnapshot;
  isPlaying: boolean;
  bassBoostActive?: boolean;
  headroomOutputScale?: number;
}): number {
  if (!params.isPlaying || params.maxPossibleDB <= 0) return 0;
  const peak = Math.max(0, Math.min(1, Number.isFinite(params.meter.peak) ? params.meter.peak : 0));
  const sub = Math.max(0, Math.min(1, Number.isFinite(params.meter.sub) ? params.meter.sub : 0));
  const kick = Math.max(0, Math.min(1, typeof params.meter.kick === 'number' ? params.meter.kick : sub * 0.7));
  const energy = Math.max(peak, sub * 0.72 + kick * 0.35);
  if (energy <= 0.015) return 0;

  const scale = Math.max(0.55, Math.min(1.08, params.headroomOutputScale ?? 1));
  const boostFactor = params.bassBoostActive ? 1.04 : 1.0;
  const response = Math.min(1, (0.35 + energy * 0.65) * scale * boostFactor);
  return Number((params.maxPossibleDB * response).toFixed(2));
}

function getSpeakerBandAllocationWeights(
  item: SpeakerCatalogItem,
  customBands?: AmpBand[],
): Record<keyof AmpBandTotalsMap, number> {
  const sanitized = sanitizeAmpBands(customBands, item.id);
  if (sanitized.length > 0) {
    const weights: AmpBandTotalsMap = { Low: 0, Mid: 0, Horn: 0, High: 0 };
    const share = 1 / sanitized.length;
    for (const b of sanitized) {
      distributeAmpBandRms(weights, b, share);
    }
    const sum = weights.Low + weights.Mid + weights.Horn + weights.High;
    if (sum > 0) {
      return {
        Low: weights.Low / sum,
        Mid: weights.Mid / sum,
        Horn: weights.Horn / sum,
        High: weights.High / sum,
      };
    }
  }
  if (item.category === 'sub') {
    return { Low: 1.0, Mid: 0, Horn: 0, High: 0 };
  }
  if (item.category === 'high') {
    return { Low: 0, Mid: 0, Horn: 0.45, High: 0.55 };
  }
  if (item.category === 'mid') {
    if (
      item.id === 'mid_nexon_turbo_horn' ||
      item.id === 'mid_sa_h514md_horn' ||
      item.id === 'mid_sa_double_round_horn' ||
      item.id === 'mid_horn_stack'
    ) {
      return { Low: 0, Mid: 0.55, Horn: 0.45, High: 0 };
    }
    return { Low: 0, Mid: 0.78, Horn: 0.12, High: 0.10 };
  }
  if (item.category === 'full_range') {
    return { Low: 0.35, Mid: 0.3, Horn: 0.175, High: 0.175 };
  }
  return { Low: 0.25, Mid: 0.35, Horn: 0.2, High: 0.2 };
}

function distributeAmpBandRms(
  ampTotals: AmpBandTotalsMap,
  band: AmpBand,
  rmsAmount: number,
): void {
  switch (band) {
    case 'low':
      ampTotals.Low += rmsAmount;
      break;
    case 'mid':
      ampTotals.Mid += rmsAmount;
      break;
    case 'horn':
      ampTotals.Horn += rmsAmount;
      break;
    case 'high':
      ampTotals.High += rmsAmount;
      break;
    case 'mid_high':
      ampTotals.Mid += rmsAmount * 0.5;
      ampTotals.Horn += rmsAmount * 0.25;
      ampTotals.High += rmsAmount * 0.25;
      break;
    case 'full_range':
      ampTotals.Low += rmsAmount * 0.35;
      ampTotals.Mid += rmsAmount * 0.3;
      ampTotals.Horn += rmsAmount * 0.175;
      ampTotals.High += rmsAmount * 0.175;
      break;
  }
}

function computeBandLoadRatio(
  band: AmpBand,
  ampTotals: AmpBandTotalsMap,
  speakerTotals: AmpBandTotalsMap,
): number {
  const safeRatio = (sp: number, amp: number): number => {
    if (sp <= 0) return 0;
    if (amp <= 0) return 2.0;
    return sp / amp;
  };
  switch (band) {
    case 'low':
      return safeRatio(speakerTotals.Low, ampTotals.Low);
    case 'mid':
      return safeRatio(speakerTotals.Mid, ampTotals.Mid);
    case 'horn':
      return safeRatio(speakerTotals.Horn, ampTotals.Horn);
    case 'high':
      return safeRatio(speakerTotals.High, ampTotals.High);
    case 'mid_high':
      return safeRatio(
        speakerTotals.Mid + speakerTotals.Horn + speakerTotals.High,
        ampTotals.Mid + ampTotals.Horn + ampTotals.High,
      );
    case 'full_range':
      return safeRatio(
        speakerTotals.Low + speakerTotals.Mid + speakerTotals.Horn + speakerTotals.High,
        ampTotals.Low + ampTotals.Mid + ampTotals.Horn + ampTotals.High,
      );
  }
}

export function computeAmpChannelVu(
  band: AmpBand,
  bandLoadRatio: number,
  meter: AudioMeterSnapshot,
  bassBoostActive = false,
  ampStackDistortion = 0,
): { vuLevel: number; clip: boolean; loadZone: AmpLoadZone } {
  const cls = classifyAmpLoadZone(bandLoadRatio);
  // Reject singing vocals with no bass or drum instrumentation across ALL amp bands
  if (isVocalOnlyMeter(meter)) {
    return { vuLevel: 0, clip: false, loadZone: cls.zone };
  }

  const sub = Math.max(0, Math.min(1, Number.isFinite(meter.sub) ? meter.sub : 0));
  const mid = Math.max(0, Math.min(1, Number.isFinite(meter.mid) ? meter.mid : 0));
  const high = Math.max(0, Math.min(1, Number.isFinite(meter.high) ? meter.high : 0));
  const peak = Math.max(0, Math.min(1, Number.isFinite(meter.peak) ? meter.peak : 0));
  const kick = Math.max(0, Math.min(1, typeof meter.kick === 'number' ? meter.kick : sub * 0.72));
  const drum = Math.max(0, Math.min(1, typeof meter.drum === 'number' ? meter.drum : kick));
  const drumPunch = drum * 0.8 + (meter.drumHit ? 0.16 : 0);
  const midActiveGate = mid > 0.015 ? Math.min(1, mid * 3.4) : 0;
  const highActiveGate = high > 0.015 ? Math.min(1, high * 3.4) : 0;
  const hornActiveGate = mid + high > 0.02 ? Math.min(1, (mid + high) * 2.2) : 0;
  const hornEnergy = Math.max(mid * 0.65 + high * 0.45, (mid + high) * 0.56);

  let bandSignal = peak;
  if (band === 'low') {
    bandSignal = Math.max(sub * 0.85, kick * 0.92 + sub * 0.22);
  } else if (band === 'mid') {
    bandSignal = mid <= 0.015 ? 0 : Math.min(1, Math.max(mid, drumPunch * 0.9 * midActiveGate));
  } else if (band === 'horn') {
    bandSignal = mid <= 0.015 && high <= 0.015 ? 0 : Math.min(1, Math.max(hornEnergy, drumPunch * 0.85 * hornActiveGate));
  } else if (band === 'high') {
    bandSignal = high <= 0.015 ? 0 : Math.min(1, Math.max(high, drumPunch * 0.72 * highActiveGate));
  } else if (band === 'mid_high') {
    bandSignal =
      mid <= 0.015 && high <= 0.015
        ? 0
        : Math.min(1, Math.max(mid * 0.55 + high * 0.55, drumPunch * 0.82 * hornActiveGate));
  } else {
    const weightedFull = Math.min(1, sub * 0.48 + mid * 0.36 + high * 0.28 + kick * 0.22);
    const activeAnyGate = sub > 0.015 || mid > 0.015 || high > 0.015 ? 1 : 0;
    bandSignal = activeAnyGate === 0 ? 0 : Math.max(weightedFull, drum * 0.55 * activeAnyGate + sub * 0.25);
  }

  const sustainedSub = Math.max(
    0,
    Math.min(1, typeof meter.sustainedSub === 'number' && Number.isFinite(meter.sustainedSub) ? meter.sustainedSub : 0),
  );
  const isBassCapable = band === 'low' || band === 'full_range';
  if (isBassCapable && sub > 0.02 && sustainedSub > 0.15) {
    bandSignal = Math.max(bandSignal, Math.min(1, 0.55 + sustainedSub * 0.45));
  }

  if (bassBoostActive && isBassCapable && sub > 0.015) {
    bandSignal = Math.min(1, bandSignal * 1.18);
  }

  const stackDist = Math.max(0, Math.min(1, Number.isFinite(ampStackDistortion) ? ampStackDistortion : 0));
  const hasAnyHit =
    band === 'low'
      ? Boolean(meter.kickHit && (sub > 0.015 || kick > 0.02))
      : band === 'mid'
        ? Boolean(meter.drumHit && mid > 0.015)
        : band === 'high'
          ? Boolean(meter.drumHit && high > 0.015)
          : band === 'horn' || band === 'mid_high'
            ? Boolean(meter.drumHit && (mid > 0.015 || high > 0.015))
            : Boolean((meter.kickHit && (sub > 0.015 || kick > 0.02)) || (meter.drumHit && (mid > 0.015 || high > 0.015)));
  if (bandSignal < 0.035 && !hasAnyHit && (!isBassCapable || sub <= 0.02 || sustainedSub < 0.15)) {
    return { vuLevel: 0, clip: false, loadZone: cls.zone };
  }

  // Soft bottom ramp prevents quiet noise-floor whispers from jumping VU prematurely
  const quietRamp = hasAnyHit ? 1 : Math.min(1, Math.max(0, (bandSignal - 0.035) / 0.12));

  let vuLevel = 0;
  if (cls.zone === 'underpowered_headroom') {
    // 60% or less load -> rises sluggishly and stays below half (~0.42 max)
    const ratioScale = Math.max(0.28, Math.min(0.62, (bandLoadRatio || 0.4) * 0.72));
    vuLevel = Math.min(0.47, bandSignal * ratioScale) * quietRamp;
  } else if (cls.zone === 'optimal') {
    // 65%..100% -> healthy green/yellow bounce around 0.45..0.84 without slamming into red
    vuLevel = Math.min(0.86, (0.14 + bandSignal * (0.58 + (bandLoadRatio - 0.65) * 0.36)) * quietRamp);
  } else if (cls.zone === 'overdrive') {
    // >100%..150% -> jumps into red easily on transients
    vuLevel = Math.min(1.0, (0.28 + bandSignal * (0.78 + (bandLoadRatio - 1.0) * 0.5)) * quietRamp);
  } else {
    // >=150% -> pegged full red whenever music plays
    vuLevel = Math.min(1.0, Math.max(0.88, 0.72 + bandSignal * 0.45) * quietRamp);
  }

  if (stackDist > 0.01) {
    const stackVu = Math.min(1.0, (0.22 * stackDist + bandSignal * (0.68 + stackDist * 0.55)) * quietRamp);
    vuLevel = Math.max(vuLevel, stackVu);
  }

  // Sustained long bass drag ("เบสลากยาวๆ") realistically pins the VU meter hot red at peak
  const sustainedClip = isBassCapable && sustainedSub >= 0.42;
  if (sustainedClip) {
    const sustainPeg = Math.min(1.0, 0.9 + sustainedSub * 0.12);
    vuLevel = Math.max(vuLevel, sustainPeg);
  }

  const effectiveZone: AmpLoadZone =
    stackDist >= 0.65
      ? 'severe_clip'
      : stackDist > 0.05 && cls.zone !== 'severe_clip'
        ? 'overdrive'
        : cls.zone;

  const clip =
    sustainedClip ||
    (cls.zone === 'severe_clip'
      ? bandSignal > 0.06
      : cls.zone === 'overdrive'
        ? vuLevel >= 0.76
        : stackDist >= 0.65
          ? bandSignal > 0.06
          : stackDist >= 0.25
            ? vuLevel >= 0.72
            : false);

  return {
    vuLevel: Number(Math.max(0, Math.min(1, vuLevel)).toFixed(3)),
    clip,
    loadZone: effectiveZone,
  };
}

export function computeAmpUnitChannelsVu(
  unit: AmpUnitAnalysis,
  meter: AudioMeterSnapshot,
  bassBoostActive = false,
  ampStackDistortion = 0,
): { left: AmpChannelVuStatus; right: AmpChannelVuStatus } {
  if (!unit.isAssigned || unit.bands.length === 0) {
    return {
      left: { ...unit.leftChannel, vuLevel: 0, clip: false },
      right: { ...unit.rightChannel, vuLevel: 0, clip: false },
    };
  }
  const leftRes = computeAmpChannelVu(
    unit.leftChannel.band,
    unit.leftChannel.bandLoadRatio,
    meter,
    bassBoostActive,
    ampStackDistortion,
  );
  const rightRes = computeAmpChannelVu(
    unit.rightChannel.band,
    unit.rightChannel.bandLoadRatio,
    meter,
    bassBoostActive,
    ampStackDistortion,
  );
  return {
    left: {
      ...unit.leftChannel,
      loadZone: leftRes.loadZone,
      vuLevel: leftRes.vuLevel,
      clip: leftRes.clip,
    },
    right: {
      ...unit.rightChannel,
      loadZone: rightRes.loadZone,
      vuLevel: rightRes.vuLevel,
      clip: rightRes.clip,
    },
  };
}

export interface VuPeakHoldChannelState {
  peakLevel: number;
  holdTimer: number;
}

export interface VuPeakHoldRigState {
  left: VuPeakHoldChannelState;
  right: VuPeakHoldChannelState;
}

const PEAK_HOLD_DURATION_SEC = 0.28;
const PEAK_DECAY_RATE_PER_SEC = 0.3;

export function supportsVuPeakHold(catalogId: string): boolean {
  return (
    catalogId === 'amp_wartech_8000rms' ||
    catalogId === 'amp_wartech_3600rms' ||
    catalogId === 'amp_proeuro_i2000b' ||
    catalogId === 'amp_team_audio_4ch' ||
    catalogId === 'amp_chatri_sound_h' ||
    catalogId === 'amp_chatri_sound_v'
  );
}

export const TEAM_AUDIO_4CH_SEGMENTS = 14;

export interface TeamAudio4ChChannelTelemetry {
  channelIndex: 0 | 1 | 2 | 3;
  channelLabel: 'CH 1' | 'CH 2' | 'CH 3' | 'CH 4';
  roleLabel: string;
  freqRange: string;
  band: AmpBand;
  vuLevel: number;
  clip: boolean;
  dbEstimate: number;
  statusActiveLed: boolean;
  statusSignalLed: boolean;
}

export interface TeamAudio4ChLedResult {
  channels: [
    TeamAudio4ChChannelTelemetry,
    TeamAudio4ChChannelTelemetry,
    TeamAudio4ChChannelTelemetry,
    TeamAudio4ChChannelTelemetry,
  ];
  cyanEdgeGlow: number;
  powerSwitchLit: boolean;
  vocalGated: boolean;
}

/**
 * 14-segment LED ladder palette matching Team Audio 4-CH front bay (IMG_0941 / IMG_0942):
 * 8 Emerald Green (-20dB..-6dB) -> 4 Golden Amber (-3dB..0dB) -> 2 Red Peak/Clip (+6dB / CLIP).
 */
export function getTeamAudioVuLedPalette(segmentCount = TEAM_AUDIO_4CH_SEGMENTS): number[] {
  const count = Math.max(8, Math.min(24, Math.floor(segmentCount)));
  const redCount = count >= 12 ? 2 : 1;
  const yellowCount = count >= 12 ? 4 : 3;
  const greenCount = Math.max(1, count - redCount - yellowCount);
  const colors: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i < greenCount) {
      colors.push(0x00ff55);
    } else if (i < greenCount + yellowCount) {
      colors.push(CLASSIC_VU_YELLOW_HEX);
    } else {
      colors.push(CLASSIC_VU_RED_HEX);
    }
  }
  return colors;
}

function vuToEstimatedDb(vuLevel: number, clip: boolean): number {
  if (clip || vuLevel >= 0.96) return 6;
  if (vuLevel <= 0.01) return -40;
  return Number((-30 + vuLevel * 34).toFixed(1));
}

/**
 * Computes independent 4-channel beat-reactive LED telemetry for Team Audio 4-CH power amplifier:
 * - CH 1: Sub & Kick Drum Onset (30–110 Hz)
 * - CH 2: Low-Mid Punch & Snare/Tom Body (110–450 Hz)
 * - CH 3: Midrange & Horn Presence (450 Hz–3.2 kHz)
 * - CH 4: High & Shaker / Hi-Hat Transients (3.2–18 kHz)
 * Respects vocal-only gating (`isVocalOnlyMeter`) and sustained bass drag clipping (`sustainedSub`).
 */
export function computeTeamAudio4ChLedState(
  unit: AmpUnitAnalysis | null | undefined,
  meter: AudioMeterSnapshot,
  bassBoostActive = false,
  ampStackDistortion = 0,
): TeamAudio4ChLedResult {
  const isAssigned = unit ? unit.isAssigned && unit.bands.length > 0 : true;
  const assignedBands = unit?.bands ?? (['full_range'] as AmpBand[]);
  const leftRatio = unit?.leftChannel.bandLoadRatio ?? 0.85;
  const rightRatio = unit?.rightChannel.bandLoadRatio ?? 0.85;

  const makeOffChannel = (
    channelIndex: 0 | 1 | 2 | 3,
    channelLabel: 'CH 1' | 'CH 2' | 'CH 3' | 'CH 4',
    roleLabel: string,
    freqRange: string,
    band: AmpBand,
  ): TeamAudio4ChChannelTelemetry => ({
    channelIndex,
    channelLabel,
    roleLabel,
    freqRange,
    band,
    vuLevel: 0,
    clip: false,
    dbEstimate: -40,
    statusActiveLed: false,
    statusSignalLed: false,
  });

  if (!isAssigned) {
    return {
      channels: [
        makeOffChannel(0, 'CH 1', 'SUB / KICK', '30–110 Hz', 'low'),
        makeOffChannel(1, 'CH 2', 'PUNCH / LOW-MID', '110–450 Hz', 'mid'),
        makeOffChannel(2, 'CH 3', 'MID / HORN', '450 Hz–3.2 kHz', 'horn'),
        makeOffChannel(3, 'CH 4', 'HIGH / SHAKER', '3.2–18 kHz', 'high'),
      ],
      cyanEdgeGlow: 0.08,
      powerSwitchLit: false,
      vocalGated: false,
    };
  }

  if (isVocalOnlyMeter(meter)) {
    return {
      channels: [
        makeOffChannel(0, 'CH 1', 'SUB / KICK', '30–110 Hz', 'low'),
        makeOffChannel(1, 'CH 2', 'PUNCH / LOW-MID', '110–450 Hz', 'mid'),
        makeOffChannel(2, 'CH 3', 'MID / HORN', '450 Hz–3.2 kHz', 'horn'),
        makeOffChannel(3, 'CH 4', 'HIGH / SHAKER', '3.2–18 kHz', 'high'),
      ],
      cyanEdgeGlow: 0.34,
      powerSwitchLit: true,
      vocalGated: true,
    };
  }

  const clamp01 = (v: unknown) => {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : 0;
    return Math.max(0, Math.min(1, n));
  };

  const sub = clamp01(meter.sub);
  const mid = clamp01(meter.mid);
  const high = clamp01(meter.high);
  const kick = clamp01(typeof meter.kick === 'number' ? meter.kick : sub * 0.78);
  const drum = clamp01(typeof meter.drum === 'number' ? meter.drum : kick * 0.85);
  const sustainedSub = clamp01(meter.sustainedSub);
  const music = clamp01(typeof meter.music === 'number' ? meter.music : mid * 0.82);
  const vocal = clamp01(typeof meter.vocal === 'number' ? meter.vocal : mid * 0.45);
  const shaker = clamp01(typeof meter.shaker === 'number' ? meter.shaker : high * 0.84);
  const stackDist = clamp01(ampStackDistortion);

  const hasLowAssign = assignedBands.includes('low') || assignedBands.includes('full_range');
  const hasMidAssign =
    assignedBands.includes('mid') || assignedBands.includes('mid_high') || assignedBands.includes('full_range');
  const hasHornAssign =
    assignedBands.includes('horn') || assignedBands.includes('mid_high') || assignedBands.includes('full_range');
  const hasHighAssign =
    assignedBands.includes('high') || assignedBands.includes('mid_high') || assignedBands.includes('full_range');

  // Synthesize distinct per-channel audio meters so CH1..CH4 groove independently
  const ch1Energy = Math.min(
    1,
    Math.max(sub * 0.86, kick * 0.94 + sub * 0.18 + (meter.kickHit ? 0.16 : 0)) *
      (bassBoostActive ? 1.14 : 1.0),
  );
  const ch2Energy = Math.min(
    1,
    Math.max(drum * 0.86 + (meter.drumHit ? 0.12 : 0), music * 0.68 + sub * 0.34, mid * 0.72),
  );
  const ch3Energy = Math.min(
    1,
    mid <= 0.015 && music <= 0.02
      ? 0
      : Math.max(mid * 0.78 + vocal * 0.24, music * 0.74 + (meter.drumHit ? 0.1 : 0)),
  );
  const ch4Energy = Math.min(
    1,
    high <= 0.015 && shaker <= 0.02
      ? 0
      : Math.max(shaker * 0.92, high * 0.86 + (meter.drumHit ? 0.12 : 0)),
  );

  const scaleLoad = (energy: number, ratio: number, isPrimaryBand: boolean, isBassCh: boolean): { vu: number; clip: boolean } => {
    const effectiveRatio = Math.max(0.45, Math.min(1.65, isPrimaryBand ? ratio : Math.max(0.68, ratio * 0.8)));
    const cls = classifyAmpLoadZone(effectiveRatio);
    const hasHit = isBassCh ? Boolean(meter.kickHit && (sub > 0.02 || kick > 0.02)) : Boolean(meter.drumHit && energy > 0.02);
    if (energy < 0.03 && !hasHit && (!isBassCh || sustainedSub < 0.15 || sub <= 0.02)) {
      return { vu: 0, clip: false };
    }
    const quietRamp = hasHit ? 1 : Math.min(1, Math.max(0, (energy - 0.03) / 0.11));
    let vu = 0;
    if (cls.zone === 'underpowered_headroom') {
      vu = Math.min(0.5, energy * Math.max(0.36, effectiveRatio * 0.74)) * quietRamp;
    } else if (cls.zone === 'optimal') {
      vu = Math.min(0.89, (0.14 + energy * (0.62 + (effectiveRatio - 0.65) * 0.36)) * quietRamp);
    } else if (cls.zone === 'overdrive') {
      vu = Math.min(1.0, (0.26 + energy * (0.8 + (effectiveRatio - 1.0) * 0.45)) * quietRamp);
    } else {
      vu = Math.min(1.0, Math.max(0.86, 0.7 + energy * 0.42) * quietRamp);
    }
    if (!isPrimaryBand) {
      vu *= 0.78;
    }
    if (stackDist > 0.02) {
      vu = Math.max(vu, Math.min(1.0, (0.2 * stackDist + energy * (0.66 + stackDist * 0.5)) * quietRamp));
    }
    const sustainedClip = isBassCh && hasLowAssign && sustainedSub >= 0.42;
    if (sustainedClip) {
      vu = Math.max(vu, Math.min(1.0, 0.91 + sustainedSub * 0.1));
    }
    const clip =
      sustainedClip ||
      (cls.zone === 'severe_clip' ? energy > 0.06 : cls.zone === 'overdrive' ? vu >= 0.78 : stackDist >= 0.35 && vu >= 0.74);
    return { vu: Number(Math.max(0, Math.min(1, vu)).toFixed(3)), clip };
  };

  const c1 = scaleLoad(ch1Energy, leftRatio, hasLowAssign, true);
  const c2 = scaleLoad(ch2Energy, (leftRatio + rightRatio) * 0.5, hasLowAssign || hasMidAssign, false);
  const c3 = scaleLoad(ch3Energy, rightRatio, hasMidAssign || hasHornAssign, false);
  const c4 = scaleLoad(ch4Energy, rightRatio, hasHighAssign, false);

  const peakMax = Math.max(c1.vu, c2.vu, c3.vu, c4.vu);
  const cyanEdgeGlow = Number(Math.min(1, 0.38 + peakMax * 0.62 + (meter.kickHit ? 0.12 : 0)).toFixed(3));

  const buildCh = (
    channelIndex: 0 | 1 | 2 | 3,
    channelLabel: 'CH 1' | 'CH 2' | 'CH 3' | 'CH 4',
    roleLabel: string,
    freqRange: string,
    band: AmpBand,
    res: { vu: number; clip: boolean },
  ): TeamAudio4ChChannelTelemetry => ({
    channelIndex,
    channelLabel,
    roleLabel,
    freqRange,
    band,
    vuLevel: res.vu,
    clip: res.clip,
    dbEstimate: vuToEstimatedDb(res.vu, res.clip),
    statusActiveLed: true,
    statusSignalLed: res.vu > 0.04,
  });

  return {
    channels: [
      buildCh(0, 'CH 1', 'SUB / KICK', '30–110 Hz', 'low', c1),
      buildCh(1, 'CH 2', 'PUNCH / LOW-MID', '110–450 Hz', 'mid', c2),
      buildCh(2, 'CH 3', 'MID / HORN', '450 Hz–3.2 kHz', 'horn', c3),
      buildCh(3, 'CH 4', 'HIGH / SHAKER', '3.2–18 kHz', 'high', c4),
    ],
    cyanEdgeGlow,
    powerSwitchLit: true,
    vocalGated: false,
  };
}

export function isGreenRedPeakAmp(catalogId: string): boolean {
  return (
    catalogId === 'amp_wartech_3600rms' ||
    catalogId === 'amp_chatri_sound_h' ||
    catalogId === 'amp_chatri_sound_v'
  );
}

/**
 * Power Amps that operate in Single-Dot ("ไฟขีดเดี่ยว") Peak Level Indicator mode
 * (e.g., Q SOUND HIGH CURRENT 6500W MARATHON).
 */
export function supportsSingleDotPeakAmp(catalogId: string): boolean {
  return catalogId === 'amp_qsound_6500w' || catalogId === 'amp_praditcharoen_turbo5500';
}

/**
 * Q SOUND 6500W MARATHON vertical LED ladder palette (warm green-yellow -> bright yellow -> red clip top).
 */
export function getQSoundVuLedPalette(segmentCount = 16): number[] {
  const count = Math.max(6, Math.min(24, Math.floor(segmentCount)));
  const redCount = count >= 14 ? 4 : count >= 10 ? 3 : 2;
  const amberCount = Math.max(2, Math.floor((count - redCount) * 0.45));
  const limeYellowCount = Math.max(1, count - redCount - amberCount);
  const colors: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i < limeYellowCount) {
      colors.push(0xc8f614); // luminous yellow-green lower ticks matching Q SOUND photo
    } else if (i < limeYellowCount + amberCount) {
      colors.push(0xffd000); // warm golden yellow mid ticks
    } else {
      colors.push(CLASSIC_VU_RED_HEX); // vivid red peak/clip top ticks
    }
  }
  return colors;
}

/**
 * Computes real-time 2-in / 6-out DSP LED meter levels for AEKSOUND FIR26 Loudspeaker Management Processor.
 * Inputs A/B track overall music signal; Outputs 1-2 track Sub/Low, 3-4 track Mid/Music, 5-6 track Vocal/High.
 */
export function computeFir26MeterLevels(
  meter: AudioMeterSnapshot,
  musicActive: boolean,
): { inputs: [number, number]; outputs: [number, number, number, number, number, number] } {
  if (!musicActive) {
    return { inputs: [0, 0], outputs: [0, 0, 0, 0, 0, 0] };
  }
  const clamp = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
  const sub = clamp(Math.max(meter.sub ?? 0, meter.kick ?? 0, meter.drum ?? 0));
  const mid = clamp(Math.max(meter.mid ?? 0, meter.music ?? 0));
  const high = clamp(Math.max(meter.high ?? 0, meter.vocal ?? 0, meter.shaker ?? 0));
  const overall = clamp(Math.max(meter.peak ?? 0, sub * 0.85, mid * 0.85, high * 0.78));
  return {
    inputs: [overall, clamp(overall * 0.94)],
    outputs: [
      sub,
      clamp(sub * 0.93),
      mid,
      clamp(mid * 0.95),
      high,
      clamp(high * 0.91),
    ],
  };
}

/**
 * Computes real-time 4-band crossover VU levels for Suttirax Sound Pre-Crossover:
 * Band 1 = LOW (blue toggle), Band 2 = MID (yellow toggle), Band 3 = HORN (red toggle), Band 4 = HIGH (white toggle).
 */
export function computeSuttiraxMeterLevels(
  meter: AudioMeterSnapshot,
  musicActive: boolean,
): [number, number, number, number] {
  if (!musicActive) return [0, 0, 0, 0];
  const clamp = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
  const low = clamp(Math.max(meter.sub ?? 0, meter.kick ?? 0));
  const mid = clamp(Math.max(meter.mid ?? 0, (meter.drum ?? 0) * 0.88));
  const horn = clamp(Math.max(meter.music ?? 0, (meter.vocal ?? 0) * 0.92));
  const high = clamp(Math.max(meter.high ?? 0, (meter.shaker ?? 0) * 0.95));
  return [low, mid, horn, high];
}

export const CLASSIC_VU_GREEN_HEX = 0x00ff44;
export const CLASSIC_VU_YELLOW_HEX = 0xffe000;
export const CLASSIC_VU_RED_HEX = 0xff1122;

/**
 * Bright Green -> Red Peak Hold VU LED palette used by Chatri Sound horizontal & vertical amps.
 */
export function getChatriVuLedPalette(segmentCount: number): number[] {
  const count = Math.max(4, Math.min(24, Math.floor(segmentCount)));
  const redCount = count >= 10 ? 3 : count >= 7 ? 2 : 1;
  const greenCount = Math.max(1, count - redCount);
  const colors: number[] = [];
  for (let i = 0; i < count; i++) {
    colors.push(i < greenCount ? CLASSIC_VU_GREEN_HEX : CLASSIC_VU_RED_HEX);
  }
  return colors;
}

/**
 * Classic Green -> Yellow -> Red VU Meter LED ladder palette used across all Power Amps.
 */
export function getClassicVuLedPalette(segmentCount: number): number[] {
  const count = Math.max(4, Math.min(24, Math.floor(segmentCount)));
  const redCount = count >= 8 ? 2 : 1;
  const yellowCount = count >= 10 ? 3 : 2;
  const greenCount = Math.max(1, count - redCount - yellowCount);
  const colors: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i < greenCount) {
      colors.push(CLASSIC_VU_GREEN_HEX);
    } else if (i < greenCount + yellowCount) {
      colors.push(CLASSIC_VU_YELLOW_HEX);
    } else {
      colors.push(CLASSIC_VU_RED_HEX);
    }
  }
  return colors;
}

export function createVuPeakHoldState(): VuPeakHoldChannelState {
  return { peakLevel: 0, holdTimer: 0 };
}

/**
 * Hardware-accurate Peak Indicator / Peak Hold tracker:
 * - Always leads ahead of the main VU bar when audio is active.
 * - Holds briefly on peaks, then slowly decays downward when the level drops.
 */
export function stepVuPeakHold(
  prev: VuPeakHoldChannelState,
  currentVu: number,
  dt: number,
  totalSegments = 12,
): VuPeakHoldChannelState {
  const safeSegs = Math.max(4, Math.floor(totalSegments));
  const segStep = 1 / safeSegs;
  const safeDt = Math.max(0, Math.min(0.25, Number.isFinite(dt) ? dt : 0));
  const vu = Math.max(0, Math.min(1, Number.isFinite(currentVu) ? currentVu : 0));
  const prevPeak = Math.max(0, Math.min(1, Number.isFinite(prev.peakLevel) ? prev.peakLevel : 0));
  const prevHold = Math.max(0, Number.isFinite(prev.holdTimer) ? prev.holdTimer : 0);

  if (vu > 0.02) {
    const leadTarget = Math.min(1, vu + segStep * 1.55);
    if (leadTarget >= prevPeak) {
      return {
        peakLevel: Number(leadTarget.toFixed(4)),
        holdTimer: PEAK_HOLD_DURATION_SEC,
      };
    }
    if (prevHold > 0) {
      return {
        peakLevel: prevPeak,
        holdTimer: Number(Math.max(0, prevHold - safeDt).toFixed(4)),
      };
    }
    const decayed = Math.max(leadTarget, prevPeak - PEAK_DECAY_RATE_PER_SEC * safeDt);
    return {
      peakLevel: Number(decayed.toFixed(4)),
      holdTimer: 0,
    };
  }

  if (prevHold > 0) {
    return {
      peakLevel: prevPeak,
      holdTimer: Number(Math.max(0, prevHold - safeDt).toFixed(4)),
    };
  }
  const decayed = Math.max(0, prevPeak - PEAK_DECAY_RATE_PER_SEC * safeDt);
  return {
    peakLevel: decayed < 0.015 ? 0 : Number(decayed.toFixed(4)),
    holdTimer: 0,
  };
}

/**
 * Computes discrete LED bar lit count and floating single-segment Peak Hold index.
 */
export function computeVuBarWithPeakHold(
  vuVal: number,
  peakLevel: number,
  totalSegments = 12,
  isClip = false,
): { litCount: number; peakIndex: number; gapIndex: number } {
  const total = Math.max(4, Math.floor(totalSegments));
  const vu = Math.max(0, Math.min(1, Number.isFinite(vuVal) ? vuVal : 0));
  const peak = Math.max(0, Math.min(1, Number.isFinite(peakLevel) ? peakLevel : 0));

  let litCount = 0;
  if (vu > 0.02) {
    litCount = Math.max(1, Math.min(total, Math.floor(vu * total + 0.55)));
    if (!isClip && vu < 0.94 && litCount >= total - 1) {
      litCount = total - 2;
    }
    if (isClip) {
      litCount = total;
    }
  }

  let peakIndex = -1;
  if (peak >= 0.015 || vu > 0.02) {
    const effectivePeak = Math.max(peak, vu);
    peakIndex = Math.min(total - 1, Math.max(0, Math.floor(effectivePeak * (total - 1) + 0.35)));
    if (vu > 0.02 && litCount < total - 1) {
      peakIndex = Math.max(peakIndex, Math.min(total - 1, litCount + 1));
    } else if (vu > 0.02 && litCount === total - 1) {
      peakIndex = total - 1;
    } else if (isClip) {
      peakIndex = total - 1;
    }
  }

  const gapIndex = litCount > 0 && peakIndex > litCount ? litCount : -1;
  return { litCount, peakIndex, gapIndex };
}

/**
 * Single-dot Peak Level Indicator ("ไฟขีดเดียว" / Peak Hold) for Praditcharoen P.M.2009:
 * Bounces up rapidly with mic & music transients, holds briefly at peak, and glides back down cleanly.
 */
export function stepSingleDotPeakIndicator(
  prev: VuPeakHoldChannelState,
  inputLevel: number,
  dt: number,
): VuPeakHoldChannelState {
  const safeDt = Math.max(0, Math.min(0.25, Number.isFinite(dt) ? dt : 0));
  const lvl = Math.max(0, Math.min(1, Number.isFinite(inputLevel) ? inputLevel : 0));
  const prevPeak = Math.max(0, Math.min(1, Number.isFinite(prev.peakLevel) ? prev.peakLevel : 0));
  const prevHold = Math.max(0, Number.isFinite(prev.holdTimer) ? prev.holdTimer : 0);

  if (lvl > 0.025) {
    // Fast snappy upward attack so the single dot bounces up rapidly on beats and mic peaks
    const climbRate = 26.0;
    if (lvl > prevPeak) {
      const nextPeak = Math.min(1, prevPeak + (lvl - prevPeak) * Math.min(1, safeDt * climbRate));
      return {
        peakLevel: Number(nextPeak.toFixed(4)),
        holdTimer: 0.13,
      };
    }
    if (lvl >= prevPeak - 0.004) {
      return {
        peakLevel: prevPeak,
        holdTimer: 0.13,
      };
    }
    if (prevHold > 0) {
      return {
        peakLevel: prevPeak,
        holdTimer: Number(Math.max(0, prevHold - safeDt).toFixed(4)),
      };
    }
    const decayed = Math.max(lvl, prevPeak - 0.55 * safeDt);
    return {
      peakLevel: Number(decayed.toFixed(4)),
      holdTimer: 0,
    };
  }

  if (prevHold > 0) {
    return {
      peakLevel: prevPeak,
      holdTimer: Number(Math.max(0, prevHold - safeDt).toFixed(4)),
    };
  }
  const decayed = Math.max(0, prevPeak - 0.58 * safeDt);
  return {
    peakLevel: decayed < 0.015 ? 0 : Number(decayed.toFixed(4)),
    holdTimer: 0,
  };
}

/**
 * Returns strictly ONE illuminated LED index ("ไฟขีดเดียว") for single-dot Peak Hold meters,
 * or -1 when silent.
 */
export function computeSingleDotPeakLedIndex(peakLevel: number, totalSegments = 10): number {
  const total = Math.max(4, Math.floor(totalSegments));
  const peak = Math.max(0, Math.min(1, Number.isFinite(peakLevel) ? peakLevel : 0));
  if (peak < 0.02) return -1;
  return Math.min(total - 1, Math.max(0, Math.round(peak * (total - 1))));
}

/**
 * Blends live microphone vocal input & active music band level for P.M.2009 Peak Level Indicator.
 */
export function combineMusicAndMicPeakLevel(
  musicBandLevel: number,
  micLevel: number,
  musicActive: boolean,
  micActive: boolean,
): number {
  const musicVal = musicActive && Number.isFinite(musicBandLevel) ? Math.max(0, Math.min(1, musicBandLevel)) : 0;
  const micVal = micActive && Number.isFinite(micLevel) ? Math.max(0, Math.min(1, micLevel * 1.65)) : 0;
  return Math.max(musicVal, micVal);
}

/**
 * Computes fast transient-responsive 4-band input levels (LO, ML, MH, HI) for Praditcharoen P.M.2009:
 * - Band 0 (LO): Drums & Bass (kick, sub-bass, drum hits — stays 0 when vocalOnly)
 * - Band 1 (ML): Music / Rhythm Instruments (chords, bassline harmonics, guitar/keys, snare/tom accompaniment)
 * - Band 2 (MH): Vocals (singing formants & live microphone vocal input)
 * - Band 3 (HI): Shaker / High-frequency shake (tambourine, maraca, hi-hat, ching rhythmic transients)
 */
export function computePm2009BandPeakInputs(
  meter: AudioMeterSnapshot,
  micLevel: number,
  musicActive: boolean,
  micActive: boolean,
): [number, number, number, number] {
  const sub = Number.isFinite(meter.sub) ? meter.sub : 0;
  const mid = Number.isFinite(meter.mid) ? meter.mid : 0;
  const high = Number.isFinite(meter.high) ? meter.high : 0;
  const kick = Number.isFinite(meter.kick) ? (meter.kick ?? 0) : 0;
  const drum = Number.isFinite(meter.drum) ? (meter.drum ?? 0) : 0;
  const vocalOnly = isVocalOnlyMeter(meter);

  const kickAccent = meter.kickHit ? 0.22 : 0;
  const drumAccent = meter.drumHit ? 0.16 : 0;

  // LO: Drums & Bass ("กลอง เบส")
  const loEnergy = vocalOnly
    ? 0
    : Math.min(1, Math.max(sub * 1.12, kick * 1.15 + kickAccent, drum * 0.85 + drumAccent));

  // ML: Music / Instruments ("ดนตรี")
  const hasExplicitMusic = typeof meter.music === 'number' && Number.isFinite(meter.music);
  const rawMusic = hasExplicitMusic ? (meter.music ?? 0) : mid * 1.05;
  const drumAccomp = vocalOnly ? 0 : drum * 0.45 + (meter.drumHit ? 0.08 : 0);
  const mlEnergy = Math.min(1, Math.max(rawMusic * 1.1, drumAccomp));

  // MH: Vocals ("เสียงร้อง") — combines singing formant band & live mic voice
  const hasExplicitVocal = typeof meter.vocal === 'number' && Number.isFinite(meter.vocal);
  const mhEnergy = Math.min(
    1,
    hasExplicitVocal ? (meter.vocal ?? 0) * 1.12 : vocalOnly ? Math.max(mid, high * 0.65) : mid * 0.85,
  );

  // HI: Shaker / High percussion shake ("เสียงเขย่าดนตรี")
  const hasExplicitShaker = typeof meter.shaker === 'number' && Number.isFinite(meter.shaker);
  const hiEnergy = Math.min(
    1,
    hasExplicitShaker ? (meter.shaker ?? 0) * 1.15 : vocalOnly ? 0 : high * 1.12,
  );

  return [
    combineMusicAndMicPeakLevel(loEnergy, micLevel * 0.35, musicActive, micActive),
    combineMusicAndMicPeakLevel(mlEnergy, micLevel * 0.55, musicActive, micActive),
    combineMusicAndMicPeakLevel(mhEnergy, micLevel, musicActive, micActive),
    combineMusicAndMicPeakLevel(hiEnergy, micLevel * 0.25, musicActive, micActive),
  ];
}

/**
 * Pure multi-amp stacking calculator:
 * Low-wattage rigs (<= 12.5kW) or single amps produce clean, undistorted power.
 * Stacking multiple high-wattage amps progressively boosts sub-bass and adds overdrive distortion.
 */
export function computeAmpStackBassAndDistortion(
  ampCount: number,
  ampTotalWatts: number,
  effectiveAmpWatts: number,
  speakerTotalWatts: number,
): {
  bassShelfBoostDb: number;
  ampStackDistortion: number;
} {
  const safeAmps = Math.max(0, Math.floor(ampCount));
  if (safeAmps === 0) {
    return { bassShelfBoostDb: 0, ampStackDistortion: 0 };
  }
  const effectiveKw = Math.max(0, effectiveAmpWatts / 1000);
  const bassShelfBoostDb = Number(
    Math.min(18.0, 1.35 * Math.sqrt(effectiveKw) + Math.max(0, safeAmps - 1) * 1.15).toFixed(2),
  );

  // Low-wattage amps (<= 12.5kW total) or single amps stay clean with zero stack distortion;
  // higher drive wattage across stacked amps (> 12.5kW) creates progressive heavy bass & breakup
  if (safeAmps <= 1 || ampTotalWatts <= 12500) {
    return { bassShelfBoostDb, ampStackDistortion: 0 };
  }

  const excessAmps = Math.max(0, safeAmps - 2);
  const excessKw = Math.max(0, (ampTotalWatts - 12500) / 1000);
  const overpowerBonus =
    speakerTotalWatts > 0 && ampTotalWatts > speakerTotalWatts * 1.85
      ? Math.min(0.2, (ampTotalWatts / Math.max(1000, speakerTotalWatts) - 1.85) * 0.035)
      : 0;
  const ampStackDistortion = Number(
    Math.max(0, Math.min(1, excessAmps * 0.075 + Math.sqrt(excessKw) * 0.055 + overpowerBonus)).toFixed(3),
  );

  return { bassShelfBoostDb, ampStackDistortion };
}

/**
 * Computes live rig loudness, SPL output, Amp RMS vs Speaker RMS headroom/overload analysis,
 * split-channel dual-band allocation, and Log10 speaker stack ceiling (dB).
 */
export function computeRigPowerAmplification(
  speakers: PlacedSpeaker[],
  cables: CableConnection[] = [],
  dbConfig?: { baseSpeakerDB?: number; speakerStackMultiplier?: number },
): RigPowerAmplification {
  const baseSpeakerDB = sanitizeBaseSpeakerDb(dbConfig?.baseSpeakerDB ?? DEFAULT_BASE_SPEAKER_DB);
  const speakerStackMultiplier = sanitizeSpeakerStackMultiplier(
    dbConfig?.speakerStackMultiplier ?? DEFAULT_SPEAKER_STACK_MULTIPLIER,
  );
  const emptyTotals: AmpBandTotalsMap = { Low: 0, Mid: 0, Horn: 0, High: 0 };

  const audioSpeakers = (speakers ?? []).filter((s) => {
    const cat = getCatalogItem(s.catalogId)?.category;
    return cat !== 'decorations' && cat !== 'blocks';
  });
  if (audioSpeakers.length === 0) {
    return {
      placedAmpCount: 0,
      ampCount: 0,
      ampTotalWatts: 0,
      midHighCount: 0,
      subCount: 0,
      speakerTotalWatts: 0,
      loudnessGain: 0,
      bassPunchBoost: 0,
      bassShelfBoostDb: 0,
      splDb: 0,
      ampTotals: { ...emptyTotals },
      speakerTotals: { ...emptyTotals },
      dominantLoadRatio: 0,
      dominantLoadZone: 'underpowered_headroom',
      overdriveAmount: 0,
      ampStackDistortion: 0,
      headroomOutputScale: 1,
      vuResponseSpeed: 0.5,
      baseSpeakerDB,
      speakerStackMultiplier,
      loudestSingleSpeakerDB: 0,
      stackSpeakerCount: 0,
      maxPossibleDB: 0,
      ampUnits: {},
    };
  }

  const poweredIds = getPoweredSpeakerIds(audioSpeakers, cables ?? []);
  const ampTotals: AmpBandTotalsMap = { Low: 0, Mid: 0, Horn: 0, High: 0 };
  const speakerTotals: AmpBandTotalsMap = { Low: 0, Mid: 0, Horn: 0, High: 0 };
  const ampEntries: Array<{ sp: PlacedSpeaker; totalRms: number; bands: AmpBand[] }> = [];

  let placedAmpCount = 0;
  let ampCount = 0;
  let ampTotalWatts = 0;
  let effectiveAmpWatts = 0;
  let midHighCount = 0;
  let subCount = 0;
  let speakerTotalWatts = 0;
  let stackSpeakerCount = 0;
  let loudestSingleSpeakerDB = 0;

  for (const sp of audioSpeakers) {
    const item = getCatalogItem(sp.catalogId);
    if (!item) continue;
    if (item.category === 'amp') {
      placedAmpCount++;
      const bands = sanitizeAmpBands(sp.ampBands, sp.catalogId);
      if (bands.length > 0) {
        ampCount++;
        ampTotalWatts += item.wattage;
        const hasLinkedCabinets = (cables ?? []).some((c) => c.fromId === sp.id || c.toId === sp.id);
        effectiveAmpWatts += item.wattage * (hasLinkedCabinets ? 1.15 : 1.0);
        const share = bands.length >= 2 ? 0.5 : 1.0;
        for (const b of bands) {
          distributeAmpBandRms(ampTotals, b, item.wattage * share);
        }
      }
      ampEntries.push({ sp, totalRms: item.wattage, bands });
    } else {
      speakerTotalWatts += item.wattage * (poweredIds.has(sp.id) ? 1.12 : 1.0);
      if (
        item.category === 'sub' ||
        item.category === 'mid' ||
        item.category === 'high' ||
        item.category === 'full_range'
      ) {
        stackSpeakerCount++;
        const singleDb = getSingleSpeakerBaseDb(item, baseSpeakerDB);
        if (singleDb > loudestSingleSpeakerDB) loudestSingleSpeakerDB = singleDb;
        const weights = getSpeakerBandAllocationWeights(item, sp.ampBands);
        speakerTotals.Low += item.wattage * weights.Low;
        speakerTotals.Mid += item.wattage * weights.Mid;
        speakerTotals.Horn += item.wattage * weights.Horn;
        speakerTotals.High += item.wattage * weights.High;
      }
      if (item.category === 'sub' || item.category === 'full_range') subCount++;
      if (item.category === 'mid' || item.category === 'high' || item.category === 'full_range') midHighCount++;
    }
  }

  const maxPossibleDB = computeSpeakerStackCeiling(
    stackSpeakerCount,
    loudestSingleSpeakerDB,
    speakerStackMultiplier,
  );

  const roundedAmpTotals: AmpBandTotalsMap = {
    Low: Math.round(ampTotals.Low),
    Mid: Math.round(ampTotals.Mid),
    Horn: Math.round(ampTotals.Horn),
    High: Math.round(ampTotals.High),
  };
  const roundedSpeakerTotals: AmpBandTotalsMap = {
    Low: Math.round(speakerTotals.Low),
    Mid: Math.round(speakerTotals.Mid),
    Horn: Math.round(speakerTotals.Horn),
    High: Math.round(speakerTotals.High),
  };

  if (ampCount === 0) {
    const ampUnits: Record<string, AmpUnitAnalysis> = {};
    for (const entry of ampEntries) {
      ampUnits[entry.sp.id] = {
        speakerId: entry.sp.id,
        catalogId: entry.sp.catalogId,
        totalRms: entry.totalRms,
        bands: [],
        isAssigned: false,
        isSplitDual: false,
        leftChannel: {
          band: 'low',
          allocatedRms: 0,
          bandLoadRatio: 0,
          loadZone: 'underpowered_headroom',
          vuLevel: 0,
          clip: false,
        },
        rightChannel: {
          band: 'low',
          allocatedRms: 0,
          bandLoadRatio: 0,
          loadZone: 'underpowered_headroom',
          vuLevel: 0,
          clip: false,
        },
      };
    }

    const hasUnassignedAmpsOnly = placedAmpCount > 0;
    const preAmpSpl = hasUnassignedAmpsOnly
      ? 0
      : Number((91 + Math.min(18, Math.log2(1 + speakerTotalWatts / 1000) * 5.2)).toFixed(1));
    return {
      placedAmpCount,
      ampCount: 0,
      ampTotalWatts: 0,
      midHighCount,
      subCount,
      speakerTotalWatts: Math.round(speakerTotalWatts),
      loudnessGain: hasUnassignedAmpsOnly
        ? 0
        : Number(Math.min(0.72, 0.5 + Math.min(0.16, midHighCount * 0.04)).toFixed(3)),
      bassPunchBoost: hasUnassignedAmpsOnly ? 0 : 0.72,
      bassShelfBoostDb: 0,
      splDb: preAmpSpl,
      ampTotals: roundedAmpTotals,
      speakerTotals: roundedSpeakerTotals,
      dominantLoadRatio: 0,
      dominantLoadZone: 'underpowered_headroom',
      overdriveAmount: 0,
      ampStackDistortion: 0,
      headroomOutputScale: hasUnassignedAmpsOnly ? 0 : 0.76,
      vuResponseSpeed: 0.45,
      baseSpeakerDB,
      speakerStackMultiplier,
      loudestSingleSpeakerDB,
      stackSpeakerCount,
      maxPossibleDB,
      ampUnits,
    };
  }

  // Evaluate band load ratios where speakers actually demand RMS (plus global fallback)
  const bandKeys: Array<keyof AmpBandTotalsMap> = ['Low', 'Mid', 'Horn', 'High'];
  let dominantLoadRatio = 0;
  let hasMatchedSpeakerLoad = false;
  for (const k of bandKeys) {
    const spRms = speakerTotals[k];
    const ampRms = ampTotals[k];
    if (spRms > 0) {
      hasMatchedSpeakerLoad = true;
      const ratio = ampRms > 0 ? spRms / ampRms : 1.75;
      if (ratio > dominantLoadRatio) {
        dominantLoadRatio = ratio;
      }
    }
  }
  if (!hasMatchedSpeakerLoad) {
    dominantLoadRatio = ampTotalWatts > 0 ? speakerTotalWatts / ampTotalWatts : 0;
  }
  dominantLoadRatio = Number(dominantLoadRatio.toFixed(3));
  const loadClassification = classifyAmpLoadZone(dominantLoadRatio);

  const ampUnits: Record<string, AmpUnitAnalysis> = {};
  for (const entry of ampEntries) {
    if (entry.bands.length === 0) {
      ampUnits[entry.sp.id] = {
        speakerId: entry.sp.id,
        catalogId: entry.sp.catalogId,
        totalRms: entry.totalRms,
        bands: [],
        isAssigned: false,
        isSplitDual: false,
        leftChannel: {
          band: 'low',
          allocatedRms: 0,
          bandLoadRatio: 0,
          loadZone: 'underpowered_headroom',
          vuLevel: 0,
          clip: false,
        },
        rightChannel: {
          band: 'low',
          allocatedRms: 0,
          bandLoadRatio: 0,
          loadZone: 'underpowered_headroom',
          vuLevel: 0,
          clip: false,
        },
      };
      continue;
    }
    const isSplitDual = entry.bands.length >= 2;
    const leftBand = entry.bands[0];
    const rightBand = isSplitDual ? entry.bands[1] : entry.bands[0];
    const allocatedPerCh = isSplitDual ? Math.round(entry.totalRms * 0.5) : entry.totalRms;
    const leftRatio = Number(computeBandLoadRatio(leftBand, ampTotals, speakerTotals).toFixed(3));
    const rightRatio = Number(computeBandLoadRatio(rightBand, ampTotals, speakerTotals).toFixed(3));
    const leftCls = classifyAmpLoadZone(leftRatio);
    const rightCls = classifyAmpLoadZone(rightRatio);
    ampUnits[entry.sp.id] = {
      speakerId: entry.sp.id,
      catalogId: entry.sp.catalogId,
      totalRms: entry.totalRms,
      bands: entry.bands,
      isAssigned: true,
      isSplitDual,
      leftChannel: {
        band: leftBand,
        allocatedRms: allocatedPerCh,
        bandLoadRatio: leftRatio,
        loadZone: leftCls.zone,
        vuLevel: 0,
        clip: false,
      },
      rightChannel: {
        band: rightBand,
        allocatedRms: allocatedPerCh,
        bandLoadRatio: rightRatio,
        loadZone: rightCls.zone,
        vuLevel: 0,
        clip: false,
      },
    };
  }

  const effectiveKw = effectiveAmpWatts / 1000;
  const stackCalc = computeAmpStackBassAndDistortion(
    ampCount,
    ampTotalWatts,
    effectiveAmpWatts,
    speakerTotalWatts,
  );
  const loudnessGain = Math.min(
    3.6,
    0.62 +
      0.38 * Math.sqrt(Math.max(0, effectiveKw)) +
      ampCount * 0.18 +
      Math.min(0.36, midHighCount * 0.06) +
      Math.min(0.24, subCount * 0.04),
  );
  const bassPunchBoost = Math.min(
    3.6,
    0.96 + 0.28 * Math.sqrt(Math.max(0, effectiveKw)) + ampCount * 0.16 + Math.min(0.24, subCount * 0.04),
  );
  const bassShelfBoostDb = stackCalc.bassShelfBoostDb;
  const splDb = Number(
    (96 + Math.min(48, Math.log2(1 + ampTotalWatts / 650 + speakerTotalWatts / 900) * 8.6)).toFixed(1),
  );
  const combinedOverdrive = Number(
    Math.max(loadClassification.overdriveAmount, stackCalc.ampStackDistortion).toFixed(3),
  );
  const effectiveHeadroomScale =
    stackCalc.ampStackDistortion > 0
      ? Math.max(
          loadClassification.headroomOutputScale,
          Number((1.0 + stackCalc.ampStackDistortion * 0.35).toFixed(3)),
        )
      : loadClassification.headroomOutputScale;
  const effectiveLoadZone: AmpLoadZone =
    stackCalc.ampStackDistortion >= 0.65
      ? 'severe_clip'
      : stackCalc.ampStackDistortion > 0.05 && loadClassification.zone !== 'severe_clip'
        ? 'overdrive'
        : loadClassification.zone;

  return {
    placedAmpCount,
    ampCount,
    ampTotalWatts,
    midHighCount,
    subCount,
    speakerTotalWatts: Math.round(speakerTotalWatts),
    loudnessGain: Number(loudnessGain.toFixed(3)),
    bassPunchBoost: Number(bassPunchBoost.toFixed(3)),
    bassShelfBoostDb,
    splDb,
    ampTotals: roundedAmpTotals,
    speakerTotals: roundedSpeakerTotals,
    dominantLoadRatio,
    dominantLoadZone: effectiveLoadZone,
    overdriveAmount: combinedOverdrive,
    ampStackDistortion: stackCalc.ampStackDistortion,
    headroomOutputScale: effectiveHeadroomScale,
    vuResponseSpeed:
      stackCalc.ampStackDistortion > 0
        ? Math.max(loadClassification.vuResponseSpeed, Number((1.15 + stackCalc.ampStackDistortion * 0.45).toFixed(3)))
        : loadClassification.vuResponseSpeed,
    baseSpeakerDB,
    speakerStackMultiplier,
    loudestSingleSpeakerDB,
    stackSpeakerCount,
    maxPossibleDB,
    ampUnits,
  };
}

/**
 * Pure camera bass shake, jelly screen wave & beat blur calculator driven by live kick-drum
 * onset detection (`meter.kick`), sustained low-end (`meter.sustainedSub`), sub-bass (`meter.sub`),
 * directional speaker gain, and power-amp strength (`bassPunchBoost`).
 * Returns zero effect immediately when disabled or inactive.
 */
export function computeCameraBeatEffect(
  meter: AudioMeterSnapshot,
  directionalGain: number,
  isPlaying: boolean,
  enabled: boolean,
  elapsedSec: number,
  bassPunchBoost = 1,
  bassBoostActive = false,
  customBassBoostLevel = 0,
): {
  offsetX: number;
  offsetY: number;
  rotZ: number;
  fovDelta: number;
  blurPx: number;
  scalePunch: number;
  waveAmount: number;
  wavePhase: number;
  shockwave: number;
  radialBlur: number;
  rgbSplit: number;
} {
  if (!enabled || !isPlaying || directionalGain <= 0.01) {
    return {
      offsetX: 0,
      offsetY: 0,
      rotZ: 0,
      fovDelta: 0,
      blurPx: 0,
      scalePunch: 1,
      waveAmount: 0,
      wavePhase: 0,
      shockwave: 0,
      radialBlur: 0,
      rgbSplit: 0,
    };
  }

  const subBass = Math.max(0, Math.min(1, Number.isFinite(meter.sub) ? meter.sub : 0));
  const sustainedSub = Math.max(0, Math.min(1, Number.isFinite(meter.sustainedSub ?? 0) ? (meter.sustainedSub ?? 0) : 0));
  const kickImpulse = typeof meter.kick === 'number' && Number.isFinite(meter.kick) ? meter.kick : subBass * 0.75;
  const drumImpulse = typeof meter.drum === 'number' && Number.isFinite(meter.drum) ? meter.drum : 0;
  const hitSpike = meter.kickHit ? 0.28 : 0;
  const bassStrength = Math.max(
    0,
    Math.min(1.18, kickImpulse * 0.82 + subBass * 0.20 + sustainedSub * 0.28 + drumImpulse * 0.08 + hitSpike),
  );
  const safeCustom = Math.max(0, Math.min(CUSTOM_BASS_BOOST_MAX_LEVEL, Number.isFinite(customBassBoostLevel) ? customBassBoostLevel : 0));
  const boostMult = (bassBoostActive ? 1.52 : 1.0) * (1 + safeCustom * 0.05);
  const ampScale = Math.max(0.65, Math.min(4.2, (Number.isFinite(bassPunchBoost) ? bassPunchBoost : 1) * boostMult));
  const beatDrive = Math.pow(bassStrength, 1.04) * Math.min(1.25, directionalGain * 1.28) * ampScale;

  if (beatDrive < 0.045) {
    return {
      offsetX: 0,
      offsetY: 0,
      rotZ: 0,
      fovDelta: 0,
      blurPx: 0,
      scalePunch: 1,
      waveAmount: 0,
      wavePhase: 0,
      shockwave: 0,
      radialBlur: 0,
      rgbSplit: 0,
    };
  }

  const boostOrCustom = bassBoostActive || safeCustom > 0;
  const shakeAmp = Math.min(0.72, beatDrive * (boostOrCustom ? 0.34 : 0.26));
  const offsetX = (Math.sin(elapsedSec * 41.0) * 0.65 + Math.sin(elapsedSec * 67.0) * 0.35) * shakeAmp;
  const offsetY = (Math.cos(elapsedSec * 47.0) * 0.7 + Math.sin(elapsedSec * 29.0) * 0.3) * shakeAmp * 0.92;
  const rotZ = Number((Math.sin(elapsedSec * 27.0) * Math.min(0.038, beatDrive * (boostOrCustom ? 0.017 : 0.013))).toFixed(5));
  const fovDelta = -Math.min(11.0, beatDrive * (boostOrCustom ? 4.9 : 4.0));
  const blurPx = Number(Math.min(4.2, Math.max(0, beatDrive - 0.06) * (boostOrCustom ? 2.45 : 2.1)).toFixed(2));
  const scalePunch = Number((1 + Math.min(0.052, beatDrive * (boostOrCustom ? 0.028 : 0.022))).toFixed(4));

  // Rhythmic jelly-wave / rolling-shutter distortion amplitude + shockwave burst
  const waveGate = Math.max(0, beatDrive - 0.14);
  const waveAmount = Number(
    Math.min(1, waveGate * (boostOrCustom ? 0.72 : 0.58) + (meter.kickHit ? 0.18 : 0) + sustainedSub * 0.24).toFixed(4),
  );
  const wavePhase = Number((elapsedSec * 24.0 + kickImpulse * 3.1 + (meter.kickHit ? 1.1 : 0)).toFixed(4));
  const shockwave = Number(
    Math.min(1, (meter.kickHit ? 0.52 : 0) + Math.max(0, kickImpulse - 0.42) * 0.75 + sustainedSub * 0.42).toFixed(4),
  );
  const radialBlur = Number(Math.min(1, Math.max(0, waveAmount * 0.86 + (meter.kickHit ? 0.18 : 0))).toFixed(4));
  const rgbSplit = Number(Math.min(1, Math.max(0, waveAmount * 0.72 + shockwave * 0.28)).toFixed(4));

  return {
    offsetX,
    offsetY,
    rotZ,
    fovDelta,
    blurPx,
    scalePunch,
    waveAmount,
    wavePhase,
    shockwave,
    radialBlur,
    rgbSplit,
  };
}

/**
 * Smooth attack / brisk rhythmic release envelope for post-processing screen wave ripples
 * so kick hits surge immediately into fluid wave distortion and clear cleanly between beats.
 */
export function stepBassWaveEnvelope(
  prevWave: number,
  targetWave: number,
  kickHit: boolean,
  enabled: boolean,
  dtSec: number,
): number {
  if (!enabled) return 0;
  const safePrev = Number.isFinite(prevWave) ? Math.max(0, Math.min(1, prevWave)) : 0;
  const safeTarget = Number.isFinite(targetWave) ? Math.max(0, Math.min(1, targetWave)) : 0;
  const dt = Math.max(0.001, Math.min(0.1, Number.isFinite(dtSec) ? dtSec : 0.016));
  if (kickHit || safeTarget >= safePrev) {
    const spike = kickHit ? Math.min(1, Math.max(safeTarget, safeTarget * 1.12)) : safeTarget;
    const attackAlpha = kickHit ? 1 : 1 - Math.exp(-dt * 28.0);
    return Number((safePrev + (spike - safePrev) * attackAlpha).toFixed(4));
  }
  const decayed = safeTarget + (safePrev - safeTarget) * Math.exp(-dt * 11.5);
  return decayed < 0.004 ? 0 : Number(decayed.toFixed(4));
}

/**
 * Pure Free Cam / Photo Mode state & 6-DOF flight + rotation + zoom kinematics.
 * Supports flying forward/backward (along 3D look ray), strafing left/right,
 * flying up/down, rotating yaw (360 deg) & pitch (-85..+85 deg), and zooming FOV (18..95 deg).
 */
export const FREE_CAM_FOV_MIN = 18;
export const FREE_CAM_FOV_MAX = 95;
export const FREE_CAM_FOV_DEFAULT = 58;
export const FREE_CAM_BASE_SPEED = 20;

export interface FreeCamState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number; // radians, 0 = looking toward -Z (when using camera convention)
  pitch: number; // radians, positive = looking down, negative = looking up (or standard elevation)
  fov: number; // degrees, 18..95
  speedMultiplier: number; // 1 = normal, 2.5 = turbo flight
}

export interface FreeCamInput {
  forward: number; // -1 (backward) .. +1 (forward)
  right: number; // -1 (left) .. +1 (right)
  up: number; // -1 (down) .. +1 (up)
  yawDelta: number; // radians delta
  pitchDelta: number; // radians delta
  fovDelta: number; // degrees delta (- = zoom in, + = zoom out)
  fast?: boolean;
}

export function clampFreeCamFov(fov: number): number {
  if (!Number.isFinite(fov)) return FREE_CAM_FOV_DEFAULT;
  return Number(Math.max(FREE_CAM_FOV_MIN, Math.min(FREE_CAM_FOV_MAX, fov)).toFixed(2));
}

export function createFreeCamState(
  pos: { x: number; y: number; z: number } = { x: PUBLIC_PARK_LAYOUT.spawnX, y: 4.5, z: PUBLIC_PARK_LAYOUT.spawnZ + 6 },
  yaw = 0,
  pitch = 0.12,
): FreeCamState {
  const minGround = groundHeightAt(pos.x, pos.z) + 0.6;
  return {
    active: false,
    x: Number(pos.x.toFixed(2)),
    y: Number(Math.max(minGround, pos.y).toFixed(2)),
    z: Number(pos.z.toFixed(2)),
    yaw: Number(yaw.toFixed(4)),
    pitch: Number(Math.max(-1.45, Math.min(1.45, pitch)).toFixed(4)),
    fov: FREE_CAM_FOV_DEFAULT,
    speedMultiplier: 1,
  };
}

export function getFreeCamLookVector(yaw: number, pitch: number): { lx: number; ly: number; lz: number } {
  // Consistent with 3rd-person camera where camYaw=0 places camera at +Z looking toward -Z,
  // and camPitch > 0 places camera above target looking down (-Y).
  const cosP = Math.cos(pitch);
  const lx = -Math.sin(yaw) * cosP;
  const ly = -Math.sin(pitch);
  const lz = -Math.cos(yaw) * cosP;
  return { lx, ly, lz };
}

export function stepFreeCamMovement(
  state: FreeCamState,
  input: Partial<FreeCamInput>,
  dtSec: number,
): FreeCamState {
  const dt = Math.max(0.001, Math.min(0.1, Number.isFinite(dtSec) ? dtSec : 0.016));
  const yawDelta = input.yawDelta ?? 0;
  const pitchDelta = input.pitchDelta ?? 0;
  const fovDelta = input.fovDelta ?? 0;
  const nextYaw = state.yaw + (Number.isFinite(yawDelta) ? yawDelta : 0);
  const nextPitch = Math.max(
    -1.45,
    Math.min(1.45, state.pitch + (Number.isFinite(pitchDelta) ? pitchDelta : 0)),
  );
  const nextFov = clampFreeCamFov(state.fov + (Number.isFinite(fovDelta) ? fovDelta : 0));

  const { lx, ly, lz } = getFreeCamLookVector(nextYaw, nextPitch);
  // Horizontal right vector perpendicular to look direction
  const rx = Math.cos(nextYaw);
  const rz = -Math.sin(nextYaw);

  const fwdVal = input.forward ?? 0;
  const strVal = input.right ?? 0;
  const vertVal = input.up ?? 0;
  const fwd = Math.max(-1, Math.min(1, Number.isFinite(fwdVal) ? fwdVal : 0));
  const str = Math.max(-1, Math.min(1, Number.isFinite(strVal) ? strVal : 0));
  const vert = Math.max(-1, Math.min(1, Number.isFinite(vertVal) ? vertVal : 0));

  let vx = lx * fwd + rx * str;
  let vy = ly * fwd + vert;
  let vz = lz * fwd + rz * str;
  const mag = Math.hypot(vx, vy, vz);
  if (mag > 1) {
    vx /= mag;
    vy /= mag;
    vz /= mag;
  }

  const speedMult = (input.fast ? 2.4 : 1.0) * Math.max(0.4, Math.min(4.0, state.speedMultiplier || 1));
  const stepDist = FREE_CAM_BASE_SPEED * speedMult * dt;

  const rawX = Math.max(-465, Math.min(465, state.x + vx * stepDist));
  const rawZ = Math.max(-475, Math.min(310, state.z + vz * stepDist));
  const floorY = groundHeightAt(rawX, rawZ) + 0.45;
  const rawY = Math.max(floorY, Math.min(220, state.y + vy * stepDist));

  return {
    ...state,
    x: Number(rawX.toFixed(3)),
    y: Number(rawY.toFixed(3)),
    z: Number(rawZ.toFixed(3)),
    yaw: Number(nextYaw.toFixed(4)),
    pitch: Number(nextPitch.toFixed(4)),
    fov: nextFov,
  };
}

/**
 * Pure kick-drum synchronized Power Amplifier VU LED intensity calculator.
 * Drives the 3D power amp front-panel LED meters directly in sync with the kick drum
 * transient (`meter.kick` & `meter.kickHit`) and low-end punch without altering any power amp models.
 */
export function computeAmpKickLedIntensities(
  meter: AudioMeterSnapshot,
  ledCount: number,
  isCabledOrActive = true,
  ampPowerBoost = 1,
  bassBoostActive = false,
): number[] {
  const count = Math.max(1, Math.min(16, Math.floor(ledCount)));
  const kick = Math.max(0, Math.min(1, typeof meter.kick === 'number' ? meter.kick : meter.sub * 0.75));
  const kickHit = Boolean(meter.kickHit);
  const drum = Math.max(0, Math.min(1, typeof meter.drum === 'number' ? meter.drum : kick));
  const drumHit = Boolean(meter.drumHit);
  const sub = Math.max(0, Math.min(1, Number.isFinite(meter.sub) ? meter.sub : 0));
  const sustainedSub = Math.max(0, Math.min(1, typeof meter.sustainedSub === 'number' ? meter.sustainedSub : 0));

  // Pure drum & bass gate: singing vocals / mid / high melody never raise VU segments
  if (isVocalOnlyMeter(meter) || (kick < 0.025 && drum < 0.035 && sub < 0.03 && sustainedSub < 0.15 && !kickHit && !drumHit)) {
    return Array.from({ length: count }, (_, idx) =>
      idx === 0 ? (isCabledOrActive ? 2.1 : 0.35) : 0.02,
    );
  }

  const boostMult = bassBoostActive ? 1.38 : 1.0;
  const ampScale = Math.max(0.95, Math.min(2.15, (0.98 + ampPowerBoost * 0.22) * boostMult));

  // Strictly kick/snare drum + sub-bass driven envelope (plus sustained long bass drag hold)
  const effectivePulse = Math.max(kick, drum * 0.92);
  const anyHit = kickHit || drumHit;
  const grooveBase = sub * (bassBoostActive ? 0.28 : 0.22);
  const transientDrive = effectivePulse * (bassBoostActive ? 0.78 : 0.72) + (anyHit ? 0.24 : 0);
  const sustainDrive = sustainedSub >= 0.35 ? 0.72 + sustainedSub * 0.28 : 0;
  const rawDrive = Math.max(grooveBase + transientDrive, sustainDrive);
  const kickDrive = Math.max(0, Math.min(1, rawDrive));

  const intensities: number[] = [];
  for (let i = 0; i < count; i++) {
    const threshold = count === 1 ? 0.1 : 0.08 + (i / (count - 1)) * 0.72;
    if (kickDrive >= threshold) {
      const over = Math.min(1, (kickDrive - threshold) / Math.max(0.14, 1 - threshold));
      const hitBoost = anyHit ? 2.6 : Math.max(effectivePulse * 1.45, sustainedSub * 1.8);
      const val = (3.6 + over * 2.8 + hitBoost) * ampScale;
      intensities.push(Number(val.toFixed(2)));
    } else if (i === 0) {
      intensities.push(Number(((2.0 + kickDrive * 2.2) * ampScale).toFixed(2)));
    } else {
      const near = Math.max(0, 1 - (threshold - kickDrive) / 0.18);
      intensities.push(Number((0.02 + near * 0.32).toFixed(2)));
    }
  }
  return intensities;
}

/**
 * Pure drum & bass single solo neon bar controller ("ไฟขีดเดียวเดี่ยว").
 * Flashes crisp ON strictly on kick/drum hits or heavy sub-bass punch/sustained bass drag
 * and snaps completely dark during vocal-only or silent passages.
 */
export function computeSingleBeatBarState(
  meter: AudioMeterSnapshot,
  bassBoostActive = false,
): { active: boolean; intensity: number; pulse: number } {
  if (isVocalOnlyMeter(meter)) {
    return { active: false, intensity: 0, pulse: 0 };
  }
  const kick = Math.max(0, Math.min(1, typeof meter.kick === 'number' ? meter.kick : meter.sub * 0.75));
  const drum = Math.max(0, Math.min(1, typeof meter.drum === 'number' ? meter.drum : kick));
  const sub = Math.max(0, Math.min(1, Number.isFinite(meter.sub) ? meter.sub : 0));
  const sustainedSub = Math.max(0, Math.min(1, typeof meter.sustainedSub === 'number' ? meter.sustainedSub : 0));
  const anyHit = Boolean(meter.kickHit || meter.drumHit);

  if (kick < 0.025 && drum < 0.035 && sub < 0.04 && sustainedSub < 0.25 && !anyHit) {
    return { active: false, intensity: 0, pulse: 0 };
  }

  const effectivePulse = Math.max(kick, drum * 0.9);
  const bassEnergy = Math.max(
    effectivePulse * 0.76 + (anyHit ? 0.34 : 0) + Math.max(0, sub - 0.18) * 0.35,
    sustainedSub >= 0.35 ? 0.55 + sustainedSub * 0.45 : 0,
  );
  const triggerThreshold = bassBoostActive ? 0.24 : 0.28;
  if (bassEnergy < triggerThreshold && !anyHit) {
    return { active: false, intensity: 0, pulse: 0 };
  }

  const pulse = Math.max(0, Math.min(1, (bassEnergy - triggerThreshold * 0.6) / 0.75));
  const boostScale = bassBoostActive ? 1.32 : 1.0;
  const intensity = Number(((1.8 + pulse * 3.4 + (anyHit ? 1.4 : 0)) * boostScale).toFixed(2));
  return {
    active: true,
    intensity,
    pulse: Number(pulse.toFixed(3)),
  };
}

/**
 * Pure beat-reactive vivid neon room lighting controller for the Speaker Warehouse.
 * Cycles vibrant saturated neon hues synced strictly to drums/bass rather than vocals.
 */
export function computeWarehouseNeonState(
  meter: AudioMeterSnapshot,
  elapsedSec: number,
  isMusicPlaying: boolean,
): {
  isBeatActive: boolean;
  primaryHue: number;
  secondaryHue: number;
  stripEmissiveIntensity: number;
  pointLightIntensity: number;
} {
  const kick = Math.max(0, Math.min(1, typeof meter.kick === 'number' ? meter.kick : meter.sub * 0.75));
  const sub = Math.max(0, Math.min(1, Number.isFinite(meter.sub) ? meter.sub : 0));
  const hitBoost = meter.kickHit ? 1.0 : 0;

  if (!isMusicPlaying || (kick < 0.015 && sub < 0.02 && !meter.kickHit)) {
    // Rich vibrant ambient neon idle glow (deep cyan + magenta) when silent or vocal-only without drums/bass
    const slowPhase = elapsedSec * 0.12;
    return {
      isBeatActive: false,
      primaryHue: Number((0.54 + Math.sin(slowPhase) * 0.06).toFixed(4)),
      secondaryHue: Number((0.86 + Math.cos(slowPhase) * 0.06).toFixed(4)),
      stripEmissiveIntensity: 1.85,
      pointLightIntensity: 1.4,
    };
  }

  const beatStep = Math.floor(elapsedSec * 1.15);
  const neonPaletteHues = [0.89, 0.52, 0.78, 0.36, 0.06, 0.62]; // Hot Pink, Electric Cyan, Violet, Neon Green, Orange, Cobalt
  const primaryHue = neonPaletteHues[beatStep % neonPaletteHues.length];
  const secondaryHue = neonPaletteHues[(beatStep + 2) % neonPaletteHues.length];

  const beatEnergy = Math.min(1.4, Math.max(kick, sub * 0.88) * 1.05 + hitBoost * 0.48);
  return {
    isBeatActive: true,
    primaryHue,
    secondaryHue,
    stripEmissiveIntensity: Number((2.4 + beatEnergy * 3.8).toFixed(3)),
    pointLightIntensity: Number((2.6 + beatEnergy * 5.2).toFixed(3)),
  };
}

/**
 * Character Inventory Slots 1-4 (ช่องเก็บของตัวละคร 1 ถึง 4)
 * Allows saving a completed speaker build (or a purchased speaker order) into
 * Character Inventory Slot 1, 2, 3, or 4, and placing that saved speaker rig anywhere on the map.
 */
export const CHARACTER_SLOT_NUMBERS: readonly CharacterSlotNumber[] = [1, 2, 3, 4] as const;

export function createEmptyCharacterSlots(): CharacterSlotsMap {
  return {
    1: null,
    2: null,
    3: null,
    4: null,
  };
}

export interface BuildCharacterSlotOptions {
  customTitle?: string;
  ownerId?: string;
  clientId?: string;
  packAllOwned?: boolean;
  onlinePlayerIds?: ReadonlySet<string>;
}

function selectSourceSpeakersForSlot(
  speakers: PlacedSpeaker[],
  options: BuildCharacterSlotOptions = {},
): PlacedSpeaker[] {
  if (!speakers || speakers.length === 0) return [];
  const filterOwner = Boolean(options.ownerId || options.clientId);
  const ownedSpeakers = filterOwner
    ? speakers.filter((s) =>
        isSpeakerOwner(s, options.ownerId || 'local', options.clientId, options.onlinePlayerIds),
      )
    : speakers;
  if (ownedSpeakers.length === 0) return [];
  if (options.packAllOwned) return ownedSpeakers;
  const inZone = ownedSpeakers.filter((s) => isPointInWarehouseBuildZone(s.x, s.z));
  return inZone.length > 0 ? inZone : ownedSpeakers;
}

export function buildCharacterSlotFromSpeakers(
  slot: CharacterSlotNumber,
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
  customTitleOrOptions?: string | BuildCharacterSlotOptions,
): CharacterInventorySlotData | null {
  const options: BuildCharacterSlotOptions =
    typeof customTitleOrOptions === 'string'
      ? { customTitle: customTitleOrOptions }
      : customTitleOrOptions ?? {};

  const sourceSpeakers = selectSourceSpeakersForSlot(speakers, options);
  if (sourceSpeakers.length === 0) return null;

  let sumX = 0;
  let sumZ = 0;
  for (const s of sourceSpeakers) {
    sumX += s.x;
    sumZ += s.z;
  }
  const centerX = sumX / sourceSpeakers.length;
  const centerZ = sumZ / sourceSpeakers.length;
  const baseRotY = sourceSpeakers[0].rotY;
  // Match Three.js right-handed Y-up rotation (group.rotation.y = theta):
  // world -> local inverse of (x*c + z*s, -x*s + z*c) is (x*c - z*s, x*s + z*c).
  const cosR = Math.cos(baseRotY);
  const sinR = Math.sin(baseRotY);
  const minSpeakerElevation = Math.min(
    ...sourceSpeakers.map((s) => Math.max(0, s.y - groundHeightAt(s.x, s.z))),
  );

  let totalWatts = 0;
  let totalPrice = 0;
  const idToIndex = new Map<string, number>();
  const nodes: BlueprintSpeakerNode[] = [];

  sourceSpeakers.forEach((s, idx) => {
    idToIndex.set(s.id, idx);
    const item = getCatalogItem(s.catalogId);
    if (item) {
      totalPrice += item.price;
      if (item.category !== 'amp') {
        totalWatts += item.wattage;
      }
    }
    const relX = s.x - centerX;
    const relZ = s.z - centerZ;
    // Normalize horizontal offset into Three.js rig-local space so rotating placement rotates the whole stack cleanly without shifting
    const localDx = relX * cosR - relZ * sinR;
    const localDz = relX * sinR + relZ * cosR;
    const baseFloor = groundHeightAt(s.x, s.z);
    const localDy = Math.max(0, s.y - baseFloor - minSpeakerElevation);

    nodes.push({
      catalogId: s.catalogId,
      dx: Number(localDx.toFixed(3)),
      dy: Number(localDy.toFixed(3)),
      dz: Number(localDz.toFixed(3)),
      dRotY: Number((s.rotY - baseRotY).toFixed(4)),
      ...(typeof s.scaleX === 'number' && Number.isFinite(s.scaleX) ? { scaleX: Number(s.scaleX.toFixed(3)) } : {}),
      ...(typeof s.scaleY === 'number' && Number.isFinite(s.scaleY) ? { scaleY: Number(s.scaleY.toFixed(3)) } : {}),
      ...(typeof s.scaleZ === 'number' && Number.isFinite(s.scaleZ) ? { scaleZ: Number(s.scaleZ.toFixed(3)) } : {}),
      ...(s.customScreenImage ? { customScreenImage: s.customScreenImage } : {}),
      ...(s.customSignText ? { customSignText: s.customSignText } : {}),
      ...(s.ledSignMode ? { ledSignMode: s.ledSignMode } : {}),
      ...(Array.isArray(s.ampBands) ? { ampBands: sanitizeAmpBands(s.ampBands, s.catalogId) } : {}),
    });
  });

  const blueprintCables: BlueprintCableEdge[] = [];
  for (const c of cables) {
    const fromIndex = idToIndex.get(c.fromId);
    const toIndex = idToIndex.get(c.toId);
    if (fromIndex !== undefined && toIndex !== undefined && fromIndex !== toIndex) {
      blueprintCables.push({ fromIndex, toIndex });
    }
  }

  const firstItem = getCatalogItem(sourceSpeakers[0].catalogId);
  const customTitle = options.customTitle;
  const autoTitle =
    customTitle && customTitle.trim()
      ? customTitle.trim()
      : sourceSpeakers.length === 1
        ? `${firstItem?.thaiName ?? 'ลำโพง'} (1 ตู้)`
        : `ชุดเครื่องเสียง ${sourceSpeakers.length} ตู้ (${firstItem?.thaiName.slice(0, 16) ?? 'Custom'})`;

  return {
    slot,
    title: autoTitle,
    savedAt: Date.now(),
    totalWatts,
    totalPrice,
    nodes,
    cables: blueprintCables,
  };
}

export function buildCharacterSlotFromCatalogPurchase(
  slot: CharacterSlotNumber,
  catalogId: string,
  quantity = 1,
): CharacterInventorySlotData | null {
  const item = getCatalogItem(catalogId);
  if (!item) return null;
  const qty = Math.max(1, Math.min(4, Math.floor(quantity)));
  const [w] = item.size;
  const spacing = Math.max(0.65, w + 0.08);

  const nodes: BlueprintSpeakerNode[] = [];
  for (let i = 0; i < qty; i++) {
    const offsetIndex = i - (qty - 1) * 0.5;
    nodes.push({
      catalogId,
      dx: Number((offsetIndex * spacing).toFixed(3)),
      dy: 0,
      dz: 0,
      dRotY: 0,
      ...(item.category === 'amp' ? { ampBands: [] } : {}),
    });
  }

  return {
    slot,
    title: qty === 1 ? item.thaiName : `${item.thaiName} x${qty}`,
    savedAt: Date.now(),
    totalWatts: item.category === 'amp' ? 0 : item.wattage * qty,
    totalPrice: item.price * qty,
    nodes,
    cables: [],
  };
}

export function resolveTargetSlotForPurchase(
  slots: CharacterSlotsMap,
  preferredSlot: CharacterSlotNumber = 1,
): CharacterSlotNumber {
  if (!slots[preferredSlot]) return preferredSlot;
  for (const num of CHARACTER_SLOT_NUMBERS) {
    if (!slots[num]) return num;
  }
  return preferredSlot;
}

export function saveRigToCharacterSlot(
  slots: CharacterSlotsMap,
  slot: CharacterSlotNumber,
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
  options: {
    packFromBuildZone?: boolean;
    packAllOwned?: boolean;
    ownerId?: string;
    clientId?: string;
    onlinePlayerIds?: ReadonlySet<string>;
    customTitle?: string;
  } = {},
): {
  slots: CharacterSlotsMap;
  speakers: PlacedSpeaker[];
  cables: CableConnection[];
  packedIds: string[];
  saved: CharacterInventorySlotData | null;
  ok: boolean;
  reason?: string;
} {
  const slotOpts: BuildCharacterSlotOptions = {
    customTitle: options.customTitle,
    ownerId: options.ownerId,
    clientId: options.clientId,
    packAllOwned: options.packAllOwned,
    onlinePlayerIds: options.onlinePlayerIds,
  };
  const sourceSpeakers = selectSourceSpeakersForSlot(speakers, slotOpts);
  const built = buildCharacterSlotFromSpeakers(slot, speakers, cables, slotOpts);
  if (!built || sourceSpeakers.length === 0) {
    return {
      slots,
      speakers,
      cables,
      packedIds: [],
      saved: null,
      ok: false,
      reason: 'ยังไม่มีลำโพงของคุณที่สร้างไว้ กรุณาซื้อหรือวางลำโพงก่อนกดบันทึกเข้าช่องเก็บของตัวละคร',
    };
  }

  const nextSlots: CharacterSlotsMap = {
    ...slots,
    [slot]: built,
  };

  if (options.packFromBuildZone) {
    const packedIds = sourceSpeakers.map((s) => s.id);
    const targetIds = new Set(packedIds);
    const remainingSpeakers = speakers.filter((s) => !targetIds.has(s.id));
    const remainingCables = cables.filter((c) => !targetIds.has(c.fromId) && !targetIds.has(c.toId));
    return {
      slots: nextSlots,
      speakers: remainingSpeakers,
      cables: remainingCables,
      packedIds,
      saved: built,
      ok: true,
    };
  }

  return {
    slots: nextSlots,
    speakers,
    cables,
    packedIds: [],
    saved: built,
    ok: true,
  };
}

export function deployCharacterSlotAtPosition(
  slotData: CharacterInventorySlotData | null | undefined,
  targetPos: { x: number; y: number; z: number; rotY: number },
  existingSpeakers: PlacedSpeaker[],
  existingCables: CableConnection[],
  ownerId = 'local',
  clientId?: string,
): {
  speakers: PlacedSpeaker[];
  cables: CableConnection[];
  addedSpeakers: PlacedSpeaker[];
  addedCables: CableConnection[];
  ok: boolean;
  reason?: string;
} {
  if (!slotData || !slotData.nodes || slotData.nodes.length === 0) {
    return {
      speakers: existingSpeakers,
      cables: existingCables,
      addedSpeakers: [],
      addedCables: [],
      ok: false,
      reason: 'ช่องเก็บของตัวละครช่องนี้ยังว่างอยู่',
    };
  }

  // Match Three.js right-handed Y-up rotation (root.rotation.y = targetPos.rotY):
  // worldX = dx*cos + dz*sin, worldZ = -dx*sin + dz*cos — exact 1:1 match with the placement ghost preview!
  const cosR = Math.cos(targetPos.rotY);
  const sinR = Math.sin(targetPos.rotY);
  const anchorGroundY = groundHeightAt(targetPos.x, targetPos.z);
  const targetLiftY = Math.max(0, targetPos.y - anchorGroundY);
  const stamp = Date.now().toString(36);
  const addedSpeakers: PlacedSpeaker[] = [];

  slotData.nodes.forEach((node, idx) => {
    const rotX = node.dx * cosR + node.dz * sinR;
    const rotZ = -node.dx * sinR + node.dz * cosR;
    const worldX = Math.max(-460, Math.min(460, Number((targetPos.x + rotX).toFixed(3))));
    const worldZ = Math.max(-465, Math.min(265, Number((targetPos.z + rotZ).toFixed(3))));
    const floorY = groundHeightAt(worldX, worldZ);
    const worldY = Number((floorY + targetLiftY + Math.max(0, node.dy)).toFixed(3));
    const worldRotY = Number((targetPos.rotY + node.dRotY).toFixed(4));
    const nodeItem = getCatalogItem(node.catalogId);
    const deployedAmpBands = Array.isArray(node.ampBands)
      ? sanitizeAmpBands(node.ampBands, node.catalogId)
      : nodeItem?.category === 'amp'
        ? []
        : undefined;

    addedSpeakers.push({
      id: `sp_slot${slotData.slot}_${stamp}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      catalogId: node.catalogId,
      ownerId,
      ...(clientId ? { clientId } : {}),
      x: worldX,
      y: worldY,
      z: worldZ,
      rotY: worldRotY,
      ...(nodeItem?.stretchable && typeof node.scaleX === 'number' && Number.isFinite(node.scaleX) ? { scaleX: node.scaleX } : {}),
      ...(nodeItem?.stretchable && typeof node.scaleY === 'number' && Number.isFinite(node.scaleY) ? { scaleY: node.scaleY } : {}),
      ...(nodeItem?.stretchable && typeof node.scaleZ === 'number' && Number.isFinite(node.scaleZ) ? { scaleZ: node.scaleZ } : {}),
      ...(node.customScreenImage ? { customScreenImage: node.customScreenImage } : {}),
      ...(node.customSignText ? { customSignText: node.customSignText } : {}),
      ...(node.ledSignMode ? { ledSignMode: node.ledSignMode } : {}),
      ...(deployedAmpBands !== undefined ? { ampBands: deployedAmpBands } : {}),
    });
  });

  const addedCables: CableConnection[] = [];
  for (const edge of slotData.cables) {
    const a = addedSpeakers[edge.fromIndex];
    const b = addedSpeakers[edge.toIndex];
    if (!a || !b || a.id === b.id) continue;
    addedCables.push({
      id: `cab_${a.id}_${b.id}`,
      fromId: a.id,
      toId: b.id,
      ownerId,
    });
  }

  return {
    speakers: [...existingSpeakers, ...addedSpeakers],
    cables: [...existingCables, ...addedCables],
    addedSpeakers,
    addedCables,
    ok: true,
  };
}

/**
 * Pure stage-lighting animation calculator for Decorations category items:
 * - 'par_led': bright continuously color-changing LED Par wash light (ไฟเปลี่ยนสีสว่าง)
 * - 'moving_beam': continuously pan/tilt sweeping beam light with cycling colors (ไฟบีมหมุนไปมา ไฟเปลี่ยนสีวนไปเรื่อยๆ)
 */
export function computeDecorationLightState(
  lightType: 'par_led' | 'moving_beam',
  elapsedSec: number,
  phaseOffset = 0,
  beatEnergy = 0,
): {
  hue: number;
  secondaryHue: number;
  tertiaryHue: number;
  panRad: number;
  tiltRad: number;
  intensity: number;
} {
  const t = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0) + phaseOffset;
  const beatBoost = Math.max(0, Math.min(1, Number.isFinite(beatEnergy) ? beatEnergy : 0));

  if (lightType === 'moving_beam') {
    const panRad = Math.sin(t * 1.85) * 1.48; // Sweeps back & forth ~ ±85 deg
    const tiltRad = -0.58 + Math.sin(t * 2.55 + 0.6) * 0.46; // Sweeps up & down smoothly
    const hue = ((t * 0.28) % 1 + 1) % 1;
    return {
      hue,
      secondaryHue: (hue + 0.33) % 1,
      tertiaryHue: (hue + 0.66) % 1,
      panRad,
      tiltRad,
      intensity: 1.0 + beatBoost * 0.55,
    };
  }

  // 'par_led': vivid bright multi-ring color cycling wash
  const hue = ((t * 0.32) % 1 + 1) % 1;
  return {
    hue,
    secondaryHue: (hue + 0.33) % 1,
    tertiaryHue: (hue + 0.67) % 1,
    panRad: 0,
    tiltRad: 0,
    intensity: 1.15 + beatBoost * 0.6,
  };
}

export interface RahamDriverVisualSpec {
  driverType: 'woofer' | 'tweeter';
  inches: number;
  basketColorHex: number;
  slottedSpokes: boolean;
  magnetLayers: 1 | 2 | 3;
  magnetScale: number;
  carbonCone: boolean;
  neodymium: boolean;
  stickerAccentHex: number;
  modelLabel: string;
  specLabel: string;
}

export const RAHAM_DRIVER_SPECS: Record<string, RahamDriverVisualSpec> = {
  deco_driver_kingkong_tweeter: {
    driverType: 'tweeter',
    inches: 6,
    basketColorHex: 0x161920,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.72,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xfacc15,
    modelLabel: 'KINGKONG',
    specLabel: '156x20mm · 62mm VC',
  },
  deco_driver_12_ndl76: {
    driverType: 'woofer',
    inches: 12,
    basketColorHex: 0x1e2430,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.56,
    carbonCone: false,
    neodymium: true,
    stickerAccentHex: 0x94a3b8,
    modelLabel: '12 NDL76',
    specLabel: 'NEO · 3" VC',
  },
  deco_driver_12_honey_ml800: {
    driverType: 'woofer',
    inches: 12,
    basketColorHex: 0x181b22,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.88,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xf59e0b,
    modelLabel: 'HONEY ML800',
    specLabel: '200x20mm · 3" VC',
  },
  deco_driver_12_aunew_midlow: {
    driverType: 'woofer',
    inches: 12,
    basketColorHex: 0xea580c,
    slottedSpokes: true,
    magnetLayers: 1,
    magnetScale: 0.80,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0x38bdf8,
    modelLabel: 'AUNEW 12',
    specLabel: '180x25mm · 3" VC',
  },
  deco_driver_12_new_alpha: {
    driverType: 'woofer',
    inches: 12,
    basketColorHex: 0x1c2029,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.96,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0x3b82f6,
    modelLabel: 'NEW ALPHA',
    specLabel: '220x40mm · 4" VC',
  },
  deco_driver_12_new_alpha_plus: {
    driverType: 'woofer',
    inches: 12,
    basketColorHex: 0xf97316,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.98,
    carbonCone: true,
    neodymium: false,
    stickerAccentHex: 0xef4444,
    modelLabel: 'ALPHA PLUS',
    specLabel: '220x40mm · 4" VC',
  },
  deco_driver_12_midbass_280: {
    driverType: 'woofer',
    inches: 12,
    basketColorHex: 0x161920,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 1.12,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xe2e8f0,
    modelLabel: 'MIDBASS 280',
    specLabel: '280x30mm · 5" VC',
  },
  deco_driver_12_top_roar: {
    driverType: 'woofer',
    inches: 12,
    basketColorHex: 0x151820,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 1.14,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xef4444,
    modelLabel: 'TOP ROAR 12',
    specLabel: '280x30x2 · 5" VC',
  },
  deco_driver_15_mid_low_180: {
    driverType: 'woofer',
    inches: 15,
    basketColorHex: 0x1a1e26,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.78,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0x38bdf8,
    modelLabel: 'MID LOW 15',
    specLabel: '180x25mm · 3" VC',
  },
  deco_driver_15_raptor15: {
    driverType: 'woofer',
    inches: 15,
    basketColorHex: 0x3f4652,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.88,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xf97316,
    modelLabel: 'RAPTOR 15',
    specLabel: '220x25mm · 4" VC',
  },
  deco_driver_15_new_alpha: {
    driverType: 'woofer',
    inches: 15,
    basketColorHex: 0x1b1f28,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.94,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0x3b82f6,
    modelLabel: 'NEW ALPHA 15',
    specLabel: '220x40mm · 4" VC',
  },
  deco_driver_15_220x20x2: {
    driverType: 'woofer',
    inches: 15,
    basketColorHex: 0xea580c,
    slottedSpokes: true,
    magnetLayers: 2,
    magnetScale: 0.92,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xfacc15,
    modelLabel: '15" 220x20x2',
    specLabel: '220x20x2 · 4" VC',
  },
  deco_driver_15_new_alpha_plus: {
    driverType: 'woofer',
    inches: 15,
    basketColorHex: 0x2a2f3a,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.96,
    carbonCone: true,
    neodymium: false,
    stickerAccentHex: 0x22c55e,
    modelLabel: 'ALPHA+ 15',
    specLabel: '220x40mm · 4" VC',
  },
  deco_driver_15_roar15: {
    driverType: 'woofer',
    inches: 15,
    basketColorHex: 0x191d25,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 1.06,
    carbonCone: true,
    neodymium: false,
    stickerAccentHex: 0xf59e0b,
    modelLabel: 'ROAR 15',
    specLabel: '280x30mm · 5" VC',
  },
  deco_driver_15_kingkong15: {
    driverType: 'woofer',
    inches: 15,
    basketColorHex: 0x262b34,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 1.15,
    carbonCone: true,
    neodymium: false,
    stickerAccentHex: 0xef4444,
    modelLabel: 'KINGKONG 15',
    specLabel: '300x60mm · 6" VC',
  },
  deco_driver_18_raptor18: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0xf97316,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.85,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xfacc15,
    modelLabel: 'RAPTOR 18',
    specLabel: '220x25mm · 4" VC',
  },
  deco_driver_18_alpha_gen1: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0xea580c,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 0.86,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0x38bdf8,
    modelLabel: 'ALPHA GEN 1',
    specLabel: '220x20x2 · 4" VC',
  },
  deco_driver_18_firm: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0x191d24,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 0.86,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xf97316,
    modelLabel: 'FIRM 18',
    specLabel: '220x20x2 · 4" VC',
  },
  deco_driver_18_new_alpha: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0xf97316,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 0.88,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0x3b82f6,
    modelLabel: 'NEW ALPHA 18',
    specLabel: '220x20x2 · 4" VC',
  },
  deco_driver_18_alpha_plus: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0xdc4a14,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 0.88,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0x22c55e,
    modelLabel: 'ALPHA PLUS 18',
    specLabel: '220x20x2 · 4" VC',
  },
  deco_driver_18_newtron_254: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0xc2591b,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 0.96,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xe2e8f0,
    modelLabel: 'NEWTRON 18',
    specLabel: '254x25mm · 5" VC',
  },
  deco_driver_18_roar_280: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0xf97316,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 1.04,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xef4444,
    modelLabel: 'ROAR 18',
    specLabel: '280x30mm · 5" VC',
  },
  deco_driver_18_220x20x3: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0xea580c,
    slottedSpokes: false,
    magnetLayers: 3,
    magnetScale: 0.88,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xe2e8f0,
    modelLabel: '18" 220x20x3',
    specLabel: '220x20x3 · 4" VC',
  },
  deco_driver_18_newtron_250x2: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0xea580c,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 0.98,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xfacc15,
    modelLabel: 'NEWTRON 250x2',
    specLabel: '250x25x2 · 5" VC',
  },
  deco_driver_18_allnew_roar_carbon: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0xea580c,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 1.04,
    carbonCone: true,
    neodymium: false,
    stickerAccentHex: 0xef4444,
    modelLabel: 'ROAR CARBON 18',
    specLabel: '280x30mm · 5" VC',
  },
  deco_driver_18_super_bass_300x2: {
    driverType: 'woofer',
    inches: 18,
    basketColorHex: 0x161920,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 1.12,
    carbonCone: true,
    neodymium: false,
    stickerAccentHex: 0xef4444,
    modelLabel: 'SUPER BASS 18',
    specLabel: '300x25x2 · 6" VC',
  },
  deco_driver_21_alpha_gen1: {
    driverType: 'woofer',
    inches: 21,
    basketColorHex: 0xdc4a14,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 0.82,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0x38bdf8,
    modelLabel: 'ALPHA GEN1 21',
    specLabel: '220x20x2 · 4" VC',
  },
  deco_driver_21_new_alpha: {
    driverType: 'woofer',
    inches: 21,
    basketColorHex: 0xea580c,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 0.84,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0x3b82f6,
    modelLabel: 'NEW ALPHA 21',
    specLabel: '220x20x2 · 4" VC',
  },
  deco_driver_21_roar_280: {
    driverType: 'woofer',
    inches: 21,
    basketColorHex: 0xf97316,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 1.0,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xef4444,
    modelLabel: 'ROAR 21',
    specLabel: '280x30mm · 5" VC',
  },
  deco_driver_21_250x2: {
    driverType: 'woofer',
    inches: 21,
    basketColorHex: 0xea580c,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 0.94,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xfacc15,
    modelLabel: '21" 250x25x2',
    specLabel: '250x25x2 · 5" VC',
  },
  deco_driver_21_roar_280x2: {
    driverType: 'woofer',
    inches: 21,
    basketColorHex: 0xd96118,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 1.02,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xef4444,
    modelLabel: 'ROAR 21 280x2',
    specLabel: '280x30x2 · 5" VC',
  },
  deco_driver_21_top_road: {
    driverType: 'woofer',
    inches: 21,
    basketColorHex: 0xf97316,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 1.02,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xfacc15,
    modelLabel: 'TOP ROAD 21',
    specLabel: '280x30x2 · 5" VC',
  },
  deco_driver_21_300x60: {
    driverType: 'woofer',
    inches: 21,
    basketColorHex: 0x161920,
    slottedSpokes: false,
    magnetLayers: 2,
    magnetScale: 1.08,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xf59e0b,
    modelLabel: '21" 300x60',
    specLabel: '300x60mm · 6" VC',
  },
  deco_driver_21_kingkong_300x75: {
    driverType: 'woofer',
    inches: 21,
    basketColorHex: 0x1e222b,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 1.14,
    carbonCone: false,
    neodymium: false,
    stickerAccentHex: 0xf97316,
    modelLabel: 'KINGKONG 21',
    specLabel: '300x75mm · 6" VC',
  },
  deco_driver_21_carbon_380x30: {
    driverType: 'woofer',
    inches: 21,
    basketColorHex: 0x343a46,
    slottedSpokes: false,
    magnetLayers: 1,
    magnetScale: 1.24,
    carbonCone: true,
    neodymium: false,
    stickerAccentHex: 0xef4444,
    modelLabel: 'CARBON 380',
    specLabel: '380x30mm · 7" VC',
  },
};

export function isAnimatedSpeakerDriverCatalogId(catalogId: string): boolean {
  return catalogId.startsWith('deco_driver_') && catalogId in RAHAM_DRIVER_SPECS;
}

/**
 * Pure showcase cone excursion calculator for standalone animated speaker drivers in Decorations:
 * combines real-time sub/mid/high audio beat excursion with a smooth showcase pulse so cones move vividly.
 */
export function computeDriverShowcaseExcursion(
  meter: AudioMeterSnapshot,
  elapsedSec: number,
  phaseOffset: number,
  driverType: 'woofer' | 'tweeter',
  inches: number,
): {
  coneOffsetZ: number;
  conePulseScale: number;
  showcaseTiltRad: number;
} {
  const t = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0) + phaseOffset;
  const sub = Math.max(0, Math.min(1.5, Number.isFinite(meter.sub) ? meter.sub : 0));
  const mid = Math.max(0, Math.min(1.5, Number.isFinite(meter.mid) ? meter.mid : 0));
  const high = Math.max(0, Math.min(1.5, Number.isFinite(meter.high) ? meter.high : 0));
  const kick = Math.max(0, Math.min(1.5, Number.isFinite(meter.kick ?? 0) ? (meter.kick ?? 0) : 0));

  const bandEnergy =
    driverType === 'tweeter'
      ? high * 0.85 + mid * 0.35
      : inches >= 18
        ? Math.max(sub, kick * 0.95)
        : sub * 0.6 + mid * 0.55 + kick * 0.4;

  const idleBreath = driverType === 'tweeter' ? Math.sin(t * 6.0) * 0.004 : Math.sin(t * 3.1) * 0.011;
  const beatExcursion =
    (driverType === 'tweeter' ? 0.014 : 0.048) *
    bandEnergy *
    (0.55 + 0.45 * Math.sin(t * (driverType === 'tweeter' ? 32 : 18)));
  const coneOffsetZ = idleBreath + beatExcursion;
  const conePulseScale = 1 + Math.max(0, bandEnergy) * (driverType === 'tweeter' ? 0.035 : 0.085);
  const showcaseTiltRad = Math.sin(t * 0.75) * 0.03;

  return {
    coneOffsetZ: Number(coneOffsetZ.toFixed(5)),
    conePulseScale: Number(conePulseScale.toFixed(5)),
    showcaseTiltRad: Number(showcaseTiltRad.toFixed(5)),
  };
}

export type RainbowLightPatternMode =
  | 'butterfly_rainbow'
  | 'horizontal_rainbow'
  | 'starburst_rainbow'
  | 'equalizer_rainbow'
  | 'scanner_rainbow';

/**
 * Pure beat-reactive rainbow LED wave calculator shared between 3D light rigs and unit tests.
 */
export function computeRainbowLedState(
  mode: RainbowLightPatternMode,
  elapsedSec: number,
  phaseOffset: number,
  meter: AudioMeterSnapshot,
): {
  baseHue: number;
  chasePhase: number;
  beatBoost: number;
  brightness: number;
  bandSub: number;
  bandMid: number;
  bandHigh: number;
} {
  const t = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0) + phaseOffset;
  const sub = Math.max(0, Math.min(1.3, Number.isFinite(meter.sub) ? meter.sub : 0));
  const mid = Math.max(0, Math.min(1.3, Number.isFinite(meter.mid) ? meter.mid : 0));
  const high = Math.max(0, Math.min(1.3, Number.isFinite(meter.high) ? meter.high : 0));
  const kick = Math.max(0, Math.min(1.3, Number.isFinite(meter.kick ?? 0) ? (meter.kick ?? 0) : 0));
  const beatBoost = Math.max(kick, sub * 0.85, meter.kickHit ? 1.0 : 0);

  const speed = mode === 'starburst_rainbow' ? 0.45 : mode === 'horizontal_rainbow' ? 0.36 : 0.32;
  const baseHue = ((t * speed + beatBoost * 0.14) % 1 + 1) % 1;
  const chasePhase = t * (3.8 + beatBoost * 2.4);
  const brightness = 0.82 + beatBoost * 0.95 + mid * 0.25;

  return {
    baseHue: Number(baseHue.toFixed(4)),
    chasePhase: Number(chasePhase.toFixed(4)),
    beatBoost: Number(beatBoost.toFixed(4)),
    brightness: Number(brightness.toFixed(4)),
    bandSub: sub,
    bandMid: mid,
    bandHigh: high,
  };
}

/**
 * Pure animation helper for Thai Outdoor Cinema Screen (จอหนังกลางแปลง) & Waving Thai Flag (ธงชาติไทยสะบัด):
 * computes projector flicker intensity, marquee bulb chase phase, and cloth wave time.
 */
export function computeOutdoorCinemaProjectionState(
  elapsedSec: number,
  phaseOffset = 0,
  beatEnergy = 0,
): {
  waveTime: number;
  projectorFlicker: number;
  marqueeHue: number;
  screenEmissiveIntensity: number;
} {
  const t = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0) + phaseOffset;
  const beatBoost = Math.max(0, Math.min(1, Number.isFinite(beatEnergy) ? beatEnergy : 0));
  const flicker = 0.94 + Math.sin(t * 24.0) * 0.03 + Math.cos(t * 7.3) * 0.03;
  const marqueeHue = ((t * 0.18) % 1 + 1) % 1;
  return {
    waveTime: Number(t.toFixed(4)),
    projectorFlicker: Number(flicker.toFixed(4)),
    marqueeHue,
    screenEmissiveIntensity: Number((1.12 * flicker + beatBoost * 0.25).toFixed(4)),
  };
}

/**
 * Formats seconds cleanly as MM:SS (e.g. 120 -> "02:00", 65 -> "01:05")
 */
export function formatCountdownMmSs(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Computes 3D directional audio snapshot strictly for speakers belonging to a specific player (ownerId).
 * Used in multiplayer so players standing near a friend's speakers hear that friend's live track & EQ.
 */
export function computeDirectionalAudioForOwner(
  listenerPos: { x: number; z: number },
  speakers: PlacedSpeaker[],
  ownerId: string,
): DirectionalAudioSnapshot {
  const owned = (speakers ?? []).filter((sp) => sp.ownerId === ownerId);
  return computeDirectionalSpeakerAudio(listenerPos, owned);
}

/**
 * Validates and normalizes custom multiplayer server configuration fields.
 */
export function sanitizeCustomServerPayload(
  raw: Partial<CreateServerPayload>,
): {
  ok: boolean;
  reason?: string;
  config?: {
    serverName: string;
    hostIp: string;
    port: number;
    password: string;
    maxPlayers: number;
    description: string;
    ownerName: string;
  };
} {
  const serverName = String(raw.serverName ?? '').trim().slice(0, 40);
  if (serverName.length < 2) {
    return { ok: false, reason: 'กรุณาตั้งชื่อ Server อย่างน้อย 2 ตัวอักษร' };
  }

  const rawIp = String(raw.hostIp ?? '0.0.0.0').trim().slice(0, 64);
  const hostIp = rawIp || '0.0.0.0';
  if (!/^[a-zA-Z0-9.:-]+$/.test(hostIp)) {
    return { ok: false, reason: 'รูปแบบ IP / Host ไม่ถูกต้อง (ใช้ได้เฉพาะตัวเลข ตัวอักษร จุด หรือ :)' };
  }

  const parsedPort = Math.round(Number(raw.port ?? 3000));
  if (!Number.isFinite(parsedPort) || parsedPort < 1024 || parsedPort > 65535) {
    return { ok: false, reason: 'พอร์ท (Port) ต้องอยู่ระหว่าง 1024 ถึง 65535' };
  }

  const parsedMax = Math.round(Number(raw.maxPlayers ?? 16));
  const maxPlayers = Math.max(2, Math.min(32, Number.isFinite(parsedMax) ? parsedMax : 16));
  const password = String(raw.password ?? '').trim().slice(0, 32);
  const description = String(raw.description ?? '').trim().slice(0, 80);
  const ownerName = String(raw.ownerName ?? 'Host').trim().slice(0, 24) || 'Host';

  return {
    ok: true,
    config: {
      serverName,
      hostIp,
      port: parsedPort,
      password,
      maxPlayers,
      description,
      ownerName,
    },
  };
}

/**
 * Pure policy for the test-only Admin Vehicle Spawner ("เสกรถ เฉพาะ Admin — ไม่มีรถ").
 */
export function evaluateAdminVehicleAccess(isAdmin: boolean): {
  isAdmin: boolean;
  canOpenAdminTools: boolean;
  availableVehicles: readonly never[];
  roleLabel: string;
  emptyMessage: string;
  testOnlyNote: string;
} {
  return {
    isAdmin: Boolean(isAdmin),
    canOpenAdminTools: Boolean(isAdmin),
    availableVehicles: [] as const,
    roleLabel: isAdmin ? 'สิทธิ์ Admin (ทดสอบระบบ)' : 'เฉพาะ Admin เท่านั้น',
    emptyMessage: 'ไม่มีรถ',
    testOnlyNote: '(หมายเหตุ: แค่ทดสอบระบบเท่านั้น)',
  };
}

// ============================================================================
// Vehicle Build Warehouse, Drivable Isuzu D-Max Fleet, Cargo Anchor & Gizmo
// ============================================================================

export const VEHICLE_WAREHOUSE_LAYOUT = {
  centerX: -88,
  centerZ: -24,
  width: 34,
  depth: 26,
  height: 11.5,
  floorY: 0.35,
  vehicleSpawnX: -88,
  vehicleSpawnZ: -20,
  vehicleSpawnRotY: Math.PI,
} as const;

export const VEHICLE_BUILD_ZONE = {
  minX: -103.5,
  maxX: -72.5,
  minZ: -35.6,
  maxZ: -12.0,
  centerX: -88,
  centerZ: -23.8,
  width: 31.0,
  depth: 23.6,
  height: 6.2,
  floorY: 0.35,
} as const;

export const VEHICLE_WAREHOUSE_FOOTPRINT = {
  minX: -106.2,
  maxX: -69.8,
  minZ: -38.2,
  maxZ: -10.5,
} as const;

export function isPointInVehicleBuildZone(x: number, z: number): boolean {
  return (
    x >= VEHICLE_BUILD_ZONE.minX &&
    x <= VEHICLE_BUILD_ZONE.maxX &&
    z >= VEHICLE_BUILD_ZONE.minZ &&
    z <= VEHICLE_BUILD_ZONE.maxZ
  );
}

export function isPointInsideVehicleWarehouse(x: number, z: number): boolean {
  return (
    x >= VEHICLE_WAREHOUSE_FOOTPRINT.minX &&
    x <= VEHICLE_WAREHOUSE_FOOTPRINT.maxX &&
    z >= VEHICLE_WAREHOUSE_FOOTPRINT.minZ &&
    z <= VEHICLE_WAREHOUSE_FOOTPRINT.maxZ
  );
}

/**
 * Computes terrain mesh vertex Y height, depressing terrain vertices beneath
 * raised concrete warehouse floors, front concrete yards/aprons, and bridges so
 * grass terrain triangles can never Z-fight or clip through concrete surfaces.
 */
export function computeTerrainMeshY(x: number, z: number): number {
  const underSpeakerSlab =
    x >= WAREHOUSE_FOOTPRINT.minX - 0.8 &&
    x <= WAREHOUSE_FOOTPRINT.maxX + 0.8 &&
    z >= WAREHOUSE_FOOTPRINT.minZ - 0.8 &&
    z <= -9.5;
  const underSpeakerYardSlab =
    x >= -28.5 && x <= 28.5 && z >= -10.5 && z <= 19.0;
  const underVehSlab =
    x >= VEHICLE_WAREHOUSE_FOOTPRINT.minX - 5 &&
    x <= VEHICLE_WAREHOUSE_FOOTPRINT.maxX + 5 &&
    z >= VEHICLE_WAREHOUSE_FOOTPRINT.minZ - 4 &&
    z <= VEHICLE_WAREHOUSE_FOOTPRINT.maxZ + 25;
  const underWatCourtyard =
    x >= WAT_NA_KHOK_LAYOUT.minX - 2 &&
    x <= WAT_NA_KHOK_LAYOUT.maxX + 2 &&
    z >= WAT_NA_KHOK_LAYOUT.minZ - 2 &&
    z <= WAT_NA_KHOK_LAYOUT.maxZ + 2;
  const underWatDriveway =
    x >= WAT_NA_KHOK_LAYOUT.drivewayMinX - 1 &&
    x <= WAT_NA_KHOK_LAYOUT.drivewayMaxX + 1 &&
    Math.abs(z - WAT_NA_KHOK_LAYOUT.gateZ) <= WAT_NA_KHOK_LAYOUT.drivewayHalfWidthZ + 1.5;
  if (underSpeakerSlab || underSpeakerYardSlab || underVehSlab) {
    return -0.22;
  }
  if (underWatCourtyard || underWatDriveway) {
    return -0.18;
  }
  if (isPointInCommercialDistrict(x, z, 4)) {
    return -0.05;
  }
  const underRiceBridge =
    x >= RICE_FIELD_BRIDGE_LAYOUT.rampWestX - 8 &&
    x <= RICE_FIELD_BRIDGE_LAYOUT.rampEastX + 8 &&
    Math.abs(z - RICE_FIELD_BRIDGE_LAYOUT.centerZ) <= 10.5;
  if (underRiceBridge) {
    const sDist = Math.abs(x - RICE_FIELD_BRIDGE_LAYOUT.streamCenterX);
    if (sDist <= RICE_FIELD_BRIDGE_LAYOUT.streamHalfWidth + 4.5) {
      const t = Math.min(1, sDist / (RICE_FIELD_BRIDGE_LAYOUT.streamHalfWidth + 4.5));
      const profile = 0.5 + 0.5 * Math.cos(t * Math.PI);
      return RICE_FIELD_BRIDGE_LAYOUT.streamBedDepthY * profile - 0.1;
    }
    return -0.1;
  }
  return groundHeightAt(x, z);
}

export function resolveActiveBuildZoneKind(x: number, z: number): BuildZoneKind {
  if (isPointInVehicleBuildZone(x, z)) return 'vehicle';
  if (isPointInWarehouseBuildZone(x, z)) return 'speaker';
  return 'none';
}

export const VEHICLE_CATALOG: VehicleCatalogItem[] = [
  {
    id: 'isuzu_dmax_2021_box',
    name: 'Isuzu D-Max 2021 Sound Box',
    thaiName: 'Isuzu D-Max 2021 ตู้ทึบเครื่องเสียง (ล้อ TE37)',
    description: 'กระบะซิ่งดีแม็กซ์ 2021 ตู้ทึบอลูมิเนียมหลังเตี้ยพร้อมท้ายเปิดโหลดตู้ซับ ขับขี่สมจริงพร้อมเสียงดีเซลเทอร์โบ',
    price: 18000,
    referenceImage: '/assets/vehicles/isuzu_dmax_2021_box.jpg',
    buildDurationSec: 1.8,
    bedFloorY: 0.88,
    bedHalfWidth: 0.98,
    bedMinZ: 0.15,
    bedMaxZ: 2.68,
    cabSeatOffset: [0.42, 0.72, -0.46],
    doorStepOffset: [1.48, 0, -0.48],
    maxSpeed: 28,
    accel: 12.5,
  },
  {
    id: 'isuzu_dmax_racing_rack',
    name: 'Isuzu D-Max 2021 Racing Rack',
    thaiName: 'Isuzu D-Max 2021 คอกซิ่ง / โครงทรัสต์',
    description: 'ดีแม็กซ์คอกซิ่งขาวมุกแต่งซิ่งล้อ TE37 ท้ายกระบะโล่งวางตู้ซับ 18-21" และยืดบล็อกโครงทรัสต์ยึดสมอได้รอบคัน',
    price: 16500,
    referenceImage: '/assets/vehicles/isuzu_dmax_racing_rack.jpg',
    buildDurationSec: 1.6,
    bedFloorY: 0.88,
    bedHalfWidth: 0.98,
    bedMinZ: 0.15,
    bedMaxZ: 2.68,
    cabSeatOffset: [0.42, 0.72, -0.46],
    doorStepOffset: [1.48, 0, -0.48],
    maxSpeed: 30,
    accel: 13.5,
  },
  {
    id: 'isuzu_snow_sweeper_truck',
    name: 'Municipal Snow Sweeper Truck',
    thaiName: 'รถบรรทุกกวาดหิมะเทศบาล (ขน 4582)',
    description: 'รถบรรทุกกวาดและดูดฝุ่นหิมะเทศบาลสีเหลืองน้ำเงินปกคลุมด้วยหิมะและย้อยน้ำแข็ง พร้อมแปรงปัดกวาดหมุนได้และเสียงเครื่องยนต์สมจริง',
    price: 24000,
    referenceImage: '/assets/aistudio/Snow-covered_road_sweeping_truck__d5045c60_8e25136a.jpg',
    buildDurationSec: 2.2,
    bedFloorY: 0.92,
    bedHalfWidth: 1.05,
    bedMinZ: -0.2,
    bedMaxZ: 2.8,
    cabSeatOffset: [0.45, 0.78, -0.5],
    doorStepOffset: [1.55, 0, -0.52],
    maxSpeed: 24,
    accel: 10.5,
  },
];

export function getVehicleCatalogItem(id: VehicleModelId): VehicleCatalogItem | undefined {
  return VEHICLE_CATALOG.find((v) => v.id === id);
}

/**
 * Sets exact X / Y / Z / RotY on a placed speaker or block with smooth ground/map clamping.
 */
export function applySetSpeakerTransform(
  speakers: PlacedSpeaker[],
  speakerId: string,
  pos: { x?: number; y?: number; z?: number; rotY?: number },
): PlacedSpeaker[] {
  return speakers.map((s) => {
    if (s.id !== speakerId) return s;
    const nextX =
      pos.x !== undefined && Number.isFinite(pos.x)
        ? Math.max(-460, Math.min(820, Number(pos.x.toFixed(3))))
        : s.x;
    const nextZ =
      pos.z !== undefined && Number.isFinite(pos.z)
        ? Math.max(-465, Math.min(265, Number(pos.z.toFixed(3))))
        : s.z;
    const minGround = groundHeightAt(nextX, nextZ);
    const nextY =
      pos.y !== undefined && Number.isFinite(pos.y)
        ? Math.max(minGround, Math.min(minGround + 24, Number(pos.y.toFixed(3))))
        : s.y;
    const nextRotY =
      pos.rotY !== undefined && Number.isFinite(pos.rotY) ? Number(pos.rotY.toFixed(4)) : s.rotY;
    return { ...s, x: nextX, y: nextY, z: nextZ, rotY: nextRotY };
  });
}

/**
 * Scales only stretchable 'blocks' items along X / Y / Z. Real audio cabinets reject non-uniform stretching.
 */
export function applyScaleSpeaker(
  speakers: PlacedSpeaker[],
  speakerId: string,
  scale: { scaleX?: number; scaleY?: number; scaleZ?: number },
): { ok: boolean; reason?: string; speakers: PlacedSpeaker[] } {
  const target = speakers.find((s) => s.id === speakerId);
  if (!target) {
    return { ok: false, reason: 'ไม่พบอุปกรณ์ที่เลือก', speakers };
  }
  const item = getCatalogItem(target.catalogId);
  if (!item?.stretchable) {
    return {
      ok: false,
      reason: 'โมเดลเครื่องเสียงมาตรฐานคงสัดส่วนสมจริง (เลือกหมวด บล็อกพาร์ท หากต้องการยืด X/Y/Z)',
      speakers,
    };
  }
  const clampScale = (val: number | undefined, fallback: number): number =>
    val !== undefined && Number.isFinite(val) ? Number(Math.max(0.25, Math.min(6.0, val)).toFixed(3)) : fallback;

  return {
    ok: true,
    speakers: speakers.map((s) =>
      s.id !== speakerId
        ? s
        : {
            ...s,
            scaleX: clampScale(scale.scaleX, s.scaleX ?? 1),
            scaleY: clampScale(scale.scaleY, s.scaleY ?? 1),
            scaleZ: clampScale(scale.scaleZ, s.scaleZ ?? 1),
          },
    ),
  };
}

export const MAX_CINEMA_IMAGE_DATA_URL_CHARS = 450_000;

export function sanitizeCinemaScreenImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_CINEMA_IMAGE_DATA_URL_CHARS) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\/assets\/[A-Za-z0-9_.\-/]+\.(png|jpeg|jpg|webp|gif)$/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

export function isSpeakerOwner(
  speaker: Pick<PlacedSpeaker, 'ownerId' | 'clientId'> | null | undefined,
  actorOwnerId: string,
  actorClientId?: string,
  onlinePlayerIds?: ReadonlySet<string>,
): boolean {
  if (!speaker) return false;
  const cleanActor = (actorOwnerId || '').trim() || 'local';
  if (speaker.ownerId === cleanActor) return true;
  if (onlinePlayerIds && speaker.ownerId && speaker.ownerId !== 'local' && onlinePlayerIds.has(speaker.ownerId)) {
    return false;
  }
  if (actorClientId && speaker.clientId && speaker.clientId === actorClientId) {
    return true;
  }
  return false;
}

export function canEditCinemaScreen(
  speaker: PlacedSpeaker | null | undefined,
  actorOwnerId: string,
  actorClientId?: string,
): boolean {
  if (!speaker || speaker.catalogId !== 'deco_outdoor_cinema_screen') return false;
  return isSpeakerOwner(speaker, actorOwnerId, actorClientId);
}

export function applySetCinemaScreenImage(
  speakers: PlacedSpeaker[],
  speakerId: string,
  actorOwnerId: string,
  imageUrl: string | undefined,
  actorClientId?: string,
): { ok: boolean; speakers: PlacedSpeaker[]; updated?: PlacedSpeaker; reason?: string } {
  const target = speakers.find((s) => s.id === speakerId);
  if (!target) {
    return { ok: false, speakers, reason: 'ไม่พบจอหนังกลางแปลงที่เลือก' };
  }
  if (target.catalogId !== 'deco_outdoor_cinema_screen') {
    return { ok: false, speakers, reason: 'สามารถอัปโหลดภาพได้เฉพาะจอหนังกลางแปลงเท่านั้น' };
  }
  if (!isSpeakerOwner(target, actorOwnerId, actorClientId)) {
    return { ok: false, speakers, reason: 'เฉพาะเจ้าของจอหนังกลางแปลงเท่านั้นที่เปลี่ยนภาพได้' };
  }

  let cleanUrl: string | undefined;
  if (imageUrl !== undefined && imageUrl !== '') {
    cleanUrl = sanitizeCinemaScreenImageUrl(imageUrl);
    if (!cleanUrl) {
      return { ok: false, speakers, reason: 'ไฟล์รูปภาพไม่ถูกต้องหรือมีขนาดใหญ่เกินกำหนด' };
    }
  }

  const updated: PlacedSpeaker = {
    ...target,
    customScreenImage: cleanUrl,
  };
  return {
    ok: true,
    updated,
    speakers: speakers.map((s) => (s.id === speakerId ? updated : s)),
  };
}

export const LED_SIGN_MAX_CHARS = 24;
export const DEFAULT_LED_SIGN_TEXT = 'ป้ายตัวอักษรไฟวิ่ง';
export const DEFAULT_LED_SIGN_MODE: LedSignMode = 'rainbow_blink';

export function sanitizeLedSignMode(raw: unknown): LedSignMode {
  if (raw === 'rainbow_scroll' || raw === 'border_blink' || raw === 'rainbow_blink') {
    return raw;
  }
  return DEFAULT_LED_SIGN_MODE;
}

export function normalizeLedSignRawText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim();
}

export function sanitizeLedSignText(raw: unknown): string {
  const clean = normalizeLedSignRawText(raw);
  if (!clean) return DEFAULT_LED_SIGN_TEXT;
  return clean.slice(0, LED_SIGN_MAX_CHARS);
}

export function validateLedSignText(raw: unknown): { ok: true; text: string } | { ok: false; reason: string } {
  const clean = normalizeLedSignRawText(raw);
  if (!clean) {
    return { ok: false, reason: 'กรุณากรอกข้อความป้ายไฟ (1–24 ตัวอักษร)' };
  }
  if (clean.length > LED_SIGN_MAX_CHARS) {
    return { ok: false, reason: `ห้ามใส่ข้อความเกิน ${LED_SIGN_MAX_CHARS} ตัวอักษร` };
  }
  return { ok: true, text: clean };
}

export function canEditLedSign(
  speaker: PlacedSpeaker | null | undefined,
  actorOwnerId: string,
  actorClientId?: string,
): boolean {
  if (!speaker || speaker.catalogId !== 'deco_led_marquee_sign') return false;
  return isSpeakerOwner(speaker, actorOwnerId, actorClientId);
}

export function applyUpdateLedSign(
  speakers: PlacedSpeaker[],
  speakerId: string,
  actorOwnerId: string,
  text: string | undefined,
  mode: LedSignMode | undefined,
  actorClientId?: string,
): { ok: boolean; speakers: PlacedSpeaker[]; updated?: PlacedSpeaker; reason?: string } {
  const target = speakers.find((s) => s.id === speakerId);
  if (!target) {
    return { ok: false, speakers, reason: 'ไม่พบป้ายตัวอักษรไฟวิ่งที่เลือก' };
  }
  if (target.catalogId !== 'deco_led_marquee_sign') {
    return { ok: false, speakers, reason: 'สามารถแก้ไขข้อความได้เฉพาะป้ายตัวอักษรไฟวิ่งเท่านั้น' };
  }
  if (!isSpeakerOwner(target, actorOwnerId, actorClientId)) {
    return { ok: false, speakers, reason: 'เฉพาะเจ้าของป้ายไฟวิ่งเท่านั้นที่แก้ไขข้อความได้' };
  }

  let nextText = sanitizeLedSignText(target.customSignText);
  if (text !== undefined) {
    const check = validateLedSignText(text);
    if (!check.ok) {
      return { ok: false, speakers, reason: check.reason };
    }
    nextText = check.text;
  }
  const nextMode = mode !== undefined ? sanitizeLedSignMode(mode) : sanitizeLedSignMode(target.ledSignMode);

  const updated: PlacedSpeaker = {
    ...target,
    customSignText: nextText,
    ledSignMode: nextMode,
  };
  return {
    ok: true,
    updated,
    speakers: speakers.map((s) => (s.id === speakerId ? updated : s)),
  };
}

function worldToVehicleLocal(
  wx: number,
  wy: number,
  wz: number,
  wRotY: number,
  vehicle: SpawnedVehicleState,
): { lx: number; ly: number; lz: number; lRotY: number } {
  const dx = wx - vehicle.x;
  const dz = wz - vehicle.z;
  const c = Math.cos(vehicle.rotY);
  const s = Math.sin(vehicle.rotY);
  return {
    lx: Number((dx * c - dz * s).toFixed(4)),
    ly: Number((wy - vehicle.y).toFixed(4)),
    lz: Number((dx * s + dz * c).toFixed(4)),
    lRotY: Number((wRotY - vehicle.rotY).toFixed(4)),
  };
}

export function isPointOverVehicleBed(x: number, z: number, vehicle: SpawnedVehicleState): boolean {
  const meta = getVehicleCatalogItem(vehicle.modelId);
  const halfW = meta?.bedHalfWidth ?? 0.98;
  const minZ = meta?.bedMinZ ?? 0.15;
  const maxZ = meta?.bedMaxZ ?? 2.68;
  const { lx, lz } = worldToVehicleLocal(x, vehicle.y, z, vehicle.rotY, vehicle);
  return Math.abs(lx) <= halfW + 0.12 && lz >= minZ - 0.12 && lz <= maxZ + 0.12;
}

export function anchorSpeakerToVehicle(speaker: PlacedSpeaker, vehicle: SpawnedVehicleState): PlacedSpeaker {
  const local = worldToVehicleLocal(speaker.x, speaker.y, speaker.z, speaker.rotY, vehicle);
  return {
    ...speaker,
    anchoredVehicleId: vehicle.id,
    anchoredLocalX: local.lx,
    anchoredLocalY: local.ly,
    anchoredLocalZ: local.lz,
    anchoredLocalRotY: local.lRotY,
  };
}

export function unanchorSpeakerFromVehicle(speaker: PlacedSpeaker): PlacedSpeaker {
  const next = { ...speaker };
  delete next.anchoredVehicleId;
  delete next.anchoredLocalX;
  delete next.anchoredLocalY;
  delete next.anchoredLocalZ;
  delete next.anchoredLocalRotY;
  return next;
}

export function resolveAnchoredSpeakerWorldTransform(
  speaker: PlacedSpeaker,
  vehicle: SpawnedVehicleState,
): { x: number; y: number; z: number; rotY: number } {
  const lx = speaker.anchoredLocalX ?? 0;
  const ly = speaker.anchoredLocalY ?? 0.9;
  const lz = speaker.anchoredLocalZ ?? 1.4;
  const lRotY = speaker.anchoredLocalRotY ?? 0;
  const c = Math.cos(vehicle.rotY);
  const s = Math.sin(vehicle.rotY);
  return {
    x: Number((vehicle.x + lx * c + lz * s).toFixed(3)),
    y: Number((vehicle.y + ly).toFixed(3)),
    z: Number((vehicle.z - lx * s + lz * c).toFixed(3)),
    rotY: Number((vehicle.rotY + lRotY).toFixed(4)),
  };
}

export function stepVehiclePhysics(
  vehicle: SpawnedVehicleState,
  input: { throttle: number; brake: number; steer: number },
  dt: number,
  vipSpeedBoost = false,
): SpawnedVehicleState {
  const safeDt = Math.max(0.001, Math.min(0.1, Number.isFinite(dt) ? dt : 0.016));
  const meta = getVehicleCatalogItem(vehicle.modelId);
  const boostMul = vipSpeedBoost ? 1.15 : 1;
  const maxSpeed = (meta?.maxSpeed ?? 28) * boostMul;
  const accel = (meta?.accel ?? 12.5) * boostMul;

  if (vehicle.engineState === 'off') {
    const nextSpeed = Math.abs(vehicle.speed) < 0.05 ? 0 : vehicle.speed * Math.exp(-3.5 * safeDt);
    const stepMove = nextSpeed * safeDt;
    const nx = Math.max(-430, Math.min(820, vehicle.x - Math.sin(vehicle.rotY) * stepMove));
    const nz = Math.max(-465, Math.min(225, vehicle.z - Math.cos(vehicle.rotY) * stepMove));
    return {
      ...vehicle,
      x: nx,
      y: groundHeightAt(nx, nz),
      z: nz,
      speed: nextSpeed,
      wheelSpin: vehicle.wheelSpin + (nextSpeed / 0.36) * safeDt,
      throttle: 0,
      turboSpool: Math.max(0, vehicle.turboSpool - safeDt * 2.5),
    };
  }

  if (vehicle.engineState === 'starting') {
    const nextStart = vehicle.startTimerSec + safeDt;
    const started = nextStart >= 1.15;
    return {
      ...vehicle,
      engineState: started ? 'running' : 'starting',
      startTimerSec: Number(nextStart.toFixed(3)),
      throttle: 0,
      turboSpool: started ? 0.08 : 0,
    };
  }

  const thr = Math.max(0, Math.min(1, Number.isFinite(input.throttle) ? input.throttle : 0));
  const brk = Math.max(0, Math.min(1, Number.isFinite(input.brake) ? input.brake : 0));
  const steerCmd = Math.max(-1, Math.min(1, Number.isFinite(input.steer) ? input.steer : 0));

  let nextSpeed = vehicle.speed;
  if (thr > 0.05) {
    if (nextSpeed < 0) {
      nextSpeed = Math.min(0, nextSpeed + 26 * thr * safeDt);
    } else {
      nextSpeed = Math.min(maxSpeed, nextSpeed + accel * thr * safeDt);
    }
  } else if (brk > 0.05) {
    if (nextSpeed > 0.25) {
      nextSpeed = Math.max(0, nextSpeed - 28 * brk * safeDt);
    } else {
      nextSpeed = Math.max(-10.5, nextSpeed - 9.8 * brk * safeDt);
    }
  } else {
    nextSpeed *= Math.exp(-1.55 * safeDt);
    if (Math.abs(nextSpeed) < 0.04) nextSpeed = 0;
  }

  const targetSteer = steerCmd * 0.5;
  const nextSteer = vehicle.steerAngle + (targetSteer - vehicle.steerAngle) * Math.min(1, safeDt * 10);
  const yawRate = (nextSpeed / 3.05) * Math.tan(nextSteer);
  const nextRotY = vehicle.rotY + yawRate * safeDt;

  const nx = Math.max(-430, Math.min(820, vehicle.x - Math.sin(nextRotY) * nextSpeed * safeDt));
  const nz = Math.max(-465, Math.min(225, vehicle.z - Math.cos(nextRotY) * nextSpeed * safeDt));
  const ny = groundHeightAt(nx, nz);

  const targetSpool = thr > 0.08 ? Math.min(1, 0.35 + thr * 0.65) : 0;
  const nextSpool =
    vehicle.turboSpool + (targetSpool - vehicle.turboSpool) * Math.min(1, safeDt * (thr > 0.08 ? 3.2 : 4.5));

  return {
    ...vehicle,
    x: Number(nx.toFixed(4)),
    y: Number(ny.toFixed(4)),
    z: Number(nz.toFixed(4)),
    rotY: Number(nextRotY.toFixed(5)),
    speed: Number(nextSpeed.toFixed(4)),
    steerAngle: Number(nextSteer.toFixed(4)),
    wheelSpin: Number((vehicle.wheelSpin + (nextSpeed / 0.36) * safeDt).toFixed(4)),
    throttle: thr,
    turboSpool: Number(nextSpool.toFixed(4)),
  };
}

export type JetSkiActionMode = 'cruising' | 'revving' | 'scratching_head' | 'parked_chat';

export interface JetSkiOrbitPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  bankRoll: number;
  pitchX: number;
  steerAngle: number;
  throttleTwist: number;
  actionMode: JetSkiActionMode;
  chatBlend: number;
  scratchBlend: number;
  talkSpeakerIndex: number;
  cycleTime: number;
}

const JET_SKI_CYCLE_SECONDS = 30;

const JET_SKI_HUDDLE_SPOTS: ReadonlyArray<{ x: number; z: number; rotY: number }> = [
  { x: -6.1, z: 254.2, rotY: Math.atan2(3.1, 2.3) },
  { x: 0.1, z: 254.2, rotY: Math.atan2(-3.1, 2.3) },
  { x: -3.0, z: 259.8, rotY: Math.PI },
];

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function bellWindow01(t: number, start: number, end: number, ramp = 0.45): number {
  if (t <= start || t >= end) return 0;
  const up = smoothstep01((t - start) / ramp);
  const down = smoothstep01((end - t) / ramp);
  return Math.min(up, down);
}

function lerpShortestAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function sampleJetSkiEllipse(cycleT: number, index: number) {
  const safeIdx = ((index % 3) + 3) % 3;
  const rx = 74 + safeIdx * 20;
  const rz = 14 + safeIdx * 2.5;
  const centerX = (safeIdx - 1) * 28;
  const centerZ = 266 + safeIdx * 10;
  const laps = safeIdx === 0 ? 3 : safeIdx === 1 ? -3 : 2;
  const omega = ((Math.PI * 2) / JET_SKI_CYCLE_SECONDS) * laps;
  const phase = safeIdx * 2.15;
  const angle = cycleT * omega + phase;

  const x = centerX + Math.cos(angle) * rx;
  const z = centerZ + Math.sin(angle) * rz;
  const vx = -Math.sin(angle) * rx * omega;
  const vz = Math.cos(angle) * rz * omega;
  const speed = Math.hypot(vx, vz);
  const rotY = Math.atan2(vx, vz);
  const baseBankRoll = (omega > 0 ? -1 : 1) * 0.22;
  return { x, z, speed, rotY, baseBankRoll, omega };
}

/**
 * Pure elliptical coastal patrol + throttle-revving + head-scratching + offshore parked chat trajectory
 * for the 3 ambient NPC Jet Skis south of the beach (z >= 250 at all times).
 */
export function computeJetSkiOrbitPose(
  timeSec: number,
  index: number,
): JetSkiOrbitPose {
  const safeTime = Number.isFinite(timeSec) ? timeSec : 0;
  const safeIdx = ((index % 3) + 3) % 3;
  const cycleT = ((safeTime % JET_SKI_CYCLE_SECONDS) + JET_SKI_CYCLE_SECONDS) % JET_SKI_CYCLE_SECONDS;

  const orbit = sampleJetSkiEllipse(cycleT, safeIdx);
  const huddle = JET_SKI_HUDDLE_SPOTS[safeIdx];

  // Phase blends:
  // 0.0 - 14.5 : Cruising patrol + periodic throttle-twisting rev bursts + staggered mid-cruise head scratch
  // 14.5 - 17.5 : Smooth approach into offshore 3-way chat triangle
  // 17.5 - 27.0 : Parked & chatting together (rotating active speaker + staggered head-scratching)
  // 27.0 - 30.0 : Twist throttle & accelerate smoothly back onto orbital patrol
  let parkBlend = 0;
  if (cycleT >= 14.5 && cycleT < 17.5) {
    parkBlend = smoothstep01((cycleT - 14.5) / 3.0);
  } else if (cycleT >= 17.5 && cycleT < 27.0) {
    parkBlend = 1;
  } else if (cycleT >= 27.0) {
    parkBlend = 1 - smoothstep01((cycleT - 27.0) / 3.0);
  }

  const chatBlend =
    cycleT >= 16.0 && cycleT < 27.2
      ? Math.min(smoothstep01((cycleT - 16.0) / 1.4), smoothstep01((27.2 - cycleT) / 0.9))
      : 0;

  const takeoffRev =
    cycleT >= 26.8 && cycleT < 29.8 ? bellWindow01(cycleT, 26.8, 29.8, 0.55) : 0;
  const cruiseRev =
    cycleT < 14.2
      ? Math.max(
          bellWindow01(cycleT, 1.4 + safeIdx * 0.65, 4.4 + safeIdx * 0.65, 0.5),
          bellWindow01(cycleT, 10.6 + safeIdx * 0.45, 13.6 + safeIdx * 0.45, 0.5),
        )
      : 0;

  const cruiseScratch = bellWindow01(cycleT, 6.4 + safeIdx * 0.85, 8.9 + safeIdx * 0.85, 0.48);
  const chatScratchStart = 18.2 + safeIdx * 2.9;
  const chatScratch = bellWindow01(cycleT, chatScratchStart, chatScratchStart + 2.4, 0.45);
  const scratchBlend = Math.max(cruiseScratch, chatScratch);

  const x = orbit.x + (huddle.x - orbit.x) * parkBlend;
  const z = orbit.z + (huddle.z - orbit.z) * parkBlend;
  const rotY = lerpShortestAngle(orbit.rotY, huddle.rotY, parkBlend);

  const rawSpeed = orbit.speed * (1 - parkBlend) * (1 + cruiseRev * 0.16 + takeoffRev * 0.22);
  const idleBobSpeed = parkBlend * (0.08 + Math.abs(Math.sin(safeTime * 1.3 + safeIdx)) * 0.06);
  const speed = Math.max(idleBobSpeed, rawSpeed);

  const bankRoll =
    orbit.baseBankRoll * (1 - parkBlend) * (1 + cruiseRev * 0.25) +
    parkBlend * Math.sin(safeTime * 1.85 + safeIdx * 2.1) * 0.035;

  const waveBounce = Math.sin(safeTime * (3.4 - parkBlend * 1.55) + safeIdx * 1.7) * (0.075 - parkBlend * 0.035);
  const y = -0.68 + waveBounce - parkBlend * 0.025;

  const throttleTwist = Math.max(
    0,
    Math.min(
      1,
      (1 - parkBlend) * (0.42 + cruiseRev * 0.53 - cruiseScratch * 0.24) + takeoffRev * 0.96,
    ),
  );

  const pitchX =
    -0.058 * throttleTwist * (1 - parkBlend * 0.3) +
    parkBlend * Math.cos(safeTime * 2.0 + safeIdx * 1.4) * 0.025;

  const steerSign = orbit.omega > 0 ? 1 : -1;
  const steerAngle =
    steerSign * (0.14 + Math.sin(safeTime * 1.4 + safeIdx) * 0.06) * (1 - parkBlend) +
    parkBlend * Math.sin(safeTime * 0.9 + safeIdx * 2.0) * 0.05;

  const talkSpeakerIndex = Math.floor(Math.max(0, cycleT - 17.5) / 3.16) % 3;

  let actionMode: JetSkiActionMode = 'cruising';
  if (scratchBlend > 0.36) {
    actionMode = 'scratching_head';
  } else if (chatBlend > 0.55) {
    actionMode = 'parked_chat';
  } else if (throttleTwist > 0.72) {
    actionMode = 'revving';
  }

  return {
    x: Number(x.toFixed(3)),
    y: Number(y.toFixed(3)),
    z: Number(z.toFixed(3)),
    rotY: Number(rotY.toFixed(4)),
    speed: Number(speed.toFixed(2)),
    bankRoll: Number(bankRoll.toFixed(4)),
    pitchX: Number(pitchX.toFixed(4)),
    steerAngle: Number(steerAngle.toFixed(4)),
    throttleTwist: Number(throttleTwist.toFixed(3)),
    actionMode,
    chatBlend: Number(chatBlend.toFixed(3)),
    scratchBlend: Number(scratchBlend.toFixed(3)),
    talkSpeakerIndex,
    cycleTime: Number(cycleT.toFixed(3)),
  };
}

/**
 * Resolves the appropriate immediate sky weather state when switching back into `'auto'` mode
 * based on the current in-game time-of-day minutes.
 */
export function resolveAutoWeatherForMinutes(timeOfDayMinutes: number): ActiveWeather {
  const normMin = ((timeOfDayMinutes % 1440) + 1440) % 1440;
  if (normMin < 345 || normMin >= 1125) return 'night';
  if (normMin >= 1030 || normMin <= 405) return 'sunset';
  return 'sunny';
}

/**
 * Realistic 24h Day / Golden Sunset / Deep Dark Night astronomical light solver.
 * When `weatherMode` is a manual non-`'auto'` choice (`'sunny'`, `'overcast'`, `'rain'`, `'sunset'`),
 * night clock hours MUST NOT override the player's selected weather back into dark night.
 */
export function computeSunMoonCyclePose(
  timeOfDayMinutes: number,
  activeWeather: ActiveWeather,
  weatherMode: WeatherMode = 'auto',
): {
  isNight: boolean;
  nightDarknessFactor: number;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  glareFactor: number;
  envIntensity: number;
  sunIntensity: number;
  hemiIntensity: number;
  sunColorHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  fogHex: number;
  fogDensity: number;
  waterColorHex: number;
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  warehouseLampScale: number;
} {
  const normMin = ((timeOfDayMinutes % 1440) + 1440) % 1440;
  const inNightHours = normMin < 345 || normMin >= 1125;
  const isManualWeather = weatherMode !== 'auto';
  const isNight = activeWeather === 'night' || (!isManualWeather && inNightHours);

  if (isNight) {
    const isRain = activeWeather === 'rain';
    return {
      isNight: true,
      nightDarknessFactor: 1,
      sunElevationDeg: -16,
      sunAzimuthDeg: 178,
      glareFactor: 0,
      envIntensity: isRain ? 0.09 : 0.12,
      sunIntensity: isRain ? 0.16 : 0.24,
      hemiIntensity: isRain ? 0.14 : 0.19,
      sunColorHex: 0x5677b0,
      hemiSkyHex: 0x101c33,
      hemiGroundHex: 0x050810,
      fogHex: isRain ? 0x04070e : 0x050914,
      fogDensity: isRain ? 0.0072 : 0.0054,
      waterColorHex: 0x051526,
      turbidity: 1.4,
      rayleigh: 0.14,
      mieCoefficient: 0.001,
      mieDirectionalG: 0.65,
      warehouseLampScale: 1.85,
    };
  }

  // Solar arc across daytime 05:45 (345) .. 18:45 (1125)
  const dayT = Math.max(0, Math.min(1, (normMin - 345) / (1125 - 345)));
  const solarArc = Math.sin(dayT * Math.PI);
  const rawElev = 2 + solarArc * 60; // ~62 deg at noon, ~5-9 deg near sunrise/sunset
  const naturalElev = isManualWeather ? Math.max(38, rawElev) : rawElev;
  const naturalAz = isManualWeather && inNightHours ? 145 : 85 + dayT * 170;

  if (activeWeather === 'sunset' || (!isManualWeather && (normMin >= 1030 || normMin <= 405))) {
    const sunsetElev = activeWeather === 'sunset' ? 5.5 : Math.min(10.5, rawElev);
    return {
      isNight: false,
      nightDarknessFactor: 0,
      sunElevationDeg: Number(sunsetElev.toFixed(2)),
      sunAzimuthDeg: activeWeather === 'sunset' ? 168 : Number(naturalAz.toFixed(1)),
      glareFactor: 1.45,
      envIntensity: 0.82,
      sunIntensity: 2.95,
      hemiIntensity: 0.84,
      sunColorHex: 0xffa463,
      hemiSkyHex: 0xf7b28b,
      hemiGroundHex: 0x523f37,
      fogHex: 0xc48664,
      fogDensity: 0.0024,
      waterColorHex: 0x1b5c78,
      turbidity: 5.8,
      rayleigh: 2.85,
      mieCoefficient: 0.02,
      mieDirectionalG: 0.96,
      warehouseLampScale: 1.45,
    };
  }

  if (activeWeather === 'overcast') {
    return {
      isNight: false,
      nightDarknessFactor: 0,
      sunElevationDeg: Number(Math.max(14, naturalElev).toFixed(2)),
      sunAzimuthDeg: Number(naturalAz.toFixed(1)),
      glareFactor: 0.25,
      envIntensity: 0.88,
      sunIntensity: 1.55,
      hemiIntensity: 0.96,
      sunColorHex: 0xe2eaf2,
      hemiSkyHex: 0xb2c2d2,
      hemiGroundHex: 0x545b49,
      fogHex: 0xbbc7d3,
      fogDensity: 0.0032,
      waterColorHex: 0x26657c,
      turbidity: 8.8,
      rayleigh: 0.85,
      mieCoefficient: 0.026,
      mieDirectionalG: 0.72,
      warehouseLampScale: 1.25,
    };
  }

  if (activeWeather === 'rain') {
    return {
      isNight: false,
      nightDarknessFactor: 0,
      sunElevationDeg: Number(Math.max(12, naturalElev * 0.8).toFixed(2)),
      sunAzimuthDeg: Number(naturalAz.toFixed(1)),
      glareFactor: 0,
      envIntensity: 0.64,
      sunIntensity: 0.98,
      hemiIntensity: 0.72,
      sunColorHex: 0xa8bcd2,
      hemiSkyHex: 0x8295ab,
      hemiGroundHex: 0x3f443b,
      fogHex: 0x6b7c8f,
      fogDensity: 0.0054,
      waterColorHex: 0x1d5266,
      turbidity: 11,
      rayleigh: 0.5,
      mieCoefficient: 0.034,
      mieDirectionalG: 0.65,
      warehouseLampScale: 1.55,
    };
  }

  return {
    isNight: false,
    nightDarknessFactor: 0,
    sunElevationDeg: Number(naturalElev.toFixed(2)),
    sunAzimuthDeg: Number(naturalAz.toFixed(1)),
    glareFactor: 1.05,
    envIntensity: 1.15,
    sunIntensity: 3.35,
    hemiIntensity: 1.08,
    sunColorHex: 0xfff1d6,
    hemiSkyHex: 0xb4d8fa,
    hemiGroundHex: 0x635d42,
    fogHex: 0xe6ebe7,
    fogDensity: 0.00145,
    waterColorHex: 0x187ea6,
    turbidity: 2.9,
    rayleigh: 1.48,
    mieCoefficient: 0.014,
    mieDirectionalG: 0.94,
    warehouseLampScale: 1.0,
  };
}

/**
 * Overhead player & creator rank badges:
 * - Exact name `'Nyxx_sound61'` grants all 3 creator badges (Hammer + Microphone + Crown)
 * - Every other player receives the Microphone badge above their name
 */
export const PLAYER_CREATOR_NAME = 'Nyxx_sound61' as const;

export const RANK_ICON_PATHS = {
  hammer: '/assets/aistudio/IMG_0816_8a94f16d.png',
  mic: '/assets/aistudio/IMG_0817_9ca753f0.png',
  crown: '/assets/aistudio/IMG_0818_f20e1233.png',
} as const;

export type RankBadgeId = keyof typeof RANK_ICON_PATHS;

export function resolvePlayerRankBadges(playerName: string): {
  isCreator: boolean;
  badges: RankBadgeId[];
} {
  const clean = playerName.trim();
  if (clean === PLAYER_CREATOR_NAME) {
    return { isCreator: true, badges: ['hammer', 'mic', 'crown'] };
  }
  return { isCreator: false, badges: ['mic'] };
}

/**
 * Fictional In-Game World Time stepper decoupled from real Thailand time (used ONLY for the PA anthem).
 */
export const DEFAULT_FICTIONAL_WORLD_MINUTES = 600; // 10:00 bright morning

export function stepFictionalWorldTime(
  currentMinutes: number,
  mode: WorldTimeMode,
  dtSec: number,
  manualMinutes = DEFAULT_FICTIONAL_WORLD_MINUTES,
  nowMs = Date.now(),
): number {
  if (mode === 'real_thailand') {
    return getThailandTimeInfo(nowMs).minutesOfDay;
  }
  if (mode === 'manual') {
    return ((manualMinutes % 1440) + 1440) % 1440;
  }
  // auto_fictional: smooth 1 in-game minute per ~0.85 real seconds (~20.4 min full day cycle)
  const safeDt = Math.max(0, Math.min(0.25, Number.isFinite(dtSec) ? dtSec : 0));
  const next = (currentMinutes + safeDt * 1.18) % 1440;
  return next < 0 ? next + 1440 : next;
}

/**
 * Roadside crumpled vinyl campaign banner ("4 ห้าม 3 ต้อง · ด้วยความปรารถนาดีจาก องค์ปกครองอำเภอ นาโคก")
 * positioned cleanly beside the Wat Road approach just south of Canal Bridge 1.
 */
export const ROADSIDE_CAMPAIGN_BANNER_LAYOUT = {
  imagePath: '/assets/aistudio/IMG_0819_4b88c011.jpeg',
  attributionText: 'ด้วยความปรารถนาดีจาก องค์ปกครองอำเภอ นาโคก',
  x: -122.6, // watRoadCenterX(-164) - 6.6 (strictly outside 8.6m bridge/roadway)
  z: -164,
  rotY: Math.PI * 0.34,
  width: 5.2,
  height: 2.55,
  postBaseOffsetY: 1.05,
} as const;

/**
 * Deterministic multi-harmonic crumpled vinyl surface displacement (in meters)
 * for normalized plane UV coordinates u, v in [0, 1].
 * Edges near the four corners (rope/cable tie anchors) stay pinned while the fabric body ripples realistically.
 */
export function computeCrumpledRoadsideBannerOffset(u: number, v: number): number {
  const cu = Math.max(0, Math.min(1, u));
  const cv = Math.max(0, Math.min(1, v));
  // Pin corners gently so the vinyl corners tie to the timber posts while interior slacks & crumples
  const edgeMask = Math.sin(Math.PI * cu) * 0.72 + Math.sin(Math.PI * cv) * 0.28;
  const cornerDist = Math.min(
    Math.hypot(cu, cv),
    Math.hypot(1 - cu, cv),
    Math.hypot(cu, 1 - cv),
    Math.hypot(1 - cu, 1 - cv),
  );
  const cornerPin = Math.max(0, Math.min(1, cornerDist / 0.22));
  const sag = -0.055 * Math.sin(Math.PI * cu) * Math.sin(Math.PI * cv);
  const diagonalFold1 = Math.sin((cu * 2.4 + cv * 1.8) * Math.PI) * 0.042;
  const diagonalFold2 = Math.cos((cu * 4.3 - cv * 3.1) * Math.PI) * 0.026;
  const microCrumple = Math.sin((cu * 7.2 + cv * 5.6) * Math.PI) * 0.013;
  return Number(((sag + diagonalFold1 + diagonalFold2 + microCrumple) * cornerPin * (0.45 + 0.55 * edgeMask)).toFixed(5));
}

export type SpeakerLockNoticeKey =
  | 'cinemaOwnerOnlyNotice'
  | 'ledSignOwnerOnlyNotice'
  | 'speakerOwnerOnlyNotice';

/**
 * Returns the exact owner-lock i18n message key for a catalog item so regular
 * speakers, amps, and subs NEVER display the Outdoor Cinema Screen notice.
 */
export function getSpeakerLockNoticeKey(catalogId: string | null | undefined): SpeakerLockNoticeKey {
  if (catalogId === 'deco_outdoor_cinema_screen') {
    return 'cinemaOwnerOnlyNotice';
  }
  if (catalogId === 'deco_led_marquee_sign' || catalogId === 'deco_led_scrolling_sign') {
    return 'ledSignOwnerOnlyNotice';
  }
  return 'speakerOwnerOnlyNotice';
}

export interface CleanRigGainStageParams {
  loudnessGain: number;
  ampBassDb: number;
  bassGain: number;
  subBoost: boolean;
  customBassBoostLevel?: number;
  midGain: number;
  trebleGain: number;
  lowActive?: boolean;
  midActive?: boolean;
  hornActive?: boolean;
  highActive?: boolean;
}

export interface CleanRigGainStageResult {
  preTrim: number;
  driveGain: number;
  ampBassDb: number;
  bassShelfDb: number;
  subBandGain: number;
  midBandGain: number;
  hornBandGain: number;
  highBandGain: number;
}

function computeSliderMuteTaper(eqDb: number): number {
  if (eqDb <= -11.9) return 0;
  if (eqDb < -6) return (eqDb + 12) / 6;
  return 1;
}

/**
 * Computes conservative non-clipping gain staging for 4-way PA rig playback (Low / Mid / Horn / High)
 * so already-normalized music tracks never slam +15 dB into the master bus or
 * pump aggressively inside WebAudio DynamicsCompressor nodes.
 * Sliding Low / Mid / High all the way down (-12 dB) or leaving a band unselected mutes that band to 0.
 */
export function computeCleanRigGainStage(params: CleanRigGainStageParams): CleanRigGainStageResult {
  const safeLoud = Math.max(0.7, Math.min(2.8, Number.isFinite(params.loudnessGain) ? params.loudnessGain : 1));
  const safeAmpBass = Math.max(0, Math.min(10, Number.isFinite(params.ampBassDb) ? params.ampBassDb : 0));
  const safeBass = Math.max(-12, Math.min(12, Number.isFinite(params.bassGain) ? params.bassGain : 0));
  const safeMid = Math.max(-12, Math.min(12, Number.isFinite(params.midGain) ? params.midGain : 0));
  const safeTreble = Math.max(-12, Math.min(12, Number.isFinite(params.trebleGain) ? params.trebleGain : 0));
  const safeCustom = Math.max(
    0,
    Math.min(
      CUSTOM_BASS_BOOST_MAX_LEVEL,
      typeof params.customBassBoostLevel === 'number' && Number.isFinite(params.customBassBoostLevel)
        ? Math.round(params.customBassBoostLevel)
        : 0,
    ),
  );

  const lowActive = params.lowActive !== false;
  const midActive = params.midActive !== false;
  const highActive = params.highActive !== false;
  const hornActive = params.hornActive !== undefined ? params.hornActive !== false : highActive;

  // Compress raw rig loudness into a smooth musical 0.78..1.55 window while cutting pre-EQ peaks by -7.5 dB
  const normalizedLoud = Math.max(0, Math.min(1, (safeLoud - 0.75) / 2.0));
  const driveGain = Number((0.78 + normalizedLoud * 0.77).toFixed(4));
  const ampBassDb = lowActive ? Number(Math.min(4.8, safeAmpBass * 0.52).toFixed(3)) : 0;
  const bassRawDb = safeBass * 0.85 + (params.subBoost ? 3.8 : 0) + safeCustom * 0.68;
  const maxBassShelfDb = 10.5 + safeCustom * 0.45;
  const bassShelfDb = lowActive ? Number(Math.max(-18, Math.min(maxBassShelfDb, bassRawDb)).toFixed(3)) : -18;

  const bassTaper = lowActive ? computeSliderMuteTaper(safeBass) : 0;
  const midTaper = midActive ? computeSliderMuteTaper(safeMid) : 0;
  const hornTaper = hornActive ? computeSliderMuteTaper(safeTreble) : 0;
  const highTaper = highActive ? computeSliderMuteTaper(safeTreble) : 0;

  const subTrimLinear = safeBass < 0 ? Math.pow(10, (safeBass * 0.82) / 20) : Math.pow(10, (safeBass * 0.22) / 20);
  const customSubMult = 1 + safeCustom * 0.055;
  const subBandGain = Number(((params.subBoost ? 1.26 : 0.94) * customSubMult * subTrimLinear * bassTaper).toFixed(3));
  const midLinear = safeMid < 0 ? Math.pow(10, (safeMid * 0.92) / 20) : Math.pow(10, (safeMid * 0.68) / 20);
  const highLinear = safeTreble < 0 ? Math.pow(10, (safeTreble * 0.92) / 20) : Math.pow(10, (safeTreble * 0.68) / 20);
  const hornLinear = Math.pow(10, (safeMid * 0.34 + safeTreble * 0.56) / 20);
  const midBandGain = Number((Math.max(0.14, Math.min(1.52, 0.9 * midLinear)) * midTaper).toFixed(4));
  const hornBandGain = Number((Math.max(0.14, Math.min(1.52, 0.92 * hornLinear)) * hornTaper).toFixed(4));
  const highBandGain = Number((Math.max(0.14, Math.min(1.5, 0.88 * highLinear)) * highTaper).toFixed(4));

  return {
    preTrim: 0.42,
    driveGain,
    ampBassDb,
    bassShelfDb,
    subBandGain,
    midBandGain,
    hornBandGain,
    highBandGain,
  };
}

export interface EqBandMeterMultipliers {
  subMult: number;
  kickMult: number;
  midMult: number;
  highMult: number;
  drumSnapMult: number;
  musicMult: number;
  vocalMult: number;
  shakerMult: number;
  bassMuted: boolean;
  midMuted: boolean;
  trebleMuted: boolean;
}

function computePerceptualEqBandGain(db: number, extraBoost = 0): number {
  if (db <= -11.9) return 0;
  if (db < 0) {
    // Smooth perceptual attenuation down to ~0.04 at -11.5 dB ("เบส/กลาง/แหลมน้อย")
    const t = Math.max(0, Math.min(1, (db + 11.9) / 11.9));
    return Number((0.03 + 0.97 * Math.pow(t, 1.55)).toFixed(4));
  }
  const boost = 1 + (db / 12) * 0.56 + extraBoost;
  return Number(Math.min(1.95, boost).toFixed(4));
}

/**
 * Translates live Mixer EQ sliders (Master, Bass, Mid, Treble, Sub Boost, Custom Bass Boost, Crossover)
 * into real-time post-EQ meter multipliers so EVERY Power Amp VU bar, Peak Hold, and Clip LED reacts
 * faithfully when Bass / Mid / Treble are cut, muted, or boosted.
 */
export function computeEqBandMeterMultipliers(params: {
  masterVolume: number;
  bassGain: number;
  midGain: number;
  trebleGain: number;
  subBoost?: boolean;
  customBassBoostUnlocked?: boolean;
  customBassBoostLevel?: number;
  subCrossoverHz?: number;
  highCrossoverHz?: number;
  lowActive?: boolean;
  midActive?: boolean;
  hornActive?: boolean;
  highActive?: boolean;
}): EqBandMeterMultipliers {
  const master = Math.max(0, Math.min(1, Number.isFinite(params.masterVolume) ? params.masterVolume : 0.85));
  if (master <= 0.01) {
    return {
      subMult: 0,
      kickMult: 0,
      midMult: 0,
      highMult: 0,
      drumSnapMult: 0,
      musicMult: 0,
      vocalMult: 0,
      shakerMult: 0,
      bassMuted: true,
      midMuted: true,
      trebleMuted: true,
    };
  }
  const masterScale = Math.max(0.14, Math.min(1.06, 0.24 + master * 0.82));
  const safeBass = Math.max(-12, Math.min(12, Number.isFinite(params.bassGain) ? params.bassGain : 0));
  const safeMid = Math.max(-12, Math.min(12, Number.isFinite(params.midGain) ? params.midGain : 0));
  const safeTreble = Math.max(-12, Math.min(12, Number.isFinite(params.trebleGain) ? params.trebleGain : 0));
  const customLvl = params.customBassBoostUnlocked
    ? clampCustomBassBoostLevel(params.customBassBoostLevel ?? 0, true)
    : 0;

  const lowActive = params.lowActive !== false;
  const midActive = params.midActive !== false;
  const hornActive = params.hornActive !== false;
  const highActive = params.highActive !== false;

  const bassMuted = !lowActive || safeBass <= -11.9;
  const midMuted = !midActive || safeMid <= -11.9;
  const trebleMuted = (!highActive && !hornActive) || safeTreble <= -11.9;

  const xoverSub = Math.max(50, Math.min(220, Number.isFinite(params.subCrossoverHz) ? (params.subCrossoverHz ?? 110) : 110));
  const xoverHigh = Math.max(1800, Math.min(7500, Number.isFinite(params.highCrossoverHz) ? (params.highCrossoverHz ?? 3400) : 3400));
  const subReachScale = 0.9 + ((xoverSub - 50) / 170) * 0.16; // wider sub xover feeds slightly more low-bass punch
  const highReachScale = 1.06 - ((xoverHigh - 1800) / 5700) * 0.14; // lower high xover feeds slightly more treble

  const extraSub = (params.subBoost ? 0.18 : 0) + customLvl * 0.022;
  const subMult = bassMuted ? 0 : Number((computePerceptualEqBandGain(safeBass, extraSub) * subReachScale * masterScale).toFixed(4));
  const kickMult = bassMuted ? 0 : Number((computePerceptualEqBandGain(safeBass, extraSub * 0.85) * masterScale).toFixed(4));
  const midMult = midMuted ? 0 : Number((computePerceptualEqBandGain(safeMid) * masterScale).toFixed(4));
  const highMult = trebleMuted ? 0 : Number((computePerceptualEqBandGain(safeTreble) * highReachScale * masterScale).toFixed(4));

  const drumSnapMult = Number(
    (
      (bassMuted ? 0 : subMult * 0.35) +
      (midMuted ? 0 : midMult * 0.45) +
      (trebleMuted ? 0 : highMult * 0.25)
    ).toFixed(4),
  );
  const musicMult = midMuted && bassMuted ? 0 : Number(((midMult * 0.75 + subMult * 0.25)).toFixed(4));
  const vocalMult = midMuted && trebleMuted ? 0 : Number((midMult * 0.82 + highMult * 0.22).toFixed(4));
  const shakerMult = highMult;

  return {
    subMult,
    kickMult,
    midMult,
    highMult,
    drumSnapMult,
    musicMult,
    vocalMult,
    shakerMult,
    bassMuted,
    midMuted,
    trebleMuted,
  };
}

export const GENERATOR_AUDIBLE_RADIUS_M = 34;

export const AMP_FAN_AMBIENCE_URL = '/assets/aistudio/dragon-studio-ceiling-fan-ambience-584737_2363b358.mp3';
export const AMP_FAN_AUDIBLE_RADIUS_M = 12;

/**
 * Spatial cooling-fan ambience gain [0..1] for placed Power Amps in the scene.
 */
export function computeAmpFanSpatialGain(params: {
  listenerX: number;
  listenerZ: number;
  amps: Array<{ x: number; z: number }>;
  inGameplay: boolean;
  muted?: boolean;
}): number {
  if (!params.inGameplay || params.muted || !params.amps || params.amps.length === 0) {
    return 0;
  }
  let minDist = Infinity;
  let nearbyCount = 0;
  for (let i = 0; i < params.amps.length; i++) {
    const a = params.amps[i];
    const d = Math.hypot(params.listenerX - a.x, params.listenerZ - a.z);
    if (d < minDist) minDist = d;
    if (d < AMP_FAN_AUDIBLE_RADIUS_M) nearbyCount += 1;
  }
  if (!Number.isFinite(minDist) || minDist >= AMP_FAN_AUDIBLE_RADIUS_M) return 0;
  const distGain =
    minDist <= 1.8
      ? 1
      : (() => {
          const t = 1 - (minDist - 1.8) / (AMP_FAN_AUDIBLE_RADIUS_M - 1.8);
          return t * t * 0.88 + t * 0.12;
        })();
  const rackBoost = Math.min(1, 0.86 + Math.min(3, Math.max(0, nearbyCount - 1)) * 0.05);
  return Number(Math.min(1, distGain * rackBoost).toFixed(3));
}

/**
 * Spatial attenuation for placed UGY25KS Diesel Generators (local or multiplayer peers).
 */
export function computeGeneratorSpatialGain(params: {
  listenerX: number;
  listenerZ: number;
  generators: Array<{ x: number; z: number }>;
  inGameplay: boolean;
  muted?: boolean;
}): number {
  if (!params.inGameplay || params.muted || !params.generators || params.generators.length === 0) {
    return 0;
  }
  let minDist = Infinity;
  for (let i = 0; i < params.generators.length; i++) {
    const g = params.generators[i];
    const d = Math.hypot(params.listenerX - g.x, params.listenerZ - g.z);
    if (d < minDist) minDist = d;
  }
  if (!Number.isFinite(minDist) || minDist >= GENERATOR_AUDIBLE_RADIUS_M) return 0;
  if (minDist <= 3.5) return 1;
  const t = 1 - (minDist - 3.5) / (GENERATOR_AUDIBLE_RADIUS_M - 3.5);
  return Number((t * t * 0.92 + t * 0.08).toFixed(3));
}

/**
 * Exhaust diesel smoke intensity driven by live bass load:
 * - Heavy bass / kick / sub boost -> dense black soot smoke billowing from the generator pipe
 * - Light or muted bass / idle -> little to zero exhaust smoke
 */
export function computeGeneratorExhaustSmokeIntensity(params: {
  bassLevel: number;
  kickLevel: number;
  sustainedSub?: number;
  bassGainDb: number;
  bassBoostActive?: boolean;
  customBassBoostLevel?: number;
  lowBandMuted?: boolean;
  isPlaying: boolean;
}): {
  intensity: number;
  spawnRatePerSec: number;
  darkness: number;
  puffScale: number;
  speedMultiplier: number;
} {
  const lowMuted = Boolean(params.lowBandMuted) || params.bassGainDb <= -11.9;
  if (!params.isPlaying || lowMuted) {
    return { intensity: 0, spawnRatePerSec: 0, darkness: 0.2, puffScale: 0.5, speedMultiplier: 0.6 };
  }
  const sub = Math.max(0, Math.min(1, Number.isFinite(params.bassLevel) ? params.bassLevel : 0));
  const kick = Math.max(0, Math.min(1, Number.isFinite(params.kickLevel) ? params.kickLevel : 0));
  const sustained = Math.max(0, Math.min(1, Number.isFinite(params.sustainedSub ?? 0) ? (params.sustainedSub ?? 0) : 0));
  const eqFactor =
    params.bassGainDb < 0
      ? Math.max(0.05, (params.bassGainDb + 12) / 12)
      : 1 + (Math.min(12, params.bassGainDb) / 12) * 0.35;
  const customLvl = Math.max(0, Math.min(CUSTOM_BASS_BOOST_MAX_LEVEL, params.customBassBoostLevel ?? 0));
  const boostFactor = (params.bassBoostActive ? 1.22 : 1.0) + customLvl * 0.03;

  const rawBass = Math.max(sub * 0.85 + kick * 0.45, kick * 0.95, sustained * 0.92) * eqFactor * boostFactor;
  if (rawBass < 0.14) {
    return { intensity: 0, spawnRatePerSec: 0, darkness: 0.25, puffScale: 0.55, speedMultiplier: 0.7 };
  }

  // Smooth curve: light bass (0.14..0.34) produces subtle wisps; heavy bass (>=0.38) pours thick black diesel smoke
  const norm = Math.max(0, Math.min(1, (rawBass - 0.14) / 0.62));
  const intensity = Number(Math.pow(norm, 1.15).toFixed(3));
  const spawnRatePerSec = Number((1.5 + intensity * 22).toFixed(2));
  const darkness = Number((0.42 + intensity * 0.56).toFixed(3));
  const puffScale = Number((0.68 + intensity * 1.12).toFixed(3));
  const speedMultiplier = Number((0.85 + intensity * 1.15).toFixed(3));
  return { intensity, spawnRatePerSec, darkness, puffScale, speedMultiplier };
}

/**
 * Smooth soft-knee ceiling curve for WebAudio WaveShaperNode.
 * Purely linear below |x| <= 0.80 (zero harmonic coloration on clean audio)
 * and asymptotically capped strictly below 0.98 above +/-0.80 so peaks never crackle.
 */
export function softClipSample(x: number): number {
  if (!Number.isFinite(x)) return 0;
  const threshold = 0.8;
  const ceiling = 0.975;
  const ax = Math.abs(x);
  if (ax <= threshold) return x;
  const headroom = ceiling - threshold;
  const excess = (ax - threshold) / headroom;
  const compressed = threshold + headroom * Math.tanh(excess);
  return x < 0 ? -Math.min(ceiling, compressed) : Math.min(ceiling, compressed);
}

export interface RawMeterSample {
  rawSub: number;
  rawKick: number;
  rawMid: number;
  rawHigh: number;
  rawDrumSnap: number;
  rawMusic: number;
  rawVocal: number;
  rawShaker: number;
  vocalBandEnergy: number;
  kick: number;
  kickHit: boolean;
  sustainedSub: number;
  drum: number;
  drumHit: boolean;
  drumCadence: DrumHitCadence;
  drumHitCount: number;
  fullFallback: boolean;
  hasRunningAnalyser: boolean;
}

export function mergeRawMeterSample(prev: RawMeterSample | null, next: RawMeterSample): RawMeterSample {
  if (!prev) return { ...next };
  return {
    rawSub: Math.max(prev.rawSub, next.rawSub),
    rawKick: Math.max(prev.rawKick, next.rawKick),
    rawMid: Math.max(prev.rawMid, next.rawMid),
    rawHigh: Math.max(prev.rawHigh, next.rawHigh),
    rawDrumSnap: Math.max(prev.rawDrumSnap, next.rawDrumSnap),
    rawMusic: Math.max(prev.rawMusic, next.rawMusic),
    rawVocal: Math.max(prev.rawVocal, next.rawVocal),
    rawShaker: Math.max(prev.rawShaker, next.rawShaker),
    vocalBandEnergy: Math.max(prev.vocalBandEnergy, next.vocalBandEnergy),
    kick: Math.max(prev.kick, next.kick),
    kickHit: prev.kickHit || next.kickHit,
    sustainedSub: Math.max(prev.sustainedSub, next.sustainedSub),
    drum: Math.max(prev.drum, next.drum),
    drumHit: prev.drumHit || next.drumHit,
    drumCadence: next.drumCadence,
    drumHitCount: Math.max(prev.drumHitCount, next.drumHitCount),
    fullFallback: prev.fullFallback && next.fullFallback,
    hasRunningAnalyser: prev.hasRunningAnalyser || next.hasRunningAnalyser,
  };
}

export function resolveMeterFromRawSample(
  raw: RawMeterSample,
  eqMult: EqBandMeterMultipliers,
): AudioMeterSnapshot {
  const sub = Math.min(1, raw.rawSub * eqMult.subMult);
  const kickEnergy = Math.min(1, raw.rawKick * eqMult.kickMult);
  const mid = Math.min(1, raw.rawMid * eqMult.midMult);
  const high = Math.min(1, raw.rawHigh * eqMult.highMult);
  const drumSnapEnergy = Math.min(1, raw.rawDrumSnap * eqMult.drumSnapMult);
  const musicEnergy = Math.min(1, raw.rawMusic * eqMult.musicMult);
  const vocalEnergy = Math.min(1, raw.rawVocal * eqMult.vocalMult);
  const shakerEnergy = Math.min(1, raw.rawShaker * eqMult.shakerMult);
  const peak = Math.max(sub, mid, high, kickEnergy, drumSnapEnergy);

  const rawNoMusicOrDrums =
    !raw.fullFallback &&
    raw.rawSub < 0.055 &&
    raw.rawKick < 0.06 &&
    raw.rawDrumSnap < 0.07 &&
    raw.drum < 0.06 &&
    !raw.drumHit;

  if (raw.hasRunningAnalyser && rawNoMusicOrDrums) {
    const hasVocals =
      raw.rawMid >= 0.06 ||
      raw.rawHigh >= 0.06 ||
      raw.vocalBandEnergy >= 0.06 ||
      raw.rawVocal >= 0.06;
    return {
      sub: 0,
      mid: 0,
      high: 0,
      peak: 0,
      kick: 0,
      kickHit: false,
      sustainedSub: 0,
      drum: 0,
      drumHit: false,
      drumCadence: raw.drumCadence,
      drumHitCount: raw.drumHitCount,
      vocalOnly: hasVocals,
      music: musicEnergy,
      vocal: vocalEnergy,
      shaker: shakerEnergy,
    };
  }

  const allEqMuted = eqMult.bassMuted && eqMult.midMuted && eqMult.trebleMuted;
  return {
    sub,
    mid,
    high,
    peak,
    kick: eqMult.bassMuted ? 0 : Math.min(1, Math.max(raw.kick, kickEnergy)),
    kickHit: eqMult.bassMuted ? false : raw.kickHit,
    sustainedSub: eqMult.bassMuted ? 0 : raw.sustainedSub,
    drum: allEqMuted ? 0 : raw.drum,
    drumHit: allEqMuted ? false : raw.drumHit,
    drumCadence: raw.drumCadence,
    drumHitCount: raw.drumHitCount,
    vocalOnly: false,
    music: musicEnergy,
    vocal: vocalEnergy,
    shaker: shakerEnergy,
  };
}

// === VICTORY FULL RANGE LOGO + CONTINUOUS RAINBOW RING LED HELPER ===
export const VICTORY_GORILLA_LOGO_URL =
  '/assets/aistudio/Screenshot_20261130_131849_Chrome_103d7bc9.png';

/**
 * Pure continuous rainbow ring hue/lightness calculator for the Victory Max Onnut 30 Full Range cabinet.
 * Rotates smoothly through the full 360-degree rainbow spectrum indefinitely (even while idle)
 * and intensifies subtly on bass/music beat.
 */
export function computeVictoryRainbowRingColorHsl(
  ringIndex: number,
  angleRad: number,
  elapsedSec: number,
  phaseOffset: number,
  beatEnergy: number,
): { h: number; s: number; l: number } {
  const dir = ringIndex % 2 === 0 ? 1 : -1;
  const ringShift = ringIndex * 0.17;
  const normalizedAngle = (angleRad / (Math.PI * 2)) * dir;
  const spin = elapsedSec * 0.34 + phaseOffset * 0.12;
  const h = (((normalizedAngle - spin + ringShift) % 1) + 1) % 1;
  const safeBeat = Math.max(0, Math.min(1, Number.isFinite(beatEnergy) ? beatEnergy : 0));
  const shimmer = 0.5 + 0.5 * Math.sin(elapsedSec * 3.8 + angleRad * 2 + ringIndex);
  const l = Math.min(0.86, 0.52 + shimmer * 0.08 + safeBeat * 0.22);
  return { h, s: 1.0, l };
}

// === 7-BAND FREQUENCY EQ CURVE & PRESETS ===
export const EQ_CURVE_FREQUENCIES = [32, 64, 125, 500, 1000, 4000, 12000] as const;
export const EQ_CURVE_LABELS = ['32Hz', '64Hz', '125Hz', '500Hz', '1kHz', '4kHz', '12kHz'] as const;
export const DEFAULT_EQ_CURVE_GAINS: readonly number[] = [0, 0, 0, 0, 0, 0, 0];

export const FACTORY_EQ_PRESETS: readonly EqCurvePreset[] = [
  {
    id: 'factory_flat',
    name: 'Flat (0dB)',
    gains: [0, 0, 0, 0, 0, 0, 0],
    isFactory: true,
  },
  {
    id: 'factory_parade_bass',
    name: 'รถแห่เบสหนัก',
    gains: [7.5, 6.0, 2.5, -1.0, 0.5, 3.0, 4.0],
    isFactory: true,
  },
  {
    id: 'factory_temple_crystal',
    name: 'เสียงใสงานวัด',
    gains: [3.0, 2.0, 0.0, 1.5, 2.5, 5.5, 6.5],
    isFactory: true,
  },
  {
    id: 'factory_morlam_punch',
    name: 'หมอลำกระชับ',
    gains: [4.5, 5.5, 3.5, 2.0, 3.0, 2.5, 1.5],
    isFactory: true,
  },
];

export function sanitizeEqCurveGains(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [...DEFAULT_EQ_CURVE_GAINS];
  return EQ_CURVE_FREQUENCIES.map((_, i) => {
    const n = Number(raw[i]);
    if (!Number.isFinite(n)) return 0;
    const clamped = Math.max(-12, Math.min(12, n));
    return Math.round(clamped * 2) / 2;
  });
}

/**
 * Evaluates a smooth log-frequency interpolated EQ curve response (in dB) at any frequency in Hz.
 */
export function evaluateEqCurveResponseDb(gains: readonly number[], freqHz: number): number {
  const safeGains = sanitizeEqCurveGains(gains);
  const f = Math.max(20, Math.min(20000, Number.isFinite(freqHz) ? freqHz : 1000));
  const logF = Math.log10(f);
  const logNodes = EQ_CURVE_FREQUENCIES.map((hz) => Math.log10(hz));

  if (logF <= logNodes[0]) return safeGains[0];
  if (logF >= logNodes[logNodes.length - 1]) return safeGains[safeGains.length - 1];

  for (let i = 0; i < logNodes.length - 1; i++) {
    if (logF >= logNodes[i] && logF <= logNodes[i + 1]) {
      const t = (logF - logNodes[i]) / (logNodes[i + 1] - logNodes[i]);
      const mu = (1 - Math.cos(t * Math.PI)) * 0.5;
      return safeGains[i] * (1 - mu) + safeGains[i + 1] * mu;
    }
  }
  return 0;
}

/**
 * Pure music library filter supporting both category switching and instant text search
 * across track title, artist, BPM, and category labels.
 */
export function filterMusicTracksByQueryAndCategory(
  tracks: readonly MusicTrackItem[],
  category: MusicCategory | 'all',
  query: string,
): MusicTrackItem[] {
  const byCategory = category === 'all' ? tracks : tracks.filter((tr) => tr.category === category);
  const q = query.trim().toLowerCase();
  if (!q) return [...byCategory];
  return byCategory.filter((tr) => {
    const catMeta = MUSIC_CATEGORY_LABELS[tr.category];
    const haystack = [
      tr.title,
      tr.artist,
      String(tr.bpm),
      `${tr.bpm} bpm`,
      catMeta?.th ?? '',
      catMeta?.en ?? '',
      catMeta?.my ?? '',
      catMeta?.id ?? '',
      catMeta?.km ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

// ============================================================================
// West Overpass Bridge & Golden Rice Paddy Part-Time Harvesting Work Zone
// ============================================================================

export const RICE_FIELD_MUSIC_URL =
  '/assets/aistudio/________________-_usesuno.com_6b37b937.mp3';

/**
 * Walkable & drivable Concrete-Steel Arch Bridge situated directly West (left)
 * past the Vehicle Build Warehouse (centerX = -88) along the main Yard Road (z = 15),
 * leading smoothly up and across a scenic irrigation canal into the Golden Rice Field.
 */
export const RICE_FIELD_BRIDGE_LAYOUT = {
  centerZ: 15,
  rampEastX: -124,
  spanStartX: -140,
  spanEndX: -176,
  rampWestX: -192,
  deckWidth: 8.4,
  deckY: 3.2,
  streamCenterX: -158,
  streamHalfWidth: 11,
  streamMinZ: -64,
  streamMaxZ: 74,
  streamWaterY: -0.72,
  streamBedDepthY: -2.6,
} as const;

/**
 * Golden Rice Paddy Part-Time Work Zone immediately across the West Bridge.
 * Players walk in with a curved Thai sickle, harvest golden rice clumps on beat
 * for $800-$1,200 each while ambient countryside music plays softly, and receive
 * a shift payout summary modal upon walking back out of the work zone.
 */
export const RICE_FIELD_ZONE_LAYOUT = {
  minX: -268,
  maxX: -196,
  minZ: -44,
  maxZ: 10,
  centerX: -232,
  centerZ: -17,
  spawnX: -224.2,
  spawnZ: 5.5,
  spawnRotY: Math.PI, // Facing North (-Z) across the golden rice paddies & farmer's hut
  bridgeApproachX: -116,
  bridgeApproachZ: 15,
  hutX: -232,
  hutZ: -39.5,
  clumpRows: 4,
  clumpCols: 6,
  harvestReachMeters: 3.65,
  regrowSec: 18,
  payoutNormal: 800,
  payoutGood: 1000,
  payoutPerfect: 1200,
  goodWindowHalf: 0.22, // cursor 0.28..0.72
  perfectWindowHalf: 0.085, // cursor 0.415..0.585
} as const;

export function riceFieldBridgeDeckHeightAt(x: number): number {
  const { rampEastX, spanStartX, spanEndX, rampWestX, deckY } = RICE_FIELD_BRIDGE_LAYOUT;
  if (x <= spanStartX && x >= spanEndX) {
    return deckY;
  }
  if (x > spanStartX && x <= rampEastX) {
    const t = Math.max(0, Math.min(1, (rampEastX - x) / (rampEastX - spanStartX)));
    return deckY * t * t * (3 - 2 * t);
  }
  if (x < spanEndX && x >= rampWestX) {
    const t = Math.max(0, Math.min(1, (x - rampWestX) / (spanEndX - rampWestX)));
    return deckY * t * t * (3 - 2 * t);
  }
  return 0;
}

export function isPointOnRiceFieldBridge(x: number, z: number): boolean {
  return (
    Math.abs(z - RICE_FIELD_BRIDGE_LAYOUT.centerZ) <= RICE_FIELD_BRIDGE_LAYOUT.deckWidth * 0.5 &&
    x <= RICE_FIELD_BRIDGE_LAYOUT.rampEastX &&
    x >= RICE_FIELD_BRIDGE_LAYOUT.rampWestX
  );
}

export function isPointInRiceFieldWorkZone(x: number, z: number, margin = 0): boolean {
  const Z = RICE_FIELD_ZONE_LAYOUT;
  return (
    x >= Z.minX - margin &&
    x <= Z.maxX + margin &&
    z >= Z.minZ - margin &&
    z <= Z.maxZ + margin
  );
}

export interface RiceClumpNodeDef {
  id: number;
  x: number;
  z: number;
  seed: number;
}

/**
 * Generates 24 deterministic harvestable Golden Rice Clumps arranged across 4 terraced
 * paddy rows inside RICE_FIELD_ZONE_LAYOUT with clear walking lanes along the center
 * entrance walkway and earthen bunds (คันนา).
 */
export function generateRiceClumpPositions(): RiceClumpNodeDef[] {
  const clumps: RiceClumpNodeDef[] = [];
  const xs = [-260, -249, -238.5, -225.5, -214.5, -203.5];
  const zs = [3.5, -6.5, -18.5, -29.5];
  let id = 0;
  for (let r = 0; r < zs.length; r++) {
    for (let c = 0; c < xs.length; c++) {
      const jitterX = Math.sin((id + 1) * 3.17) * 1.1;
      const jitterZ = Math.cos((id + 1) * 2.41) * 0.9;
      clumps.push({
        id,
        x: Number((xs[c] + jitterX).toFixed(2)),
        z: Number((zs[r] + jitterZ).toFixed(2)),
        seed: ((id * 73 + 19) % 100) / 100,
      });
      id++;
    }
  }
  return clumps;
}

export interface RiceHarvestCutResult {
  grade: RiceHarvestGrade;
  payout: number;
  nextCombo: number;
}

/**
 * Evaluates a sickle swing against the oscillating timing cursor [0..1].
 * Delivers high-yield farm payouts ($800 normal, $1,000 good, $1,200 perfect sweet spot).
 */
export function evaluateRiceHarvestTiming(
  cursor01: number,
  currentCombo: number,
): RiceHarvestCutResult {
  const safeCursor = Number.isFinite(cursor01) ? Math.max(0, Math.min(1, cursor01)) : 0.5;
  const distFromCenter = Math.abs(safeCursor - 0.5);
  const baseCombo = Number.isFinite(currentCombo) ? Math.max(0, Math.floor(currentCombo)) : 0;

  if (distFromCenter <= RICE_FIELD_ZONE_LAYOUT.perfectWindowHalf) {
    return {
      grade: 'perfect',
      payout: RICE_FIELD_ZONE_LAYOUT.payoutPerfect,
      nextCombo: baseCombo + 1,
    };
  }
  if (distFromCenter <= RICE_FIELD_ZONE_LAYOUT.goodWindowHalf) {
    return {
      grade: 'good',
      payout: RICE_FIELD_ZONE_LAYOUT.payoutGood,
      nextCombo: baseCombo + 1,
    };
  }
  return {
    grade: 'normal',
    payout: RICE_FIELD_ZONE_LAYOUT.payoutNormal,
    nextCombo: 0,
  };
}

/**
 * Builds the Part-Time Shift Summary payload when a player walks out of the Rice Field Work Zone.
 * Returns null if no rice was harvested during the visit (avoids noisy popups when just passing by).
 */
export function computeRiceFieldShiftSummary(session: {
  harvestedCount: number;
  sessionEarnings: number;
  perfectHits: number;
  maxCombo: number;
  durationSec: number;
}): RiceFieldShiftSummary | null {
  const harvestedCount = Math.max(0, Math.floor(session.harvestedCount || 0));
  const totalEarnings = Math.max(0, Math.round(session.sessionEarnings || 0));
  if (harvestedCount <= 0 || totalEarnings <= 0) {
    return null;
  }
  return {
    harvestedCount,
    totalEarnings,
    perfectHits: Math.max(0, Math.floor(session.perfectHits || 0)),
    maxCombo: Math.max(0, Math.floor(session.maxCombo || 0)),
    durationSec: Math.max(1, Math.round(session.durationSec || 1)),
  };
}

/**
 * Validates that creating/building a speaker (single unit or 1-4 unit batch)
 * stays strictly inside the Speaker Warehouse Build Zone (WAREHOUSE_BUILD_ZONE).
 */
export function validateWarehouseSpeakerBuildPlacement(
  x: number,
  z: number,
  catalogId?: string,
  batchQty = 1,
  rotY = 0,
): {
  ok: boolean;
  inZone: boolean;
  positions: Array<{ x: number; z: number }>;
  reason?: string;
} {
  const safeQty = Math.max(1, Math.min(4, Math.floor(batchQty || 1)));
  const item = catalogId ? getCatalogItem(catalogId) : undefined;
  const width = item ? item.size[0] : 0.75;
  const spacing = Math.max(0.65, width + 0.1);
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  const positions: Array<{ x: number; z: number }> = [];
  let allInside = true;
  for (let i = 0; i < safeQty; i++) {
    const offset = (i - (safeQty - 1) * 0.5) * spacing;
    const px = Number((x + offset * cosR).toFixed(3));
    const pz = Number((z - offset * sinR).toFixed(3));
    positions.push({ x: px, z: pz });
    if (!isPointInWarehouseBuildZone(px, pz)) {
      allInside = false;
    }
  }

  if (!allInside) {
    return {
      ok: false,
      inZone: false,
      positions,
      reason: 'ต้องสร้างและวางลำโพงให้ถูกต้องภายในโซนสร้างลำโพง (กรอบสีแดง) ในโกดังสร้างลำโพงเท่านั้น!',
    };
  }

  return {
    ok: true,
    inZone: true,
    positions,
  };
}

export function validateWorldSpeakerPlacement(params: {
  x: number;
  z: number;
  catalogId?: string;
  batchQty?: number;
  rotY?: number;
  restrictToBuildZone?: boolean;
}): {
  ok: boolean;
  errorKey?: 'outOfBuildZonePlaceWarning' | 'warehouseFrontYardNoPlaceWarning';
  reason?: string;
} {
  if (params.restrictToBuildZone) {
    const buildRes = validateWarehouseSpeakerBuildPlacement(
      params.x,
      params.z,
      params.catalogId,
      params.batchQty ?? 1,
      params.rotY ?? 0,
    );
    if (!buildRes.ok) {
      return {
        ok: false,
        errorKey: 'outOfBuildZonePlaceWarning',
        reason: buildRes.reason,
      };
    }
    return { ok: true };
  }
  if (isPointInWarehouseFrontYard(params.x, params.z)) {
    return {
      ok: false,
      errorKey: 'warehouseFrontYardNoPlaceWarning',
      reason: 'ห้ามวางลำโพงในโซนหน้าโกดังสร้างลำโพง! กรุณาเดินออกไปนอกเขตโกดังเพื่อวาง',
    };
  }
  return { ok: true };
}

export function validateCharacterSlotWorldPlacement(
  slotData: CharacterInventorySlotData | null | undefined,
  targetPos: { x: number; z: number; rotY: number },
): {
  ok: boolean;
  errorKey?: 'warehouseFrontYardNoPlaceWarning';
  reason?: string;
} {
  if (isPointInWarehouseFrontYard(targetPos.x, targetPos.z)) {
    return {
      ok: false,
      errorKey: 'warehouseFrontYardNoPlaceWarning',
      reason: 'ห้ามวางลำโพงในโซนหน้าโกดังสร้างลำโพง! กรุณาเดินออกไปนอกเขตโกดังเพื่อวาง',
    };
  }
  if (slotData?.nodes?.length) {
    const cosR = Math.cos(targetPos.rotY);
    const sinR = Math.sin(targetPos.rotY);
    for (const node of slotData.nodes) {
      const rotX = node.dx * cosR + node.dz * sinR;
      const rotZ = -node.dx * sinR + node.dz * cosR;
      const wx = targetPos.x + rotX;
      const wz = targetPos.z + rotZ;
      if (isPointInWarehouseFrontYard(wx, wz)) {
        return {
          ok: false,
          errorKey: 'warehouseFrontYardNoPlaceWarning',
          reason: 'ห้ามวางลำโพงในโซนหน้าโกดังสร้างลำโพง! กรุณาเดินออกไปนอกเขตโกดังเพื่อวาง',
        };
      }
    }
  }
  return { ok: true };
}

export function applyUpdateDraftCatalogAmpBands(
  draftSpeakers: PlacedSpeaker[],
  catalogId: string,
  clickedBand: AmpBand,
): { draftSpeakers: PlacedSpeaker[]; nextBands: AmpBand[] } {
  const sample = draftSpeakers.find((sp) => sp.catalogId === catalogId);
  const currentBands = sanitizeAmpBands(sample?.ampBands, catalogId);
  const nextBands = toggleAmpBandSelection(currentBands, clickedBand);
  const nextDrafts = draftSpeakers.map((sp) =>
    sp.catalogId === catalogId ? { ...sp, ampBands: [...nextBands] } : sp,
  );
  return { draftSpeakers: nextDrafts, nextBands };
}

/**
 * Stages 1-4 draft build speakers strictly inside WAREHOUSE_BUILD_ZONE prior to checkout payment.
 */
export function createDraftBuildSpeakers(
  catalogId: string,
  anchorPos: { x: number; y: number; z: number; rotY: number },
  batchQty = 1,
  ownerId = 'local',
  clientId?: string,
  ampBands?: AmpBand[],
): {
  ok: boolean;
  addedSpeakers: PlacedSpeaker[];
  reason?: string;
} {
  const item = getCatalogItem(catalogId);
  if (!item) {
    return { ok: false, addedSpeakers: [], reason: 'ไม่พบรุ่นอุปกรณ์นี้ในแคตตาล็อก' };
  }
  const check = validateWarehouseSpeakerBuildPlacement(
    anchorPos.x,
    anchorPos.z,
    catalogId,
    batchQty,
    anchorPos.rotY,
  );
  if (!check.ok) {
    return { ok: false, addedSpeakers: [], reason: check.reason };
  }

  const stamp = Date.now().toString(36);
  const isAmp = item.category === 'amp';
  const resolvedAmpBands = isAmp ? sanitizeAmpBands(ampBands, catalogId) : undefined;
  const baseElevation = Math.max(WAREHOUSE_BUILD_ZONE.floorY, anchorPos.y);

  const addedSpeakers: PlacedSpeaker[] = check.positions.map((pt, idx) => ({
    id: `draft_${stamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    catalogId,
    ownerId,
    ...(clientId ? { clientId } : {}),
    x: pt.x,
    y: Number(baseElevation.toFixed(3)),
    z: pt.z,
    rotY: anchorPos.rotY,
    ...(isAmp ? { ampBands: [...(resolvedAmpBands ?? [])] } : {}),
    isDraftBuild: true,
  }));

  return {
    ok: true,
    addedSpeakers,
  };
}

/**
 * Computes itemized price summary for all staged draft speakers inside the Speaker Build Zone.
 */
export function computeSpeakerBuildCheckoutSummary(
  draftSpeakers: PlacedSpeaker[],
  money: number,
): SpeakerBuildCheckoutSummary {
  const grouped = new Map<string, SpeakerBuildCheckoutLineItem>();
  let totalUnits = 0;
  let totalWatts = 0;
  let totalPrice = 0;
  let allInsideBuildZone = draftSpeakers.length > 0;

  for (const sp of draftSpeakers) {
    if (!isPointInWarehouseBuildZone(sp.x, sp.z)) {
      allInsideBuildZone = false;
    }
    const item = getCatalogItem(sp.catalogId);
    if (!item) continue;
    totalUnits += 1;
    totalPrice += item.price;
    const unitWatts = item.category === 'amp' ? 0 : item.wattage;
    totalWatts += unitWatts;

    const existing = grouped.get(item.id);
    if (existing) {
      existing.quantity += 1;
      existing.lineTotal += item.price;
      existing.totalWatts += unitWatts;
    } else {
      grouped.set(item.id, {
        catalogId: item.id,
        name: item.name,
        thaiName: item.thaiName,
        category: item.category,
        ...(item.category === 'amp' ? { ampBands: sanitizeAmpBands(sp.ampBands, item.id) } : {}),
        quantity: 1,
        unitPrice: item.price,
        lineTotal: item.price,
        unitWatts,
        totalWatts: unitWatts,
        accentHex: item.accentHex,
        referenceImage: item.referenceImage,
      });
    }
  }

  const remainingMoney = money - totalPrice;
  return {
    items: Array.from(grouped.values()),
    totalUnits,
    totalWatts,
    totalPrice,
    affordable: totalUnits > 0 && money >= totalPrice,
    remainingMoney,
    allInsideBuildZone,
  };
}

/**
 * Finalizes speaker build purchase inside the Speaker Build Zone:
 * - Verifies all staged units are inside WAREHOUSE_BUILD_ZONE
 * - Deducts totalPrice from wallet
 * - Stores purchased equipment into Backpack (inventory items or Hotbar slot 1-4) or places permanently on floor
 */
export function applySpeakerBuildCheckoutToBackpack(params: {
  money: number;
  inventory: InventoryMap;
  characterSlots: CharacterSlotsMap;
  speakers: PlacedSpeaker[];
  cables: CableConnection[];
  draftSpeakers: PlacedSpeaker[];
  draftCables?: CableConnection[];
  destination: SpeakerBuildCheckoutDestination;
  targetSlot?: CharacterSlotNumber;
  ownerId?: string;
  clientId?: string;
}): {
  ok: boolean;
  money: number;
  inventory: InventoryMap;
  characterSlots: CharacterSlotsMap;
  speakers: PlacedSpeaker[];
  cables: CableConnection[];
  draftSpeakers: PlacedSpeaker[];
  draftCables: CableConnection[];
  addedSpeakers: PlacedSpeaker[];
  addedCables: CableConnection[];
  summary: SpeakerBuildCheckoutSummary;
  packedSlot?: CharacterSlotNumber;
  reason?: string;
} {
  const {
    money,
    inventory,
    characterSlots,
    speakers,
    cables,
    draftSpeakers,
    draftCables = [],
    destination,
    targetSlot = 1,
    ownerId = 'local',
    clientId,
  } = params;

  const summary = computeSpeakerBuildCheckoutSummary(draftSpeakers, money);
  if (draftSpeakers.length === 0 || summary.totalUnits === 0) {
    return {
      ok: false,
      money,
      inventory,
      characterSlots,
      speakers,
      cables,
      draftSpeakers,
      draftCables,
      addedSpeakers: [],
      addedCables: [],
      summary,
      reason: 'ยังไม่มีลำโพงที่วางสร้างในโซนสำหรับสรุปราคา',
    };
  }

  if (!summary.allInsideBuildZone) {
    return {
      ok: false,
      money,
      inventory,
      characterSlots,
      speakers,
      cables,
      draftSpeakers,
      draftCables,
      addedSpeakers: [],
      addedCables: [],
      summary,
      reason: 'พบลำโพงที่วางนอกโซนสร้างลำโพง! กรุณาวางให้ถูกต้องในกรอบสีแดงก่อนชำระเงิน',
    };
  }

  if (money < summary.totalPrice) {
    return {
      ok: false,
      money,
      inventory,
      characterSlots,
      speakers,
      cables,
      draftSpeakers,
      draftCables,
      addedSpeakers: [],
      addedCables: [],
      summary,
      reason: `เงินไม่เพียงพอ (ต้องจ่าย $${summary.totalPrice.toLocaleString()})`,
    };
  }

  const nextMoney = money - summary.totalPrice;

  if (destination === 'backpack_items') {
    const nextInv = { ...inventory };
    for (const line of summary.items) {
      nextInv[line.catalogId] = (nextInv[line.catalogId] ?? 0) + line.quantity;
    }
    return {
      ok: true,
      money: nextMoney,
      inventory: nextInv,
      characterSlots,
      speakers,
      cables,
      draftSpeakers: [],
      draftCables: [],
      addedSpeakers: [],
      addedCables: [],
      summary,
    };
  }

  if (destination === 'backpack_slot') {
    const normalizedDrafts: PlacedSpeaker[] = draftSpeakers.map((s) => ({
      ...s,
      ownerId,
      ...(clientId ? { clientId } : {}),
      isDraftBuild: false,
    }));
    const slotRes = saveRigToCharacterSlot(
      characterSlots,
      targetSlot,
      normalizedDrafts,
      draftCables,
      {
        packFromBuildZone: true,
        packAllOwned: true,
        ownerId,
        clientId,
      },
    );
    if (!slotRes.ok || !slotRes.saved) {
      return {
        ok: false,
        money,
        inventory,
        characterSlots,
        speakers,
        cables,
        draftSpeakers,
        draftCables,
        addedSpeakers: [],
        addedCables: [],
        summary,
        reason: slotRes.reason || 'ไม่สามารถบันทึกชุดเข้าแบล็คแพคได้',
      };
    }
    return {
      ok: true,
      money: nextMoney,
      inventory,
      characterSlots: slotRes.slots,
      speakers,
      cables,
      draftSpeakers: [],
      draftCables: [],
      addedSpeakers: [],
      addedCables: [],
      summary,
      packedSlot: targetSlot,
    };
  }

  // 'keep_placed': finalize staged speakers onto the warehouse floor as permanent owned units
  const stamp = Date.now().toString(36);
  const idMap = new Map<string, string>();
  const finalizedSpeakers: PlacedSpeaker[] = draftSpeakers.map((s, idx) => {
    const newId = `sp_built_${stamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
    idMap.set(s.id, newId);
    const { isDraftBuild: _discard, ...rest } = s;
    return {
      ...rest,
      id: newId,
      ownerId,
      ...(clientId ? { clientId } : {}),
    };
  });
  const finalizedCables: CableConnection[] = [];
  for (const c of draftCables) {
    const fromId = idMap.get(c.fromId);
    const toId = idMap.get(c.toId);
    if (fromId && toId && fromId !== toId) {
      finalizedCables.push({
        id: `cab_${fromId}_${toId}`,
        fromId,
        toId,
        ownerId,
      });
    }
  }

  return {
    ok: true,
    money: nextMoney,
    inventory,
    characterSlots,
    speakers: [...speakers, ...finalizedSpeakers],
    cables: [...cables, ...finalizedCables],
    draftSpeakers: [],
    draftCables: [],
    addedSpeakers: finalizedSpeakers,
    addedCables: finalizedCables,
    summary,
  };
}

export function getNextMusicTrack(
  currentTrackId: string,
  category: MusicCategory | 'all',
  query = '',
): MusicTrackItem {
  const list = filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, category, query);
  if (list.length === 0) return MUSIC_TRACKS[0];
  const idx = list.findIndex((t) => t.id === currentTrackId);
  if (idx === -1) return list[0];
  return list[(idx + 1) % list.length];
}

export function getPrevMusicTrack(
  currentTrackId: string,
  category: MusicCategory | 'all',
  query = '',
): MusicTrackItem {
  const list = filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, category, query);
  if (list.length === 0) return MUSIC_TRACKS[0];
  const idx = list.findIndex((t) => t.id === currentTrackId);
  if (idx === -1) return list[list.length - 1];
  return list[(idx - 1 + list.length) % list.length];
}

// ============================================================================
// CHRISTMAS & DECEMBER SNOW FESTIVAL + ICE SKATING + VILLAGE WINTER + SNOW SWEEPER
// ============================================================================

export type ChristmasHolidayPhase =
  | 'off'
  | 'christmas_festival'
  | 'christmas_eve'
  | 'christmas_day';

export interface ChristmasHolidayState {
  isHolidayActive: boolean;
  snowActive: boolean;
  skatersActive: boolean;
  villageWinterActive: boolean;
  phase: ChristmasHolidayPhase;
}

/**
 * Automatically detects the Christmas & Winter Snow Festival every December (Dec 1-31):
 * - Dec 24: Christmas Eve ('christmas_eve')
 * - Dec 25: Christmas Day ('christmas_day')
 * - Rest of December (including launch): Christmas Snow Festival ('christmas_festival')
 * Supports optional URL `?holiday=christmas|eve|day|off` override for deterministic testing.
 */
export function getChristmasHolidayState(
  now: Date = new Date(),
  overrideParam?: string | null,
): ChristmasHolidayState {
  const ov = (overrideParam ?? '').trim().toLowerCase();
  if (ov === 'off' || ov === '0' || ov === 'false') {
    return {
      isHolidayActive: false,
      snowActive: false,
      skatersActive: false,
      villageWinterActive: false,
      phase: 'off',
    };
  }
  if (ov === 'day' || ov === 'christmas_day' || ov === '25') {
    return {
      isHolidayActive: true,
      snowActive: true,
      skatersActive: true,
      villageWinterActive: true,
      phase: 'christmas_day',
    };
  }
  if (ov === 'eve' || ov === 'christmas_eve' || ov === '24') {
    return {
      isHolidayActive: true,
      snowActive: true,
      skatersActive: true,
      villageWinterActive: true,
      phase: 'christmas_eve',
    };
  }
  if (ov === '1' || ov === 'true' || ov === 'christmas' || ov === 'snow') {
    return {
      isHolidayActive: true,
      snowActive: true,
      skatersActive: true,
      villageWinterActive: true,
      phase: 'christmas_festival',
    };
  }

  const month = now.getMonth(); // 11 = December
  const day = now.getDate();
  if (month !== 11) {
    return {
      isHolidayActive: false,
      snowActive: false,
      skatersActive: false,
      villageWinterActive: false,
      phase: 'off',
    };
  }

  const phase: ChristmasHolidayPhase =
    day === 25 ? 'christmas_day' : day === 24 ? 'christmas_eve' : 'christmas_festival';
  return {
    isHolidayActive: true,
    snowActive: true,
    skatersActive: true,
    villageWinterActive: true,
    phase,
  };
}

export const BEACH_ICE_RINK_LAYOUT = {
  centerX: 16,
  centerZ: 256,
  radiusX: 34,
  radiusZ: 18,
  surfaceY: -0.62,
  islandX: 16,
  islandZ: 237,
  islandW: 9.2,
  islandD: 6.4,
  deckTopY: -0.46,
  parkedJetSkiSpots: [
    { x: -16, z: 224.5, rotY: 0.42 },
    { x: -10, z: 225.2, rotY: 0.16 },
    { x: -4, z: 224.8, rotY: -0.22 },
  ] as const,
} as const;

export interface IceSkaterPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
  bankRoll: number;
  stridePhase: number;
  armSwing: number;
  speed: number;
}

/**
 * Smooth figure-8 / elliptical ice skating glide trajectories for the 3 Jet Ski riders
 * on the frozen sea-ice rink off the southern beach during the Christmas Snow Festival.
 */
export function computeIceSkaterPose(
  timeSec: number,
  riderIndex: number,
): IceSkaterPose {
  const safeT = Number.isFinite(timeSec) ? timeSec : 0;
  const idx = ((riderIndex % 3) + 3) % 3;
  const phaseOff = idx * ((Math.PI * 2) / 3);
  const omega = idx === 1 ? -0.44 : 0.38 + idx * 0.04;
  const theta = safeT * omega + phaseOff;
  const dtStep = 0.05;
  const thetaNext = (safeT + dtStep) * omega + phaseOff;

  const sampleRink = (ang: number) => {
    const L = BEACH_ICE_RINK_LAYOUT;
    const rx = idx === 0 ? 17.5 : idx === 1 ? 22.0 : 14.5;
    const rz = idx === 0 ? 10.2 : idx === 1 ? 12.0 : 8.8;
    // Avoid overlapping the central Christmas tree island at z = 237 by orbiting around centerZ = 258
    const ox = L.centerX + Math.sin(ang) * rx + Math.sin(ang * 2) * 3.4;
    const oz = L.centerZ + 4 + Math.cos(ang) * rz;
    return { x: ox, z: oz };
  };

  const p0 = sampleRink(theta);
  const p1 = sampleRink(thetaNext);
  const dx = p1.x - p0.x;
  const dz = p1.z - p0.z;
  const speed = Math.hypot(dx, dz) / dtStep;
  const rotY = Math.atan2(dx, dz);
  const stridePhase = safeT * 3.8 + idx * 1.9;
  const bankRoll = Math.sin(stridePhase * 0.5) * 0.14 + (idx === 1 ? -0.06 : 0.06);
  const armSwing = Math.sin(stridePhase) * 0.52;

  return {
    x: Number(p0.x.toFixed(3)),
    y: BEACH_ICE_RINK_LAYOUT.surfaceY,
    z: Number(p0.z.toFixed(3)),
    rotY: Number(rotY.toFixed(4)),
    bankRoll: Number(bankRoll.toFixed(4)),
    stridePhase: Number(stridePhase.toFixed(4)),
    armSwing: Number(armSwing.toFixed(4)),
    speed: Number(speed.toFixed(2)),
  };
}

export type VillageWinterActionState =
  | 'sweep'
  | 'throw'
  | 'dodge'
  | 'slide'
  | 'enter_house'
  | 'indoors'
  | 'exit_house';

export interface VillageWinterNpcSpec {
  id: string;
  name: string;
  isChild: boolean;
  scale: number;
  baseX: number;
  baseZ: number;
  friendX: number;
  friendZ: number;
  doorX: number;
  doorZ: number;
  porchY: number;
  hairStyle: 'ponytail' | 'twin_buns' | 'spiky' | 'bob' | 'beanie' | 'earmuffs';
  jacketHex: number;
  scarfHex: number;
  pantsHex: number;
  hairHex: number;
  skinHex: number;
  phaseOffset: number;
}

export const VILLAGE_WINTER_NPC_SPECS: readonly VillageWinterNpcSpec[] = [
  {
    id: 'vw_kid_1',
    name: 'น้องต้นกล้า',
    isChild: true,
    scale: 0.74,
    baseX: -99.5,
    baseZ: -408.2,
    friendX: -94.0,
    friendZ: -405.5,
    doorX: -104.0,
    doorZ: -414.2,
    porchY: 1.65,
    hairStyle: 'beanie',
    jacketHex: 0xef4444,
    scarfHex: 0xfef08a,
    pantsHex: 0x1e293b,
    hairHex: 0x1c1917,
    skinHex: 0xe6ad8a,
    phaseOffset: 0,
  },
  {
    id: 'vw_kid_2',
    name: 'น้องมะลิ',
    isChild: true,
    scale: 0.72,
    baseX: -93.8,
    baseZ: -404.8,
    friendX: -99.5,
    friendZ: -408.2,
    doorX: -76.0,
    doorZ: -415.8,
    porchY: 1.5,
    hairStyle: 'twin_buns',
    jacketHex: 0xec4899,
    scarfHex: 0xf8fafc,
    pantsHex: 0x334155,
    hairHex: 0x261a16,
    skinHex: 0xf1c2a5,
    phaseOffset: 9.5,
  },
  {
    id: 'vw_kid_3',
    name: 'น้องใบบัว',
    isChild: true,
    scale: 0.76,
    baseX: -85.5,
    baseZ: -386.0,
    friendX: -80.0,
    friendZ: -383.0,
    doorX: -75.0,
    doorZ: -376.5,
    porchY: 1.45,
    hairStyle: 'earmuffs',
    jacketHex: 0x0ea5e9,
    scarfHex: 0xf97316,
    pantsHex: 0x1e3a8a,
    hairHex: 0x18181b,
    skinHex: 0xdca07c,
    phaseOffset: 17.2,
  },
  {
    id: 'vw_adult_1',
    name: 'พี่ชัย',
    isChild: false,
    scale: 1.0,
    baseX: -80.0,
    baseZ: -383.2,
    friendX: -85.5,
    friendZ: -386.0,
    doorX: -106.0,
    doorZ: -376.8,
    porchY: 1.7,
    hairStyle: 'spiky',
    jacketHex: 0x15803d,
    scarfHex: 0xdc2626,
    pantsHex: 0x0f172a,
    hairHex: 0x111827,
    skinHex: 0xc98a64,
    phaseOffset: 4.8,
  },
  {
    id: 'vw_adult_2',
    name: 'พี่นุ่น',
    isChild: false,
    scale: 0.96,
    baseX: -90.2,
    baseZ: -391.4,
    friendX: -95.4,
    friendZ: -395.2,
    doorX: -76.0,
    doorZ: -415.8,
    porchY: 1.5,
    hairStyle: 'ponytail',
    jacketHex: 0xf59e0b,
    scarfHex: 0x7c3aed,
    pantsHex: 0x1e293b,
    hairHex: 0x2a1d17,
    skinHex: 0xebb796,
    phaseOffset: 13.4,
  },
  {
    id: 'vw_adult_3',
    name: 'ลุงสมชาย',
    isChild: false,
    scale: 1.02,
    baseX: -95.4,
    baseZ: -395.4,
    friendX: -90.2,
    friendZ: -391.4,
    doorX: -104.0,
    doorZ: -414.2,
    porchY: 1.65,
    hairStyle: 'bob',
    jacketHex: 0x2563eb,
    scarfHex: 0xfacc15,
    pantsHex: 0x18181b,
    hairHex: 0x475569,
    skinHex: 0xd1936e,
    phaseOffset: 22.0,
  },
];

export interface VillageWinterActivityPose {
  action: VillageWinterActionState;
  x: number;
  y: number;
  z: number;
  rotY: number;
  visible: boolean;
  showBroom: boolean;
  showHeldSnowball: boolean;
  snowballFlying: boolean;
  snowballX: number;
  snowballY: number;
  snowballZ: number;
  sweepPileScale: number;
  sweepPhase: number;
  armThrowBlend: number;
  dodgeLeanZ: number;
  crouchY: number;
  slideTiltX: number;
  walkCyclePhase: number;
}

/**
 * Pure multi-stage winter village villager animation state machine (28s cycle):
 * 0-7s: Sweep snow on ground into a snowball pile
 * 7-11s: Scoop & throw parabolic snowball at friend
 * 11-15s: Dodge incoming snowball sideways + crouch
 * 15-19.5s: Playful snow slide forward & back
 * 19.5-22.5s: Climb house porch stairs and enter house
 * 22.5-25s: Warm up indoors
 * 25-28s: Exit house down stairs back into yard
 */
export function computeVillageWinterActivityPose(
  elapsedSec: number,
  npcIndex: number,
): VillageWinterActivityPose {
  const safeT = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const spec = VILLAGE_WINTER_NPC_SPECS[((npcIndex % VILLAGE_WINTER_NPC_SPECS.length) + VILLAGE_WINTER_NPC_SPECS.length) % VILLAGE_WINTER_NPC_SPECS.length];
  const cycleLen = 28;
  const t = (((safeT + spec.phaseOffset) % cycleLen) + cycleLen) % cycleLen;

  const baseY = groundHeightAt(spec.baseX, spec.baseZ);
  const doorBaseY = groundHeightAt(spec.doorX, spec.doorZ);
  const dirToFriendAngle = Math.atan2(spec.friendX - spec.baseX, spec.friendZ - spec.baseZ);
  const fdx = spec.friendX - spec.baseX;
  const fdz = spec.friendZ - spec.baseZ;
  const fLen = Math.max(0.01, Math.hypot(fdx, fdz));
  const ux = fdx / fLen;
  const uz = fdz / fLen;
  const perpX = -uz;
  const perpZ = ux;

  let action: VillageWinterActionState = 'sweep';
  let x = spec.baseX;
  let y = baseY;
  let z = spec.baseZ;
  let rotY = dirToFriendAngle;
  let visible = true;
  let showBroom = false;
  let showHeldSnowball = false;
  let snowballFlying = false;
  let snowballX = spec.baseX;
  let snowballY = baseY + 1.0;
  let snowballZ = spec.baseZ;
  let sweepPileScale = 0.45;
  let sweepPhase = 0;
  let armThrowBlend = 0;
  let dodgeLeanZ = 0;
  let crouchY = 0;
  let slideTiltX = 0;
  let walkCyclePhase = 0;

  if (t < 7.0) {
    action = 'sweep';
    const u = t / 7.0;
    showBroom = true;
    sweepPhase = t * 5.2;
    sweepPileScale = 0.35 + u * 0.78;
    // Sweep side-to-side cleanly behind the forward-offset pile
    x = spec.baseX + perpX * Math.sin(sweepPhase * 0.5) * 0.32;
    z = spec.baseZ + perpZ * Math.sin(sweepPhase * 0.5) * 0.32;
    y = groundHeightAt(x, z);
    walkCyclePhase = t * 2.2;
  } else if (t < 11.0) {
    action = 'throw';
    const u = (t - 7.0) / 4.0;
    sweepPileScale = Math.max(0.35, 1.13 - u * 0.7);
    if (u < 0.38) {
      // Scoop snowball from pile
      crouchY = -0.18 * Math.sin((u / 0.38) * Math.PI);
      showHeldSnowball = true;
      armThrowBlend = 0.15;
    } else if (u < 0.58) {
      // Windup & release
      showHeldSnowball = true;
      armThrowBlend = (u - 0.38) / 0.2;
    } else {
      // Parabolic snowball flight toward friend
      const f = (u - 0.58) / 0.42;
      armThrowBlend = Math.max(0, 1 - f * 2);
      snowballFlying = true;
      const startX = spec.baseX + ux * 0.4;
      const startZ = spec.baseZ + uz * 0.4;
      const startY = baseY + 1.35 * spec.scale;
      const endY = groundHeightAt(spec.friendX, spec.friendZ) + 0.95;
      snowballX = startX + (spec.friendX - startX) * f;
      snowballZ = startZ + (spec.friendZ - startZ) * f;
      snowballY = startY + (endY - startY) * f + Math.sin(f * Math.PI) * 1.95;
    }
  } else if (t < 15.0) {
    action = 'dodge';
    const u = (t - 11.0) / 4.0;
    const dodgePulse = Math.sin(u * Math.PI);
    x = spec.baseX + perpX * (0.95 * dodgePulse);
    z = spec.baseZ + perpZ * (0.95 * dodgePulse);
    y = groundHeightAt(x, z);
    crouchY = -0.26 * dodgePulse;
    dodgeLeanZ = 0.42 * dodgePulse;
    walkCyclePhase = t * 6.0;
  } else if (t < 19.5) {
    action = 'slide';
    const u = (t - 15.0) / 4.5;
    const glide = u < 0.6 ? smoothstep01(u / 0.6) : 1 - smoothstep01((u - 0.6) / 0.4);
    const slideDist = 2.6 * glide;
    x = spec.baseX + ux * slideDist;
    z = spec.baseZ + uz * slideDist;
    y = groundHeightAt(x, z);
    rotY = u < 0.6 ? dirToFriendAngle : dirToFriendAngle + Math.PI;
    slideTiltX = u < 0.6 ? 0.24 * Math.sin((u / 0.6) * Math.PI) : 0;
    walkCyclePhase = u < 0.6 ? 0.2 : t * 7.5;
  } else if (t < 22.5) {
    action = 'enter_house';
    const u = (t - 19.5) / 3.0;
    const s = smoothstep01(u);
    x = spec.baseX + (spec.doorX - spec.baseX) * s;
    z = spec.baseZ + (spec.doorZ - spec.baseZ) * s;
    const gAtCur = groundHeightAt(x, z);
    // Climb porch stairs cleanly over final 35%
    const climb = s > 0.65 ? (s - 0.65) / 0.35 : 0;
    y = gAtCur + climb * (spec.porchY * 0.85);
    rotY = Math.atan2(spec.doorX - spec.baseX, spec.doorZ - spec.baseZ);
    walkCyclePhase = t * 8.2;
  } else if (t < 25.0) {
    action = 'indoors';
    visible = false;
    x = spec.doorX;
    z = spec.doorZ;
    y = doorBaseY + spec.porchY;
  } else {
    action = 'exit_house';
    const u = (t - 25.0) / 3.0;
    const s = smoothstep01(u);
    x = spec.doorX + (spec.baseX - spec.doorX) * s;
    z = spec.doorZ + (spec.baseZ - spec.doorZ) * s;
    const gAtCur = groundHeightAt(x, z);
    const climbDown = s < 0.35 ? 1 - s / 0.35 : 0;
    y = gAtCur + climbDown * (spec.porchY * 0.85);
    rotY = Math.atan2(spec.baseX - spec.doorX, spec.baseZ - spec.doorZ);
    walkCyclePhase = t * 8.2;
  }

  return {
    action,
    x: Number(x.toFixed(3)),
    y: Number(y.toFixed(3)),
    z: Number(z.toFixed(3)),
    rotY: Number(rotY.toFixed(4)),
    visible,
    showBroom,
    showHeldSnowball,
    snowballFlying,
    snowballX: Number(snowballX.toFixed(3)),
    snowballY: Number(snowballY.toFixed(3)),
    snowballZ: Number(snowballZ.toFixed(3)),
    sweepPileScale: Number(sweepPileScale.toFixed(3)),
    sweepPhase: Number(sweepPhase.toFixed(3)),
    armThrowBlend: Number(armThrowBlend.toFixed(3)),
    dodgeLeanZ: Number(dodgeLeanZ.toFixed(3)),
    crouchY: Number(crouchY.toFixed(3)),
    slideTiltX: Number(slideTiltX.toFixed(3)),
    walkCyclePhase: Number(walkCyclePhase.toFixed(3)),
  };
}

export interface SnowSweeperRoadPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  steerAngle: number;
  brushSpin: number;
  wheelSpin: number;
  beaconPhase: number;
  isSweeping: boolean;
}

const SNOW_SWEEPER_WAYPOINTS: ReadonlyArray<[number, number]> = (() => {
  const pts: Array<[number, number]> = [];
  // 1. Southbound along Wat Road (right-hand lane +1.4m West/East calibrated cleanly) from Wat Na Khok z = -376 down to Yard Cross z = 15
  for (let z = -376; z <= 15; z += 18) {
    pts.push([Number((watRoadCenterX(z) - 1.35).toFixed(2)), z]);
  }
  // 2. Continue Southbound down Beach Road from z = 15 to Coastal Highway z = 176
  for (let z = 32; z <= 176; z += 18) {
    pts.push([Number((beachRoadCenterX(z) - 1.25).toFixed(2)), z]);
  }
  // 3. Coastal turnaround onto Northbound lane (+1.35m East)
  const coastalX = beachRoadCenterX(182);
  pts.push([Number((coastalX + 1.8).toFixed(2)), 183.5]);
  pts.push([Number((coastalX + 3.4).toFixed(2)), 180.5]);
  // 4. Northbound up Beach Road back to z = 15
  for (let z = 162; z >= 15; z -= 18) {
    pts.push([Number((beachRoadCenterX(z) + 1.35).toFixed(2)), z]);
  }
  // 5. Northbound up Wat Road across Canal Bridge 1 & Canal Bridge 2 -> Road Tunnel junction -> Wat Na Khok
  for (let z = -6; z >= -376; z -= 18) {
    pts.push([Number((watRoadCenterX(z) + 1.35).toFixed(2)), z]);
  }
  // 6. Wide smooth turnaround loop at Wat Na Khok roadside apron z = -390
  const watTopX = watRoadCenterX(-390);
  pts.push([Number((watTopX + 2.8).toFixed(2)), -388]);
  pts.push([Number((watTopX - 2.6).toFixed(2)), -389]);
  return pts;
})();

const SNOW_SWEEPER_SEG_LENGTHS: readonly number[] = (() => {
  const lens: number[] = [];
  for (let i = 0; i < SNOW_SWEEPER_WAYPOINTS.length; i++) {
    const a = SNOW_SWEEPER_WAYPOINTS[i];
    const b = SNOW_SWEEPER_WAYPOINTS[(i + 1) % SNOW_SWEEPER_WAYPOINTS.length];
    lens.push(Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return lens;
})();

const SNOW_SWEEPER_TOTAL_LEN = SNOW_SWEEPER_SEG_LENGTHS.reduce((s, v) => s + v, 0);

function sampleSnowSweeperPoint(distAlong: number): { x: number; z: number } {
  let rem = ((distAlong % SNOW_SWEEPER_TOTAL_LEN) + SNOW_SWEEPER_TOTAL_LEN) % SNOW_SWEEPER_TOTAL_LEN;
  for (let i = 0; i < SNOW_SWEEPER_SEG_LENGTHS.length; i++) {
    const segLen = SNOW_SWEEPER_SEG_LENGTHS[i];
    if (rem <= segLen || i === SNOW_SWEEPER_SEG_LENGTHS.length - 1) {
      const u = segLen > 0.001 ? rem / segLen : 0;
      const a = SNOW_SWEEPER_WAYPOINTS[i];
      const b = SNOW_SWEEPER_WAYPOINTS[(i + 1) % SNOW_SWEEPER_WAYPOINTS.length];
      return {
        x: a[0] + (b[0] - a[0]) * u,
        z: a[1] + (b[1] - a[1]) * u,
      };
    }
    rem -= segLen;
  }
  return { x: SNOW_SWEEPER_WAYPOINTS[0][0], z: SNOW_SWEEPER_WAYPOINTS[0][1] };
}

function sweeperRoadElevationAt(x: number, z: number): number {
  if (isPointOnCanalBridge(x, z)) {
    return bridgeDeckHeightAt(z) + 0.065;
  }
  if (isPointOnCanal2Bridge(x, z)) {
    return bridge2DeckHeightAt(z) + 0.065;
  }
  return groundHeightAt(x, z) + 0.065;
}

/**
 * Pure closed-loop road patrol solver for the autonomous Municipal Snow-Sweeping Truck ("ขน 4582").
 * Starts mid-patrol (`effT = safeT + 32`) along the paved Wat Road / Canal Bridge corridor at ~13 m/s.
 */
export function computeSnowSweeperRoadPose(timeSec: number): SnowSweeperRoadPose {
  const safeT = Number.isFinite(timeSec) ? Math.max(0, timeSec) : 0;
  const effT = safeT + 32;
  const nominalSpeed = 13.0;
  const dist = effT * nominalSpeed;
  const p0 = sampleSnowSweeperPoint(dist);
  const pAhead = sampleSnowSweeperPoint(dist + 2.4);
  const pFurther = sampleSnowSweeperPoint(dist + 5.2);

  const dx = pAhead.x - p0.x;
  const dz = pAhead.z - p0.z;
  // Vehicle rig front (-Z) points forward when rotY = atan2(-dx, -dz)
  const rotY = Math.atan2(-dx, -dz);
  const rotNext = Math.atan2(-(pFurther.x - pAhead.x), -(pFurther.z - pAhead.z));
  let dYaw = rotNext - rotY;
  while (dYaw > Math.PI) dYaw -= Math.PI * 2;
  while (dYaw < -Math.PI) dYaw += Math.PI * 2;
  const steerAngle = Math.max(-0.42, Math.min(0.42, dYaw * 1.8));
  const y = sweeperRoadElevationAt(p0.x, p0.z);

  return {
    x: Number(p0.x.toFixed(3)),
    y: Number(y.toFixed(3)),
    z: Number(p0.z.toFixed(3)),
    rotY: Number(rotY.toFixed(4)),
    speed: nominalSpeed,
    steerAngle: Number(steerAngle.toFixed(4)),
    brushSpin: Number((effT * 10.5).toFixed(3)),
    wheelSpin: Number(((dist / 0.36)).toFixed(3)),
    beaconPhase: Number((effT * 5.6).toFixed(3)),
    isSweeping: true,
  };
}




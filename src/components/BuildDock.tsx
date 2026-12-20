import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Anchor,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  BookmarkCheck,
  Cable,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Hammer,
  Image as ImageIcon,
  Lock,
  Maximize2,
  Move,
  MoveDown,
  MoveUp,
  PackageCheck,
  Plus,
  ReceiptText,
  RotateCcw,
  RotateCw,
  Settings,
  Sliders,
  Sparkles,
  Trash2,
  X,
  Zap,
} from './Icons';
import {
  CATEGORY_LABELS,
  CHARACTER_SLOT_NUMBERS,
  CUSTOM_BASS_BOOST_PRICE,
  DEFAULT_LED_SIGN_TEXT,
  LED_SIGN_MAX_CHARS,
  REFUND_RATIO,
  SPEAKER_CATALOG,
  STOCK_BUY_QUANTITIES,
  TEAM_AUDIO_4CH_SEGMENTS,
  computeAmpUnitChannelsVu,
  computeSpeakerBuildCheckoutSummary,
  computeTeamAudio4ChLedState,
  createVuPeakHoldState,
  formatAmpBandLabel,
  getCatalogItem,
  getSpeakerEffectiveBands,
  getSpeakerLockNoticeKey,
  getTotalInventoryCount,
  isGreenRedPeakAmp,
  isSpeakerOwner,
  sanitizeLedSignMode,
  stepSingleDotPeakIndicator,
  stepVuPeakHold,
  supportsSingleDotPeakAmp,
  supportsVuPeakHold,
  type StockBuyQuantity,
} from '../game/catalog';
import { formatCategoryEnglishTag, formatStudioPrice } from '../game/warehouseBuilder';
import { TeamAudioInspectorModal } from './TeamAudioInspectorModal';
import { t, pickLangText } from '../game/i18n';
import type {
  AmpBand,
  AudioMeterSnapshot,
  CharacterSlotNumber,
  CharacterSlotsMap,
  GizmoMode,
  InventoryMap,
  LanguageCode,
  LedSignMode,
  PlacedSpeaker,
  RigPowerAmplification,
  SpawnedVehicleState,
  SpeakerCategory,
} from '../game/types';

interface BuildDockProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  money: number;
  inventory: InventoryMap;
  collapsed: boolean;
  onToggleCollapse: () => void;
  externalDockMode?: { mode: 'shop' | 'inventory'; seq: number };
  placementCatalogId: string | null;
  onBuyToInventory: (catalogId: string, quantity: number) => void;
  onSelectCatalogForPlacement: (catalogId: string | null) => void;
  onQuickPlaceAhead: (catalogId: string) => void;
  onRotatePlacement: () => void;
  characterSlots: CharacterSlotsMap;
  targetSaveSlot: CharacterSlotNumber;
  onSelectTargetSaveSlot: (slot: CharacterSlotNumber) => void;
  activePlacementSlot: CharacterSlotNumber | null;
  onSaveRigToCharacterSlot: (slot: CharacterSlotNumber, packIntoSlot: boolean) => void;
  onClearCharacterSlot?: (slot: CharacterSlotNumber) => void;
  onSelectCharacterSlotForPlacement: (slot: CharacterSlotNumber | null) => void;
  onQuickPlaceCharacterSlotAhead: (slot: CharacterSlotNumber) => void;
  placedSpeakerCount: number;
  selectedSpeaker: PlacedSpeaker | null;
  ampPower?: RigPowerAmplification;
  getMeterSnapshot?: () => AudioMeterSnapshot;
  bassBoostActive?: boolean;
  onUpdateAmpBands?: (speakerId: string, band: AmpBand) => void;
  selfId?: string;
  selfClientId?: string;
  onlinePlayerIds?: ReadonlySet<string>;
  connectSourceId: string | null;
  gizmoMode?: GizmoMode;
  onChangeGizmoMode?: (mode: GizmoMode) => void;
  onMoveSelected: (delta: { dx?: number; dy?: number; dz?: number; dRotY?: number }) => void;
  onSetSelectedTransform?: (pos: { x?: number; y?: number; z?: number; rotY?: number }) => void;
  onScaleSelected?: (scale: { scaleX?: number; scaleY?: number; scaleZ?: number }) => void;
  onUploadCinemaImage?: (speakerId: string, file: File) => void;
  onResetCinemaImage?: (speakerId: string) => void;
  onUpdateLedSign?: (speakerId: string, text: string, mode: LedSignMode) => void;
  spawnedVehicles?: SpawnedVehicleState[];
  onToggleAnchorToVehicle?: () => void;
  onToggleConnectMode: () => void;
  onReturnSelectedToInventory: () => void;
  onPackAllToInventory?: () => void;
  onSellFromInventory?: (catalogId: string, quantity?: number) => void;
  onDeleteSelected: () => void;
  onDeselect: () => void;
  customBassBoostUnlocked?: boolean;
  onBuyCustomBassBoost?: () => void;
  inSpeakerBuildZone?: boolean;
  buildCatalogId?: string | null;
  buildBatchQty?: number;
  ghostValidInZone?: boolean;
  draftSpeakers?: PlacedSpeaker[];
  onSelectCatalogForBuild?: (catalogId: string | null, qty?: number) => void;
  onQuickBuildInZone?: (catalogId: string, qty?: number) => void;
  onOpenBuildCheckout?: () => void;
  onClearDraftBuild?: () => void;
  onGoToSpeakerWarehouse?: () => void;
  onLockedBuildShopClick?: () => void;
  pendingAmpBands?: AmpBand[];
  onTogglePendingAmpBand?: (band: AmpBand) => void;
  inWarehouseFrontYard?: boolean;
  studioInspectorActive?: boolean;
  onOpenVehicleWorkshop?: () => void;
  onOpenSettings?: () => void;
  onOpenMixer?: () => void;
}

const CATEGORIES: SpeakerCategory[] = ['sub', 'mid', 'high', 'full_range', 'amp', 'other', 'decorations', 'blocks'];

export const BuildDock: React.FC<BuildDockProps> = ({
  lang = 'th',
  compactMobile = false,
  money,
  inventory,
  collapsed,
  onToggleCollapse,
  externalDockMode,
  placementCatalogId,
  onBuyToInventory,
  onSelectCatalogForPlacement,
  onQuickPlaceAhead,
  onRotatePlacement,
  characterSlots,
  targetSaveSlot,
  onSelectTargetSaveSlot,
  activePlacementSlot,
  onSaveRigToCharacterSlot,
  onClearCharacterSlot,
  onSelectCharacterSlotForPlacement,
  onQuickPlaceCharacterSlotAhead,
  placedSpeakerCount,
  selectedSpeaker,
  ampPower,
  getMeterSnapshot,
  bassBoostActive = false,
  onUpdateAmpBands,
  selfId = '',
  selfClientId = '',
  onlinePlayerIds,
  connectSourceId,
  gizmoMode = 'move',
  onChangeGizmoMode,
  onMoveSelected,
  onSetSelectedTransform,
  onScaleSelected,
  onUploadCinemaImage,
  onResetCinemaImage,
  onUpdateLedSign,
  spawnedVehicles = [],
  onToggleAnchorToVehicle,
  onToggleConnectMode,
  onReturnSelectedToInventory,
  onPackAllToInventory,
  onSellFromInventory,
  onDeleteSelected,
  onDeselect,
  customBassBoostUnlocked = false,
  onBuyCustomBassBoost,
  inSpeakerBuildZone = false,
  buildCatalogId = null,
  buildBatchQty = 1,
  ghostValidInZone = true,
  draftSpeakers = [],
  onSelectCatalogForBuild,
  onQuickBuildInZone,
  onOpenBuildCheckout,
  onClearDraftBuild,
  onGoToSpeakerWarehouse,
  onLockedBuildShopClick,
  pendingAmpBands = ['low'],
  onTogglePendingAmpBand,
  inWarehouseFrontYard = false,
  studioInspectorActive = false,
  onOpenVehicleWorkshop,
  onOpenSettings,
  onOpenMixer,
}) => {
  const [dockMode, setDockMode] = useState<'shop' | 'inventory'>(inSpeakerBuildZone ? 'shop' : 'inventory');
  const [activeCategory, setActiveCategory] = useState<SpeakerCategory>('sub');
  const [stockQty, setStockQty] = useState<StockBuyQuantity>(1);
  const [stepSize, setStepSize] = useState<number>(0.5);
  const cinemaImageInputRef = useRef<HTMLInputElement | null>(null);
  const [ledSignDraftText, setLedSignDraftText] = useState<string>(DEFAULT_LED_SIGN_TEXT);
  const [teamAudioInspectorOpen, setTeamAudioInspectorOpen] = useState(false);
  const leftVuBarRef = useRef<HTMLDivElement | null>(null);
  const rightVuBarRef = useRef<HTMLDivElement | null>(null);
  const leftPeakTickRef = useRef<HTMLSpanElement | null>(null);
  const rightPeakTickRef = useRef<HTMLSpanElement | null>(null);
  const leftClipRef = useRef<HTMLSpanElement | null>(null);
  const rightClipRef = useRef<HTMLSpanElement | null>(null);
  const fourChBarRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const fourChPeakRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null, null]);
  const fourChClipRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null, null]);
  const fourChPeakHoldRef = useRef([
    createVuPeakHoldState(),
    createVuPeakHoldState(),
    createVuPeakHoldState(),
    createVuPeakHoldState(),
  ]);
  const peakHoldStateRef = useRef({
    left: createVuPeakHoldState(),
    right: createVuPeakHoldState(),
    lastTs: 0,
  });
  const categoryListRef = useRef<HTMLDivElement | null>(null);
  const categoryDragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, pointerId: -1, startX: 0, startScrollLeft: 0, moved: false });
  const suppressCategoryClickRef = useRef(false);

  const scrollCategoriesBy = (deltaX: number) => {
    const el = categoryListRef.current;
    if (!el) return;
    el.scrollBy({ left: deltaX, behavior: 'smooth' });
  };

  const handleHorizontalWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollWidth <= el.clientWidth + 1) return;
    const dominantDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(dominantDelta) > 0) {
      el.scrollLeft += dominantDelta;
      e.stopPropagation();
    }
  };

  useEffect(() => {
    if (!inSpeakerBuildZone && dockMode === 'shop') {
      setDockMode('inventory');
    }
  }, [inSpeakerBuildZone, dockMode]);

  useEffect(() => {
    if (externalDockMode && externalDockMode.seq > 0) {
      if (externalDockMode.mode === 'shop' && !inSpeakerBuildZone) {
        setDockMode('inventory');
      } else {
        setDockMode(externalDockMode.mode);
      }
    }
  }, [externalDockMode, inSpeakerBuildZone]);

  useEffect(() => {
    if (selectedSpeaker?.catalogId === 'deco_led_marquee_sign') {
      setLedSignDraftText((selectedSpeaker.customSignText || DEFAULT_LED_SIGN_TEXT).slice(0, LED_SIGN_MAX_CHARS));
    }
  }, [selectedSpeaker?.id, selectedSpeaker?.catalogId, selectedSpeaker?.customSignText]);

  const shopItems = useMemo(
    () => SPEAKER_CATALOG.filter((item) => item.category === activeCategory),
    [activeCategory],
  );

  const inventoryItems = useMemo(
    () =>
      SPEAKER_CATALOG.filter((item) => (inventory[item.id] ?? 0) > 0).map((item) => ({
        item,
        qty: inventory[item.id] ?? 0,
      })),
    [inventory],
  );

  const totalInventoryCount = useMemo(() => getTotalInventoryCount(inventory), [inventory]);
  const draftSummary = useMemo(
    () => computeSpeakerBuildCheckoutSummary(draftSpeakers, money),
    [draftSpeakers, money],
  );
  const buildingMeta = buildCatalogId ? getCatalogItem(buildCatalogId) : null;
  const selectedMeta = selectedSpeaker ? getCatalogItem(selectedSpeaker.catalogId) : null;
  const isSelectedOwner = selectedSpeaker
    ? isSpeakerOwner(selectedSpeaker, selfId || 'local', selfClientId, onlinePlayerIds)
    : false;
  const isCinemaScreen = selectedSpeaker?.catalogId === 'deco_outdoor_cinema_screen';
  const isLedSign = selectedSpeaker?.catalogId === 'deco_led_marquee_sign';
  const isPowerAmp = Boolean(selectedSpeaker && selectedMeta?.category === 'amp');
  const isBandSpeaker = Boolean(
    selectedSpeaker &&
      (selectedMeta?.category === 'sub' ||
        selectedMeta?.category === 'mid' ||
        selectedMeta?.category === 'high' ||
        selectedMeta?.category === 'full_range'),
  );
  const selectedAmpAnalysis =
    isPowerAmp && selectedSpeaker && ampPower ? ampPower.ampUnits[selectedSpeaker.id] : undefined;
  const selectedAmpBands = selectedSpeaker ? getSpeakerEffectiveBands(selectedSpeaker) : [];
  const activeLedMode = sanitizeLedSignMode(selectedSpeaker?.ledSignMode);
  const placingMeta = placementCatalogId ? getCatalogItem(placementCatalogId) : null;
  const placingQty = placementCatalogId ? inventory[placementCatalogId] ?? 0 : 0;
  const placingSlotData = activePlacementSlot ? characterSlots[activePlacementSlot] : null;

  const ampStackDistortion = ampPower?.ampStackDistortion ?? 0;
  const isTeamAudio4Ch = selectedSpeaker?.catalogId === 'amp_team_audio_4ch';
  const hasSingleDotPeak = Boolean(selectedSpeaker && supportsSingleDotPeakAmp(selectedSpeaker.catalogId));
  const hasPeakHold = Boolean(selectedSpeaker && supportsVuPeakHold(selectedSpeaker.catalogId));
  const useGreenRedVu = Boolean(selectedSpeaker && isGreenRedPeakAmp(selectedSpeaker.catalogId));

  useEffect(() => {
    if (!isPowerAmp || !selectedAmpAnalysis || !selectedAmpAnalysis.isAssigned) {
      if (leftVuBarRef.current) leftVuBarRef.current.style.transform = 'scaleX(0)';
      if (rightVuBarRef.current) rightVuBarRef.current.style.transform = 'scaleX(0)';
      if (leftPeakTickRef.current) leftPeakTickRef.current.style.opacity = '0';
      if (rightPeakTickRef.current) rightPeakTickRef.current.style.opacity = '0';
      if (leftClipRef.current) leftClipRef.current.style.opacity = '0.25';
      if (rightClipRef.current) rightClipRef.current.style.opacity = '0.25';
      for (let c = 0; c < 4; c++) {
        const barEl = fourChBarRefs.current[c];
        const peakEl = fourChPeakRefs.current[c];
        const clipEl = fourChClipRefs.current[c];
        if (barEl) barEl.style.transform = 'scaleX(0)';
        if (peakEl) peakEl.style.opacity = '0';
        if (clipEl) clipEl.style.opacity = '0.25';
      }
      fourChPeakHoldRef.current = [
        createVuPeakHoldState(),
        createVuPeakHoldState(),
        createVuPeakHoldState(),
        createVuPeakHoldState(),
      ];
      peakHoldStateRef.current = {
        left: createVuPeakHoldState(),
        right: createVuPeakHoldState(),
        lastTs: 0,
      };
      return;
    }
    if (!getMeterSnapshot) return;
    let raf = 0;
    const loop = (now: number) => {
      const m = getMeterSnapshot();
      const prevTs = peakHoldStateRef.current.lastTs;
      const dt = prevTs > 0 ? Math.min(0.1, Math.max(0.008, (now - prevTs) / 1000)) : 0.016;
      peakHoldStateRef.current.lastTs = now;

      if (isTeamAudio4Ch) {
        const fourCh = computeTeamAudio4ChLedState(selectedAmpAnalysis, m, bassBoostActive, ampStackDistortion);
        for (let c = 0; c < 4; c++) {
          const chData = fourCh.channels[c];
          const barEl = fourChBarRefs.current[c];
          const peakEl = fourChPeakRefs.current[c];
          const clipEl = fourChClipRefs.current[c];
          if (barEl) {
            const v = chData.vuLevel <= 0.005 ? 0 : Math.max(0.02, chData.vuLevel);
            barEl.style.transform = `scaleX(${v})`;
          }
          const nextHold = stepVuPeakHold(fourChPeakHoldRef.current[c], chData.vuLevel, dt, TEAM_AUDIO_4CH_SEGMENTS);
          fourChPeakHoldRef.current[c] = nextHold;
          if (peakEl) {
            peakEl.style.opacity = nextHold.peakLevel >= 0.015 ? '1' : '0';
            peakEl.style.left = `${Math.min(95, Math.max(2, nextHold.peakLevel * 95)).toFixed(1)}%`;
          }
          if (clipEl) {
            clipEl.style.opacity = chData.clip ? '1' : '0.25';
          }
        }
      } else {
        const ch = computeAmpUnitChannelsVu(selectedAmpAnalysis, m, bassBoostActive, ampStackDistortion);
        if (hasSingleDotPeak) {
          // Single-Dot Peak Level Indicator ("ไฟขีดเดี่ยว") — hide solid bar and render only 1 glowing peak tick
          if (leftVuBarRef.current) leftVuBarRef.current.style.transform = 'scaleX(0)';
          if (rightVuBarRef.current) rightVuBarRef.current.style.transform = 'scaleX(0)';
          const nextL = stepSingleDotPeakIndicator(peakHoldStateRef.current.left, ch.left.vuLevel, dt);
          const nextR = stepSingleDotPeakIndicator(peakHoldStateRef.current.right, ch.right.vuLevel, dt);
          peakHoldStateRef.current.left = nextL;
          peakHoldStateRef.current.right = nextR;
          if (leftPeakTickRef.current) {
            leftPeakTickRef.current.style.opacity = nextL.peakLevel >= 0.015 ? '1' : '0';
            leftPeakTickRef.current.style.left = `${Math.min(94, Math.max(2, nextL.peakLevel * 94)).toFixed(1)}%`;
          }
          if (rightPeakTickRef.current) {
            rightPeakTickRef.current.style.opacity = nextR.peakLevel >= 0.015 ? '1' : '0';
            rightPeakTickRef.current.style.left = `${Math.min(94, Math.max(2, nextR.peakLevel * 94)).toFixed(1)}%`;
          }
        } else {
          if (leftVuBarRef.current) {
            const lv = ch.left.vuLevel <= 0.005 ? 0 : Math.max(0.02, ch.left.vuLevel);
            leftVuBarRef.current.style.transform = `scaleX(${lv})`;
          }
          if (rightVuBarRef.current) {
            const rv = ch.right.vuLevel <= 0.005 ? 0 : Math.max(0.02, ch.right.vuLevel);
            rightVuBarRef.current.style.transform = `scaleX(${rv})`;
          }
          if (hasPeakHold) {
            const nextL = stepVuPeakHold(peakHoldStateRef.current.left, ch.left.vuLevel, dt, 12);
            const nextR = stepVuPeakHold(peakHoldStateRef.current.right, ch.right.vuLevel, dt, 12);
            peakHoldStateRef.current.left = nextL;
            peakHoldStateRef.current.right = nextR;
            if (leftPeakTickRef.current) {
              leftPeakTickRef.current.style.opacity = nextL.peakLevel >= 0.015 ? '1' : '0';
              leftPeakTickRef.current.style.left = `${Math.min(95, Math.max(2, nextL.peakLevel * 95)).toFixed(1)}%`;
            }
            if (rightPeakTickRef.current) {
              rightPeakTickRef.current.style.opacity = nextR.peakLevel >= 0.015 ? '1' : '0';
              rightPeakTickRef.current.style.left = `${Math.min(95, Math.max(2, nextR.peakLevel * 95)).toFixed(1)}%`;
            }
          } else {
            if (leftPeakTickRef.current) leftPeakTickRef.current.style.opacity = '0';
            if (rightPeakTickRef.current) rightPeakTickRef.current.style.opacity = '0';
          }
        }
        if (leftClipRef.current) {
          leftClipRef.current.style.opacity = ch.left.clip ? '1' : '0.25';
        }
        if (rightClipRef.current) {
          rightClipRef.current.style.opacity = ch.right.clip ? '1' : '0.25';
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isPowerAmp, isTeamAudio4Ch, selectedAmpAnalysis, getMeterSnapshot, bassBoostActive, ampStackDistortion, hasPeakHold, hasSingleDotPeak]);

  return (
    <>
      <div
        data-testid="build-dock"
        className={`fixed z-20 pointer-events-none flex flex-col items-center ${
          studioInspectorActive
            ? compactMobile
              ? 'left-2 bottom-1.5 w-[min(460px,calc(100vw-228px))] min-w-[210px] gap-1'
              : 'left-1/2 -translate-x-[calc(50%+138px)] lg:-translate-x-[calc(50%+115px)] bottom-2 sm:bottom-3 w-[min(600px,calc(100vw-318px))] lg:w-[min(860px,calc(100vw-320px))] min-w-[260px] gap-1.5'
            : compactMobile
              ? 'left-1/2 -translate-x-1/2 bottom-1.5 w-[min(430px,calc(100vw-236px))] min-w-[210px] gap-1'
              : 'left-1/2 -translate-x-1/2 bottom-2 sm:bottom-3 w-[min(560px,calc(100vw-276px))] lg:w-[min(920px,calc(100vw-240px))] min-w-[260px] gap-1.5'
        }`}
      >
      {/* Contextual Selected Speaker Rigging Bar (Gizmo 3D, Anchor to Vehicle, Block Stretch, Y/Rot Controls) */}
      {selectedSpeaker && selectedMeta && (
        <div
          data-testid="selected-speaker-bar"
          className={`pointer-events-auto w-full rounded-lg bg-[#0e1118]/95 border border-amber-500/50 shadow-2xl flex flex-col ${
            compactMobile ? 'px-2 py-1 gap-1' : 'px-3.5 py-2 gap-1.5'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div>
                <p className={`${compactMobile ? 'text-[10px]' : 'text-xs'} font-bold text-amber-400 truncate`}>
                  {lang === 'th' ? selectedMeta.thaiName : selectedMeta.name}
                  {selectedSpeaker.anchoredVehicleId && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-[9px] text-sky-300">
                      ⚓ {t(lang, 'dockPackToVehicle')}
                    </span>
                  )}
                  {isCinemaScreen && isSelectedOwner && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[9px] text-emerald-300">
                      {t(lang, 'cinemaOwnerBadge')}
                    </span>
                  )}
                  {isLedSign && isSelectedOwner && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[9px] text-emerald-300">
                      {t(lang, 'ledSignOwnerBadge')}
                    </span>
                  )}
                </p>
                <p className={`${compactMobile ? 'text-[9px]' : 'text-[11px]'} font-mono-num text-slate-400`}>
                  X {selectedSpeaker.x.toFixed(2)} · Y {selectedSpeaker.y.toFixed(2)} · Z {selectedSpeaker.z.toFixed(2)}
                </p>
              </div>
            </div>

            <div className={`flex flex-wrap items-center ${compactMobile ? 'gap-1' : 'gap-1.5'}`}>
              {isSelectedOwner && onChangeGizmoMode && (
                <div className="flex items-center rounded bg-[#181d28] border border-white/10 p-0.5 gap-0.5">
                  <button
                    type="button"
                    data-testid="gizmo-mode-move"
                    onClick={() => onChangeGizmoMode('move')}
                    className={`flex items-center gap-1 rounded font-semibold cursor-pointer ${
                      compactMobile ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]'
                    } ${gizmoMode === 'move' ? 'bg-amber-500 text-[#0b0d11]' : 'text-slate-300 hover:text-white'}`}
                  >
                    <Move className="w-3 h-3" />
                    <span>{t(lang, 'dockGizmoMove')} 3D</span>
                  </button>
                  <button
                    type="button"
                    data-testid="gizmo-mode-rotate"
                    onClick={() => onChangeGizmoMode('rotate')}
                    className={`flex items-center gap-1 rounded font-semibold cursor-pointer ${
                      compactMobile ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]'
                    } ${gizmoMode === 'rotate' ? 'bg-sky-500 text-[#0b0d11]' : 'text-slate-300 hover:text-white'}`}
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>{t(lang, 'dockGizmoRotate')} 360°</span>
                  </button>
                  {selectedMeta.stretchable && (
                    <button
                      type="button"
                      data-testid="gizmo-mode-stretch"
                      onClick={() => onChangeGizmoMode('stretch')}
                      className={`flex items-center gap-1 rounded font-semibold cursor-pointer ${
                        compactMobile ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]'
                      } ${gizmoMode === 'stretch' ? 'bg-purple-500 text-white' : 'text-slate-300 hover:text-white'}`}
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>{t(lang, 'dockGizmoStretch')}</span>
                    </button>
                  )}
                </div>
              )}

              {(isSelectedOwner && (spawnedVehicles.length > 0 || selectedSpeaker.anchoredVehicleId) && onToggleAnchorToVehicle) && (
                <button
                  type="button"
                  data-testid="toggle-anchor-vehicle-btn"
                  onClick={onToggleAnchorToVehicle}
                  className={`flex items-center gap-1 rounded font-semibold cursor-pointer ${
                    compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
                  } ${
                    selectedSpeaker.anchoredVehicleId
                      ? 'bg-sky-500 text-[#0b0d11]'
                      : 'bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200'
                  }`}
                >
                  <Anchor className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                  <span>{t(lang, 'dockPackToVehicle')}</span>
                </button>
              )}

              {isSelectedOwner ? (
                <>
                  {!studioInspectorActive && (
                    <>
                      <select
                        aria-label={pickLangText(lang, { th: 'ระยะขยับลำโพง', en: 'Move step distance', my: 'ရွှေ့မည့်အကွာအဝေး', id: 'Jarak langkah geser', km: 'ចម្ងាយរំកិល' })}
                        value={stepSize}
                        onChange={(e) => setStepSize(parseFloat(e.target.value))}
                        className={`rounded bg-[#181d28] border border-white/15 font-mono-num text-slate-200 ${
                          compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
                        }`}
                      >
                        <option value={0.2}>0.2m</option>
                        <option value={0.5}>0.5m</option>
                        <option value={1.0}>1.0m</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => onMoveSelected({ dx: -stepSize })}
                        aria-label={pickLangText(lang, { th: 'ขยับซ้าย', en: 'Move left', my: 'ဘယ်ရွှေ့', id: 'Geser kiri', km: 'រំកិលទៅឆ្វេង' })}
                        title={`${pickLangText(lang, { th: 'ขยับซ้าย', en: 'Move left', my: 'ဘယ်ရွှေ့', id: 'Geser kiri', km: 'រំកិលឆ្វេង' })} (-X)`}
                        className={`${compactMobile ? 'p-1' : 'p-1.5'} rounded bg-[#181d28] hover:bg-[#252c3b] border border-white/10 text-slate-100 cursor-pointer`}
                      >
                        <ArrowLeft className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSelected({ dx: stepSize })}
                        aria-label={pickLangText(lang, { th: 'ขยับขวา', en: 'Move right', my: 'ညာရွှေ့', id: 'Geser kanan', km: 'រំកិលទៅស្តាំ' })}
                        title={`${pickLangText(lang, { th: 'ขยับขวา', en: 'Move right', my: 'ညာရွှေ့', id: 'Geser kanan', km: 'រំកិលស្តាំ' })} (+X)`}
                        className={`${compactMobile ? 'p-1' : 'p-1.5'} rounded bg-[#181d28] hover:bg-[#252c3b] border border-white/10 text-slate-100 cursor-pointer`}
                      >
                        <ArrowRight className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSelected({ dz: -stepSize })}
                        aria-label={pickLangText(lang, { th: 'ขยับไปข้างหน้า', en: 'Move forward', my: 'ရှေ့ရွှေ့', id: 'Geser maju', km: 'រំកិលទៅមុខ' })}
                        title={`${pickLangText(lang, { th: 'ขยับหน้า', en: 'Forward', my: 'ရှေ့', id: 'Maju', km: 'ទៅមុខ' })} (-Z)`}
                        className={`${compactMobile ? 'p-1' : 'p-1.5'} rounded bg-[#181d28] hover:bg-[#252c3b] border border-white/10 text-slate-100 cursor-pointer`}
                      >
                        <ArrowUp className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSelected({ dz: stepSize })}
                        aria-label={pickLangText(lang, { th: 'ขยับถอยหลัง', en: 'Move backward', my: 'နောက်ရွှေ့', id: 'Geser mundur', km: 'រំកិលទៅក្រោយ' })}
                        title={`${pickLangText(lang, { th: 'ขยับหลัง', en: 'Backward', my: 'နောက်', id: 'Mundur', km: 'ថយក្រោយ' })} (+Z)`}
                        className={`${compactMobile ? 'p-1' : 'p-1.5'} rounded bg-[#181d28] hover:bg-[#252c3b] border border-white/10 text-slate-100 cursor-pointer`}
                      >
                        <ArrowDown className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSelected({ dy: stepSize })}
                        aria-label={pickLangText(lang, { th: 'ยกขึ้น', en: 'Move up', my: 'အပေါ်တင်', id: 'Naik', km: 'លើកឡើង' })}
                        title={`${pickLangText(lang, { th: 'ยกขึ้น', en: 'Raise', my: 'တင်', id: 'Naikkan', km: 'លើកឡើង' })} (+Y)`}
                        className={`flex items-center gap-1 rounded bg-[#181d28] hover:bg-[#252c3b] border border-white/10 text-slate-100 cursor-pointer ${
                          compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs'
                        }`}
                      >
                        <MoveUp className={`${compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-amber-400`} />
                        <span>{pickLangText(lang, { th: 'ขึ้น', en: 'Up', my: 'တင်', id: 'Naik', km: 'ឡើង' })}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSelected({ dy: -stepSize })}
                        aria-label={pickLangText(lang, { th: 'วางลง', en: 'Move down', my: 'အောက်ချ', id: 'Turun', km: 'បន្ទាបចុះ' })}
                        title={`${pickLangText(lang, { th: 'เอาลง', en: 'Lower', my: 'ချ', id: 'Turunkan', km: 'បន្ទាបចុះ' })} (-Y)`}
                        className={`flex items-center gap-1 rounded bg-[#181d28] hover:bg-[#252c3b] border border-white/10 text-slate-100 cursor-pointer ${
                          compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs'
                        }`}
                      >
                        <MoveDown className={`${compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-amber-400`} />
                        <span>{pickLangText(lang, { th: 'ลง', en: 'Down', my: 'ချ', id: 'Turun', km: 'ចុះ' })}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSelected({ dRotY: Math.PI / 8 })}
                        aria-label={pickLangText(lang, { th: 'หมุนลำโพง', en: 'Rotate speaker', my: 'စပီကာလှည့်', id: 'Putar speaker', km: 'បង្វិលឧបករណ៍បំពងសំឡេង' })}
                        title={pickLangText(lang, { th: 'หมุน 22.5°', en: 'Rotate 22.5°', my: '22.5° လှည့်', id: 'Putar 22.5°', km: 'បង្វិល 22.5°' })}
                        className={`${compactMobile ? 'p-1' : 'p-1.5'} rounded bg-[#181d28] hover:bg-[#252c3b] border border-white/10 text-slate-100 cursor-pointer`}
                      >
                        <RotateCw className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={onToggleConnectMode}
                    className={`flex items-center gap-1 rounded font-semibold transition-colors cursor-pointer ${
                      compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs gap-1'
                    } ${
                      connectSourceId === selectedSpeaker.id
                        ? 'bg-emerald-500 text-[#0b0d11]'
                        : 'bg-sky-600 hover:bg-sky-500 text-white'
                    }`}
                  >
                    <Cable className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                    <span>{connectSourceId === selectedSpeaker.id ? t(lang, 'dockConnectingCable') : t(lang, 'dockConnectCable')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onReturnSelectedToInventory}
                    aria-label={t(lang, 'dockRemoveSelected')}
                    className={`flex items-center gap-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 font-semibold cursor-pointer ${
                      compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs'
                    }`}
                  >
                    <Archive className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                    <span>{t(lang, 'dockRemoveSelected')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    aria-label={t(lang, 'saveActionDelete')}
                    className={`flex items-center gap-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer ${
                      compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs'
                    }`}
                  >
                    <Trash2 className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                    <span>{pickLangText(lang, { th: 'ขายคืน', en: 'Sell', my: 'ပြန်ရောင်း', id: 'Jual', km: 'លក់វិញ' })}</span>
                  </button>
                </>
              ) : (
                <span
                  data-testid={
                    isCinemaScreen
                      ? 'cinema-owner-lock-notice'
                      : isLedSign
                        ? 'led-owner-lock-notice'
                        : 'speaker-owner-lock-notice'
                  }
                  className={`flex items-center gap-1 rounded bg-rose-950/75 border border-rose-500/50 text-rose-200 font-semibold ${
                    compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>{t(lang, getSpeakerLockNoticeKey(selectedSpeaker.catalogId))}</span>
                </span>
              )}

              <button
                type="button"
                onClick={onDeselect}
                aria-label={pickLangText(lang, { th: 'ยกเลิกการเลือก', en: 'Deselect', my: 'ရွေးချယ်မှုပယ်ဖျက်', id: 'Batalkan pilihan', km: 'ដកការជ្រើសរើស' })}
                className={`${compactMobile ? 'p-1' : 'p-1.5'} rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer`}
              >
                <X className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
              </button>
            </div>
          </div>

          {/* Outdoor Cinema Screen Custom Image Upload Strip (Strictly Owner-Only) */}
          {isCinemaScreen && isSelectedOwner && onUploadCinemaImage && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                {selectedSpeaker.customScreenImage ? (
                  <img
                    src={selectedSpeaker.customScreenImage}
                    alt={t(lang, 'cinemaCustomActiveBadge')}
                    className="w-10 h-6 rounded object-cover border border-amber-400/60 bg-black shrink-0"
                  />
                ) : (
                  <div className="w-10 h-6 rounded border border-white/15 bg-[#151b26] flex items-center justify-center shrink-0">
                    <ImageIcon className="w-3.5 h-3.5 text-amber-300" />
                  </div>
                )}
                <span className={`${compactMobile ? 'text-[10px]' : 'text-[11px]'} font-semibold text-amber-200 truncate`}>
                  {selectedSpeaker.customScreenImage ? t(lang, 'cinemaCustomActiveBadge') : t(lang, 'cinemaOwnerBadge')}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  ref={cinemaImageInputRef}
                  data-testid="cinema-upload-image-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onUploadCinemaImage(selectedSpeaker.id, file);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  data-testid="cinema-upload-image-btn"
                  onClick={() => cinemaImageInputRef.current?.click()}
                  className={`flex items-center gap-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-bold cursor-pointer ${
                    compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{t(lang, 'cinemaUploadImageBtn')}</span>
                </button>

                {selectedSpeaker.customScreenImage && onResetCinemaImage && (
                  <button
                    type="button"
                    data-testid="cinema-reset-image-btn"
                    onClick={() => onResetCinemaImage(selectedSpeaker.id)}
                    className={`flex items-center gap-1 rounded bg-[#181d28] hover:bg-[#252c3b] border border-white/15 text-slate-200 font-semibold cursor-pointer ${
                      compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t(lang, 'cinemaResetImageBtn')}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* LED Scrolling Marquee Sign Custom Text & RGB Effect Strip (Strictly Owner-Only, Max 24 Chars) */}
          {isLedSign && isSelectedOwner && onUpdateLedSign && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
              <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <input
                  type="text"
                  data-testid="led-sign-text-input"
                  value={ledSignDraftText}
                  maxLength={LED_SIGN_MAX_CHARS}
                  onChange={(e) => {
                    setLedSignDraftText(e.target.value.slice(0, LED_SIGN_MAX_CHARS));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onUpdateLedSign(selectedSpeaker.id, ledSignDraftText, activeLedMode);
                    }
                  }}
                  placeholder={t(lang, 'ledSignPlaceholder')}
                  className={`flex-1 min-w-[120px] rounded bg-[#141923] border border-emerald-500/40 focus:border-amber-400 focus:outline-none text-slate-100 ${
                    compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
                  }`}
                />
                <span
                  data-testid="led-sign-char-count"
                  className={`font-mono-num shrink-0 ${
                    ledSignDraftText.length >= LED_SIGN_MAX_CHARS ? 'text-amber-300 font-bold' : 'text-slate-400'
                  } ${compactMobile ? 'text-[9px]' : 'text-[11px]'}`}
                >
                  {ledSignDraftText.length}/{LED_SIGN_MAX_CHARS}
                </span>
                <button
                  type="button"
                  data-testid="led-sign-apply-btn"
                  onClick={() => onUpdateLedSign(selectedSpeaker.id, ledSignDraftText, activeLedMode)}
                  className={`rounded bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11] font-bold cursor-pointer shrink-0 ${
                    compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
                  }`}
                >
                  {t(lang, 'ledSignApplyBtn')}
                </button>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { mode: 'rainbow_blink', label: t(lang, 'ledSignModeRainbowBlink') },
                    { mode: 'rainbow_scroll', label: t(lang, 'ledSignModeRainbowScroll') },
                    { mode: 'border_blink', label: t(lang, 'ledSignModeBorderBlink') },
                  ] as const
                ).map((opt) => {
                  const active = activeLedMode === opt.mode;
                  return (
                    <button
                      key={opt.mode}
                      type="button"
                      data-testid={`led-sign-mode-${opt.mode}`}
                      onClick={() => onUpdateLedSign(selectedSpeaker.id, ledSignDraftText, opt.mode)}
                      className={`rounded font-semibold cursor-pointer border transition-colors ${
                        compactMobile ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]'
                      } ${
                        active
                          ? 'bg-amber-400 text-[#0b0d11] border-amber-300'
                          : 'bg-[#181d28] text-slate-300 border-white/15 hover:border-amber-400/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Power Amp & Speaker Frequency-Band Mode Control + Independent Amp L/R VU Meters */}
          {(isPowerAmp || isBandSpeaker) && isSelectedOwner && onUpdateAmpBands && (
            <div
              data-testid="amp-split-panel"
              className="flex flex-col gap-1.5 pt-1.5 border-t border-white/10"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className={`${compactMobile ? 'text-[10px]' : 'text-[11px]'} font-bold text-slate-100`}>
                    {isPowerAmp ? t(lang, 'ampModeLabel') : t(lang, 'speakerBandModeLabel')}
                  </span>
                  <span
                    data-testid="amp-split-summary"
                    className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-num font-semibold ${
                      selectedAmpBands.length === 0
                        ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                        : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    }`}
                  >
                    {selectedAmpBands.length === 0
                      ? `${t(lang, 'ampUnassignedBadge')} · 0W`
                      : `${selectedAmpBands.map(formatAmpBandLabel).join(' + ')} · ${
                          isPowerAmp
                            ? selectedAmpBands.length >= 2
                              ? `50%/50% (${Math.round(selectedMeta.wattage * 0.5).toLocaleString()}W)`
                              : `100% (${selectedMeta.wattage.toLocaleString()}W)`
                            : `${selectedMeta.wattage.toLocaleString()}W`
                        }`}
                  </span>
                </div>
                {!compactMobile && (
                  <span className="text-[10px] text-slate-400">
                    {isPowerAmp ? t(lang, 'ampSplitHint') : t(lang, 'speakerBandAutoLinkHint')}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Split-Capable Multi-Select + Single Modes */}
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { band: 'low' as const, label: t(lang, 'ampBandLow'), split: false },
                      { band: 'mid' as const, label: t(lang, 'ampBandMid'), split: true },
                      { band: 'horn' as const, label: t(lang, 'ampBandHorn'), split: true },
                      { band: 'high' as const, label: t(lang, 'ampBandHigh'), split: true },
                      { band: 'mid_high' as const, label: t(lang, 'ampBandMidHigh'), split: false },
                      { band: 'full_range' as const, label: t(lang, 'ampBandFullRange'), split: false },
                    ]
                  ).map((opt) => {
                    const active = selectedAmpBands.includes(opt.band);
                    return (
                      <button
                        key={opt.band}
                        type="button"
                        data-testid={`amp-band-${opt.band}`}
                        aria-pressed={active}
                        onClick={() => onUpdateAmpBands(selectedSpeaker.id, opt.band)}
                        className={`rounded font-semibold cursor-pointer border transition-colors ${
                          compactMobile ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]'
                        } ${
                          active
                            ? opt.split
                              ? 'bg-emerald-500 text-[#0b0d11] border-emerald-300 font-bold'
                              : 'bg-amber-400 text-[#0b0d11] border-amber-300 font-bold'
                            : 'bg-[#181d28] text-slate-300 border-white/15 hover:border-emerald-400/50'
                        }`}
                      >
                        {opt.split ? `+ ${opt.label}` : opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Independent 4-Channel (Team Audio) or L/R Channel VU Meters + Peak Hold Indicator */}
                {selectedAmpAnalysis && isTeamAudio4Ch ? (
                  <div className="flex flex-wrap items-center gap-2 bg-[#090c12] border border-sky-400/30 rounded px-2.5 py-1">
                    {(['CH1', 'CH2', 'CH3', 'CH4'] as const).map((label, idx) => (
                      <div key={label} className="flex items-center gap-1">
                        <span className="text-[9px] font-mono-num text-sky-300 font-bold">{label}</span>
                        <div className="relative w-10 h-2 bg-[#161b26] rounded-sm overflow-hidden border border-white/10">
                          <div
                            ref={(el) => {
                              fourChBarRefs.current[idx] = el;
                            }}
                            className="h-full origin-left bg-gradient-to-r from-[#00ff55] via-[#ffe000] to-[#ff1122]"
                            style={{ transform: 'scaleX(0.03)' }}
                          />
                          <span
                            ref={(el) => {
                              fourChPeakRefs.current[idx] = el;
                            }}
                            data-testid={`amp-vu-peak-ch${idx + 1}`}
                            className="absolute top-0 bottom-0 w-[2px] pointer-events-none bg-[#ffe000] shadow-[0_0_5px_rgba(255,224,0,0.95)]"
                            style={{ left: '0%', opacity: 0 }}
                          />
                        </div>
                        <span
                          ref={(el) => {
                            fourChClipRefs.current[idx] = el;
                          }}
                          title={`Clip ${label}`}
                          className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-[0_0_5px_rgba(244,63,94,0.9)]"
                          style={{ opacity: 0.25 }}
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      data-testid="open-team-audio-inspector"
                      onClick={() => setTeamAudioInspectorOpen(true)}
                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 text-[10px] font-bold text-sky-200 cursor-pointer flex items-center gap-1 whitespace-nowrap"
                    >
                      <Activity className="w-3 h-3" />
                      <span>{lang === 'th' ? 'เจาะลึกไฟ 4-CH' : '4-CH LED Lab'}</span>
                    </button>
                  </div>
                ) : selectedAmpAnalysis ? (
                  <div className="flex items-center gap-2.5 bg-[#090c12] border border-white/10 rounded px-2.5 py-1">
                    {(hasPeakHold || hasSingleDotPeak) && (
                      <span
                        data-testid="amp-peak-hold-badge"
                        className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/45 text-[9px] font-mono-num font-bold text-amber-200 whitespace-nowrap"
                      >
                        {hasSingleDotPeak ? 'Peak Level' : 'Peak Hold'}
                      </span>
                    )}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono-num text-amber-300 font-bold">
                        {t(lang, 'ampLeftChLabel')}:{' '}
                        {selectedAmpAnalysis.isAssigned ? formatAmpBandLabel(selectedAmpAnalysis.leftChannel.band) : 'OFF'}
                      </span>
                      <div className="relative w-16 h-2 bg-[#161b26] rounded-sm overflow-hidden border border-white/10">
                        <div
                          ref={leftVuBarRef}
                          className={`h-full origin-left ${
                            useGreenRedVu
                              ? 'bg-gradient-to-r from-[#00ff44] via-[#00e63d] to-[#ff1122]'
                              : 'bg-gradient-to-r from-[#00ff44] via-[#ffe000] to-[#ff1122]'
                          }`}
                          style={{ transform: 'scaleX(0.03)' }}
                        />
                        <span
                          ref={leftPeakTickRef}
                          data-testid="amp-vu-peak-left"
                          className={`absolute top-0 bottom-0 w-[2.5px] pointer-events-none ${
                            useGreenRedVu
                              ? 'bg-[#ff2233] shadow-[0_0_6px_rgba(255,34,51,0.95)]'
                              : 'bg-[#ffe000] shadow-[0_0_5px_rgba(255,224,0,0.95)]'
                          }`}
                          style={{ left: '0%', opacity: 0 }}
                        />
                      </div>
                      <span
                        ref={leftClipRef}
                        title="Clip L"
                        className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.9)]"
                        style={{ opacity: 0.25 }}
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono-num text-sky-300 font-bold">
                        {t(lang, 'ampRightChLabel')}:{' '}
                        {selectedAmpAnalysis.isAssigned ? formatAmpBandLabel(selectedAmpAnalysis.rightChannel.band) : 'OFF'}
                      </span>
                      <div className="relative w-16 h-2 bg-[#161b26] rounded-sm overflow-hidden border border-white/10">
                        <div
                          ref={rightVuBarRef}
                          className={`h-full origin-left ${
                            useGreenRedVu
                              ? 'bg-gradient-to-r from-[#00ff44] via-[#00e63d] to-[#ff1122]'
                              : 'bg-gradient-to-r from-[#00ff44] via-[#ffe000] to-[#ff1122]'
                          }`}
                          style={{ transform: 'scaleX(0.03)' }}
                        />
                        <span
                          ref={rightPeakTickRef}
                          data-testid="amp-vu-peak-right"
                          className={`absolute top-0 bottom-0 w-[2.5px] pointer-events-none ${
                            useGreenRedVu
                              ? 'bg-[#ff2233] shadow-[0_0_6px_rgba(255,34,51,0.95)]'
                              : 'bg-[#ffe000] shadow-[0_0_5px_rgba(255,224,0,0.95)]'
                          }`}
                          style={{ left: '0%', opacity: 0 }}
                        />
                      </div>
                      <span
                        ref={rightClipRef}
                        title="Clip R"
                        className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.9)]"
                        style={{ opacity: 0.25 }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {/* Continuous Height Y / Rotation + Block-Only Stretch X/Y/Z Sliders */}
          {!compactMobile && isSelectedOwner && (onSetSelectedTransform || selectedMeta.stretchable) && (
            <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-white/10 text-[10px] text-slate-300">
              {onSetSelectedTransform && (
                <label className="flex items-center gap-1.5">
                  <span className="text-emerald-300 font-semibold">
                    {pickLangText(lang, { th: 'ความสูง Y:', en: 'Height Y:', my: 'အမြင့် Y:', id: 'Tinggi Y:', km: 'កម្ពស់ Y:' })}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={0.05}
                    value={Math.max(0, Math.min(6, selectedSpeaker.y))}
                    onChange={(e) => onSetSelectedTransform({ y: parseFloat(e.target.value) })}
                    className="w-24 accent-emerald-400 cursor-pointer"
                  />
                  <span className="font-mono-num w-9">{selectedSpeaker.y.toFixed(2)}m</span>
                </label>
              )}

              {selectedMeta.stretchable && onScaleSelected ? (
                <>
                  <label className="flex items-center gap-1">
                    <span className="text-rose-300 font-semibold">
                      {pickLangText(lang, { th: 'กว้าง X:', en: 'Width X:', my: 'အကျယ် X:', id: 'Lebar X:', km: 'ទទឹង X:' })}
                    </span>
                    <input
                      data-testid="stretch-scale-x"
                      type="range"
                      min={0.3}
                      max={4.0}
                      step={0.1}
                      value={selectedSpeaker.scaleX ?? 1}
                      onChange={(e) => onScaleSelected({ scaleX: parseFloat(e.target.value) })}
                      className="w-20 accent-rose-400 cursor-pointer"
                    />
                    <span className="font-mono-num w-8">{(selectedSpeaker.scaleX ?? 1).toFixed(1)}x</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <span className="text-emerald-300 font-semibold">
                      {pickLangText(lang, { th: 'สูง Y:', en: 'Height Y:', my: 'အမြင့် Y:', id: 'Tinggi Y:', km: 'កម្ពស់ Y:' })}
                    </span>
                    <input
                      data-testid="stretch-scale-y"
                      type="range"
                      min={0.3}
                      max={4.0}
                      step={0.1}
                      value={selectedSpeaker.scaleY ?? 1}
                      onChange={(e) => onScaleSelected({ scaleY: parseFloat(e.target.value) })}
                      className="w-20 accent-emerald-400 cursor-pointer"
                    />
                    <span className="font-mono-num w-8">{(selectedSpeaker.scaleY ?? 1).toFixed(1)}x</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <span className="text-purple-300 font-semibold">
                      {pickLangText(lang, { th: 'ลึก Z:', en: 'Depth Z:', my: 'အနက် Z:', id: 'Dalam Z:', km: 'ជម្រៅ Z:' })}
                    </span>
                    <input
                      data-testid="stretch-scale-z"
                      type="range"
                      min={0.3}
                      max={4.0}
                      step={0.1}
                      value={selectedSpeaker.scaleZ ?? 1}
                      onChange={(e) => onScaleSelected({ scaleZ: parseFloat(e.target.value) })}
                      className="w-20 accent-purple-400 cursor-pointer"
                    />
                    <span className="font-mono-num w-8">{(selectedSpeaker.scaleZ ?? 1).toFixed(1)}x</span>
                  </label>
                </>
              ) : (
                <span className="text-slate-400 italic">
                  {pickLangText(lang, {
                    th: 'รุ่นเครื่องเสียงมาตรฐานคงสัดส่วนสมจริง (เลือกหมวด บล็อกพาร์ท หากต้องการยืด X/Y/Z)',
                    en: 'Standard audio units keep true-to-life scale (use Blocks category to stretch X/Y/Z)',
                    my: 'စံအသံပစ္စည်းများသည် အချိုးအစားအမှန်ထားရှိသည် (X/Y/Z ဆွဲဆန့်ရန် Blocks ကိုသုံးပါ)',
                    id: 'Unit audio standar menjaga proporsi asli (pilih kategori Blok Rangka untuk skala X/Y/Z)',
                    km: 'ឧបករណ៍សំឡេងស្តង់ដាររក្សាខ្នាតពិតប្រាកដ (ជ្រើសប្រភេទប្លុកគ្រោងដែកដើម្បីពង្រីក X/Y/Z)',
                  })}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Character Inventory Slot Placement Preview Hint Strip */}
      {activePlacementSlot && placingSlotData && (
        <div
          data-testid="char-slot-placement-banner"
          className={`pointer-events-auto flex flex-wrap items-center justify-center rounded-md bg-emerald-500 text-[#0b0d11] font-bold shadow-lg ${
            compactMobile ? 'gap-1.5 px-2.5 py-1 text-[10px]' : 'gap-2.5 px-4 py-1.5 text-xs'
          }`}
        >
          <span>
            {compactMobile
              ? pickLangText(lang, {
                  th: `ถือวางช่อง ${activePlacementSlot}: ${placingSlotData.nodes.length} ตู้`,
                  en: `Slot ${activePlacementSlot}: ${placingSlotData.nodes.length} units`,
                  my: `အကန့် ${activePlacementSlot}: ${placingSlotData.nodes.length} လုံး`,
                  id: `Slot ${activePlacementSlot}: ${placingSlotData.nodes.length} unit`,
                  km: `ប្រឡោះ ${activePlacementSlot}: ${placingSlotData.nodes.length} គ្រឿង`,
                })
              : pickLangText(lang, {
                  th: `กำลังถือวางจากช่องเก็บของตัวละคร ช่อง ${activePlacementSlot}: ${placingSlotData.title} (${placingSlotData.nodes.length} ตู้ · ${placingSlotData.totalWatts}W) · คลิกพื้นที่วางได้เลย!`,
                  en: `Placing from Hotbar Slot ${activePlacementSlot}: ${placingSlotData.title} (${placingSlotData.nodes.length} units · ${placingSlotData.totalWatts}W) · Click terrain to place!`,
                  my: `Hotbar အကန့် ${activePlacementSlot} မှချနေသည်: ${placingSlotData.title} (${placingSlotData.nodes.length} လုံး · ${placingSlotData.totalWatts}W) · မြေပြင်ပေါ်နှိပ်၍ချပါ!`,
                  id: `Memasang dari Slot Hotbar ${activePlacementSlot}: ${placingSlotData.title} (${placingSlotData.nodes.length} unit · ${placingSlotData.totalWatts}W) · Klik area untuk pasang!`,
                  km: `កំពុងដាក់ពីប្រឡោះ Hotbar ${activePlacementSlot}: ${placingSlotData.title} (${placingSlotData.nodes.length} គ្រឿង · ${placingSlotData.totalWatts}W) · ចុចលើទីតាំងដើម្បីដាក់!`,
                })}
          </span>
          <button
            type="button"
            data-testid="confirm-place-char-slot-ahead-btn"
            onClick={() => onQuickPlaceCharacterSlotAhead(activePlacementSlot)}
            className={`rounded bg-[#0b0d11] text-emerald-300 hover:bg-slate-900 cursor-pointer whitespace-nowrap ${
              compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1'
            }`}
          >
            {compactMobile
              ? pickLangText(lang, { th: 'วางทันที', en: 'Place Now', my: 'ချမည်', id: 'Pasang', km: 'ដាក់ភ្លាម' })
              : t(lang, 'dockQuickPlaceTitle')}
          </button>
          <button
            type="button"
            onClick={onRotatePlacement}
            className={`rounded bg-[#0b0d11]/15 hover:bg-[#0b0d11]/25 cursor-pointer whitespace-nowrap ${
              compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1'
            }`}
          >
            {pickLangText(lang, { th: 'หมุน 45°', en: 'Rot 45°', my: 'လှည့် 45°', id: 'Putar 45°', km: 'បង្វិល 45°' })}
          </button>
          <button
            type="button"
            onClick={() => onSelectCharacterSlotForPlacement(null)}
            className={`rounded bg-[#0b0d11]/20 hover:bg-[#0b0d11]/30 cursor-pointer ${
              compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1'
            }`}
          >
            {t(lang, 'dockCancelPlacement')}
          </button>
        </div>
      )}

      {/* Warehouse Build Mode Ghost Banner (strictly inside red build zone — warns red if outside!) */}
      {buildCatalogId && buildingMeta && (
        <div
          data-testid={ghostValidInZone ? 'build-zone-ghost-banner' : 'out-of-zone-warning-banner'}
          className={`pointer-events-auto flex flex-wrap items-center justify-center rounded-md font-bold shadow-lg border ${
            compactMobile ? 'gap-1.5 px-2.5 py-1 text-[10px]' : 'gap-2.5 px-4 py-1.5 text-xs'
          } ${
            ghostValidInZone
              ? 'bg-emerald-500 text-[#0b0d11] border-emerald-300'
              : 'bg-red-600 text-white border-red-300'
          }`}
        >
          {!ghostValidInZone && <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-200" />}
          <span>
            {ghostValidInZone
              ? `${lang === 'th' ? buildingMeta.thaiName : buildingMeta.name} (x${buildBatchQty}) · ${t(lang, 'inBuildZoneGhostHint')}`
              : t(lang, 'outOfBuildZoneGhostHint')}
          </span>
          {onQuickBuildInZone && (
            <button
              type="button"
              data-testid="quick-build-ghost-ahead-btn"
              onClick={() => onQuickBuildInZone(buildCatalogId, buildBatchQty)}
              className={`rounded font-bold cursor-pointer whitespace-nowrap ${
                compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1'
              } ${
                ghostValidInZone
                  ? 'bg-[#0b0d11] text-emerald-300 hover:bg-slate-900'
                  : 'bg-[#0b0d11] text-rose-200 hover:bg-slate-900'
              }`}
            >
              {t(lang, 'quickBuildInZoneBtn')}
            </button>
          )}
          <button
            type="button"
            onClick={onRotatePlacement}
            className={`rounded bg-[#0b0d11]/20 hover:bg-[#0b0d11]/30 cursor-pointer whitespace-nowrap ${
              compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1'
            }`}
          >
            45°
          </button>
          <button
            type="button"
            onClick={() => onSelectCatalogForBuild?.(null)}
            className={`rounded bg-[#0b0d11]/25 hover:bg-[#0b0d11]/35 cursor-pointer ${
              compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1'
            }`}
          >
            {t(lang, 'zoneExitBtn')}
          </button>
        </div>
      )}

      {/* Staged Draft Build Price Summary Bar (hidden when right-side studio inspector displays live total) */}
      {draftSummary.totalUnits > 0 && !studioInspectorActive && (
        <div
          data-testid="draft-build-summary-bar"
          className={`pointer-events-auto flex flex-wrap items-center justify-center rounded-md bg-[#1a140c]/95 border border-amber-400/75 text-amber-100 font-bold shadow-xl ${
            compactMobile ? 'gap-1.5 px-2.5 py-1 text-[10px]' : 'gap-2.5 px-3.5 py-1.5 text-xs'
          }`}
        >
          <Hammer className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>
            {t(lang, 'draftSummaryBarLabel')}: {draftSummary.totalUnits} ·{' '}
            <span className="font-mono-num text-amber-300">
              ${draftSummary.totalPrice.toLocaleString()}
            </span>
          </span>
          {onOpenBuildCheckout && (
            <button
              type="button"
              data-testid="open-build-checkout-btn"
              onClick={onOpenBuildCheckout}
              className={`flex items-center gap-1 rounded bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11] font-bold cursor-pointer whitespace-nowrap ${
                compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1'
              }`}
            >
              <ReceiptText className="w-3 h-3" />
              <span>{t(lang, 'checkoutOpenBtn')}</span>
            </button>
          )}
          {onClearDraftBuild && (
            <button
              type="button"
              data-testid="clear-draft-build-btn"
              onClick={onClearDraftBuild}
              className={`rounded bg-rose-600/80 hover:bg-rose-500 text-white cursor-pointer whitespace-nowrap ${
                compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1'
              }`}
            >
              {t(lang, 'checkoutClearDraftBtn')}
            </button>
          )}
        </div>
      )}

      {/* Single Catalog Item Placement Preview Hint Strip (from Owned Backpack) */}
      {placementCatalogId && placingMeta && (
        <div
          data-testid={ghostValidInZone ? 'backpack-ghost-banner' : 'front-yard-no-place-banner'}
          className={`pointer-events-auto flex flex-wrap items-center justify-center rounded-md font-bold shadow-lg border ${
            compactMobile ? 'gap-1.5 px-2.5 py-1 text-[10px]' : 'gap-2.5 px-4 py-1.5 text-xs'
          } ${
            ghostValidInZone
              ? 'bg-amber-500 text-[#0b0d11] border-amber-300'
              : 'bg-red-600 text-white border-red-300'
          }`}
        >
          {!ghostValidInZone && <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-200" />}
          <span>
            {!ghostValidInZone || inWarehouseFrontYard
              ? t(lang, 'warehouseFrontYardNoPlaceWarning')
              : compactMobile
                ? `${t(lang, 'backpackTab')}: ${lang === 'th' ? placingMeta.thaiName : placingMeta.name} (x${placingQty})`
                : `${t(lang, 'dockPlacingBtn')}: ${lang === 'th' ? placingMeta.thaiName : placingMeta.name} (${t(lang, 'dockRemainingPrefix')} x${placingQty}) · ${t(lang, 'backpackDeployAnywhereHint')}`}
          </span>
          <button
            type="button"
            onClick={() => onQuickPlaceAhead(placementCatalogId)}
            className={`rounded cursor-pointer whitespace-nowrap ${
              compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1'
            } ${
              ghostValidInZone
                ? 'bg-[#0b0d11] text-amber-400 hover:bg-slate-900'
                : 'bg-[#0b0d11] text-rose-200 hover:bg-slate-900'
            }`}
          >
            {compactMobile
              ? pickLangText(lang, { th: 'วางทันที', en: 'Place Now', my: 'ချမည်', id: 'Pasang', km: 'ដាក់ភ្លាម' })
              : t(lang, 'dockQuickPlaceTitle')}
          </button>
          <button
            type="button"
            onClick={onRotatePlacement}
            className={`rounded bg-[#0b0d11]/15 hover:bg-[#0b0d11]/25 cursor-pointer whitespace-nowrap ${
              compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1'
            }`}
          >
            {pickLangText(lang, { th: 'หมุน 45°', en: 'Rot 45°', my: 'လှည့် 45°', id: 'Putar 45°', km: 'បង្វិល 45°' })}
          </button>
          <button
            type="button"
            onClick={() => onSelectCatalogForPlacement(null)}
            className={`rounded bg-[#0b0d11]/20 hover:bg-[#0b0d11]/30 cursor-pointer ${
              compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1'
            }`}
          >
            {t(lang, 'dockCancelPlacement')}
          </button>
        </div>
      )}

      {/* Always-Accessible Bottom Hotbar / Backpack (compact when studio warehouse dock is expanded) */}
      {!(studioInspectorActive && !collapsed && compactMobile) && (
      <div
        data-testid="character-inventory-hotbar"
        className={`pointer-events-auto w-full rounded-lg bg-[#0c1018]/95 border border-emerald-500/35 shadow-xl flex flex-col ${
          compactMobile ? 'px-2 py-1 gap-1' : 'px-2.5 py-1.5 gap-1.5'
        }`}
      >
        <div
          className={`flex items-center justify-between ${
            compactMobile ? 'gap-1 overflow-x-auto panel-scroll' : 'flex-wrap gap-2'
          }`}
        >
          <div className={`flex items-center shrink-0 ${compactMobile ? 'gap-1' : 'flex-wrap gap-1.5'}`}>
            <span
              className={`font-bold text-emerald-300 flex items-center gap-1 whitespace-nowrap ${
                compactMobile ? 'text-[10px]' : 'text-[11px]'
              }`}
            >
              <PackageCheck className={`${compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-emerald-400`} />
              <span>
                {compactMobile ? 'Hotbar 1-4:' : `${t(lang, 'dockSlotsLabel')} · Hotbar (1-4):`}
              </span>
            </span>

            {CHARACTER_SLOT_NUMBERS.map((slotNum) => {
              const slotData = characterSlots[slotNum];
              const isTarget = targetSaveSlot === slotNum;
              const isPlacingSlot = activePlacementSlot === slotNum;
              return (
                <div
                  key={slotNum}
                  data-testid={`char-slot-card-${slotNum}`}
                  className={`flex items-center gap-1 rounded border transition-colors shrink-0 ${
                    compactMobile ? 'px-1.5 py-0.5' : 'px-2 py-1'
                  } ${
                    isPlacingSlot
                      ? 'bg-emerald-500/25 border-emerald-400 text-white'
                      : slotData
                        ? isTarget
                          ? 'bg-[#17232b] border-amber-400/80 text-slate-100'
                          : 'bg-[#141a24] border-emerald-500/40 text-slate-200'
                        : isTarget
                          ? 'bg-[#191d28] border-amber-400/70 text-slate-200'
                          : 'bg-[#12161f] border-white/10 text-slate-400'
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`select-char-slot-${slotNum}`}
                    onClick={() => {
                      onSelectTargetSaveSlot(slotNum);
                      if (slotData) {
                        onSelectCharacterSlotForPlacement(isPlacingSlot ? null : slotNum);
                      }
                    }}
                    className="flex items-center gap-1 text-left cursor-pointer"
                  >
                    <span
                      className={`rounded font-mono-num font-bold flex items-center justify-center ${
                        compactMobile ? 'w-3.5 h-3.5 text-[9px]' : 'w-4 h-4 text-[10px]'
                      } ${
                        isTarget
                          ? 'bg-amber-400 text-[#0b0d11]'
                          : slotData
                            ? 'bg-emerald-500 text-[#0b0d11]'
                            : 'bg-[#1e2433] text-slate-300'
                      }`}
                    >
                      {slotNum}
                    </span>
                    <div className="leading-tight">
                      <p className={`${compactMobile ? 'text-[9px] max-w-[54px]' : 'text-[10px] max-w-[92px]'} font-bold truncate`}>
                        {slotData
                          ? compactMobile
                            ? `${slotData.nodes.length}`
                            : `${slotData.nodes.length} · ${slotData.totalWatts}W`
                          : t(lang, 'dockSlotEmpty')}
                      </p>
                    </div>
                  </button>

                  {slotData && (
                    <>
                      <button
                        type="button"
                        data-testid={`quick-place-char-slot-${slotNum}`}
                        onClick={() => onQuickPlaceCharacterSlotAhead(slotNum)}
                        className={`rounded bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11] font-bold cursor-pointer whitespace-nowrap ${
                          compactMobile ? 'px-1 py-0.5 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
                        }`}
                      >
                        {t(lang, 'dockSlotDeploy')}
                      </button>
                      {onClearCharacterSlot && (
                        <button
                          type="button"
                          data-testid={`clear-char-slot-${slotNum}`}
                          aria-label={pickLangText(lang, {
                            th: `ล้างช่อง ${slotNum}`,
                            en: `Clear Slot ${slotNum}`,
                            my: `အကန့် ${slotNum} ရှင်းမည်`,
                            id: `Hapus Slot ${slotNum}`,
                            km: `សម្អាតប្រឡោះ ${slotNum}`,
                          })}
                          onClick={() => onClearCharacterSlot(slotNum)}
                          className="rounded p-0.5 text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Save Completed Speaker Rig into Selected Character Slot 1-4 */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="save-rig-to-slot-btn"
              disabled={placedSpeakerCount === 0}
              onClick={() => onSaveRigToCharacterSlot(targetSaveSlot, false)}
              className={`flex items-center gap-1 rounded font-bold transition-colors cursor-pointer whitespace-nowrap ${
                compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
              } ${
                placedSpeakerCount === 0
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-[#0b0d11]'
              }`}
            >
              <BookmarkCheck className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
              <span>{`${t(lang, 'dockSlotSave')} #${targetSaveSlot}`}</span>
            </button>

            {placedSpeakerCount > 0 && (
              <>
                <button
                  type="button"
                  data-testid="pack-rig-to-slot-btn"
                  onClick={() => onSaveRigToCharacterSlot(targetSaveSlot, true)}
                  className={`rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer whitespace-nowrap ${
                    compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
                  }`}
                >
                  {`${t(lang, 'dockSlotPack')} #${targetSaveSlot}`}
                </button>
                {onPackAllToInventory && (
                  <button
                    type="button"
                    data-testid="pack-all-to-inventory-btn"
                    onClick={onPackAllToInventory}
                    title={pickLangText(lang, {
                      th: 'เก็บอุปกรณ์ของคุณทั้งหมดบนฉากกลับเข้า Backpack / คลังของฉัน',
                      en: 'Store all your placed gear back into Backpack / Inventory',
                      my: 'ချထားသော သင့်ပစ္စည်းအားလုံးကို ကျောပိုးအိတ်ထဲပြန်သိမ်းမည်',
                      id: 'Simpan semua perangkat terpasang ke Tas / Inventaris',
                      km: 'រក្សាទុកឧបករណ៍ដែលបានដាក់ទាំងអស់ចូលកាបូបវិញ',
                    })}
                    className={`flex items-center gap-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer whitespace-nowrap ${
                      compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
                    }`}
                  >
                    <Archive className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                    <span>{t(lang, 'dockClearAll')}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Always-Visible Backpack Strip for Bought Stock 1-4 Items */}
        {inventoryItems.length > 0 && (
          <div
            data-testid="hotbar-backpack-strip"
            onWheel={handleHorizontalWheel}
            className={`flex items-center min-w-0 w-full overflow-x-auto touch-pan-x panel-scroll border-t border-white/10 pt-1 ${
              compactMobile ? 'gap-1' : 'gap-1.5'
            }`}
          >
            <span
              className={`shrink-0 font-bold text-amber-300 flex items-center gap-1 whitespace-nowrap ${
                compactMobile ? 'text-[9px]' : 'text-[10px]'
              }`}
            >
              <Backpack className="w-3 h-3 text-amber-400" />
              <span>
                {pickLangText(lang, {
                  th: 'Backpack:',
                  en: 'Backpack:',
                  my: 'ကျောပိုးအိတ်:',
                  id: 'Tas:',
                  km: 'កាបូប:',
                })}
              </span>
            </span>

            {inventoryItems.map(({ item, qty }) => {
              const isPlacing = placementCatalogId === item.id;
              return (
                <div
                  key={item.id}
                  className={`shrink-0 flex items-center gap-1 rounded border transition-colors ${
                    compactMobile ? 'px-1.5 py-0.5' : 'px-2 py-0.5'
                  } ${
                    isPlacing
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                      : 'bg-[#141925] border-white/15 text-slate-200 hover:border-emerald-400/50'
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`backpack-item-${item.id}`}
                    onClick={() => onSelectCatalogForPlacement(isPlacing ? null : item.id)}
                    className={`flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      compactMobile ? 'text-[9px]' : 'text-[10px]'
                    }`}
                  >
                    <span className="font-semibold max-w-[110px] truncate">
                      {lang === 'th' ? item.thaiName : item.name}
                    </span>
                    <span className="font-mono-num font-bold text-emerald-400">x{qty}</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`backpack-quick-place-${item.id}`}
                    aria-label={`${t(lang, 'dockQuickPlaceTitle')}: ${lang === 'th' ? item.thaiName : item.name}`}
                    onClick={() => onQuickPlaceAhead(item.id)}
                    className="rounded bg-emerald-500/85 hover:bg-emerald-400 text-[#0b0d11] p-0.5 cursor-pointer"
                  >
                    <Plus className="w-2.5 h-2.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Collapse Toggle Handle */}
      <button
        type="button"
        data-testid="toggle-build-dock-btn"
        onClick={onToggleCollapse}
        aria-label={
          collapsed
            ? inSpeakerBuildZone
              ? t(lang, 'dockOpenBar')
              : t(lang, 'backpackTab')
            : t(lang, 'dockCloseBar')
        }
        className={`pointer-events-auto flex items-center gap-1.5 rounded-t-md bg-[#0e1118]/94 border border-b-0 border-white/15 font-semibold text-slate-200 hover:text-amber-400 transition-colors cursor-pointer ${
          compactMobile ? 'px-3 py-0.5 text-[10px]' : 'px-4 py-1 text-[11px] gap-2'
        }`}
      >
        {collapsed ? (
          <ChevronUp className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        ) : (
          <ChevronDown className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        )}
        <span>
          {collapsed
            ? inSpeakerBuildZone
              ? t(lang, 'dockOpenBar')
              : t(lang, 'backpackTab')
            : t(lang, 'dockCloseBar')}
        </span>
        {totalInventoryCount > 0 && (
          <span
            className={`px-1.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 font-mono-num ${
              compactMobile ? 'text-[9px]' : 'text-[10px]'
            }`}
          >
            {totalInventoryCount}
          </span>
        )}
      </button>

      {/* Main Collapsible Shop & Inventory Dock */}
      {!collapsed && (
        <div
          className={`pointer-events-auto w-full shadow-2xl overflow-hidden flex items-stretch ${
            dockMode === 'shop' && inSpeakerBuildZone
              ? 'rounded-2xl bg-[#10141c]/95 border border-white/15'
              : 'rounded-lg bg-[#0d1016]/95 border border-white/15 flex-col'
          }`}
        >
          {/* Left Quick-Mode Rail (Vehicle Mode / Custom Mixer / Settings) inside Warehouse Studio Dock */}
          {dockMode === 'shop' && inSpeakerBuildZone && studioInspectorActive && (
            <div
              data-testid="warehouse-quick-mode-rail"
              className={`shrink-0 flex flex-col items-center justify-center border-r border-white/10 bg-[#0b0e15] ${
                compactMobile ? 'px-1 py-1 gap-1 w-[44px]' : 'px-1.5 py-2 gap-1.5 w-[56px]'
              }`}
            >
              {onOpenVehicleWorkshop && (
                <button
                  type="button"
                  data-testid="studio-rail-vehicle-btn"
                  onClick={onOpenVehicleWorkshop}
                  title={pickLangText(lang, { th: 'โหมดรถ / สร้างรถ', en: 'Vehicle Mode', my: 'ကားမုဒ်', id: 'Mode Kendaraan', km: 'របៀបរថយន្ត' })}
                  className={`flex flex-col items-center justify-center rounded-full border border-white/15 bg-[#171c26] hover:bg-[#222938] text-slate-100 cursor-pointer transition-colors ${
                    compactMobile ? 'w-[34px] h-[34px]' : 'w-[42px] h-[42px]'
                  }`}
                >
                  <Car className={compactMobile ? 'w-3 h-3 text-sky-400' : 'w-3.5 h-3.5 text-sky-400'} />
                  <span className={`${compactMobile ? 'text-[6.5px]' : 'text-[7.5px]'} font-bold leading-none mt-0.5`}>
                    {compactMobile ? 'รถ' : 'โหมดรถ'}
                  </span>
                </button>
              )}
              {onOpenMixer && (
                <button
                  type="button"
                  data-testid="studio-rail-custom-btn"
                  onClick={onOpenMixer}
                  title={pickLangText(lang, { th: 'ปรับแต่งเสียง / Mixer', en: 'Custom Mixer', my: 'အသံချိန်ညှိ', id: 'Mixer Kustom', km: 'កែសំឡេង' })}
                  className={`flex flex-col items-center justify-center rounded-full border border-white/15 bg-[#171c26] hover:bg-[#222938] text-slate-100 cursor-pointer transition-colors ${
                    compactMobile ? 'w-[34px] h-[34px]' : 'w-[42px] h-[42px]'
                  }`}
                >
                  <Sliders className={compactMobile ? 'w-3 h-3 text-amber-300' : 'w-3.5 h-3.5 text-amber-300'} />
                  <span className={`${compactMobile ? 'text-[6px]' : 'text-[7px]'} font-bold leading-none mt-0.5`}>
                    CUSTOM
                  </span>
                </button>
              )}
              {onOpenSettings && (
                <button
                  type="button"
                  data-testid="studio-rail-settings-btn"
                  onClick={onOpenSettings}
                  title={pickLangText(lang, { th: 'ตั้งค่าเกม', en: 'Settings', my: 'ဆက်တင်', id: 'Pengaturan', km: 'ការកំណត់' })}
                  className={`flex flex-col items-center justify-center rounded-full border border-white/15 bg-[#171c26] hover:bg-[#222938] text-slate-100 cursor-pointer transition-colors ${
                    compactMobile ? 'w-[34px] h-[34px]' : 'w-[42px] h-[42px]'
                  }`}
                >
                  <Settings className={compactMobile ? 'w-3 h-3 text-slate-300' : 'w-3.5 h-3.5 text-slate-300'} />
                  <span className={`${compactMobile ? 'text-[6px]' : 'text-[7px]'} font-bold leading-none mt-0.5`}>
                    {compactMobile ? 'ตั้งค่า' : 'SET'}
                  </span>
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col flex-1 min-w-0">
          <div
            className={`flex flex-col border-b border-white/10 bg-[#141821] ${
              compactMobile ? 'gap-1 px-2 py-1' : 'gap-1.5 px-3 py-2'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0 w-full">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  data-testid="dock-shop-tab-btn"
                  onClick={() => {
                    if (!inSpeakerBuildZone) {
                      onLockedBuildShopClick?.();
                      return;
                    }
                    setDockMode('shop');
                  }}
                  aria-pressed={dockMode === 'shop'}
                  className={`flex items-center gap-1 rounded font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    compactMobile ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs gap-1.5'
                  } ${
                    !inSpeakerBuildZone
                      ? 'bg-[#1a1d26] text-slate-400 border border-rose-500/40 hover:border-rose-400'
                      : dockMode === 'shop'
                        ? 'bg-amber-500 text-[#0b0d11]'
                        : 'bg-[#1c2230] text-slate-300 hover:text-white hover:bg-[#252d3e]'
                  }`}
                >
                  {inSpeakerBuildZone ? (
                    <Hammer className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                  ) : (
                    <Lock className={`${compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-rose-400`} />
                  )}
                  <span>{t(lang, 'buildInZoneTab')}</span>
                  {!inSpeakerBuildZone && !compactMobile && (
                    <span className="ml-0.5 px-1 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[9px]">
                      {t(lang, 'buildZoneOnlyLockBadge')}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDockMode('inventory')}
                  aria-pressed={dockMode === 'inventory'}
                  data-testid="inventory-tab-btn"
                  className={`flex items-center gap-1 rounded font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    compactMobile ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs gap-1.5'
                  } ${
                    dockMode === 'inventory'
                      ? 'bg-emerald-500 text-[#0b0d11]'
                      : 'bg-[#1c2230] text-slate-300 hover:text-white hover:bg-[#252d3e]'
                  }`}
                >
                  <Backpack className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                  <span>{t(lang, 'backpackTab')} ({totalInventoryCount})</span>
                </button>
              </div>

              {dockMode === 'shop' && inSpeakerBuildZone ? (
                <div
                  className={`flex items-center gap-1 rounded bg-[#0d1017] border border-amber-500/40 shrink-0 ${
                    compactMobile ? 'px-1.5 py-0.5' : 'px-2 py-1'
                  }`}
                  role="group"
                  aria-label={t(lang, 'dockQtyLabel')}
                >
                  <span className={`${compactMobile ? 'text-[10px]' : 'text-[11px]'} font-bold text-amber-300 mr-0.5`}>
                    {t(lang, 'dockQtyLabel')}:
                  </span>
                  {STOCK_BUY_QUANTITIES.map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      data-testid={`stock-qty-${qty}`}
                      aria-pressed={stockQty === qty}
                      onClick={() => setStockQty(qty)}
                      className={`rounded font-mono-num font-bold transition-colors cursor-pointer ${
                        compactMobile ? 'w-5 h-5 text-[10px]' : 'w-6 h-6 text-xs'
                      } ${
                        stockQty === qty
                          ? 'bg-amber-500 text-[#0b0d11] shadow'
                          : 'bg-[#1a202d] text-slate-300 hover:text-white hover:bg-[#252d3e]'
                      }`}
                    >
                      {qty}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`${compactMobile ? 'text-[10px]' : 'text-[11px]'} text-emerald-300 font-medium`}>
                    {t(lang, 'backpackDeployAnywhereHint')}
                  </span>
                  {!inSpeakerBuildZone && onGoToSpeakerWarehouse && (
                    <button
                      type="button"
                      data-testid="go-to-speaker-warehouse-btn"
                      onClick={onGoToSpeakerWarehouse}
                      className={`rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 font-bold cursor-pointer whitespace-nowrap ${
                        compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
                      }`}
                    >
                      {t(lang, 'goToSpeakerWarehouseBtn')}
                    </button>
                  )}
                </div>
              )}
            </div>

            {dockMode === 'shop' && inSpeakerBuildZone && (
              <div className="flex items-center gap-1 min-w-0 w-full">
                <button
                  type="button"
                  data-testid="category-scroll-left-btn"
                  aria-label={pickLangText(lang, {
                    th: 'เลื่อนหมวดหมู่ไปทางซ้าย',
                    en: 'Scroll categories left',
                    my: 'အမျိုးအစားများ ဘယ်ဘက်သို့ရွှေ့ရန်',
                    id: 'Geser kategori ke kiri',
                    km: 'រំកិលប្រភេទទៅឆ្វេង',
                  })}
                  onClick={() => scrollCategoriesBy(-140)}
                  className={`shrink-0 rounded bg-[#1a202d] hover:bg-[#263044] border border-white/10 text-slate-200 flex items-center justify-center cursor-pointer ${
                    compactMobile ? 'w-5 h-6' : 'w-6 h-7'
                  }`}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                <div
                  ref={categoryListRef}
                  data-testid="warehouse-category-tablist"
                  role="tablist"
                  onWheel={handleHorizontalWheel}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (e.pointerType !== 'mouse') return;
                    const el = categoryListRef.current;
                    if (!el) return;
                    categoryDragRef.current = {
                      active: true,
                      pointerId: e.pointerId,
                      startX: e.clientX,
                      startScrollLeft: el.scrollLeft,
                      moved: false,
                    };
                  }}
                  onPointerMove={(e) => {
                    const st = categoryDragRef.current;
                    if (!st.active || st.pointerId !== e.pointerId) return;
                    const dx = e.clientX - st.startX;
                    if (Math.abs(dx) > 6) {
                      st.moved = true;
                    }
                    if (st.moved && categoryListRef.current) {
                      categoryListRef.current.scrollLeft = st.startScrollLeft - dx;
                    }
                  }}
                  onPointerUp={(e) => {
                    const st = categoryDragRef.current;
                    if (st.active && st.pointerId === e.pointerId) {
                      if (st.moved) {
                        suppressCategoryClickRef.current = true;
                        window.setTimeout(() => {
                          suppressCategoryClickRef.current = false;
                        }, 40);
                      }
                      st.active = false;
                    }
                  }}
                  onPointerCancel={() => {
                    categoryDragRef.current.active = false;
                  }}
                  className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto touch-pan-x panel-scroll select-none"
                >
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      data-testid={`warehouse-category-tab-${cat}`}
                      aria-selected={activeCategory === cat}
                      onClick={(e) => {
                        if (suppressCategoryClickRef.current) {
                          e.preventDefault();
                          return;
                        }
                        setActiveCategory(cat);
                        e.currentTarget.scrollIntoView({
                          behavior: 'smooth',
                          inline: 'nearest',
                          block: 'nearest',
                        });
                      }}
                      className={`shrink-0 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        compactMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
                      } ${
                        activeCategory === cat
                          ? 'bg-amber-500/25 border border-amber-400/60 text-amber-300'
                          : 'bg-[#1a202d] border border-white/5 text-slate-300 hover:text-white'
                      }`}
                    >
                      {CATEGORY_LABELS[cat][lang]}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  data-testid="category-scroll-right-btn"
                  aria-label={pickLangText(lang, {
                    th: 'เลื่อนหมวดหมู่ไปทางขวา',
                    en: 'Scroll categories right',
                    my: 'အမျိုးအစားများ ညာဘက်သို့ရွှေ့ရန်',
                    id: 'Geser kategori ke kanan',
                    km: 'រំកិលប្រភេទទៅស្តាំ',
                  })}
                  onClick={() => scrollCategoriesBy(140)}
                  className={`shrink-0 rounded bg-[#1a202d] hover:bg-[#263044] border border-white/10 text-slate-200 flex items-center justify-center cursor-pointer ${
                    compactMobile ? 'w-5 h-6' : 'w-6 h-7'
                  }`}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Pre-Build Power Amp Frequency Band Selector (choose before staging/building or placing from backpack) */}
          {onTogglePendingAmpBand &&
            ((dockMode === 'shop' && inSpeakerBuildZone && activeCategory === 'amp') ||
              buildingMeta?.category === 'amp' ||
              placingMeta?.category === 'amp') && (
              <div
                data-testid="prebuild-amp-band-selector"
                className={`flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/25 bg-[#0e1520] ${
                  compactMobile ? 'px-2 py-1' : 'px-3 py-1.5'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className={`${compactMobile ? 'text-[10px]' : 'text-[11px]'} font-bold text-emerald-200`}>
                    {t(lang, 'preBuildAmpBandLabel')}:
                  </span>
                  <span
                    data-testid="prebuild-amp-band-summary"
                    className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-mono-num font-bold text-emerald-300"
                  >
                    {pendingAmpBands.length > 0
                      ? pendingAmpBands.map(formatAmpBandLabel).join(' + ')
                      : t(lang, 'ampUnassignedBadge')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { band: 'low' as const, label: t(lang, 'ampBandLow'), split: false },
                      { band: 'mid' as const, label: t(lang, 'ampBandMid'), split: true },
                      { band: 'horn' as const, label: t(lang, 'ampBandHorn'), split: true },
                      { band: 'high' as const, label: t(lang, 'ampBandHigh'), split: true },
                      { band: 'mid_high' as const, label: t(lang, 'ampBandMidHigh'), split: false },
                      { band: 'full_range' as const, label: t(lang, 'ampBandFullRange'), split: false },
                    ]
                  ).map((opt) => {
                    const active = pendingAmpBands.includes(opt.band);
                    return (
                      <button
                        key={opt.band}
                        type="button"
                        data-testid={`prebuild-amp-band-${opt.band}`}
                        aria-pressed={active}
                        onClick={() => onTogglePendingAmpBand(opt.band)}
                        className={`rounded font-semibold cursor-pointer border transition-colors ${
                          compactMobile ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
                        } ${
                          active
                            ? opt.split
                              ? 'bg-emerald-500 text-[#0b0d11] border-emerald-300 font-bold'
                              : 'bg-amber-400 text-[#0b0d11] border-amber-300 font-bold'
                            : 'bg-[#181d28] text-slate-300 border-white/15 hover:border-emerald-400/50'
                        }`}
                      >
                        {opt.split ? `+ ${opt.label}` : opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          {/* SHOP / WAREHOUSE BUILD VIEW (Strictly inside Speaker Build Zone!) */}
          {dockMode === 'shop' && inSpeakerBuildZone && (
            <div className="flex items-stretch min-w-0 w-full bg-[#10141c]">
              {/* Studio Active Category Header with Vertical Sky Accent Line */}
              <div
                className={`shrink-0 flex flex-col items-center justify-center border-r border-white/10 bg-[#0d1118] ${
                  compactMobile ? 'w-[62px] px-1 py-1 gap-1' : 'w-[92px] px-2 py-2 gap-1.5'
                }`}
              >
                <span
                  data-testid="studio-active-category-label"
                  className={`font-display font-bold tracking-wide text-sky-400 text-center leading-tight ${
                    compactMobile ? 'text-[8px]' : 'text-[10.5px]'
                  }`}
                >
                  {formatCategoryEnglishTag(activeCategory)}
                </span>
                <span className={`w-[2px] rounded-full bg-sky-400/75 ${compactMobile ? 'h-7' : 'h-12'}`} />
              </div>

              <div
                onWheel={handleHorizontalWheel}
                className={`flex min-w-0 flex-1 overflow-x-auto touch-pan-x panel-scroll items-stretch ${
                  compactMobile ? 'gap-1.5 p-1.5' : 'gap-2 p-2'
                }`}
              >
                {shopItems.map((item) => {
                  const totalPrice = item.price * stockQty;
                  const affordable = money >= totalPrice;
                  const ownedQty = inventory[item.id] ?? 0;
                  const isActiveBuild = buildCatalogId === item.id;
                  const displayName = lang === 'th' ? item.thaiName : item.name;
                  return (
                    <div
                      key={item.id}
                      data-testid={`studio-item-card-${item.id}`}
                      className={`group relative shrink-0 rounded-xl border flex flex-col items-center justify-between transition-colors ${
                        compactMobile ? 'w-[90px] p-1.5 gap-1' : 'w-[116px] p-2 gap-1'
                      } ${
                        isActiveBuild
                          ? 'bg-[#172334] border-sky-400/85'
                          : 'bg-[#151a24] border-white/10 hover:border-white/25 hover:bg-[#1a202d]'
                      }`}
                    >
                      {/* Top-right compact quick-stage (+) button */}
                      {onQuickBuildInZone && (
                        <button
                          type="button"
                          data-testid={`quick-build-in-zone-btn-${item.id}`}
                          disabled={!affordable}
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickBuildInZone(item.id, stockQty);
                          }}
                          title={t(lang, 'quickBuildInZoneBtn')}
                          aria-label={`${t(lang, 'quickBuildInZoneBtn')} ${displayName} x${stockQty}`}
                          className={`absolute top-1 right-1 z-10 rounded-md flex items-center justify-center transition-colors ${
                            compactMobile ? 'w-4 h-4' : 'w-5 h-5'
                          } ${
                            !affordable
                              ? 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                              : 'bg-emerald-500/90 hover:bg-emerald-400 text-[#0b0d11] cursor-pointer shadow'
                          }`}
                        >
                          <Plus className={compactMobile ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
                        </button>
                      )}

                      {ownedQty > 0 && (
                        <span
                          className={`absolute top-1 left-1 rounded bg-emerald-950/90 border border-emerald-500/40 font-mono-num text-emerald-300 font-bold leading-none ${
                            compactMobile ? 'px-1 py-0.5 text-[7px]' : 'px-1 py-0.5 text-[8px]'
                          }`}
                        >
                          x{ownedQty}
                        </span>
                      )}

                      <button
                        type="button"
                        data-testid={`build-in-zone-btn-${item.id}`}
                        disabled={!affordable}
                        onClick={() => {
                          if (onSelectCatalogForBuild) {
                            onSelectCatalogForBuild(isActiveBuild ? null : item.id, stockQty);
                          } else {
                            onBuyToInventory(item.id, stockQty);
                          }
                        }}
                        aria-label={`${t(lang, 'holdBuildInZoneBtn')} ${displayName} x${stockQty}`}
                        className={`flex flex-col items-center w-full flex-1 justify-between ${
                          affordable ? 'cursor-pointer' : 'cursor-not-allowed opacity-55'
                        }`}
                      >
                        {item.referenceImage ? (
                          <img
                            src={item.referenceImage}
                            alt={displayName}
                            referrerPolicy="no-referrer"
                            className={`rounded-lg object-cover bg-[#0b0d11] border border-white/10 ${
                              compactMobile ? 'w-11 h-10' : 'w-16 h-12'
                            }`}
                          />
                        ) : (
                          <div
                            className={`rounded-lg bg-[#0b0d11] border border-white/10 flex items-center justify-center font-display font-bold ${
                              compactMobile ? 'w-11 h-10 text-[9px]' : 'w-16 h-12 text-[10px]'
                            }`}
                            style={{ color: item.accentHex }}
                          >
                            {item.category === 'decorations'
                              ? 'LED'
                              : item.category === 'blocks'
                                ? 'BLK'
                                : item.category.toUpperCase().slice(0, 4)}
                          </div>
                        )}

                        <div className="w-full text-center min-w-0 mt-0.5">
                          <p
                            className={`${compactMobile ? 'text-[8.5px]' : 'text-[10px]'} font-semibold text-slate-200 leading-tight truncate`}
                            title={displayName}
                          >
                            {displayName}
                          </p>
                          <p
                            className={`${compactMobile ? 'text-[10px]' : 'text-[12px]'} font-mono-num tabular-nums font-bold leading-tight mt-0.5 ${
                              isActiveBuild ? 'text-sky-300' : 'text-white'
                            }`}
                          >
                            {formatStudioPrice(totalPrice)}
                          </p>
                        </div>
                      </button>

                      {item.id === 'amp_team_audio_4ch' && (
                        <button
                          type="button"
                          data-testid="shop-inspect-team-audio-4ch"
                          onClick={() => setTeamAudioInspectorOpen(true)}
                          title={lang === 'th' ? 'เจาะลึกไฟ 4-CH ตามจังหวะ' : 'Inspect 4-CH Beat LEDs'}
                          aria-label={lang === 'th' ? 'เจาะลึกไฟ 4-CH ตามจังหวะ' : 'Inspect 4-CH Beat LEDs'}
                          className="w-full rounded py-0.5 px-1 text-[8px] font-bold bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 cursor-pointer flex items-center justify-center gap-0.5"
                        >
                          <Activity className="w-2.5 h-2.5" />
                          <span>4-CH</span>
                        </button>
                      )}
                    </div>
                  );
                })}

                {onBuyCustomBassBoost && (
                  <div
                    data-testid="shop-custom-bass-boost-card"
                    className={`shrink-0 rounded-xl border flex flex-col items-center justify-between transition-colors ${
                      compactMobile ? 'w-[104px] p-1.5 gap-1' : 'w-[132px] p-2 gap-1'
                    } ${
                      customBassBoostUnlocked
                        ? 'bg-emerald-950/35 border-emerald-500/45'
                        : 'bg-amber-950/25 border-amber-400/50 hover:border-amber-300'
                    }`}
                  >
                    <div
                      className={`rounded-lg bg-[#0b0d11] border border-amber-400/40 flex items-center justify-center ${
                        compactMobile ? 'w-10 h-9' : 'w-12 h-11'
                      }`}
                    >
                      <Zap className={`${compactMobile ? 'w-4 h-4' : 'w-5 h-5'} ${customBassBoostUnlocked ? 'text-emerald-400' : 'text-amber-400'}`} />
                    </div>
                    <div className="w-full text-center">
                      <p className={`${compactMobile ? 'text-[8.5px]' : 'text-[10px]'} font-bold text-amber-300 truncate`}>
                        {t(lang, 'shopCustomBassTitle')}
                      </p>
                      <p className={`${compactMobile ? 'text-[9.5px]' : 'text-[11px]'} font-mono-num tabular-nums text-white font-bold`}>
                        {formatStudioPrice(CUSTOM_BASS_BOOST_PRICE)}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="buy-custom-bass-boost-btn"
                      disabled={customBassBoostUnlocked || money < CUSTOM_BASS_BOOST_PRICE}
                      onClick={onBuyCustomBassBoost}
                      className={`w-full rounded-md font-bold transition-colors whitespace-nowrap ${
                        compactMobile ? 'py-0.5 px-1 text-[8px]' : 'py-1 px-1.5 text-[9.5px]'
                      } ${
                        customBassBoostUnlocked
                          ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                          : money < CUSTOM_BASS_BOOST_PRICE
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-amber-500 hover:bg-amber-400 text-[#0b0d11] cursor-pointer'
                      }`}
                    >
                      {customBassBoostUnlocked ? t(lang, 'shopCustomBassOwnedBadge') : t(lang, 'shopCustomBassBuyBtn')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* INVENTORY / BACKPACK VIEW (Always available inside & outside warehouse!) */}
          {(dockMode === 'inventory' || !inSpeakerBuildZone) && (
            <div className={compactMobile ? 'p-1.5' : 'p-2.5'}>
              {inventoryItems.length === 0 ? (
                <div
                  className={`flex flex-col sm:flex-row items-center justify-between gap-2 rounded-md bg-[#141822] border border-dashed border-white/15 text-slate-300 ${
                    compactMobile ? 'px-3 py-2 text-[10px]' : 'px-4 py-3 text-xs'
                  }`}
                >
                  <span>{t(lang, 'backpackEmptyHint')}</span>
                  {inSpeakerBuildZone ? (
                    <button
                      type="button"
                      onClick={() => setDockMode('shop')}
                      className={`rounded bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-bold cursor-pointer whitespace-nowrap ${
                        compactMobile ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5'
                      }`}
                    >
                      {t(lang, 'buildInZoneTab')}
                    </button>
                  ) : onGoToSpeakerWarehouse ? (
                    <button
                      type="button"
                      onClick={onGoToSpeakerWarehouse}
                      className={`rounded bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-bold cursor-pointer whitespace-nowrap ${
                        compactMobile ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5'
                      }`}
                    >
                      {t(lang, 'goToSpeakerWarehouseBtn')}
                    </button>
                  ) : null}
                </div>
              ) : (
                <div
                  onWheel={handleHorizontalWheel}
                  className={`flex min-w-0 w-full overflow-x-auto touch-pan-x panel-scroll ${compactMobile ? 'gap-1.5' : 'gap-2.5'}`}
                >
                  {inventoryItems.map(({ item, qty }) => {
                    const isPlacing = placementCatalogId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`shrink-0 rounded-md border flex flex-col justify-between transition-colors ${
                          compactMobile ? 'w-[156px] p-1.5' : 'w-[212px] p-2'
                        } ${
                          isPlacing
                            ? 'bg-[#1a2824] border-emerald-400'
                            : 'bg-[#151923] border-emerald-500/30 hover:border-emerald-400/60'
                        }`}
                      >
                        <div className={`flex items-start ${compactMobile ? 'gap-1.5' : 'gap-2.5'}`}>
                          {item.referenceImage ? (
                            <img
                              src={item.referenceImage}
                              alt={lang === 'th' ? item.thaiName : item.name}
                              referrerPolicy="no-referrer"
                              className={`rounded object-cover bg-[#0b0d11] border border-white/10 shrink-0 ${
                                compactMobile ? 'w-9 h-9' : 'w-12 h-12'
                              }`}
                            />
                          ) : (
                            <div
                              className={`rounded bg-[#0b0d11] border border-white/10 shrink-0 overflow-hidden flex items-center justify-center font-display font-bold ${
                                compactMobile ? 'w-9 h-9 text-[8px]' : 'w-12 h-12 text-[9px]'
                              }`}
                              style={{ color: item.accentHex }}
                            >
                              {item.category === 'decorations'
                                ? 'LED'
                                : item.category === 'blocks'
                                  ? 'BLK'
                                  : item.category.toUpperCase().slice(0, 4)}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p
                              className={`${compactMobile ? 'text-[11px]' : 'text-xs'} font-semibold text-slate-100 leading-tight truncate`}
                              title={lang === 'th' ? item.thaiName : item.name}
                            >
                              {lang === 'th' ? item.thaiName : item.name}
                            </p>
                            <p className={`${compactMobile ? 'text-[10px]' : 'text-[11px]'} font-mono-num text-emerald-400 font-bold mt-0.5`}>
                              {t(lang, 'dockRemainingPrefix')} x{qty}
                            </p>
                          </div>
                        </div>

                        <div className={`flex items-center gap-1 ${compactMobile ? 'mt-1.5' : 'gap-1.5 mt-2'}`}>
                          <button
                            type="button"
                            onClick={() => onSelectCatalogForPlacement(isPlacing ? null : item.id)}
                            className={`flex-1 rounded font-bold transition-colors cursor-pointer whitespace-nowrap ${
                              compactMobile ? 'py-1 px-1.5 text-[10px]' : 'py-1.5 px-2 text-[11px]'
                            } ${
                              isPlacing
                                ? 'bg-amber-400 text-[#0b0d11]'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11]'
                            }`}
                          >
                            {isPlacing ? t(lang, 'dockPlacingBtn') : t(lang, 'dockHoldPlaceBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickPlaceAhead(item.id)}
                            aria-label={`${t(lang, 'dockQuickPlaceTitle')}: ${lang === 'th' ? item.thaiName : item.name}`}
                            title={t(lang, 'dockQuickPlaceTitle')}
                            className={`${compactMobile ? 'p-1' : 'p-1.5'} rounded bg-[#1f2636] hover:bg-[#2a3347] border border-white/15 text-emerald-300 cursor-pointer`}
                          >
                            <Plus className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                          </button>
                          {onSellFromInventory && (
                            <button
                              type="button"
                              data-testid={`sell-inventory-item-${item.id}`}
                              onClick={() => onSellFromInventory(item.id, 1)}
                              aria-label={`${pickLangText(lang, { th: 'ขายคืน', en: 'Sell', my: 'ပြန်ရောင်း', id: 'Jual', km: 'លក់វិញ' })}: ${lang === 'th' ? item.thaiName : item.name}`}
                              title={`${pickLangText(lang, { th: 'ขายคืน 1 ชิ้น', en: 'Sell 1', my: '၁ ခုပြန်ရောင်း', id: 'Jual 1', km: 'លក់វិញ 1' })} (+$${Math.round(item.price * REFUND_RATIO).toLocaleString()})`}
                              className={`${compactMobile ? 'p-1' : 'p-1.5'} rounded bg-rose-600/85 hover:bg-rose-500 text-white cursor-pointer`}
                            >
                              <Trash2 className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                            </button>
                          )}
                          {item.id === 'amp_team_audio_4ch' && (
                            <button
                              type="button"
                              data-testid="inventory-inspect-team-audio-4ch"
                              onClick={() => setTeamAudioInspectorOpen(true)}
                              title={lang === 'th' ? 'เจาะลึกไฟ 4-CH ตามจังหวะ' : 'Inspect 4-CH Beat LEDs'}
                              aria-label={lang === 'th' ? 'เจาะลึกไฟ 4-CH ตามจังหวะ' : 'Inspect 4-CH Beat LEDs'}
                              className={`${compactMobile ? 'p-1' : 'p-1.5'} rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 text-sky-200 cursor-pointer`}
                            >
                              <Activity className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      )}
      </div>

      <TeamAudioInspectorModal
        lang={lang}
        isOpen={teamAudioInspectorOpen}
        onClose={() => setTeamAudioInspectorOpen(false)}
        selectedAmpAnalysis={isTeamAudio4Ch ? selectedAmpAnalysis : undefined}
        getMeterSnapshot={getMeterSnapshot}
        bassBoostActive={bassBoostActive}
        ampStackDistortion={ampStackDistortion}
      />
    </>
  );
};

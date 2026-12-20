import React, { useState } from 'react';
import { RotateCcw, Shirt, X } from './Icons';
import {
  DEFAULT_FEMALE_APPEARANCE,
  DEFAULT_MALE_APPEARANCE,
  EYE_COLOR_PALETTE,
  FACE_EXPRESSION_OPTIONS,
  HAIR_COLOR_SWATCHES,
  HAIR_STYLE_OPTIONS,
  PANTS_COLOR_SWATCHES,
  PANTS_STYLE_OPTIONS,
  SHIRT_COLOR_SWATCHES,
  SHIRT_STYLE_OPTIONS,
  SHOE_COLOR_SWATCHES,
  SHOE_STYLE_OPTIONS,
  SKIN_TONE_PALETTE,
  switchGenderPresetAppearance,
} from '../game/characterRules';
import type {
  CharacterAppearance,
  CharacterEyeColor,
  CharacterGender,
  CharacterSkinTone,
  LanguageCode,
} from '../game/types';

export type WardrobePreviewMotion = 'idle' | 'walk' | 'run' | 'jump';

interface WardrobeModalProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  appearance: CharacterAppearance;
  previewMotion: WardrobePreviewMotion;
  previewYawOffset: number;
  onChangeAppearance: (next: CharacterAppearance) => void;
  onChangePreviewMotion: (motion: WardrobePreviewMotion) => void;
  onChangePreviewYawOffset: (yawRad: number) => void;
  onClose: () => void;
}

type WardrobeTab = 'face' | 'hair' | 'shirt' | 'pants' | 'shoes';

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  lang = 'th',
  compactMobile = false,
  appearance,
  previewMotion,
  previewYawOffset,
  onChangeAppearance,
  onChangePreviewMotion,
  onChangePreviewYawOffset,
  onClose,
}) => {
  const [tab, setTab] = useState<WardrobeTab>('face');
  const isTh = lang === 'th';

  const handleGenderChange = (nextGender: CharacterGender) => {
    onChangeAppearance(switchGenderPresetAppearance(appearance, nextGender));
  };

  const handleReset = () => {
    const preset =
      appearance.gender === 'female' ? DEFAULT_FEMALE_APPEARANCE : DEFAULT_MALE_APPEARANCE;
    onChangeAppearance({ ...preset });
    onChangePreviewYawOffset(0);
    onChangePreviewMotion('idle');
  };

  const tabs: Array<{ id: WardrobeTab; label: string }> = [
    { id: 'face', label: isTh ? 'ใบหน้า' : 'Face' },
    { id: 'hair', label: isTh ? 'ทรงผม' : 'Hair' },
    { id: 'shirt', label: isTh ? 'เสื้อ' : 'Top' },
    { id: 'pants', label: isTh ? 'กางเกง' : 'Bottom' },
    { id: 'shoes', label: isTh ? 'รองเท้า' : 'Shoes' },
  ];

  const motionButtons: Array<{ id: WardrobePreviewMotion; label: string }> = [
    { id: 'idle', label: isTh ? 'ยืน' : 'Idle' },
    { id: 'walk', label: isTh ? 'เดิน' : 'Walk' },
    { id: 'run', label: isTh ? 'วิ่ง' : 'Run' },
    { id: 'jump', label: isTh ? 'กระโดด' : 'Jump' },
  ];

  return (
    <div
      data-testid="wardrobe-modal"
      className={`fixed inset-0 z-40 pointer-events-none flex items-end sm:items-center justify-start modal-backdrop-enter ${
        compactMobile ? 'p-2' : 'p-4 sm:p-6'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={isTh ? 'ปรับแต่งตัวละคร & เสื้อผ้า' : 'Character & Wardrobe'}
    >
      <div
        className={`pointer-events-auto w-full ${
          compactMobile ? 'max-w-[345px] max-h-[76vh]' : 'max-w-[415px] max-h-[90vh]'
        } flex flex-col rounded-lg bg-[#11151d]/95 border border-white/15 shadow-2xl overflow-hidden modal-slide-up-center`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b border-white/10 ${
            compactMobile ? 'px-3.5 py-2.5' : 'px-5 py-3.5'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Shirt className="w-4 h-4 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2
                className={`font-display font-bold text-white truncate ${
                  compactMobile ? 'text-sm' : 'text-base'
                }`}
              >
                {isTh ? '👕 เสื้อผ้า & แต่งตัวละคร' : '👕 Character Wardrobe'}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {isTh
                  ? 'เปลี่ยนเพศ ท่าเดิน-วิ่ง-กระโดด ใบหน้า ทรงผม ชุด และรองเท้า'
                  : 'Customize gender, motion style, face, hair, outfit & shoes'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="wardrobe-close-btn"
            onClick={onClose}
            aria-label={isTh ? 'ปิดหน้าแต่งตัว' : 'Close wardrobe'}
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Gender & Live 3D Motion Controls */}
        <div
          className={`border-b border-white/10 bg-[#0d1017] space-y-2.5 ${
            compactMobile ? 'px-3.5 py-2.5' : 'px-5 py-3'
          }`}
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="wardrobe-gender-male"
              onClick={() => handleGenderChange('male')}
              className={`px-3 py-2 rounded-md border text-xs font-bold transition-colors cursor-pointer ${
                appearance.gender === 'male'
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {isTh ? '♂ ผู้ชาย (Male)' : '♂ Male'}
            </button>
            <button
              type="button"
              data-testid="wardrobe-gender-female"
              onClick={() => handleGenderChange('female')}
              className={`px-3 py-2 rounded-md border text-xs font-bold transition-colors cursor-pointer ${
                appearance.gender === 'female'
                  ? 'bg-pink-500/20 border-pink-400 text-pink-200'
                  : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {isTh ? '♀ ผู้หญิง (Female)' : '♀ Female'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400 shrink-0">
              {isTh ? 'ทดสอบท่าทาง:' : 'Pose:'}
            </span>
            <div className="grid grid-cols-4 gap-1 flex-1">
              {motionButtons.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`wardrobe-motion-${m.id}`}
                  onClick={() => onChangePreviewMotion(m.id)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                    previewMotion === m.id
                      ? 'bg-amber-500 border-amber-400 text-[#0b0d11]'
                      : 'bg-[#171c26] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-medium text-slate-400 shrink-0">
              {isTh ? 'หมุนตัว:' : 'Rotate:'}
            </span>
            <input
              type="range"
              aria-label={isTh ? 'หมุนตัวละคร' : 'Rotate character'}
              min={-Math.PI}
              max={Math.PI}
              step={0.05}
              value={previewYawOffset}
              onChange={(e) => onChangePreviewYawOffset(Number(e.target.value))}
              className="flex-1 accent-amber-500 cursor-pointer"
            />
            <span className="text-[11px] font-mono-num text-slate-300 w-10 text-right">
              {Math.round((previewYawOffset * 180) / Math.PI)}°
            </span>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-5 border-b border-white/10 bg-[#0b0e14]">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`wardrobe-tab-${item.id}`}
              onClick={() => setTab(item.id)}
              className={`py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === item.id
                  ? 'border-amber-400 text-amber-300 bg-[#151a24]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Active Tab Options */}
        <div
          className={`flex-1 overflow-y-auto panel-scroll space-y-4 ${
            compactMobile ? 'p-3.5' : 'p-5'
          }`}
        >
          {tab === 'face' && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'สีผิวตัวละคร' : 'Skin Tone'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(SKIN_TONE_PALETTE) as CharacterSkinTone[]).map((tone) => {
                    const meta = SKIN_TONE_PALETTE[tone];
                    const active = appearance.skinTone === tone;
                    return (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => onChangeAppearance({ ...appearance, skinTone: tone })}
                        className={`flex items-center gap-2.5 p-2 rounded-md border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded border border-white/25 shrink-0"
                          style={{ backgroundColor: meta.hex }}
                        />
                        <span className="text-xs font-medium truncate">
                          {isTh ? meta.labelTh : meta.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'สีดวงตา' : 'Eye Color'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(EYE_COLOR_PALETTE) as CharacterEyeColor[]).map((eye) => {
                    const meta = EYE_COLOR_PALETTE[eye];
                    const active = appearance.eyeColor === eye;
                    return (
                      <button
                        key={eye}
                        type="button"
                        onClick={() => onChangeAppearance({ ...appearance, eyeColor: eye })}
                        className={`flex items-center gap-2 p-2 rounded-md border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded border border-white/25 shrink-0"
                          style={{ backgroundColor: meta.irisHex }}
                        />
                        <span className="text-[11px] font-medium truncate">
                          {isTh ? meta.labelTh : meta.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'สีหน้า & แว่นตา' : 'Expression & Eyewear'}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {FACE_EXPRESSION_OPTIONS.map((opt) => {
                    const active = appearance.faceExpression === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeAppearance({ ...appearance, faceExpression: opt.id })}
                        className={`px-3 py-2 rounded-md border text-left text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {isTh ? opt.labelTh : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'hair' && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'ทรงผม 3D' : '3D Hairstyle'}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {HAIR_STYLE_OPTIONS.map((opt) => {
                    const active = appearance.hairStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`wardrobe-hair-${opt.id}`}
                        onClick={() => onChangeAppearance({ ...appearance, hairStyle: opt.id })}
                        className={`px-3 py-2 rounded-md border text-left text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {isTh ? opt.labelTh : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'สีผม' : 'Hair Color'}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {HAIR_COLOR_SWATCHES.map((sw) => {
                    const active = appearance.hairColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        title={isTh ? sw.labelTh : sw.labelEn}
                        onClick={() => onChangeAppearance({ ...appearance, hairColor: sw.hex })}
                        className={`flex flex-col items-center gap-1 p-1.5 rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded border border-white/25"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="text-[10px] truncate w-full text-center">
                          {isTh ? sw.labelTh : sw.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'shirt' && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'แบบเสื้อผ้าด้านบน' : 'Top Style'}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {SHIRT_STYLE_OPTIONS.map((opt) => {
                    const active = appearance.shirtStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`wardrobe-shirt-${opt.id}`}
                        onClick={() => onChangeAppearance({ ...appearance, shirtStyle: opt.id })}
                        className={`px-3 py-2 rounded-md border text-left text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {isTh ? opt.labelTh : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'สีเสื้อ' : 'Top Color'}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {SHIRT_COLOR_SWATCHES.map((sw) => {
                    const active = appearance.shirtColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        title={isTh ? sw.labelTh : sw.labelEn}
                        onClick={() => onChangeAppearance({ ...appearance, shirtColor: sw.hex })}
                        className={`flex flex-col items-center gap-1 p-1.5 rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded border border-white/25"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="text-[10px] truncate w-full text-center">
                          {isTh ? sw.labelTh : sw.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'pants' && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'แบบกางเกง / กระโปรง' : 'Bottom Style'}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {PANTS_STYLE_OPTIONS.map((opt) => {
                    const active = appearance.pantsStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`wardrobe-pants-${opt.id}`}
                        onClick={() => onChangeAppearance({ ...appearance, pantsStyle: opt.id })}
                        className={`px-3 py-2 rounded-md border text-left text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {isTh ? opt.labelTh : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'สีกางเกง / กระโปรง' : 'Bottom Color'}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PANTS_COLOR_SWATCHES.map((sw) => {
                    const active = appearance.pantsColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        title={isTh ? sw.labelTh : sw.labelEn}
                        onClick={() => onChangeAppearance({ ...appearance, pantsColor: sw.hex })}
                        className={`flex items-center gap-2 p-2 rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded border border-white/25 shrink-0"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="text-[11px] truncate">
                          {isTh ? sw.labelTh : sw.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'shoes' && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'แบบรองเท้า' : 'Shoe Style'}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {SHOE_STYLE_OPTIONS.map((opt) => {
                    const active = appearance.shoeStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`wardrobe-shoes-${opt.id}`}
                        onClick={() => onChangeAppearance({ ...appearance, shoeStyle: opt.id })}
                        className={`px-3 py-2 rounded-md border text-left text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {isTh ? opt.labelTh : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  {isTh ? 'สีรองเท้า' : 'Shoe Color'}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {SHOE_COLOR_SWATCHES.map((sw) => {
                    const active = appearance.shoeColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        title={isTh ? sw.labelTh : sw.labelEn}
                        onClick={() => onChangeAppearance({ ...appearance, shoeColor: sw.hex })}
                        className={`flex items-center gap-2 p-2 rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#171c26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded border border-white/25 shrink-0"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="text-[11px] truncate">
                          {isTh ? sw.labelTh : sw.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div
          className={`border-t border-white/10 bg-[#0d1017] flex items-center justify-between gap-2 ${
            compactMobile ? 'px-3.5 py-2.5' : 'px-5 py-3.5'
          }`}
        >
          <button
            type="button"
            data-testid="wardrobe-reset-btn"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#181d28] hover:bg-[#222938] border border-white/10 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isTh ? 'รีเซ็ตชุด' : 'Reset'}</span>
          </button>
          <button
            type="button"
            data-testid="wardrobe-save-btn"
            onClick={onClose}
            className="px-5 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            {isTh ? 'บันทึกชุดนี้' : 'Save Look'}
          </button>
        </div>
      </div>
    </div>
  );
};

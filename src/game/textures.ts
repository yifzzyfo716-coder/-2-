import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTexturePack {
  duratexBump: THREE.CanvasTexture;
  hexGrilleAlpha: THREE.CanvasTexture;
  hexGrilleAlbedo: THREE.CanvasTexture;
  wartechBadge: THREE.CanvasTexture;
  nexonBadge: THREE.CanvasTexture;
  chAudioBadge: THREE.CanvasTexture;
  gipOutline: THREE.CanvasTexture;
  meowEngrave: THREE.CanvasTexture;
  uAcousticBadge: THREE.CanvasTexture;
  uAcousticSide: THREE.CanvasTexture;
  wartechAmpFace: THREE.CanvasTexture;
  nexonTurboCap: THREE.CanvasTexture;
  nexonRearSpec: THREE.CanvasTexture;
  dxCutoutAlpha: THREE.CanvasTexture;
  dxCutoutAlbedo: THREE.CanvasTexture;
  tamumiConeTex: THREE.CanvasTexture;
  thaiFlag: THREE.CanvasTexture;
  cinemaScreenFrame: THREE.CanvasTexture;
  cinemaMarqueeBanner: THREE.CanvasTexture;
  ampFaces: Record<string, THREE.CanvasTexture>;
  curveChevronSign: THREE.CanvasTexture;
  groundGrass: THREE.CanvasTexture;
  groundGrassBump: THREE.CanvasTexture;
  gravelRoad: THREE.CanvasTexture;
  warehouseConcrete: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
  pineBark: THREE.CanvasTexture;
  watArchSign: THREE.CanvasTexture;
  watRedSign: THREE.CanvasTexture;
  watBillboard: THREE.CanvasTexture;
  sunHalo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  saHornLogoDecal: THREE.CanvasTexture;
  saDriverCap: THREE.CanvasTexture;
  generatorCanopySide: THREE.CanvasTexture;
  generatorControlPanel: THREE.CanvasTexture;
  chatriSideSticker: THREE.CanvasTexture;
  victoryMaxOnnutPlaque: THREE.CanvasTexture;
  victoryBottomPlaque: THREE.CanvasTexture;
  victoryWhiteBezelGrain: THREE.CanvasTexture;
  victoryGorillaDustcap: THREE.CanvasTexture;
  stomZombieCenter: THREE.CanvasTexture;
  phitoonCenterPlate: THREE.CanvasTexture;
  ekachaiStencil: THREE.CanvasTexture;
  addNoeyFullSystemBadge: THREE.CanvasTexture;
  villageJarGlaze: THREE.CanvasTexture;
  villageJarZincLid: THREE.CanvasTexture;
  snowGround: THREE.CanvasTexture;
  iceRink: THREE.CanvasTexture;
  snowTruckBody: THREE.CanvasTexture;
  snowTruckPlate: THREE.CanvasTexture;
  teamAudioHexAlpha: THREE.CanvasTexture;
  teamAudioHexAlbedo: THREE.CanvasTexture;
}

function makeAmpFaceTexture(
  aniso: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  w = 1024,
  h = 280,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(w, h);
  draw(ctx, w, h);
  return finalizeTexture(c, aniso, true);
}

export function createTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  const aniso = Math.min(maxAnisotropy || 4, 8);

  // 1. Duratex / textured black cabinet paint bump map
  const [dC, dCtx] = makeCanvas(256, 256);
  const img = dCtx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 90 + Math.floor(Math.random() * 145);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  dCtx.putImageData(img, 0, 0);
  const duratexBump = finalizeTexture(dC, aniso, false, 3, 3);

  // 2. Hexagonal perforated speaker steel grille (alpha + metallic color)
  const [gA, gACtx] = makeCanvas(256, 256);
  const [gC, gCCtx] = makeCanvas(256, 256);
  gACtx.fillStyle = '#ffffff';
  gACtx.fillRect(0, 0, 256, 256);
  gCCtx.fillStyle = '#14171d';
  gCCtx.fillRect(0, 0, 256, 256);
  const r = 9;
  const dx = r * 2.15;
  const dy = r * 1.86;
  for (let row = -1; row < 20; row++) {
    for (let col = -1; col < 16; col++) {
      const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
      const cy = row * dy;
      gACtx.beginPath();
      gCCtx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (Math.PI / 3) * k + Math.PI / 6;
        const px = cx + Math.cos(ang) * (r * 0.8);
        const py = cy + Math.sin(ang) * (r * 0.8);
        if (k === 0) {
          gACtx.moveTo(px, py);
          gCCtx.moveTo(px, py);
        } else {
          gACtx.lineTo(px, py);
          gCCtx.lineTo(px, py);
        }
      }
      gACtx.closePath();
      gACtx.fillStyle = '#000000';
      gACtx.fill();
      gCCtx.closePath();
      gCCtx.strokeStyle = '#2d3340';
      gCCtx.lineWidth = 1.5;
      gCCtx.stroke();
    }
  }
  const hexGrilleAlpha = finalizeTexture(gA, aniso, false, 3, 4);
  const hexGrilleAlbedo = finalizeTexture(gC, aniso, true, 3, 4);

  // 2b. Team Audio 4-CH bold stamped honeycomb intake grille (large open hexes matching IMG_0941 / IMG_0942)
  const [taHA, taHACtx] = makeCanvas(256, 256);
  const [taHC, taHCCtx] = makeCanvas(256, 256);
  taHACtx.fillStyle = '#ffffff';
  taHACtx.fillRect(0, 0, 256, 256);
  taHCCtx.fillStyle = '#14171d';
  taHCCtx.fillRect(0, 0, 256, 256);
  // Subtle brushed metal highlight on grille webbing
  taHCCtx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let sy = 0; sy < 256; sy += 4) {
    taHCCtx.fillRect(0, sy, 256, 1);
  }
  const taR = 26;
  const taDx = taR * 2.02;
  const taDy = taR * 1.75;
  for (let row = -1; row < 8; row++) {
    for (let col = -1; col < 7; col++) {
      const cx = col * taDx + (row % 2 === 0 ? 0 : taDx * 0.5);
      const cy = row * taDy;
      taHACtx.beginPath();
      taHCCtx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (Math.PI / 3) * k + Math.PI / 6;
        const px = cx + Math.cos(ang) * (taR * 0.84);
        const py = cy + Math.sin(ang) * (taR * 0.84);
        if (k === 0) {
          taHACtx.moveTo(px, py);
          taHCCtx.moveTo(px, py);
        } else {
          taHACtx.lineTo(px, py);
          taHCCtx.lineTo(px, py);
        }
      }
      taHACtx.closePath();
      taHACtx.fillStyle = '#000000';
      taHACtx.fill();
      taHCCtx.closePath();
      taHCCtx.strokeStyle = '#333b4a';
      taHCCtx.lineWidth = 3.2;
      taHCCtx.stroke();
    }
  }
  const teamAudioHexAlpha = finalizeTexture(taHA, aniso, false, 1.35, 1.15);
  const teamAudioHexAlbedo = finalizeTexture(taHC, aniso, true, 1.35, 1.15);

  // Helper: draw corner screws & crisp dial tick rings on amp silkscreens
  const drawHexScrew = (ctx: CanvasRenderingContext2D, sx: number, sy: number, rScrew = 6) => {
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(sx, sy, rScrew, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - rScrew * 0.55, sy);
    ctx.lineTo(sx + rScrew * 0.55, sy);
    ctx.moveTo(sx, sy - rScrew * 0.55);
    ctx.lineTo(sx, sy + rScrew * 0.55);
    ctx.stroke();
  };

  const drawKnobTicks = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rad: number,
    color = '#e2e8f0',
    dots = false,
  ) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      if (dots) {
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (rad - 5), cy + Math.sin(a) * (rad - 5));
        ctx.lineTo(cx + Math.cos(a) * (rad + 4), cy + Math.sin(a) * (rad + 4));
        ctx.stroke();
      }
    }
  };

  // 3. WARTECH metal badge (matching image-3: K|< geometric emblem + bold WARTECH + corner rivets)
  const [wC, wCtx] = makeCanvas(512, 128);
  wCtx.fillStyle = '#0c0f14';
  wCtx.fillRect(0, 0, 512, 128);
  wCtx.strokeStyle = '#64748b';
  wCtx.lineWidth = 5;
  wCtx.strokeRect(4, 4, 504, 120);
  drawHexScrew(wCtx, 18, 18, 4);
  drawHexScrew(wCtx, 494, 18, 4);
  drawHexScrew(wCtx, 18, 110, 4);
  drawHexScrew(wCtx, 494, 110, 4);
  wCtx.fillStyle = '#f8fafc';
  wCtx.fillRect(28, 30, 14, 68);
  wCtx.beginPath();
  wCtx.moveTo(46, 64);
  wCtx.lineTo(86, 30);
  wCtx.lineTo(86, 98);
  wCtx.closePath();
  wCtx.fill();
  wCtx.fillRect(92, 30, 8, 68);
  wCtx.font = '800 62px "Chakra Petch", sans-serif';
  wCtx.textAlign = 'left';
  wCtx.textBaseline = 'middle';
  wCtx.fillText('WARTECH', 114, 67);
  const wartechBadge = finalizeTexture(wC, aniso, true);

  // 4. SPEAKER BY NEXON small badge (matching image-3)
  const [nC, nCtx] = makeCanvas(280, 108);
  nCtx.fillStyle = '#10141c';
  nCtx.fillRect(0, 0, 280, 108);
  nCtx.strokeStyle = '#94a3b8';
  nCtx.lineWidth = 4;
  nCtx.strokeRect(3, 3, 274, 102);
  drawHexScrew(nCtx, 14, 14, 3);
  drawHexScrew(nCtx, 266, 14, 3);
  drawHexScrew(nCtx, 14, 94, 3);
  drawHexScrew(nCtx, 266, 94, 3);
  nCtx.fillStyle = '#cbd5e1';
  nCtx.font = '700 18px "Chakra Petch", sans-serif';
  nCtx.textAlign = 'center';
  nCtx.fillText('SPEAKER BY', 140, 32);
  nCtx.fillStyle = '#ffffff';
  nCtx.font = '800 38px "Chakra Petch", sans-serif';
  nCtx.fillText('NEXON', 140, 72);
  nCtx.strokeStyle = '#e2e8f0';
  nCtx.lineWidth = 3;
  nCtx.beginPath();
  nCtx.moveTo(42, 82);
  nCtx.lineTo(238, 82);
  nCtx.stroke();
  const nexonBadge = finalizeTexture(nC, aniso, true);

  // 5. CHLaudio gold badge (matching image-4)
  const [chC, chCtx] = makeCanvas(512, 140);
  chCtx.fillStyle = '#0c0d11';
  chCtx.fillRect(0, 0, 512, 140);
  chCtx.strokeStyle = '#94a3b8';
  chCtx.lineWidth = 4;
  chCtx.strokeRect(4, 4, 504, 132);
  drawHexScrew(chCtx, 18, 18, 4.5);
  drawHexScrew(chCtx, 494, 18, 4.5);
  drawHexScrew(chCtx, 18, 122, 4.5);
  drawHexScrew(chCtx, 494, 122, 4.5);
  chCtx.fillStyle = '#ecc94b';
  chCtx.font = '800 76px "Chakra Petch", sans-serif';
  chCtx.textAlign = 'center';
  chCtx.textBaseline = 'middle';
  chCtx.fillText('CHLaudio', 256, 74);
  const chAudioBadge = finalizeTexture(chC, aniso, true);

  // 6. GIP. outlined stencil on CH Audio blue panel (matching image-4)
  const [gipC, gipCtx] = makeCanvas(512, 180);
  gipCtx.clearRect(0, 0, 512, 180);
  gipCtx.strokeStyle = '#e2e8f0';
  gipCtx.lineWidth = 6;
  gipCtx.font = '900 124px "Chakra Petch", sans-serif';
  gipCtx.textAlign = 'center';
  gipCtx.textBaseline = 'middle';
  gipCtx.strokeText('GIP.', 256, 94);
  gipCtx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  gipCtx.lineWidth = 2;
  gipCtx.strokeText('GIP.', 256, 94);
  const gipOutline = finalizeTexture(gipC, aniso, true);

  // 7. แมวเหมียว engraved custom cat panel (matching Screenshot_2026-05-15_151613)
  const [mC, mCtx] = makeCanvas(512, 512);
  mCtx.fillStyle = '#181c22';
  mCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const shade = 20 + Math.floor(Math.random() * 24);
    mCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    mCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Upper horizontal recessed cabinet shadow seam
  mCtx.strokeStyle = '#07080b';
  mCtx.lineWidth = 5;
  mCtx.beginPath();
  mCtx.moveTo(22, 108);
  mCtx.lineTo(490, 108);
  mCtx.stroke();
  mCtx.strokeStyle = '#2d333d';
  mCtx.lineWidth = 2;
  mCtx.beginPath();
  mCtx.moveTo(22, 112);
  mCtx.lineTo(490, 112);
  mCtx.stroke();

  // Grumpy cat engraved line art + top tuft
  mCtx.strokeStyle = '#07090d';
  mCtx.lineWidth = 8;
  mCtx.lineJoin = 'round';
  mCtx.beginPath();
  mCtx.moveTo(146, 200);
  mCtx.quadraticCurveTo(132, 152, 148, 128);
  mCtx.lineTo(205, 162);
  mCtx.lineTo(232, 134);
  mCtx.lineTo(256, 156);
  mCtx.lineTo(298, 162);
  mCtx.lineTo(354, 126);
  mCtx.quadraticCurveTo(374, 154, 360, 202);
  mCtx.bezierCurveTo(395, 245, 382, 326, 256, 330);
  mCtx.bezierCurveTo(130, 326, 117, 245, 146, 200);
  mCtx.stroke();

  // Grumpy slanted crescent eyes & whiskers
  mCtx.fillStyle = '#0b0d12';
  mCtx.beginPath();
  mCtx.moveTo(166, 232);
  mCtx.lineTo(238, 258);
  mCtx.quadraticCurveTo(206, 286, 166, 232);
  mCtx.fill();
  mCtx.beginPath();
  mCtx.moveTo(346, 232);
  mCtx.lineTo(274, 258);
  mCtx.quadraticCurveTo(306, 286, 346, 232);
  mCtx.fill();

  mCtx.strokeStyle = '#07090d';
  mCtx.lineWidth = 6;
  for (const [x1, y1, x2, y2] of [
    [138, 284, 72, 276],
    [142, 298, 66, 304],
    [148, 312, 86, 326],
    [374, 284, 440, 276],
    [370, 298, 446, 304],
    [364, 312, 426, 326],
  ]) {
    mCtx.beginPath();
    mCtx.moveTo(x1, y1);
    mCtx.lineTo(x2, y2);
    mCtx.stroke();
  }

  // Deep engraved Thai "แมวเหมียว" lettering
  mCtx.strokeStyle = '#07090d';
  mCtx.lineWidth = 7;
  mCtx.font = '800 84px "Kanit", sans-serif';
  mCtx.textAlign = 'center';
  mCtx.strokeText('แมวเหมียว', 256, 434);
  mCtx.fillStyle = '#252a34';
  mCtx.fillText('แมวเหมียว', 256, 434);
  const meowEngrave = finalizeTexture(mC, aniso, true);

  // 8. U-ACOUSTIC center badge & side engraving (matching image-2)
  const [ubC, ubCtx] = makeCanvas(256, 256);
  ubCtx.fillStyle = '#0b0d11';
  ubCtx.fillRect(0, 0, 256, 256);
  ubCtx.strokeStyle = '#f8fafc';
  ubCtx.lineWidth = 10;
  ubCtx.strokeRect(8, 8, 240, 240);
  ubCtx.fillStyle = '#ffffff';
  ubCtx.font = '900 124px "Chakra Petch", sans-serif';
  ubCtx.textAlign = 'center';
  ubCtx.fillText('U', 128, 128);
  ubCtx.font = '800 32px "Chakra Petch", sans-serif';
  ubCtx.fillText('ACOUSTIC', 128, 178);
  ubCtx.fillStyle = '#facc15';
  ubCtx.fillRect(28, 198, 200, 26);
  ubCtx.fillStyle = '#0f172a';
  ubCtx.font = '700 16px sans-serif';
  ubCtx.fillText('BY SATUK BURIRAM', 128, 217);
  const uAcousticBadge = finalizeTexture(ubC, aniso, true);

  const [usC, usCtx] = makeCanvas(512, 512);
  usCtx.fillStyle = '#14181f';
  usCtx.fillRect(0, 0, 512, 512);
  usCtx.fillStyle = '#8b95a5';
  usCtx.font = '800 54px "Chakra Petch", sans-serif';
  usCtx.fillText('U-ACOUSTIC', 46, 126);
  usCtx.fillStyle = '#64748b';
  usCtx.font = '700 30px "Chakra Petch", sans-serif';
  usCtx.fillText('MADE IN SATUK', 46, 178);
  usCtx.fillText('BURIRAM THAILAND', 46, 214);
  usCtx.strokeStyle = '#cbd5e1';
  usCtx.lineWidth = 4;
  usCtx.beginPath();
  usCtx.moveTo(46, 266);
  usCtx.lineTo(240, 266);
  usCtx.lineTo(265, 232);
  usCtx.lineTo(286, 326);
  usCtx.lineTo(312, 134);
  usCtx.lineTo(338, 396);
  usCtx.lineTo(362, 232);
  usCtx.lineTo(384, 276);
  usCtx.lineTo(410, 266);
  usCtx.lineTo(470, 266);
  usCtx.stroke();
  const uAcousticSide = finalizeTexture(usC, aniso, true);

  // 9. WARTECH POWERAMP TRANSISTOR BIPOLAR 1500 faceplate (matching Screenshot_2026-05-06_004240)
  const [ampC, ampCtx] = makeCanvas(1024, 200);
  ampCtx.fillStyle = '#141820';
  ampCtx.fillRect(0, 0, 1024, 200);
  ampCtx.fillStyle = '#252b36';
  ampCtx.fillRect(0, 0, 1024, 34);
  ampCtx.fillStyle = '#f8fafc';
  ampCtx.font = 'italic 800 22px "Chakra Petch", sans-serif';
  ampCtx.textAlign = 'center';
  ampCtx.fillText('POWERAMP TRANSISTOR BIPOLAR 1500', 512, 24);
  // Subtle cooling slit backdrop under 3D heatsink wings
  ampCtx.fillStyle = '#090b0f';
  for (let x = 18; x < 236; x += 14) ampCtx.fillRect(x, 40, 7, 152);
  for (let x = 788; x < 1006; x += 14) ampCtx.fillRect(x, 40, 7, 152);
  // WARTECH badge + Switching Power Supply
  ampCtx.fillStyle = '#ffffff';
  ampCtx.font = '800 24px "Chakra Petch", sans-serif';
  ampCtx.fillText('WARTECH', 345, 92);
  ampCtx.fillStyle = '#cbd5e1';
  ampCtx.font = '600 16px sans-serif';
  ampCtx.fillText('Switching', 345, 132);
  ampCtx.fillText('Power Supply', 345, 154);
  const drawWartechDial = (cx: number, cy: number, title: string, sub: string) => {
    ampCtx.fillStyle = '#e2e8f0';
    ampCtx.font = '700 12px sans-serif';
    ampCtx.fillText(title, cx, cy - 58);
    ampCtx.font = '600 10px sans-serif';
    ampCtx.fillText(sub, cx, cy - 45);
    drawKnobTicks(ampCtx, cx, cy, 38, '#f8fafc', true);
    ampCtx.fillStyle = '#94a3b8';
    ampCtx.font = '600 10px monospace';
    ampCtx.fillText('MIN', cx - 32, cy + 44);
    ampCtx.fillText('MAX', cx + 32, cy + 44);
  };
  drawWartechDial(455, 124, 'MASTER LEFT', '(BRIDGE MONO)');
  drawWartechDial(645, 124, 'MASTER RIGHT', '');
  ampCtx.fillStyle = '#cbd5e1';
  ampCtx.font = '700 11px monospace';
  ampCtx.fillText('PROTEC', 550, 62);
  ampCtx.fillText('CLIP', 550, 86);
  ampCtx.fillText('+6', 550, 110);
  ampCtx.fillText('0', 550, 132);
  ampCtx.fillText('-6', 550, 156);
  ampCtx.fillText('LEFT   RIGHT', 550, 184);
  const wartechAmpFace = finalizeTexture(ampC, aniso, true);

  // 9b. Nexon Turbo Mid center phase plug decal + Rear QC/Barcode spec sticker (IMG_0964 / IMG_0965)
  const [ntC, ntCtx] = makeCanvas(256, 256);
  ntCtx.fillStyle = '#0c0f14';
  ntCtx.fillRect(0, 0, 256, 256);
  ntCtx.strokeStyle = '#ffffff';
  ntCtx.lineWidth = 6;
  ntCtx.beginPath();
  ntCtx.arc(128, 128, 114, 0, Math.PI * 2);
  ntCtx.stroke();
  ntCtx.fillStyle = '#1e293b';
  ntCtx.fillRect(22, 98, 212, 58);
  ntCtx.strokeStyle = '#38bdf8';
  ntCtx.lineWidth = 3;
  ntCtx.strokeRect(22, 98, 212, 58);
  ntCtx.fillStyle = '#f8fafc';
  ntCtx.font = '800 22px "Chakra Petch", sans-serif';
  ntCtx.textAlign = 'center';
  ntCtx.fillText('TURBO MID.', 128, 82);
  ntCtx.font = '900 40px "Chakra Petch", sans-serif';
  ntCtx.fillText('NEXON', 128, 141);
  ntCtx.fillStyle = '#cbd5e1';
  ntCtx.font = '600 14px sans-serif';
  ntCtx.fillText('ENGINEER ELECTRONIC', 128, 194);
  const nexonTurboCap = finalizeTexture(ntC, aniso, true);

  const [nrC, nrCtx] = makeCanvas(256, 128);
  nrCtx.fillStyle = '#f8fafc';
  nrCtx.fillRect(0, 0, 256, 128);
  nrCtx.strokeStyle = '#cbd5e1';
  nrCtx.lineWidth = 4;
  nrCtx.strokeRect(2, 2, 252, 124);
  nrCtx.fillStyle = '#0f172a';
  nrCtx.font = '700 16px sans-serif';
  nrCtx.textAlign = 'center';
  nrCtx.fillText('ENGINEER ELECTRONICS', 128, 22);
  nrCtx.font = '600 13px sans-serif';
  nrCtx.fillText('Constant Directivity Horn 12" NIT', 128, 42);
  for (let bx = 34; bx < 222; bx += 6) {
    nrCtx.fillRect(bx, 52, bx % 12 === 0 ? 3 : 1.5, 34);
  }
  nrCtx.fillStyle = '#dc2626';
  nrCtx.fillRect(88, 94, 80, 22);
  nrCtx.fillStyle = '#ffffff';
  nrCtx.font = '700 13px sans-serif';
  nrCtx.fillText('QC PASS', 128, 110);
  const nexonRearSpec = finalizeTexture(nrC, aniso, true);

  // 9c. DX cutout alpha + albedo for sub_dx_horn center fin (matching Screenshot_2026-05-15_151716)
  const [dxaC, dxaCtx] = makeCanvas(512, 512);
  const [dxbC, dxbCtx] = makeCanvas(512, 512);
  dxaCtx.fillStyle = '#ffffff';
  dxaCtx.fillRect(0, 0, 512, 512);
  dxbCtx.fillStyle = '#191c22';
  dxbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const shade = 20 + Math.floor(Math.random() * 20);
    dxbCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    dxbCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Cut out bold italic "DX" silhouette in lower-front section of fin
  dxaCtx.save();
  dxaCtx.translate(270, 395);
  dxaCtx.transform(1, -0.18, -0.25, 1, 0, 0);
  dxaCtx.fillStyle = '#000000';
  dxaCtx.font = '900 148px "Chakra Petch", sans-serif';
  dxaCtx.textAlign = 'center';
  dxaCtx.textBaseline = 'middle';
  dxaCtx.fillText('DX', 0, 0);
  dxaCtx.restore();
  const dxCutoutAlpha = finalizeTexture(dxaC, aniso, false);
  const dxCutoutAlbedo = finalizeTexture(dxbC, aniso, true);

  // 9d. Tamumi woven cone texture (NO outer ring torus — pure woven radial fibers + TAMUMI logo, matching image-6)
  const [tcC, tcCtx] = makeCanvas(512, 512);
  const tcGrad = tcCtx.createRadialGradient(256, 256, 30, 256, 256, 252);
  tcGrad.addColorStop(0, '#0f1116');
  tcGrad.addColorStop(0.32, '#1f232c');
  tcGrad.addColorStop(0.86, '#14171d');
  tcGrad.addColorStop(1, '#090b0f');
  tcCtx.fillStyle = tcGrad;
  tcCtx.fillRect(0, 0, 512, 512);
  tcCtx.strokeStyle = 'rgba(255,255,255,0.06)';
  tcCtx.lineWidth = 2;
  for (let rRing = 48; rRing < 245; rRing += 14) {
    tcCtx.beginPath();
    tcCtx.arc(256, 256, rRing, 0, Math.PI * 2);
    tcCtx.stroke();
  }
  tcCtx.strokeStyle = 'rgba(0,0,0,0.45)';
  for (let a = 0; a < 36; a++) {
    const rad = (a / 36) * Math.PI * 2;
    tcCtx.beginPath();
    tcCtx.moveTo(256 + Math.cos(rad) * 42, 256 + Math.sin(rad) * 42);
    tcCtx.lineTo(256 + Math.cos(rad) * 246, 256 + Math.sin(rad) * 246);
    tcCtx.stroke();
  }
  // Small red/white TAMUMI badge printed on upper cone (matching image-6)
  tcCtx.fillStyle = '#dc2626';
  tcCtx.fillRect(216, 108, 88, 30);
  tcCtx.fillStyle = '#ffffff';
  tcCtx.font = '900 18px "Chakra Petch", sans-serif';
  tcCtx.textAlign = 'center';
  tcCtx.fillText('TAMUMI', 260, 129);
  const tamumiConeTex = finalizeTexture(tcC, aniso, true);

  // 9e. Official Thai National Flag (ธงไตรรงค์: แดง 1 : ขาว 1 : น้ำเงิน 2 : ขาว 1 : แดง 1)
  const [tfC, tfCtx] = makeCanvas(512, 342);
  const unitH = 342 / 6;
  tfCtx.fillStyle = '#a51931';
  tfCtx.fillRect(0, 0, 512, unitH);
  tfCtx.fillStyle = '#f4f5f8';
  tfCtx.fillRect(0, unitH, 512, unitH);
  tfCtx.fillStyle = '#2d2a4a';
  tfCtx.fillRect(0, unitH * 2, 512, unitH * 2);
  tfCtx.fillStyle = '#f4f5f8';
  tfCtx.fillRect(0, unitH * 4, 512, unitH);
  tfCtx.fillStyle = '#a51931';
  tfCtx.fillRect(0, unitH * 5, 512, unitH);
  // Subtle woven fabric shading & vertical seam near pole
  for (let y = 0; y < 342; y += 3) {
    tfCtx.fillStyle = 'rgba(0,0,0,0.035)';
    tfCtx.fillRect(0, y, 512, 1);
  }
  tfCtx.fillStyle = 'rgba(255,255,255,0.22)';
  tfCtx.fillRect(0, 0, 10, 342);
  const thaiFlag = finalizeTexture(tfC, aniso, true);

  // 9f. Outdoor Movie Screen (จอหนังกลางแปลง) + Red/Gold Marquee Header
  const [csfC, csfCtx] = makeCanvas(1024, 576);
  // Dark perimeter vinyl hem with silver lacing eyelets
  csfCtx.fillStyle = '#181b22';
  csfCtx.fillRect(0, 0, 1024, 576);
  for (let gx = 28; gx < 1024; gx += 46) {
    for (const gy of [14, 562]) {
      csfCtx.fillStyle = '#cbd5e1';
      csfCtx.beginPath();
      csfCtx.arc(gx, gy, 5, 0, Math.PI * 2);
      csfCtx.fill();
    }
  }
  for (let gy = 28; gy < 576; gy += 46) {
    for (const gx of [14, 1010]) {
      csfCtx.fillStyle = '#cbd5e1';
      csfCtx.beginPath();
      csfCtx.arc(gx, gy, 5, 0, Math.PI * 2);
      csfCtx.fill();
    }
  }
  // White projection canvas border
  csfCtx.fillStyle = '#f1f5f9';
  csfCtx.fillRect(30, 30, 964, 516);
  // Projected cinema artwork inside 16:9 screen: sunset temple fair sky, spotlight beams, festive skyline
  const mGrad = csfCtx.createLinearGradient(0, 46, 0, 530);
  mGrad.addColorStop(0, '#0f172a');
  mGrad.addColorStop(0.45, '#1e3a8a');
  mGrad.addColorStop(0.75, '#b45309');
  mGrad.addColorStop(1, '#1e1b4b');
  csfCtx.fillStyle = mGrad;
  csfCtx.fillRect(44, 44, 936, 488);
  // Warm projector sun halo
  const pSun = csfCtx.createRadialGradient(512, 270, 18, 512, 270, 260);
  pSun.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  pSun.addColorStop(0.35, 'rgba(249, 115, 22, 0.55)');
  pSun.addColorStop(1, 'rgba(15, 23, 42, 0)');
  csfCtx.fillStyle = pSun;
  csfCtx.fillRect(44, 44, 936, 488);
  // Silhouette Thai temple roofs & trees along lower cinema frame
  csfCtx.fillStyle = '#090d16';
  csfCtx.fillRect(44, 426, 936, 106);
  for (const tx of [220, 512, 804]) {
    csfCtx.beginPath();
    csfCtx.moveTo(tx - 95, 426);
    csfCtx.lineTo(tx, 308);
    csfCtx.lineTo(tx + 95, 426);
    csfCtx.closePath();
    csfCtx.fill();
  }
  // Golden Thai movie typography overlay
  csfCtx.fillStyle = '#fef08a';
  csfCtx.font = '800 54px "Kanit", sans-serif';
  csfCtx.textAlign = 'center';
  csfCtx.fillText('เทศกาลหนังกลางแปลง', 512, 212);
  csfCtx.fillStyle = '#ffffff';
  csfCtx.font = '700 30px "Kanit", sans-serif';
  csfCtx.fillText('คืนความสุขลานวัดนาโคก · ภาพยนตร์ไทย 4K', 512, 270);
  csfCtx.fillStyle = 'rgba(0,0,0,0.65)';
  csfCtx.fillRect(44, 44, 936, 36);
  csfCtx.fillRect(44, 496, 936, 36);
  const cinemaScreenFrame = finalizeTexture(csfC, aniso, true);

  const [cmbC, cmbCtx] = makeCanvas(1024, 144);
  const bGrad = cmbCtx.createLinearGradient(0, 0, 1024, 0);
  bGrad.addColorStop(0, '#7f1d1d');
  bGrad.addColorStop(0.5, '#b91c1c');
  bGrad.addColorStop(1, '#7f1d1d');
  cmbCtx.fillStyle = bGrad;
  cmbCtx.fillRect(0, 0, 1024, 144);
  cmbCtx.strokeStyle = '#fbbf24';
  cmbCtx.lineWidth = 8;
  cmbCtx.strokeRect(6, 6, 1012, 132);
  cmbCtx.fillStyle = '#fef08a';
  cmbCtx.font = '800 42px "Kanit", sans-serif';
  cmbCtx.textAlign = 'center';
  cmbCtx.textBaseline = 'middle';
  cmbCtx.fillText('★ ภาพยนตร์กลางแปลง · เครื่องไฟวัยรุ่น 2 ★', 512, 74, 930);
  const cinemaMarqueeBanner = finalizeTexture(cmbC, aniso, true);

  // 9g. Procedural faceplates for all power amps, mic racks, & pre-amp (upgraded 1:1 with user photos)
  const drawPerforatedVents = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    dotColor = '#090b0f',
    step = 11,
    radius = 3.2,
  ) => {
    ctx.fillStyle = dotColor;
    for (let gy = y; gy < y + h; gy += step) {
      for (let gx = x; gx < x + w; gx += step) {
        ctx.beginPath();
        ctx.arc(gx, gy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const drawChevronGrilleOutline = (ctx: CanvasRenderingContext2D, isRight: boolean) => {
    ctx.save();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    if (isRight) {
      ctx.translate(1024, 0);
      ctx.scale(-1, 1);
    }
    // 5 Heritage chevron V bands on left wing
    for (let b = 0; b < 5; b++) {
      const topY = 24 + b * 40;
      ctx.beginPath();
      ctx.moveTo(64, topY);
      ctx.lineTo(240, topY);
      ctx.lineTo(318, topY + 46);
      ctx.lineTo(392, topY + 46);
      ctx.stroke();
    }
    ctx.restore();
  };

  const ampFaces: Record<string, THREE.CanvasTexture> = {
    amp_wartech_cyber_td: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#12151c';
      ctx.fillRect(0, 0, w, h);
      drawPerforatedVents(ctx, 48, 28, 286, h - 56, '#05070a', 10, 3.3);
      drawPerforatedVents(ctx, w - 344, 28, 276, h - 56, '#05070a', 10, 3.3);
      ctx.fillStyle = '#1e232d';
      ctx.fillRect(360, 18, 304, h - 36);
      ctx.fillStyle = '#070a0f';
      ctx.fillRect(386, 28, 252, 148);
      // Meter scale columns
      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < 6; i++) {
        ctx.fillText(`${['CLIP', '+6', '0', '-6', '-12', 'SIG'][i]}`, 512, 46 + i * 21);
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 32px "Chakra Petch", sans-serif';
      ctx.fillText('WARTECH', 192, h / 2 + 8);
      ctx.fillText('CYBER 7D', w - 205, h / 2 + 8);
      // Blue LED rings around knobs
      for (const kx of [444, 578]) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(kx, 218, 28, 0, Math.PI * 2);
        ctx.stroke();
      }
    }),

    amp_aek_ab1800: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#101318';
      ctx.fillRect(0, 0, w, h);
      // Iconic bright white/silver honeycomb perforated "A" grille center + upper strip
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(62, 22, w - 124, 28);
      ctx.beginPath();
      ctx.moveTo(395, 252);
      ctx.lineTo(486, 26);
      ctx.lineTo(548, 26);
      ctx.lineTo(640, 252);
      ctx.lineTo(576, 252);
      ctx.lineTo(517, 94);
      ctx.lineTo(458, 252);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(454, 198, 126, 38);
      drawPerforatedVents(ctx, 62, 20, w - 124, 240, '#101318', 11, 3.6);
      // Re-mask dark background outside the "A" silhouette
      ctx.fillStyle = '#101318';
      ctx.fillRect(44, 54, 340, 208);
      ctx.fillRect(652, 54, 326, 208);
      // Left white circuit breaker pocket & AEK swoosh badge (IMG_20260526_214451)
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(60, 74, 46, 134);
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(226, 138, 108, 42, -0.14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.font = '900 66px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('AEK', 148, 154);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 20px sans-serif';
      ctx.fillText('POWER AMP CLASS AB', 130, 196);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(184, 212, 76, 28);
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 18px sans-serif';
      ctx.fillText('AB 800', 190, 232);
      drawKnobTicks(ctx, 736, 152, 42, '#e2e8f0', true);
      drawKnobTicks(ctx, 888, 152, 42, '#e2e8f0', true);
    }),

    amp_proeuro_ma3000: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#141820';
      ctx.fillRect(0, 0, w, h);
      // 3-tier slatted horizontal intake grilles over honeycomb mesh
      ctx.fillStyle = '#06080c';
      for (const gy of [28, 180]) {
        ctx.fillRect(58, gy, 286, 72);
        ctx.fillRect(680, gy, 286, 72);
      }
      drawPerforatedVents(ctx, 64, 34, 274, 62, '#1c222d', 9, 2.8);
      drawPerforatedVents(ctx, 686, 34, 274, 62, '#1c222d', 9, 2.8);
      drawPerforatedVents(ctx, 64, 186, 274, 62, '#1c222d', 9, 2.8);
      drawPerforatedVents(ctx, 686, 186, 274, 62, '#1c222d', 9, 2.8);
      ctx.fillStyle = '#1b222e';
      ctx.fillRect(362, 18, 300, h - 36);
      // Bright cyan digital LCD top-center (matching IMG_7264)
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(422, 30, 180, 50);
      ctx.fillStyle = '#082f49';
      ctx.font = '800 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CH1:-0dB  27C', 512, 52);
      ctx.fillText('CH2:-0dB  26C', 512, 74);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 11px monospace';
      for (let i = 0; i < 6; i++) {
        ctx.fillText(`${['PROTECT', 'LIMIT', '0dB', '-6dB', '-12dB', '-18dB'][i]}`, 512, 108 + i * 16);
      }
      drawKnobTicks(ctx, 444, 224, 28, '#e2e8f0', true);
      drawKnobTicks(ctx, 580, 224, 28, '#e2e8f0', true);
      // Shield logo left + MA3000 right
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 25px "Chakra Petch", sans-serif';
      ctx.fillText('PROEURO TECH', 200, 142);
      ctx.font = '600 14px sans-serif';
      ctx.fillText('PERFORMANCE SOUND', 200, 162);
      ctx.font = '900 38px "Chakra Petch", sans-serif';
      ctx.fillText('MA3000', 822, 152);
    }),

    amp_proeuro_i2000b: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Center brushed dark charcoal MCU control bay matching gh_fcfb5088.jpg
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#1e222a');
        grad.addColorStop(0.5, '#171a21');
        grad.addColorStop(1, '#1d2129');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Horizontal anodized brushed grain
        ctx.fillStyle = 'rgba(255,255,255,0.024)';
        for (let gy = 8; gy < h - 8; gy += 3) {
          ctx.fillRect(6, gy, w - 12, 1);
        }

        // Crisp bevel border & corner screw seat rings
        ctx.strokeStyle = '#384152';
        ctx.lineWidth = 3;
        ctx.strokeRect(3, 3, w - 6, h - 6);

        // Recessed center MCU Display Window (top center)
        ctx.fillStyle = '#05070b';
        ctx.fillRect(108, 22, 296, 128);
        ctx.strokeStyle = '#2d3545';
        ctx.lineWidth = 2;
        ctx.strokeRect(108, 22, 296, 128);

        // Display internal calibrated dB scale & SIGNAL / ACTIVE / CLIP labels (Green / Yellow / Red theme)
        ctx.textAlign = 'center';
        ctx.font = '700 10px monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('CH 1', 150, 38);
        ctx.fillText('dB', 256, 38);
        ctx.fillText('CH 2', 362, 38);

        const scaleRows = ['CLIP', '0', '-3', '-6', '-10', '-15', '-20', 'SIG'];
        for (let r = 0; r < scaleRows.length; r++) {
          const ry = 49 + r * 10.6;
          ctx.fillStyle = r === 0 ? '#ef4444' : r <= 2 ? '#facc15' : '#4ade80';
          ctx.font = '700 8px monospace';
          ctx.fillText(scaleRows[r], 256, ry);
          ctx.fillStyle = '#334155';
          ctx.fillRect(198, ry - 3, 34, 1);
          ctx.fillRect(280, ry - 3, 34, 1);
        }

        ctx.fillStyle = '#4ade80';
        ctx.font = '700 8px monospace';
        ctx.fillText('SIG', 136, 145);
        ctx.fillText('SIG', 376, 145);
        ctx.fillStyle = '#facc15';
        ctx.fillText('ACT', 176, 145);
        ctx.fillText('ACT', 336, 145);
        ctx.fillStyle = '#ef4444';
        ctx.fillText('CLIP', 216, 145);
        ctx.fillText('CLIP', 296, 145);

        // CH 1 & CH 2 stepped white dot rings matching gh_fcfb5088.jpg
        drawKnobTicks(ctx, 114, 220, 38, '#f8fafc', true);
        drawKnobTicks(ctx, 398, 220, 38, '#f8fafc', true);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 11px monospace';
        ctx.fillText('MIN', 74, 250);
        ctx.fillText('MAX', 154, 250);
        ctx.fillText('MIN', 358, 250);
        ctx.fillText('MAX', 438, 250);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 17px "Chakra Petch", sans-serif';
        ctx.fillText('CH 1', 114, 290);
        ctx.fillText('CH 2', 398, 290);

        // Center bottom silkscreen: MCU CONTROLLED / CLASS TD AMPLIFIER
        ctx.fillStyle = '#f1f5f9';
        ctx.font = '800 14px "Chakra Petch", sans-serif';
        ctx.fillText('MCU CONTROLLED', 256, 268);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 14px "Chakra Petch", sans-serif';
        ctx.fillText('CLASS TD AMPLIFIER', 256, 290);
      },
      512,
      320,
    ),

    amp_proeuro_i2000b_left_badge: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        ctx.fillStyle = '#12151c';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#2c3342';
        ctx.lineWidth = 2;
        ctx.strokeRect(2, 2, w - 4, h - 4);

        // Silver crest shield emblem on left
        ctx.save();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(22, 22);
        ctx.lineTo(74, 22);
        ctx.lineTo(74, 52);
        ctx.quadraticCurveTo(74, 72, 48, 82);
        ctx.quadraticCurveTo(22, 72, 22, 52);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PROEURO', 48, 42);
        ctx.beginPath();
        ctx.moveTo(34, 56);
        ctx.lineTo(48, 46);
        ctx.lineTo(62, 56);
        ctx.lineTo(48, 66);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // PROEURO TECH / PERFORMANCE SOUND white lettering
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 26px "Chakra Petch", sans-serif';
        ctx.fillText('PROEURO TECH', 88, 48);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 13px sans-serif';
        ctx.fillText('PERFORMANCE SOUND', 90, 72);
      },
      320,
      96,
    ),

    amp_proeuro_i2000b_right_badge: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        ctx.fillStyle = '#12151c';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#2c3342';
        ctx.lineWidth = 2;
        ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 44px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('i-2000B', w / 2, h / 2 + 2);
      },
      320,
      96,
    ),

    amp_proeuro_i2000b_rear: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        ctx.fillStyle = '#11161f';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.strokeRect(4, 4, w - 8, h - 8);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 15px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PROEURO TECH i-2000B · CLASS TD AMPLIFIER', w / 2, 22);
        ctx.fillStyle = '#4ade80';
        ctx.font = '700 11px monospace';
        ctx.fillText('TOROIDAL POWER · 2000W x 2 @ 8 OHM · AiP', w / 2, 39);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 11px monospace';
        ctx.fillText('CH-1 XLR IN', w * 0.23, 62);
        ctx.fillText('CH-2 XLR IN', w * 0.77, 62);
        ctx.fillText('ST / PR / BR', w * 0.5, 62);

        ctx.fillStyle = '#f8fafc';
        ctx.fillText('OUTPUT (+/-)', w * 0.5, 122);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('CH-1 NL4', w * 0.23, 152);
        ctx.fillText('CH-2 NL4', w * 0.77, 152);

        ctx.fillStyle = '#facc15';
        ctx.font = '700 10px monospace';
        ctx.fillText('AC 220V~50/60Hz', w * 0.27, 264);
        ctx.fillText('BREAKER 20A', w * 0.73, 264);

        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(18, 46, w - 36, 200);
      },
      512,
      280,
    ),

    amp_team_audio_4ch: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Dark anodized Team Audio center control bay matching IMG_0941 / IMG_0942
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#161b24');
        grad.addColorStop(0.5, '#0e1218');
        grad.addColorStop(1, '#141922');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Subtle satin brushed metal grain
        ctx.fillStyle = 'rgba(255,255,255,0.02)';
        for (let gy = 6; gy < h - 6; gy += 3) {
          ctx.fillRect(10, gy, w - 20, 1);
        }

        // Crisp bevel border + left cyan channel recess glow
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        const cyanGlow = ctx.createLinearGradient(14, 0, 56, 0);
        cyanGlow.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
        cyanGlow.addColorStop(0.5, 'rgba(34, 211, 238, 0.14)');
        cyanGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = cyanGlow;
        ctx.fillRect(14, 10, 44, h - 20);

        // Vertical rotated 90 deg CCW "TEAM AUDIO" stencil branding along left edge
        ctx.save();
        ctx.translate(68, 162);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#94a3b8';
        ctx.font = '900 36px "Chakra Petch", sans-serif';
        ctx.fillText('TEAM', 0, -10);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '800 13px "Chakra Petch", sans-serif';
        ctx.fillText('A U D I O', 0, 16);
        ctx.restore();

        // Top-center stylized stencil "TEAM" logo + "AUDIO PRO 4-CH"
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 28px "Chakra Petch", sans-serif';
        ctx.fillText('TEAM', 266, 52);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 9px "Chakra Petch", sans-serif';
        ctx.fillText('AUDIO · CLASS TD', 266, 66);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 8px monospace';
        ctx.fillText('4-CH PRO AMP', 266, 79);

        // Four vertical smoked meter bays (CH 1 = 128, CH 2 = 192, CH 3 = 340, CH 4 = 404)
        const chXs = [128, 192, 340, 404];
        for (let c = 0; c < chXs.length; c++) {
          const cx = chXs[c];
          ctx.fillStyle = '#05070b';
          ctx.fillRect(cx - 18, 28, 36, 174);
          ctx.strokeStyle = '#283244';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx - 18, 28, 36, 174);

          // Tiny horizontal segment tick markings flanking the 14 LED positions
          for (let r = 0; r < 14; r++) {
            const ry = 38 + r * 11.2;
            ctx.fillStyle = r < 2 ? '#ef4444' : r < 6 ? '#facc15' : '#4ade80';
            ctx.fillRect(cx - 16, ry, 4, 2);
            ctx.fillRect(cx + 12, ry, 4, 2);
          }

          ctx.fillStyle = '#cbd5e1';
          ctx.font = '800 9px monospace';
          ctx.fillText(`CH${c + 1}`, cx, 214);
        }

        // Calibrated dB legends on outer meter rails matching IMG_0942
        const dbMarks = ['CLIP', '+6', '0', '-3', '-6', '-10', '-15', '-20', 'SIG'];
        ctx.font = '700 7px monospace';
        for (let i = 0; i < dbMarks.length; i++) {
          const my = 40 + i * 18.5;
          ctx.fillStyle = i <= 1 ? '#f87171' : i <= 3 ? '#facc15' : '#4ade80';
          ctx.textAlign = 'left';
          ctx.fillText(dbMarks[i], 100, my);
          ctx.textAlign = 'right';
          ctx.fillText(dbMarks[i], 432, my);
        }

        // Center-lower 2x4 Blue Status Indicator Window (between CH2 and CH3)
        ctx.fillStyle = '#050811';
        ctx.fillRect(222, 140, 88, 60);
        ctx.strokeStyle = '#1e3a5f';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(222, 140, 88, 60);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#60a5fa';
        ctx.font = '700 7px monospace';
        ctx.fillText('ACT  ·  SIG', 266, 151);
        ctx.fillStyle = '#93c5fd';
        ctx.fillText('1   2   3   4', 266, 194);

        // Bottom-center Power Rocker Switch housing + POWER legend
        ctx.fillStyle = '#07090e';
        ctx.fillRect(244, 216, 44, 62);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(244, 216, 44, 62);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '800 8px monospace';
        ctx.fillText('POWER', 266, 290);

        // 4 Bottom Stepped Rotary Gain Knob Tick Rings (aligned under CH1..CH4)
        for (let c = 0; c < chXs.length; c++) {
          drawKnobTicks(ctx, chXs[c], 260, 22, '#e2e8f0', true);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '700 7px monospace';
          ctx.fillText('0', chXs[c] - 20, 290);
          ctx.fillText('MAX', chXs[c] + 19, 290);
        }
      },
      512,
      320,
    ),

    amp_team_audio_4ch_rear: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        ctx.fillStyle = '#10151e';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.strokeRect(4, 4, w - 8, h - 8);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 15px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TEAM AUDIO PRO 4-CH · CLASS TD AMPLIFIER', w / 2, 22);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 11px monospace';
        ctx.fillText('4-CHANNEL HIGH-CURRENT TOROIDAL · 7600W', w / 2, 39);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 10px monospace';
        ctx.fillText('CH-1 IN', w * 0.16, 62);
        ctx.fillText('CH-2 IN', w * 0.36, 62);
        ctx.fillText('CH-3 IN', w * 0.64, 62);
        ctx.fillText('CH-4 IN', w * 0.84, 62);
        ctx.fillText('BRIDGE / PARALLEL', w * 0.5, 92);

        ctx.fillStyle = '#94a3b8';
        ctx.fillText('CH-1 NL4', w * 0.16, 152);
        ctx.fillText('CH-2 NL4', w * 0.36, 152);
        ctx.fillText('CH-3 NL4', w * 0.64, 152);
        ctx.fillText('CH-4 NL4', w * 0.84, 152);

        ctx.fillStyle = '#facc15';
        ctx.font = '700 10px monospace';
        ctx.fillText('AC 220V~50/60Hz', w * 0.25, 264);
        ctx.fillText('BREAKER 32A', w * 0.75, 264);

        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(18, 46, w - 36, 200);
      },
      512,
      280,
    ),

    amp_tdk_td26: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#111419';
      ctx.fillRect(0, 0, w, h);
      // Dense vertical cooling slats left & right (matching IMG_0187)
      ctx.fillStyle = '#040609';
      for (let x = 66; x < 342; x += 13) ctx.fillRect(x, 48, 7, 186);
      for (let x = 682; x < 958; x += 13) ctx.fillRect(x, 48, 7, 186);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 34px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('TDK', 68, 36);
      ctx.textAlign = 'right';
      ctx.fillText('TD26', 956, 36);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 19px sans-serif';
      ctx.fillText('Professional Amplifier', 956, 262);
      // Central meter scale labels + knob ticks
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CLIP  TEMP  CLIP', 512, 54);
      drawKnobTicks(ctx, 440, 212, 32, '#e2e8f0', true);
      drawKnobTicks(ctx, 584, 212, 32, '#e2e8f0', true);
    }),

    amp_royal_k3600: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#dde3ec');
      grad.addColorStop(0.5, '#f1f5f9');
      grad.addColorStop(1, '#bcc6d4');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // 4 Full-width dark horizontal vent channels behind silver aluminum bars (Screenshot_20260705_064756)
      ctx.fillStyle = '#181c23';
      ctx.fillRect(58, 152, w - 116, 112);
      ctx.fillStyle = '#d4dce6';
      for (let y = 172; y < 258; y += 22) {
        ctx.fillRect(58, y, w - 116, 7);
      }
      // Red 'R' square emblem + Blue slanted ROYAL
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 4;
      ctx.strokeRect(86, 48, 38, 38);
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 28px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('R', 105, 78);
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'italic 900 42px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('ROYAL', 136, 82);
      // Bold Red K3600 right + dark switch bezel
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 54px "Chakra Petch", sans-serif';
      ctx.fillText('K', 672, 92);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.font = '800 40px "Chakra Petch", sans-serif';
      ctx.strokeText('3600', 714, 90);
      drawKnobTicks(ctx, 376, 86, 36, '#1e293b', true);
      drawKnobTicks(ctx, 616, 86, 36, '#1e293b', true);
      // Dark inverted-V center meter backing
      ctx.fillStyle = '#141820';
      ctx.fillRect(436, 26, 120, 110);
    }),

    amp_nps_pa2000: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      // Iconic champagne-gold inset panel with 4 corner screws + diagonal dotted VU scale
      ctx.fillStyle = '#14171d';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ede3cc';
      ctx.fillRect(36, 20, w - 72, h - 40);
      for (const [sx, sy] of [
        [52, 36],
        [w - 52, 36],
        [52, h - 36],
        [w - 52, h - 36],
      ]) {
        drawHexScrew(ctx, sx, sy, 6);
      }
      // Left glowing red rocker switch & rotary crest circle
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(102, 74, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(82, 134, 40, 74);
      // Red NPS box + blue NONG SOUND + Power Amplifier Stereo PA2000
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 4;
      ctx.strokeRect(154, 48, 86, 52);
      ctx.fillStyle = '#b91c1c';
      ctx.font = '900 38px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NPS', 197, 88);
      ctx.fillStyle = '#1d4ed8';
      ctx.font = '800 34px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('NONG  SOUND', 258, 82);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 18px serif';
      ctx.fillText('Power Amplifier Stereo PA2000', 258, 108);
      drawKnobTicks(ctx, 290, 182, 38, '#1e293b', true);
      drawKnobTicks(ctx, 434, 182, 38, '#1e293b', true);
      ctx.font = '700 14px serif';
      ctx.textAlign = 'center';
      ctx.fillText('CHANNEL A', 290, 242);
      ctx.fillText('CHANNEL B', 434, 242);
      // Right diagonal dotted LED VU scale window
      ctx.fillStyle = '#15181e';
      ctx.fillRect(592, 46, 358, 184);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      for (let row = 0; row < 12; row++) {
        const y = 62 + row * 14;
        ctx.beginPath();
        ctx.moveTo(604, y);
        ctx.lineTo(938, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      for (let d = 0; d < 10; d++) {
        ctx.beginPath();
        ctx.arc(626 + d * 12, 198 - d * 14, 3.5, 0, Math.PI * 2);
        ctx.arc(716 + d * 12, 198 - d * 14, 3.5, 0, Math.PI * 2);
        ctx.arc(806 + d * 12, 198 - d * 14, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }),

    amp_wartech_3600vz: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1a1e26';
      ctx.fillRect(26, 20, w - 52, 146);
      ctx.fillStyle = '#0d1015';
      ctx.fillRect(26, 174, w - 52, 86);
      drawPerforatedVents(ctx, 40, 184, w - 80, 68, '#232a36', 9, 2.8);
      ctx.fillStyle = '#f97316';
      ctx.font = '800 38px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('WARTECH', 62, 74);
      ctx.fillStyle = '#4ade80';
      ctx.font = '800 30px "Chakra Petch", sans-serif';
      ctx.fillText('MICRO-TECH 3600VZ', 62, 118);
      drawKnobTicks(ctx, 512, 92, 34, '#e2e8f0', false);
      drawKnobTicks(ctx, 738, 92, 34, '#e2e8f0', false);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(w - 112, 54, 42, 76);
    }),

    amp_tafn_q10004: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      // Metallic silver lower + full-width perforated black upper strip (df35fe45)
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#181c22';
      ctx.fillRect(36, 18, w - 72, 108);
      drawPerforatedVents(ctx, 52, 30, w - 104, 86, '#05070a', 11, 3.8);
      // White recessed 4-knob bezel center
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(264, 144, 496, 114);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.strokeRect(264, 144, 496, 114);
      const chXs = [322, 428, 534, 640];
      chXs.forEach((cx, idx) => {
        drawKnobTicks(ctx, cx, 206, 34, '#1e293b', true);
        ctx.fillStyle = '#0f172a';
        ctx.font = '700 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`CH ${idx + 1}`, cx, 166);
      });
      // Right blue TAFN badge
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(796, 148, 162, 78);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(800, 152, 154, 70);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 34px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAFN', 877, 192);
      ctx.font = '700 12px sans-serif';
      ctx.fillText('AUDIO SYSTEMS', 877, 214);
      // Left MEGA Q-10004
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 32px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('MEGA', 130, 194);
      ctx.font = '800 24px "Chakra Petch", sans-serif';
      ctx.fillText('Q-10004', 130, 224);
    }),

    amp_heritage_ha6500: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#101319';
      ctx.fillRect(0, 0, w, h);
      drawPerforatedVents(ctx, 64, 24, 330, 178, '#262f3e', 10, 3.1);
      drawPerforatedVents(ctx, 630, 24, 330, 178, '#262f3e', 10, 3.1);
      drawChevronGrilleOutline(ctx, false);
      drawChevronGrilleOutline(ctx, true);
      ctx.fillStyle = '#06080c';
      ctx.fillRect(422, 16, 180, 246);
      // HERITAGE AUDIO DESIGN header
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(432, 22, 32, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('HERITAGE', 470, 42);
      ctx.fillStyle = '#ef4444';
      ctx.font = '700 10px sans-serif';
      ctx.fillText('AUDIO DESIGN', 470, 54);
      // Center numbered ladder 1-2 DISPLAY 3-4
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('1  2 [DISPLAY] 3  4', 512, 72);
      ['100', '90', '80', '70', '60', '50', '40', '30', '20', '10', 'ON'].forEach((n, idx) => {
        ctx.fillText(n, 512, 88 + idx * 15);
      });
      // Bottom-left 4 knobs MONO.A MASTER MONO.B + right HA-6500 GEN.11
      for (const kx of [128, 206, 284, 362]) {
        drawKnobTicks(ctx, kx, 224, 26, '#e2e8f0', false);
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 44px "Chakra Petch", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('HA-6500', w - 166, 228);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'italic 800 22px "Chakra Petch", sans-serif';
      ctx.fillText('GEN.11', w - 166, 254);
      drawHexScrew(ctx, 72, 22, 5);
      drawHexScrew(ctx, w - 72, 22, 5);
    }),

    amp_heritage_ha3600: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#11151c';
      ctx.fillRect(0, 0, w, h);
      drawPerforatedVents(ctx, 64, 24, 330, 178, '#262f3e', 10, 3.1);
      drawPerforatedVents(ctx, 630, 24, 330, 178, '#262f3e', 10, 3.1);
      drawChevronGrilleOutline(ctx, false);
      drawChevronGrilleOutline(ctx, true);
      ctx.fillStyle = '#06080c';
      ctx.fillRect(422, 16, 180, 246);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(432, 22, 32, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('HERITAGE', 470, 42);
      ctx.fillStyle = '#ef4444';
      ctx.font = '700 10px sans-serif';
      ctx.fillText('AUDIO DESIGN', 470, 54);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('1  2 [DISPLAY] 3  4', 512, 72);
      ['100', '90', '80', '70', '60', '50', '40', '30', '20', '10', 'ON'].forEach((n, idx) => {
        ctx.fillText(n, 512, 88 + idx * 15);
      });
      for (const kx of [128, 206, 284, 362]) {
        drawKnobTicks(ctx, kx, 224, 26, '#38bdf8', true);
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 44px "Chakra Petch", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('HA-3600', w - 166, 228);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'italic 800 22px "Chakra Petch", sans-serif';
      ctx.fillText('GEN.11', w - 166, 254);
    }),

    amp_heritage_85k_pro: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#0e1117';
      ctx.fillRect(0, 0, w, h);
      drawPerforatedVents(ctx, 64, 24, 342, 166, '#262f3e', 10, 3.1);
      drawPerforatedVents(ctx, 618, 24, 342, 166, '#262f3e', 10, 3.1);
      drawChevronGrilleOutline(ctx, false);
      drawChevronGrilleOutline(ctx, true);
      ctx.fillStyle = '#040609';
      ctx.fillRect(434, 16, 156, 246);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(442, 22, 26, 24);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 20px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('HERITAGE', 474, 41);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('1 [DISPLAY] 2', 512, 68);
      ['100', '85', '70', '55', '40', '25', 'ON'].forEach((n, idx) => {
        ctx.fillText(n, 512, 86 + idx * 17);
      });
      drawKnobTicks(ctx, 168, 224, 32, '#e2e8f0', true);
      drawKnobTicks(ctx, 272, 224, 32, '#e2e8f0', true);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 12px sans-serif';
      ctx.fillText('MASTER', 168, 186);
      ctx.fillText('MASTER', 272, 186);
      ctx.fillText('MUTE', 362, 188);
      ctx.fillText('POWER', 816, 186);
      // Outlined "8.5K PRO." badge center
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.font = '900 44px "Chakra Petch", sans-serif';
      ctx.strokeText('8.5K PRO.', 512, 244);
    }),

    other_heritage_h2020: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#101319';
      ctx.fillRect(0, 0, w, h);
      // Top-center HERITAGE badge + bottom-right blue H2020 Control Amplifier logo (image-5)
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(440, 16, 28, 24);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('HERITAGE', 474, 36);
      ctx.fillStyle = '#05070a';
      ctx.fillRect(444, 52, 136, 164);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LEFT [DISPLAY] RIGHT', 512, 66);
      ctx.fillText('MIC L MUTE R MONO', 512, 184);
      // 4-row silkscreen circles on left (MIC 1-6 + BASS/MID/TREBLE + 6 jacks bottom)
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          drawKnobTicks(ctx, 114 + c * 82, 54 + r * 60, 22, '#e2e8f0', true);
        }
      }
      // Center-left HORN MIC / MASTER MIC & SUB/MID/HORN/HIGH
      drawKnobTicks(ctx, 378, 96, 22, '#e2e8f0', true);
      drawKnobTicks(ctx, 378, 162, 22, '#e2e8f0', true);
      for (let i = 0; i < 4; i++) {
        drawKnobTicks(ctx, 378 + i * 74, 232, 22, '#e2e8f0', true);
      }
      // Right CD.1 / CD.2 / MONITOR + EQ matrix
      for (let c = 0; c < 3; c++) {
        drawKnobTicks(ctx, 676 + c * 88, 54, 22, '#e2e8f0', true);
      }
      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 34px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('H2020', 706, 226);
      ctx.font = '700 14px sans-serif';
      ctx.fillText('Control Amplifier', 706, 246);
    }),

    other_soundvision_su990d: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      ctx.fillStyle = '#12151c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 28px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOUNDVISION · SU-990D', w / 2, 42);
      for (const ry of [74, 174]) {
        ctx.fillStyle = '#1d2432';
        ctx.fillRect(44, ry, w - 88, 84);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(340, ry + 14, 155, 56);
        ctx.fillRect(528, ry + 14, 155, 56);
        ctx.fillStyle = '#e0f2fe';
        ctx.font = '700 22px monospace';
        ctx.fillText('694.800', 418, ry + 48);
        ctx.fillText('702.000', 606, ry + 48);
      }
    }),

    other_microtech_mt777s: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      // Top cyan dual-LCD receiver + middle amber numeric LCD (803.1 / 804.6) + bottom drawer (k8.jpg)
      ctx.fillStyle = '#12151b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1e2430';
      ctx.fillRect(36, 14, w - 72, 60);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(280, 24, 150, 40);
      ctx.fillRect(580, 24, 150, 40);
      ctx.fillStyle = '#082f49';
      ctx.font = '800 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('699.850', 355, 50);
      ctx.fillText('749.350', 655, 50);
      // Middle unit amber/white 803.1 / 804.6
      ctx.fillStyle = '#191f2a';
      ctx.fillRect(36, 82, w - 72, 56);
      ctx.fillStyle = '#090d14';
      ctx.fillRect(216, 92, 180, 38);
      ctx.fillRect(544, 92, 180, 38);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 26px monospace';
      ctx.fillText('803.1', 306, 120);
      ctx.fillText('804.6', 634, 120);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 18px "Chakra Petch", sans-serif';
      ctx.fillText('MT-777S', 862, 118);
      // Bottom lockable black metal drawer
      ctx.fillStyle = '#0e1116';
      ctx.fillRect(36, 148, w - 72, 118);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.strokeRect(42, 154, w - 84, 106);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(w / 2, 178, 12, 0, Math.PI * 2);
      ctx.fill();
    }),

    amp_wartech_8000rms: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      // Matte dark charcoal anodized 3U faceplate matching images__24__8be28db5.jpeg
      ctx.fillStyle = '#13161d';
      ctx.fillRect(0, 0, w, h);
      // Full-width recessed upper & lower cooling louver channels
      ctx.fillStyle = '#07090d';
      ctx.fillRect(46, 12, w - 92, 34);
      ctx.fillRect(46, h - 46, w - 92, 34);
      ctx.fillStyle = '#1e2430';
      for (let x = 54; x < w - 58; x += 12) {
        ctx.fillRect(x, 16, 6, 26);
        ctx.fillRect(x, h - 42, 6, 26);
      }
      // Left & right perforated mesh intake grilles
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(58, 56, 294, h - 112);
      ctx.fillRect(w - 352, 56, 294, h - 112);
      drawPerforatedVents(ctx, 64, 62, 282, h - 124, '#242b38', 10, 3.0);
      drawPerforatedVents(ctx, w - 346, 62, 282, h - 124, '#242b38', 10, 3.0);
      // Framed amber-gold WARTECH (left) & 8000RMS (right) badges
      ctx.fillStyle = '#080a0f';
      ctx.fillRect(118, 122, 174, 38);
      ctx.fillRect(w - 292, 122, 174, 38);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(118, 122, 174, 38);
      ctx.strokeRect(w - 292, 122, 174, 38);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 25px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WARTECH', 205, 149);
      ctx.fillText('8000RMS', w - 205, 149);
      // Dark glossy center metering & gain bay
      ctx.fillStyle = '#06080c';
      ctx.fillRect(366, 54, 292, h - 108);
      ctx.strokeStyle = '#283040';
      ctx.lineWidth = 2;
      ctx.strokeRect(366, 54, 292, h - 108);
      // Metering column scale markings & CH A / B dial ticks
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10px monospace';
      for (let i = 0; i < 6; i++) {
        const y = 78 + i * 24;
        ctx.fillText(['CLIP', '0', '-5', '-10', '-20', 'SIG'][i], 392, y);
        ctx.fillText(['CLIP', '0', '-5', '-10', '-20', 'SIG'][i], 632, y);
      }
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 12px sans-serif';
      ctx.fillText('A', 410, 214);
      ctx.fillText('B', 614, 214);
      drawKnobTicks(ctx, 410, 178, 28, '#e2e8f0', true);
      drawKnobTicks(ctx, 614, 178, 28, '#e2e8f0', true);
    }),

    amp_wartech_5000rms: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      // Charcoal-black pro rack face matching images__25__bde50644.jpeg
      ctx.fillStyle = '#171a22';
      ctx.fillRect(0, 0, w, h);
      // Top & bottom slotted vertical-fin cooling channels
      ctx.fillStyle = '#080a0f';
      ctx.fillRect(52, 16, w - 104, 34);
      ctx.fillRect(52, h - 50, w - 104, 34);
      ctx.fillStyle = '#252b38';
      for (let x = 60; x < w - 62; x += 11) {
        ctx.fillRect(x, 20, 5, 26);
        ctx.fillRect(x, h - 46, 5, 26);
      }
      // Left & right perforated mesh intake grilles
      ctx.fillStyle = '#0a0d12';
      ctx.fillRect(62, 62, 290, h - 124);
      ctx.fillRect(w - 352, 62, 290, h - 124);
      drawPerforatedVents(ctx, 68, 68, 278, h - 136, '#232a36', 9, 2.7);
      drawPerforatedVents(ctx, w - 346, 68, 278, h - 136, '#232a36', 9, 2.7);
      // Left recessed power switch frame
      ctx.fillStyle = '#05070a';
      ctx.fillRect(72, 92, 48, 86);
      // Crisp white/cyan framed WARTECH (left) & 5000RMS (right) badges
      ctx.fillStyle = '#0c111a';
      ctx.fillRect(140, 122, 152, 36);
      ctx.fillRect(w - 294, 122, 156, 36);
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.strokeRect(140, 122, 152, 36);
      ctx.strokeRect(w - 294, 122, 156, 36);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 22px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WARTECH', 216, 148);
      ctx.fillText('5000RMS', w - 216, 148);
      // Dark central metering console
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(366, 62, 292, h - 124);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(366, 62, 292, h - 124);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10px monospace';
      ctx.fillText('CH A', 418, 88);
      ctx.fillText('CH B', 606, 88);
      ctx.fillText('POWER', 512, 186);
      drawKnobTicks(ctx, 418, 178, 28, '#f8fafc', true);
      drawKnobTicks(ctx, 606, 178, 28, '#f8fafc', true);
    }),

    amp_wartech_3600rms: makeAmpFaceTexture(aniso, (ctx, w, h) => {
      // Matte anodized dark charcoal-black 2.5U faceplate matching Screenshot_20261208_124627_TikTok_049bba7a.png
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#181c24');
      bgGrad.addColorStop(0.5, '#12161d');
      bgGrad.addColorStop(1, '#181c24');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle brushed aluminum horizontal micro-grain lines across center panel
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      for (let gy = 48; gy < h - 48; gy += 3) {
        ctx.fillRect(40, gy, w - 80, 1);
      }

      // Full-width recessed upper & lower louvered cooling channels (between left/right grab handles)
      ctx.fillStyle = '#06080c';
      ctx.fillRect(58, 10, w - 116, 30);
      ctx.fillRect(58, h - 40, w - 116, 30);
      ctx.strokeStyle = '#2a3140';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(58, 10, w - 116, 30);
      ctx.strokeRect(58, h - 40, w - 116, 30);
      for (let lx = 66; lx < w - 66; lx += 10) {
        ctx.fillStyle = '#202632';
        ctx.fillRect(lx, 13, 5, 24);
        ctx.fillRect(lx, h - 37, 5, 24);
        ctx.fillStyle = '#030508';
        ctx.fillRect(lx + 5, 13, 5, 24);
        ctx.fillRect(lx + 5, h - 37, 5, 24);
      }

      // Left recessed POWER rocker switch bezel & ON/OFF legends
      ctx.fillStyle = '#07090e';
      ctx.fillRect(82, 84, 58, 112);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(82, 84, 58, 112);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('POWER', 111, 74);
      ctx.font = '700 8px monospace';
      ctx.fillText('ON', 111, 98);
      ctx.fillText('OFF', 111, 189);

      // Signature WARTECH orange beveled horn-bracket mark + wordmark (matching photo)
      ctx.save();
      ctx.fillStyle = '#ff6b00';
      ctx.beginPath();
      ctx.moveTo(158, 95);
      ctx.lineTo(186, 90);
      ctx.lineTo(186, 120);
      ctx.lineTo(158, 115);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#141820';
      ctx.beginPath();
      ctx.moveTo(165, 100);
      ctx.lineTo(181, 96);
      ctx.lineTo(181, 114);
      ctx.lineTo(165, 110);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(169, 102);
      ctx.lineTo(180, 99);
      ctx.lineTo(180, 111);
      ctx.lineTo(169, 108);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff7a18';
      ctx.font = 'italic 900 32px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('WARTECH', 194, 117);
      ctx.restore();

      // Subtitle lines: POWERAMP TRANSISTOR BIPOLAR / BIPOLAR 3600 RMS / by K.ENGINEER
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d4b44a';
      ctx.font = 'italic 700 11px "Chakra Petch", sans-serif';
      ctx.fillText('POWERAMP TRANSISTOR BIPOLAR', 284, 142);

      ctx.fillStyle = '#e5e7eb';
      ctx.font = '900 19px "Chakra Petch", sans-serif';
      ctx.fillText('BIPOLAR 3600 RMS', 284, 174);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'italic 700 10px sans-serif';
      ctx.fillText('by K.ENGINEER', 284, 198);

      // Center VU Meter bay (LEFT / dB / RIGHT 11-row calibrated scale)
      ctx.fillStyle = '#07090e';
      ctx.fillRect(434, 52, 168, h - 104);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(434, 52, 168, h - 104);

      const dbLabels = ['+8', '+6', '+4', '0', '-2', '-4', '-6', '-8', '-10', '-15', '-20'];
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('dB', 518, 66);
      for (let r = 0; r < dbLabels.length; r++) {
        const ry = 76 + r * 14.5;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(466, ry - 3, 35, 1.2);
        ctx.fillRect(535, ry - 3, 35, 1.2);
        ctx.fillStyle = r <= 2 ? '#ef4444' : '#e2e8f0';
        ctx.font = '700 9px monospace';
        ctx.fillText(dbLabels[r], 518, ry);
      }

      // Vertical L E F T and R I G H T silkscreen letters flanking the VU meter
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 11px sans-serif';
      ['L', 'E', 'F', 'T'].forEach((ch, idx) => ctx.fillText(ch, 449, 108 + idx * 24));
      ['R', 'I', 'G', 'H', 'T'].forEach((ch, idx) => ctx.fillText(ch, 587, 96 + idx * 23));

      // Right section: PROTEC L / PROTEC R headers & LED housing rings
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 10px sans-serif';
      ctx.fillText('PROTEC L', 690, 74);
      ctx.fillText('PROTEC R', 844, 74);
      for (const px of [676, 704, 830, 858]) {
        ctx.fillStyle = '#05070a';
        ctx.beginPath();
        ctx.arc(px, 92, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Horizontal bracket line & LEFT — MASTER — RIGHT labels
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(690, 125);
      ctx.lineTo(740, 125);
      ctx.moveTo(794, 125);
      ctx.lineTo(844, 125);
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 10px sans-serif';
      ctx.fillText('LEFT', 690, 139);
      ctx.fillText('MASTER', 767, 129);
      ctx.fillText('RIGHT', 844, 139);

      // ON / OFF around center MASTER push button
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 8px monospace';
      ctx.fillText('ON', 784, 162);
      ctx.fillText('OFF', 784, 198);

      // Stepped attenuator dial tick rings clear of knob skirts & MIN / MAX around LEFT & RIGHT gain knobs
      drawKnobTicks(ctx, 690, 180, 35, '#f1f5f9', true);
      drawKnobTicks(ctx, 844, 180, 35, '#f1f5f9', true);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 8px monospace';
      ctx.fillText('MIN', 658, 223);
      ctx.fillText('MAX', 722, 223);
      ctx.fillText('MIN', 812, 223);
      ctx.fillText('MAX', 876, 223);
    }),

    amp_wartech_3600rms_rear: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        ctx.fillStyle = '#11161f';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.strokeRect(4, 4, w - 8, h - 8);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 16px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WARTECH BIPOLAR 3600 RMS · K.ENGINEER', w / 2, 26);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 12px monospace';
        ctx.fillText('CH-A BALANCED INPUT', w * 0.24, 56);
        ctx.fillText('CH-B BALANCED INPUT', w * 0.76, 56);
        ctx.fillText('CH-A SPEAKON', w * 0.24, 212);
        ctx.fillText('CH-B SPEAKON', w * 0.76, 212);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 11px monospace';
        ctx.fillText('SPEAKER OUTPUT (+/-)', w * 0.5, 118);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 11px monospace';
        ctx.fillText('AC 220V ~ 50/60Hz  FUSE 15A', w * 0.5, 256);

        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(18, 38, w - 36, 186);
      },
      512,
      280,
    ),

    amp_dv_88d_3500w: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Brushed dark gunmetal center spine plate matching images__26__b8acbad4.jpeg
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#14171e');
        grad.addColorStop(0.5, '#262b35');
        grad.addColorStop(1, '#12151b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 3) {
          ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect(0, y, w, 1);
        }
        ctx.strokeStyle = '#090b0f';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        // Left bold white DV-88D lettering
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 58px "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('DV-88D', 54, h * 0.52);
        // Right crisp 3500watts + CLASS-D LINKABLE MONO BLOCK V20 subline
        ctx.textAlign = 'right';
        ctx.font = '900 56px "Chakra Petch", sans-serif';
        ctx.fillText('3500watts', w - 54, h * 0.42);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 20px "Chakra Petch", sans-serif';
        ctx.fillText('CLASS-D LINKABLE MONO BLOCK V20', w - 54, h * 0.72);
      },
      1024,
      256,
    ),

    amp_praditcharoen_fet1000a: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Brushed warm metallic gold faceplate matching Screenshot_20261128_205039_Google_86d3192e.png
        const goldGrad = ctx.createLinearGradient(0, 0, w, h);
        goldGrad.addColorStop(0, '#c89d38');
        goldGrad.addColorStop(0.45, '#d6ad48');
        goldGrad.addColorStop(1, '#a98127');
        ctx.fillStyle = goldGrad;
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 2) {
          ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(60,35,0,0.04)';
          ctx.fillRect(0, y, w, 1);
        }
        ctx.strokeStyle = '#3b2b0a';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, w - 6, h - 6);

        // Red P-emblem + PRADITCHAROEN POWER MOSFET AMPLIFIER header
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(36, 22, 42, 42);
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(57, 43, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#1f1608';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.font = '900 24px "Chakra Petch", sans-serif';
        ctx.fillText('PRADITCHAROEN', 90, 44);
        ctx.font = '700 13px sans-serif';
        ctx.fillText('POWER  MOSFET  AMPLIFIER', 92, 62);

        // GOLD SERIES oval plaque + cyan lightning accent
        ctx.strokeStyle = 'rgba(40,26,4,0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(225, 114, 92, 26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,244,200,0.35)';
        ctx.font = 'italic 800 18px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GOLD SERIES', 225, 120);

        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(192, 212);
        ctx.lineTo(256, 178);
        ctx.lineTo(248, 196);
        ctx.lineTo(318, 162);
        ctx.stroke();

        // POWER-ON left switch frame + SIGNAL / PROTECTION labels
        ctx.fillStyle = '#111318';
        ctx.fillRect(46, 118, 70, 96);
        ctx.fillStyle = '#1f1608';
        ctx.font = '700 12px monospace';
        ctx.fillText('POWER - ON', 81, 110);
        ctx.textAlign = 'left';
        ctx.font = '700 12px sans-serif';
        ctx.fillText('SIGNAL', 156, 146);
        ctx.fillText('PROTECTION', 156, 174);

        // Center MASTER VOL. circular dial scale (40..0)
        const dialX = w * 0.49;
        const dialY = h * 0.56;
        ctx.fillStyle = '#1f1608';
        ctx.font = '700 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MASTER   VOL.', dialX + 36, 48);
        drawKnobTicks(ctx, dialX, dialY, 58, '#1f1608', false);
        ctx.fillStyle = '#1f1608';
        ctx.font = '700 12px monospace';
        ctx.fillText('40', dialX - 58, dialY + 62);
        ctx.fillText('32', dialX - 78, dialY + 4);
        ctx.fillText('20', dialX, dialY - 72);
        ctx.fillText('8', dialX + 74, dialY + 4);
        ctx.fillText('0', dialX + 56, dialY + 62);
        ctx.font = '700 10px monospace';
        ctx.fillText('MUTE', dialX + 94, dialY + 56);

        // Right dark LED INDICATOR LEVEL METER window
        const winX = 650;
        const winY = 24;
        const winW = 326;
        const winH = h - 64;
        ctx.fillStyle = '#0c0e13';
        ctx.fillRect(winX, winY, winW, winH);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(winX, winY, winW, winH);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('OVERLOAD', winX + winW * 0.5, winY + 18);
        ctx.fillText('OPERATE', winX + winW * 0.5, winY + winH - 10);
        const dbLabels = ['+8', '+6', '+4', '+2', '0', '-2', '-4', '-6', '-8', '-10', '-12', '-14'];
        ctx.font = '700 9px monospace';
        for (let i = 0; i < dbLabels.length; i++) {
          const ly = winY + 34 + i * ((winH - 54) / 11);
          ctx.fillStyle = i < 2 ? '#f87171' : i < 5 ? '#facc15' : '#94a3b8';
          ctx.fillText(dbLabels[i], winX + winW * 0.5, ly);
        }
        ctx.fillStyle = '#1f1608';
        ctx.font = '700 11px sans-serif';
        ctx.fillText('LED  INDICATOR  LEVEL  METER', winX + winW * 0.5, h - 14);
      },
      1024,
      256,
    ),

    amp_praditcharoen_turbo5500: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // 4U Brushed Silver Aluminum Faceplate for Praditcharoen TURBO 5500 (Single-Dot "ไฟขีดเดียว")
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#eef2f6');
        bg.addColorStop(0.28, '#d9e0e8');
        bg.addColorStop(0.62, '#c8d0da');
        bg.addColorStop(1, '#dde3eb');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Fine horizontal brushed-aluminum grain
        for (let y = 0; y < h; y += 2) {
          ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.035)';
          ctx.fillRect(0, y, w, 1);
        }

        // Chamfered inner rack bezel border
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.strokeRect(42, 8, w - 84, h - 16);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 2;
        ctx.strokeRect(45, 11, w - 90, h - 22);

        // Corner mounting hardware screws
        for (const [sx, sy] of [
          [60, 26],
          [w - 60, 26],
          [60, h - 26],
          [w - 60, h - 26],
        ] as const) {
          drawHexScrew(ctx, sx, sy, 5);
        }

        // Upper Control Strip: Left blue Praditcharoen script + emblem
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(92, 26, 28, 28);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(106, 40, 8.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#1d4ed8';
        ctx.font = 'italic 900 30px "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('Praditcharoen', 130, 48);
        ctx.fillStyle = '#1e293b';
        ctx.font = '700 11px monospace';
        ctx.fillText('MOSFET POWER AMPLIFIER · HIGH CURRENT', 132, 65);

        // Right bold red-pink italic TURBO 5500 model branding
        ctx.save();
        ctx.textAlign = 'right';
        ctx.fillStyle = '#e11d48';
        ctx.font = 'italic 900 36px "Chakra Petch", sans-serif';
        ctx.fillText('TURBO 5500', w - 92, 50);
        ctx.fillStyle = '#be123c';
        ctx.font = '800 11px monospace';
        ctx.fillText('SINGLE-DOT PEAK LEVEL · CLASS H', w - 94, 66);
        ctx.restore();

        // Dark central dual-column Single-Dot Peak Level Meter bezel
        const winX = 434;
        const winY = 20;
        const winW = 156;
        const winH = 166;
        ctx.fillStyle = '#07090d';
        ctx.fillRect(winX, winY, winW, winH);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.strokeRect(winX, winY, winW, winH);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '800 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CH 1', winX + 34, winY + 16);
        ctx.fillText('dB', winX + 78, winY + 16);
        ctx.fillText('CH 2', winX + 122, winY + 16);

        const peakScale = ['CLIP', '+3', '0', '-3', '-6', '-10', '-15', '-20', 'SIG', 'ON'];
        ctx.font = '700 8.5px monospace';
        for (let r = 0; r < peakScale.length; r++) {
          const sy = winY + 32 + r * 12.8;
          ctx.fillStyle = r <= 1 ? '#ef4444' : r <= 3 ? '#facc15' : '#4ade80';
          ctx.fillText(peakScale[r], winX + 78, sy);
          ctx.fillStyle = '#334155';
          ctx.fillRect(winX + 46, sy - 3, 18, 1.5);
          ctx.fillRect(winX + 92, sy - 3, 18, 1.5);
        }
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 8px monospace';
        ctx.fillText('PEAK INDICATOR', winX + 78, winY + winH - 7);

        // Left & Right recessed rotary CH 1 / CH 2 gain dial tick rings (0..10)
        for (const [kx, chLabel] of [
          [268, 'CH 1 GAIN'],
          [756, 'CH 2 GAIN'],
        ] as const) {
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(kx, 124, 44, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          drawKnobTicks(ctx, kx, 124, 38, '#0f172a', false);
          ctx.fillStyle = '#0f172a';
          ctx.font = '800 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('0', kx - 34, 162);
          ctx.fillText('10', kx + 34, 162);
          ctx.font = '800 13px "Chakra Petch", sans-serif';
          ctx.fillText(chLabel, kx, 180);
        }

        // Far-left POWER rocker pocket & label
        ctx.fillStyle = '#111827';
        ctx.fillRect(102, 102, 46, 60);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(102, 102, 46, 60);
        ctx.fillStyle = '#b91c1c';
        ctx.font = '800 11px monospace';
        ctx.fillText('POWER', 125, 92);

        // Right PROTECT / ACTIVE status legends
        ctx.fillStyle = '#1e293b';
        ctx.font = '700 10px monospace';
        ctx.fillText('ACTIVE', w - 125, 114);
        ctx.fillText('CLIP', w - 125, 144);

        // Lower 4-tier ventilation grille backing bay
        ctx.fillStyle = '#090b10';
        ctx.fillRect(88, 198, w - 176, 106);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.strokeRect(88, 198, w - 176, 106);
        ctx.fillStyle = '#cbd5e1';
        for (let row = 0; row < 4; row++) {
          ctx.fillRect(94, 218 + row * 24, w - 188, 4);
        }
      },
      1024,
      320,
    ),

    amp_chatri_sound_h: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Dark matte gunmetal-teal anodized chassis matching Screenshot_20261129_205838_Google_d3672f3e.png
        ctx.fillStyle = '#0d1517';
        ctx.fillRect(0, 0, w, h);

        // Full-width vertical louvered cooling fin slots
        ctx.fillStyle = '#05080a';
        ctx.fillRect(26, 12, w - 52, h - 24);
        ctx.fillStyle = '#1b282c';
        for (let x = 32; x < w - 34; x += 9) {
          ctx.fillRect(x, 16, 4, h - 32);
        }

        // Iconic swept diagonal center fascia strip (bottom-left -> top-right)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(22, 224);
        ctx.lineTo(996, 14);
        ctx.lineTo(1002, 74);
        ctx.lineTo(30, 272);
        ctx.closePath();
        const diagGrad = ctx.createLinearGradient(0, h, w, 0);
        diagGrad.addColorStop(0, '#0f2024');
        diagGrad.addColorStop(0.5, '#152b30');
        diagGrad.addColorStop(1, '#102126');
        ctx.fillStyle = diagGrad;
        ctx.fill();
        ctx.strokeStyle = '#334e54';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Corner mounting screws along diagonal bar
        for (const [sx, sy] of [
          [42, 256],
          [978, 30],
          [964, 58],
        ]) {
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(sx, sy, 5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Helper mapping u in [0..1] along diagonal center line
        const diagPt = (u: number, perpOffset = 0): [number, number] => {
          const x0 = 36 + u * 948;
          const y0 = 248 - u * 204;
          return [x0 - perpOffset * 0.21, y0 - perpOffset * 0.98];
        };

        // CHATRI SOUND green badge + serial at bottom-left of diagonal
        ctx.translate(...diagPt(0.11, 2));
        ctx.rotate(-0.212);
        ctx.fillStyle = '#16a34a';
        ctx.font = '900 22px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CHATRI SOUND', 0, -2);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 10px monospace';
        ctx.fillText('SERIAL : 990120005T', 0, 14);
        ctx.restore();

        // OFF / ON rocker switch frame & labels
        ctx.save();
        ctx.translate(...diagPt(0.24, 0));
        ctx.rotate(-0.212);
        ctx.fillStyle = '#06090b';
        ctx.fillRect(-26, -15, 52, 30);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 9px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('OFF', -31, 4);
        ctx.textAlign = 'left';
        ctx.fillText('ON', 31, 4);
        ctx.restore();

        // Dual rotary dial tick rings along diagonal (MASTER CH 2 / MASTER CH 1)
        const [kx1, ky1] = diagPt(0.365, -2);
        const [kx2, ky2] = diagPt(0.455, -2);
        drawKnobTicks(ctx, kx1, ky1, 23, '#cbd5e1', true);
        drawKnobTicks(ctx, kx2, ky2, 23, '#cbd5e1', true);
        ctx.save();
        ctx.translate(...diagPt(0.365, 31));
        ctx.rotate(-0.212);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MASTER CH 2', 0, 0);
        ctx.restore();
        ctx.save();
        ctx.translate(...diagPt(0.455, 31));
        ctx.rotate(-0.212);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MASTER CH 1 / BRIDGE MONO', 0, 0);
        ctx.restore();

        // CHANNEL 2 & CHANNEL 1 VU labels along diagonal
        for (const [uCenter, label] of [
          [0.59, 'CHANNEL 2'],
          [0.74, 'CHANNEL 1'],
        ] as const) {
          ctx.save();
          ctx.translate(...diagPt(uCenter, 22));
          ctx.rotate(-0.212);
          ctx.fillStyle = '#f1f5f9';
          ctx.font = '800 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(label, 0, 0);
          ctx.restore();
        }

        // Iconic cyan-ring C + red R monogram logo at top-right of diagonal
        const [lx, ly] = diagPt(0.895, 1);
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.arc(lx, ly, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0c191d';
        ctx.beginPath();
        ctx.arc(lx, ly, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0c191d';
        ctx.fillRect(lx + 4, ly - 5, 16, 10);
        ctx.fillStyle = '#ef4444';
        ctx.font = '900 20px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('R', lx + 1, ly + 1);
      },
      1024,
      280,
    ),

    amp_chatri_sound_v: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Tall upright matte dark-teal rack tower matching Screenshot_20261129_205821_Google_dfcdd973.png
        ctx.fillStyle = '#0d1517';
        ctx.fillRect(0, 0, w, h);

        // Full-height horizontal cooling louver slots
        ctx.fillStyle = '#05080a';
        ctx.fillRect(14, 24, w - 28, h - 48);
        ctx.fillStyle = '#1b282c';
        for (let y = 32; y < h - 34; y += 9) {
          ctx.fillRect(18, y, w - 36, 4);
        }

        // Diagonal fascia strip running from bottom-left (16, 984) up-right to (264, 34)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(12, 956);
        ctx.lineTo(228, 22);
        ctx.lineTo(268, 56);
        ctx.lineTo(54, 998);
        ctx.closePath();
        const vGrad = ctx.createLinearGradient(0, h, w, 0);
        vGrad.addColorStop(0, '#0f2024');
        vGrad.addColorStop(0.5, '#152b30');
        vGrad.addColorStop(1, '#102126');
        ctx.fillStyle = vGrad;
        ctx.fill();
        ctx.strokeStyle = '#334e54';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Point helper along bottom->top diagonal u in [0..1]
        const diagV = (u: number, perpX = 0): [number, number] => [
          33 + u * 214 + perpX,
          976 - u * 936,
        ];

        // Vertical CHATRI SOUND lettering near bottom
        ctx.translate(...diagV(0.08, 0));
        ctx.rotate(-1.345);
        ctx.fillStyle = '#16a34a';
        ctx.font = '900 18px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CHATRI SOUND', 0, -2);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 9px monospace';
        ctx.fillText('SERIAL : 990120005T', 0, 12);
        ctx.restore();

        // Power rocker cutout & blue LED collar
        const [px, py] = diagV(0.22);
        ctx.fillStyle = '#06090b';
        ctx.fillRect(px - 15, py - 24, 30, 48);

        // Dual rotary knob ticks
        const [k1x, k1y] = diagV(0.39);
        const [k2x, k2y] = diagV(0.49);
        drawKnobTicks(ctx, k1x, k1y, 24, '#cbd5e1', true);
        drawKnobTicks(ctx, k2x, k2y, 24, '#cbd5e1', true);

        // CHANNEL 2 & CHANNEL 1 subtle labels
        for (const [uPos, lbl] of [
          [0.62, 'CH2'],
          [0.78, 'CH1'],
        ] as const) {
          const [tx, ty] = diagV(uPos, -24);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '800 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(lbl, tx, ty);
        }

        // Iconic cyan C + red R monogram logo at top
        const [lx, ly] = diagV(0.935);
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.arc(lx, ly, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0c191d';
        ctx.beginPath();
        ctx.arc(lx, ly, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0c191d';
        ctx.fillRect(lx + 4, ly - 5, 16, 10);
        ctx.fillStyle = '#ef4444';
        ctx.font = '900 20px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('R', lx + 1, ly + 1);
      },
      280,
      1024,
    ),

    deco_praditcharoen_pm2009: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Silver-aluminum 3U pre-amp slide control faceplate matching Screenshot_20261128_205154_Google_66aeecc2.png
        const silGrad = ctx.createLinearGradient(0, 0, 0, h);
        silGrad.addColorStop(0, '#d7dce3');
        silGrad.addColorStop(0.5, '#e5e9ef');
        silGrad.addColorStop(1, '#bcc3cd');
        ctx.fillStyle = silGrad;
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 2) {
          ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.03)';
          ctx.fillRect(0, y, w, 1);
        }
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, w - 4, h - 4);

        // Top right Praditcharoen sound P.M.2009 + 4G badge
        ctx.fillStyle = '#be123c';
        ctx.beginPath();
        ctx.arc(522, 26, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('P', 522, 30);
        ctx.fillStyle = '#1e293b';
        ctx.textAlign = 'left';
        ctx.font = 'italic 800 26px "Chakra Petch", sans-serif';
        ctx.fillText('Praditcharoen sound', 540, 34);
        ctx.fillStyle = '#be123c';
        ctx.font = '800 13px monospace';
        ctx.fillText('P.M.2009', 804, 34);

        ctx.fillStyle = '#0284c7';
        ctx.font = 'italic 900 32px sans-serif';
        ctx.fillText('4', 892, 68);
        ctx.fillStyle = '#dc2626';
        ctx.fillText('G', 914, 74);
        ctx.fillStyle = '#1e293b';
        ctx.font = 'italic 700 11px sans-serif';
        ctx.fillText('Pre amplifier', 882, 92);
        ctx.fillText('Slide control', 882, 106);

        // Left 6x5 rotary pot ticks & labels
        const rowLabels = ['VOL', 'HI', 'MH', 'ML', 'LO'];
        const fLabels = ['VOL M', 'F.HI', 'F.MH', 'F.ML', 'F.LO'];
        for (let c = 0; c < 6; c++) {
          const cx = 66 + c * 74;
          for (let r = 0; r < 5; r++) {
            const cy = 44 + r * 54;
            drawKnobTicks(ctx, cx, cy, 18, '#334155', false);
            ctx.fillStyle = '#1e293b';
            ctx.font = '700 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(c === 5 ? fLabels[r] : rowLabels[r], cx, cy - 22);
          }
        }
        ctx.fillStyle = '#1e293b';
        ctx.font = '700 9px monospace';
        ctx.textAlign = 'center';
        for (let i = 0; i < 4; i++) {
          ctx.fillText(`INPUT ${i + 1}`, 66 + i * 74, h - 10);
        }

        // 4 Peak meter scale headers (LO, ML, MH, HI) & fader scale lines below
        const bandNames = ['LO', 'ML', 'MH', 'HI'];
        const scaleLabels = ['+12', '+9', '+6', '+3', '00', '-3', '-6', '-9', '-12', 'ON'];
        for (let b = 0; b < 4; b++) {
          const bx = 546 + b * 86;
          ctx.fillStyle = '#334155';
          ctx.font = '700 8px monospace';
          ctx.textAlign = 'center';
          for (let s = 0; s < scaleLabels.length; s++) {
            ctx.fillText(scaleLabels[s], bx, 56 + s * 11.5);
          }
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(bx - 28, 166, 56, 13);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 10px sans-serif';
          ctx.fillText(bandNames[b], bx, 176);

          // Fader rail guide lines + 0..100 scale ticks
          for (const railOff of [-16, 16]) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(bx + railOff - 3, 194, 6, 118);
          }
          ctx.fillStyle = '#334155';
          ctx.font = '700 7px monospace';
          for (let t = 0; t <= 4; t++) {
            const ty = 200 + t * 24;
            ctx.fillText(String(100 - t * 20), bx, ty);
          }
        }

        // Far-right PROGRAM + POWER labels
        ctx.fillStyle = '#1e293b';
        ctx.font = '700 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PROGRAM', 936, 160);
        ctx.fillStyle = '#0284c7';
        ctx.fillText('POWER', 936, 276);
      },
      1024,
      340,
    ),

    amp_qsound_6500w: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Matte black 4U high-current chassis faceplate matching Screenshot_20261201_120026_Google_5973362d.png
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#14171c');
        bgGrad.addColorStop(0.5, '#0c0e12');
        bgGrad.addColorStop(1, '#12151a');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Subtle brushed metal horizontal grain
        for (let y = 0; y < h; y += 3) {
          ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.16)';
          ctx.fillRect(0, y, w, 1);
        }

        // Angled slotted ventilation grilles on Left & Right wings (matching zig-zag vent louvers in photo)
        const drawVentWing = (xStart: number, xEnd: number, yTop: number, yBot: number, mirror: boolean) => {
          ctx.save();
          ctx.strokeStyle = '#050608';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          for (let y = yTop; y <= yBot; y += 16) {
            ctx.beginPath();
            const span = xEnd - xStart;
            const mid1 = xStart + span * (mirror ? 0.65 : 0.35);
            const mid2 = xStart + span * (mirror ? 0.35 : 0.65);
            if (!mirror) {
              ctx.moveTo(xStart, y);
              ctx.lineTo(mid1, y);
              ctx.lineTo(mid2, y + 12);
              ctx.lineTo(xEnd, y + 12);
            } else {
              ctx.moveTo(xEnd, y);
              ctx.lineTo(mid1, y);
              ctx.lineTo(mid2, y + 12);
              ctx.lineTo(xStart, y + 12);
            }
            ctx.stroke();

            ctx.strokeStyle = '#252a33';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.strokeStyle = '#050608';
            ctx.lineWidth = 7;
          }
          ctx.restore();
        };

        // Upper & lower vent banks on both wings
        drawVentWing(78, 368, 28, 124, false);
        drawVentWing(78, 368, 224, 304, false);
        drawVentWing(656, 946, 28, 124, true);
        drawVentWing(656, 946, 224, 304, true);

        // Clean black mask plate behind brand logos
        ctx.fillStyle = '#0d1015';
        ctx.fillRect(72, 138, 302, 74);
        ctx.fillRect(650, 138, 302, 74);

        // Left Logo: Yellow Q emblem + SOUND + white HIGH CURRENT
        ctx.save();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(118, 174, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(124, 184);
        ctx.lineTo(148, 202);
        ctx.lineTo(138, 206);
        ctx.lineTo(116, 192);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = '900 34px "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('SOUND', 158, 172);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 18px "Chakra Petch", sans-serif';
        ctx.fillText('HIGH CURRENT', 158, 198);
        ctx.restore();

        // Right Logo: Yellow 6500W + white MARATHON
        ctx.save();
        const goldGrad = ctx.createLinearGradient(0, 144, 0, 186);
        goldGrad.addColorStop(0, '#fef08a');
        goldGrad.addColorStop(0.5, '#facc15');
        goldGrad.addColorStop(1, '#ea580c');
        ctx.fillStyle = goldGrad;
        ctx.font = '900 40px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('6500W', 804, 176);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 18px "Chakra Petch", sans-serif';
        ctx.fillText('M A R A T H O N', 804, 200);
        ctx.restore();

        // Center recessed meter & emblem panel
        ctx.fillStyle = '#090b0f';
        ctx.fillRect(386, 14, 252, h - 28);
        ctx.strokeStyle = '#262b36';
        ctx.lineWidth = 2;
        ctx.strokeRect(386, 14, 252, h - 28);

        // Twin vertical LED meter calibration tick strips (left=416, right=608)
        for (const [stripX, scaleX] of [
          [416, 396],
          [608, 628],
        ] as const) {
          ctx.fillStyle = '#040507';
          ctx.fillRect(stripX - 18, 26, 36, 208);
          for (let r = 0; r < 16; r++) {
            const ry = 224 - r * 12.6;
            ctx.fillStyle = r >= 12 ? '#ef4444' : '#64748b';
            ctx.fillRect(scaleX - 4, ry - 1, 8, 2);
          }
        }

        // Fiery red-orange muscular emblem in top center + "Professional Amplifier"
        const cx = 512;
        const cy = 92;
        const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
        glow.addColorStop(0, 'rgba(255, 220, 60, 0.95)');
        glow.addColorStop(0.45, 'rgba(249, 115, 22, 0.85)');
        glow.addColorStop(0.75, 'rgba(220, 38, 38, 0.55)');
        glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, 52, 0, Math.PI * 2);
        ctx.fill();

        // Stylized muscular double-bicep warrior crest silhouette matching photo
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(cx, cy - 22, 10, 0, Math.PI * 2); // head
        ctx.fill();
        ctx.strokeStyle = '#ffedd5';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 32, cy - 16);
        ctx.quadraticCurveTo(cx - 36, cy + 4, cx - 16, cy + 2);
        ctx.lineTo(cx, cy + 16);
        ctx.lineTo(cx + 16, cy + 2);
        ctx.quadraticCurveTo(cx + 36, cy + 4, cx + 32, cy - 16);
        ctx.stroke();
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - 10);
        ctx.lineTo(cx + 18, cy - 10);
        ctx.lineTo(cx + 10, cy + 22);
        ctx.lineTo(cx - 10, cy + 22);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Professional Amplifier', cx, 146);

        // SIG.A / SIG.B indicator labels
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 9px monospace';
        ctx.fillText('SIG.A', 488, 228);
        ctx.fillText('SIG.B', 536, 228);

        // Center POWER switch bezel + label
        ctx.fillStyle = '#040507';
        ctx.fillRect(492, 246, 40, 56);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(492, 246, 40, 56);
        ctx.fillStyle = '#ef4444';
        ctx.font = '800 10px monospace';
        ctx.fillText('POWER', 512, 316);

        // CHA & CHB rotary dial ticks
        drawKnobTicks(ctx, 434, 276, 28, '#cbd5e1', true);
        drawKnobTicks(ctx, 590, 276, 28, '#cbd5e1', true);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 11px monospace';
        ctx.fillText('CHA', 434, 318);
        ctx.fillText('CHB', 590, 318);
      },
      1024,
      340,
    ),

    deco_aeksound_fir26: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Sleek 1U brushed-black DSP faceplate matching FB_IMG_1794202793104_ed607d27.jpg
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#1e242e');
        grad.addColorStop(0.5, '#13171e');
        grad.addColorStop(1, '#0e1117');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, w - 4, h - 4);

        // Left AEK Sound & Light white emblem
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'italic 900 28px "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('AEK', 26, 98);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 9px sans-serif';
        ctx.fillText('Sound & Light', 28, 114);

        // LCD Display bezel & top/bottom technical lettering
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(118, 22, 222, 136);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(118, 22, 222, 136);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DIGITAL LOUDSPEAKER MANAGEMENT', 229, 38);
        ctx.fillText('FIR LINEAR PHASE TECHNOLOGY', 229, 148);

        // 3x3 DSP function buttons printed labels
        const btnLabels = [
          ['GAIN', 'PEQ', 'UTIL'],
          ['X-OVER', 'MATRIX', 'PRESET'],
          ['DELAY', 'DYNAMIC', 'EXIT'],
        ];
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const bx = 362 + c * 36;
            const by = 48 + r * 42;
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '700 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(btnLabels[r][c], bx, by + 20);
          }
        }

        // PARAMETER / ENTER rotary encoder ring
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 8px monospace';
        ctx.fillText('PARAMETER', 494, 34);
        drawKnobTicks(ctx, 494, 92, 34, '#94a3b8', false);
        ctx.fillText('ENTER', 494, 148);

        // INPUTS (A & B) vertical LED meter graphics
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '800 10px monospace';
        ctx.fillText('INPUTS', 598, 26);
        for (let i = 0; i < 2; i++) {
          const ix = 582 + i * 32;
          ctx.fillStyle = '#05070b';
          ctx.fillRect(ix - 8, 44, 16, 86);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '700 8px monospace';
          ctx.fillText(i === 0 ? 'A' : 'B', ix, 164);
        }

        // OUTPUTS (1..6) vertical LED meter graphics
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '800 10px monospace';
        ctx.fillText('OUTPUTS', 762, 26);
        for (let o = 0; o < 6; o++) {
          const ox = 678 + o * 34;
          ctx.fillStyle = '#05070b';
          ctx.fillRect(ox - 8, 44, 16, 86);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '700 8px monospace';
          ctx.fillText(String(o + 1), ox, 164);
        }

        // Scale legends
        ctx.fillStyle = '#ef4444';
        ctx.font = '700 7px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('CLIP', 666, 52);
        ctx.fillStyle = '#facc15';
        ctx.fillText('0', 666, 72);
        ctx.fillStyle = '#22c55e';
        ctx.fillText('-12', 666, 98);
        ctx.fillText('-30', 666, 126);

        // Far-right USB port + FIR26 model name
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('USB', 936, 48);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(924, 58, 24, 24);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(929, 63, 14, 14);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 16px "Chakra Petch", sans-serif';
        ctx.fillText('FIR26', 982, 98);
      },
      1024,
      180,
    ),

    deco_aek_pla225: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Bold black & red-framed AEK Sound PLA 225 Power Plug faceplate matching photo
        ctx.fillStyle = '#0a0c10';
        ctx.fillRect(0, 0, w, h);

        // Left AC convenience outlet box + PLA 225 label
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.strokeRect(24, 26, 84, 114);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('AC 220V 50-60Hz', 66, 158);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 22px "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('PLA 225', 124, 108);

        // Iconic red-bordered hexagonal mesh center fascia band
        ctx.fillStyle = '#111318';
        ctx.fillRect(236, 14, 760, 152);
        // Subtle mesh dot grid
        ctx.fillStyle = '#1e222b';
        for (let gx = 248; gx < 984; gx += 12) {
          for (let gy = 24; gy < 158; gy += 12) {
            ctx.beginPath();
            ctx.arc(gx + ((gy / 12) % 2) * 6, gy, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 6;
        ctx.strokeRect(238, 16, 756, 148);

        // Giant slanted Yellow -> Red gradient AEK logo
        ctx.save();
        const aekGrad = ctx.createLinearGradient(260, 0, 520, 0);
        aekGrad.addColorStop(0, '#facc15');
        aekGrad.addColorStop(0.55, '#f97316');
        aekGrad.addColorStop(1, '#ef4444');
        ctx.fillStyle = aekGrad;
        ctx.font = 'italic 900 112px "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('AEK', 258, 132);
        ctx.restore();

        // AEK Sound & Light mini badge
        ctx.fillStyle = '#facc15';
        ctx.font = 'italic 900 32px "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('AEK', 524, 104);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 13px sans-serif';
        ctx.fillText('Sound & Light', 536, 124);

        // POWER PLUG HIGH QUALITY + AC-IN / AC-OUT schematic
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 20px "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('POWER PLUG HIGH QUALITY', 590, 56);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(748, 86);
        ctx.lineTo(748, 118);
        ctx.lineTo(766, 118);
        ctx.moveTo(796, 118);
        ctx.lineTo(814, 118);
        ctx.lineTo(814, 104);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 12px monospace';
        ctx.fillText('AC-IN', 762, 108);
        ctx.fillText('AC-OUT', 760, 134);

        // Right MAIN BREAKER vertical label
        ctx.save();
        ctx.translate(972, 92);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('MAIN BREAKER', 0, 4);
        ctx.restore();
      },
      1024,
      180,
    ),

    deco_aek_pla225_top: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        ctx.fillStyle = '#0c0e13';
        ctx.fillRect(0, 0, w, h);
        // White angled banner with bold black AEK SOUND & LIGHT matching top of PLA 225 photo
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(260, 34);
        ctx.lineTo(790, 34);
        ctx.lineTo(740, 220);
        ctx.lineTo(210, 220);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'italic 900 124px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('AEK', 506, 148);
        ctx.font = '800 32px "Chakra Petch", sans-serif';
        ctx.fillText('SOUND & LIGHT', 502, 198);
      },
      1024,
      256,
    ),

    other_suttirax_precross: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Matte black anodized 1U pre-crossover faceplate matching Screenshot_20261219_213452_Facebook_9a8d6d6e.png
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#191d24');
        bgGrad.addColorStop(0.5, '#0c0e13');
        bgGrad.addColorStop(1, '#12151c');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Fine brushed metal horizontal grain
        for (let y = 0; y < h; y += 3) {
          ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.18)';
          ctx.fillRect(0, y, w, 1);
        }

        // Top & bottom subtle aluminum bevel
        ctx.fillStyle = '#2c3340';
        ctx.fillRect(0, 0, w, 2);
        ctx.fillRect(0, h - 2, w, 2);

        // Far-left POWER legend
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('POWER', 48, 212);

        // Mini SR ระบบเสียง สุดที่รัก badge next to power switch
        ctx.save();
        ctx.beginPath();
        ctx.arc(104, 52, 20, 0, Math.PI * 2);
        ctx.fillStyle = '#07090d';
        ctx.fill();
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.font = '900 17px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#16a34a';
        ctx.fillText('S', 98, 58);
        ctx.fillStyle = '#f97316';
        ctx.fillText('R', 110, 58);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 9px sans-serif';
        ctx.fillText('ระบบเสียง', 130, 42);
        ctx.fillStyle = '#f97316';
        ctx.font = 'italic 900 15px "Chakra Petch", sans-serif';
        ctx.fillText('สุดที่รัก', 129, 57);
        ctx.fillStyle = '#fb923c';
        ctx.font = '700 8px monospace';
        ctx.fillText('suttirax sound', 130, 68);
        ctx.restore();

        // 4 Crossover Bands (LOW / MID / HORN / HIGH) calibrated scales & LED meter bezels
        const bandSpecs = [
          { label: 'LOW', freq: '40Hz - 180Hz', accent: '#3b82f6', xStart: 136 },
          { label: 'MID', freq: '180Hz - 1.2kHz', accent: '#eab308', xStart: 356 },
          { label: 'HORN', freq: '1.2kHz - 4.5kHz', accent: '#ef4444', xStart: 576 },
          { label: 'HIGH', freq: '4.5kHz - 20kHz', accent: '#e2e8f0', xStart: 796 },
        ];
        const knobNames = ['GAIN', 'FREQ', 'LEVEL'];

        for (let b = 0; b < bandSpecs.length; b++) {
          const band = bandSpecs[b];
          const x0 = band.xStart;
          const bw = 204;

          // Subtle section divider
          ctx.strokeStyle = 'rgba(148,163,184,0.22)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x0 - 8, 22);
          ctx.lineTo(x0 - 8, h - 18);
          ctx.stroke();

          // Dark recessed horizontal LED bar slot above the 3 knobs
          ctx.fillStyle = '#05070b';
          ctx.fillRect(x0 + 20, 74, 174, 24);
          ctx.strokeStyle = '#252c38';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x0 + 20, 74, 174, 24);

          // dB calibration label strip above LED strip
          ctx.fillStyle = '#94a3b8';
          ctx.font = '700 8px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(band.label, x0 + 22, 66);
          ctx.fillStyle = band.accent;
          ctx.fillRect(x0 + 54, 59, 6, 6);
          ctx.fillStyle = '#64748b';
          ctx.font = '600 7.5px monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`${band.freq}  -20  0  +6dB`, x0 + 194, 66);

          // 3 Rotary dial tick rings
          for (let k = 0; k < 3; k++) {
            const kx = x0 + 58 + k * 60;
            const ky = 152;
            ctx.strokeStyle = 'rgba(226,232,240,0.45)';
            ctx.lineWidth = 1.5;
            for (let t = 0; t <= 10; t++) {
              const ang = (-225 + (t / 10) * 270) * (Math.PI / 180);
              const r1 = 23;
              const r2 = t % 5 === 0 ? 29 : 26;
              ctx.beginPath();
              ctx.moveTo(kx + Math.cos(ang) * r1, ky + Math.sin(ang) * r1);
              ctx.lineTo(kx + Math.cos(ang) * r2, ky + Math.sin(ang) * r2);
              ctx.stroke();
            }
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '700 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(knobNames[k], kx, 198);
          }

          // Toggle label
          ctx.fillStyle = '#94a3b8';
          ctx.font = '700 7.5px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('ON', x0 + 14, 128);
          ctx.fillText('BYP', x0 + 14, 184);
        }
      },
      1024,
      240,
    ),

    other_suttirax_precross_top: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Matte black painted steel top lid with prominent Suttirax Sound SR emblem sticker
        ctx.fillStyle = '#090b0f';
        ctx.fillRect(0, 0, w, h);

        // Subtle satin paint sheen gradient
        const sheen = ctx.createLinearGradient(0, 0, w, h);
        sheen.addColorStop(0, 'rgba(255,255,255,0.05)');
        sheen.addColorStop(0.45, 'rgba(255,255,255,0.015)');
        sheen.addColorStop(1, 'rgba(0,0,0,0.2)');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, w, h);

        const cx = w * 0.5;
        const cy = h * 0.52;

        // Circular emblem with crisp white ring + green S + orange-red R
        const emblemX = cx - 225;
        const emblemR = 96;
        ctx.save();
        ctx.beginPath();
        ctx.arc(emblemX, cy, emblemR, 0, Math.PI * 2);
        ctx.fillStyle = '#06080b';
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#f8fafc';
        ctx.stroke();

        // Inner swoosh wave line
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(emblemX - 66, cy + 4);
        ctx.lineTo(emblemX - 24, cy + 4);
        ctx.lineTo(emblemX - 8, cy - 28);
        ctx.lineTo(emblemX + 10, cy + 28);
        ctx.lineTo(emblemX + 26, cy - 10);
        ctx.lineTo(emblemX + 66, cy - 10);
        ctx.stroke();

        // Bold Green S & Orange-Red R
        ctx.font = 'italic 900 122px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#16a34a';
        ctx.fillText('S', emblemX - 30, cy + 4);
        ctx.fillStyle = '#f97316';
        ctx.fillText('R', emblemX + 34, cy + 4);
        ctx.restore();

        // White Thai heading "ระบบเสียง"
        ctx.save();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 44px "Noto Sans Thai", "Chakra Petch", sans-serif';
        ctx.fillText('ระบบเสียง', cx - 105, cy - 58);

        // Big skewed Orange-Red "สุดที่รัก" with white speed accent
        ctx.save();
        ctx.translate(cx - 108, cy + 22);
        ctx.transform(1, 0, -0.18, 1, 0, 0);
        const wordGrad = ctx.createLinearGradient(0, -68, 0, 20);
        wordGrad.addColorStop(0, '#fb923c');
        wordGrad.addColorStop(0.55, '#f97316');
        wordGrad.addColorStop(1, '#ea580c');
        ctx.fillStyle = wordGrad;
        ctx.font = '900 112px "Noto Sans Thai", "Chakra Petch", sans-serif';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText('สุดที่รัก', 0, 0);
        ctx.fillText('สุดที่รัก', 0, 0);
        ctx.restore();

        // Orange "suttirax sound" and "Tel:083-0879509"
        ctx.fillStyle = '#fb923c';
        ctx.font = 'italic 800 40px "Chakra Petch", sans-serif';
        ctx.fillText('suttirax sound', cx - 96, cy + 68);

        ctx.fillStyle = '#ef4444';
        ctx.font = '800 32px monospace';
        ctx.fillText('Tel:083-0879509', cx - 92, cy + 106);
        ctx.restore();
      },
      1024,
      512,
    ),

    amp_taramps_hv160000_top: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        // Extruded brushed silver-white anodized aluminum heatsink background
        const alGrad = ctx.createLinearGradient(0, 0, 0, h);
        alGrad.addColorStop(0, '#c7cdd5');
        alGrad.addColorStop(0.08, '#eef1f5');
        alGrad.addColorStop(0.28, '#e3e7ed');
        alGrad.addColorStop(0.34, '#b8bfc9');
        alGrad.addColorStop(0.66, '#b8bfc9');
        alGrad.addColorStop(0.72, '#e3e7ed');
        alGrad.addColorStop(0.92, '#eef1f5');
        alGrad.addColorStop(1, '#c7cdd5');
        ctx.fillStyle = alGrad;
        ctx.fillRect(0, 0, w, h);

        // Dense fine horizontal cooling fin grooves on top & bottom aluminum wings
        const drawFinZone = (yStart: number, yEnd: number) => {
          const pitch = 15;
          for (let y = yStart; y < yEnd; y += pitch) {
            // Fin crest highlight
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, y, w, 5);
            // Brushed crest mid-tone
            ctx.fillStyle = '#e5e9ef';
            ctx.fillRect(0, y + 5, w, 4);
            // Fin shadow slope
            ctx.fillStyle = '#c2c8d1';
            ctx.fillRect(0, y + 9, w, 3);
            // Deep groove crease
            ctx.fillStyle = '#9aa3af';
            ctx.fillRect(0, y + 12, w, 3);
          }
          // Subtle longitudinal brushed grain sheen across full length
          const sheen = ctx.createLinearGradient(0, yStart, w, yEnd);
          sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
          sheen.addColorStop(0.35, 'rgba(255,255,255,0.04)');
          sheen.addColorStop(0.68, 'rgba(255,255,255,0.20)');
          sheen.addColorStop(1, 'rgba(15,23,42,0.08)');
          ctx.fillStyle = sheen;
          ctx.fillRect(0, yStart, w, yEnd - yStart);
        };
        drawFinZone(0, 260);
        drawFinZone(508, h);

        // Thin milled silver framing rails bordering the center black graphic stripe
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, 256, w, 12);
        ctx.fillRect(0, 500, w, 12);
        ctx.fillStyle = '#07080b';
        ctx.fillRect(0, 266, w, 236);

        // Crisp bright red pinstripe borders along top & bottom of the black stripe
        ctx.fillStyle = '#ef1620';
        ctx.fillRect(0, 274, w, 7);
        ctx.fillRect(0, 487, w, 7);

        // Slight satin sheen across black decal band
        const bandSheen = ctx.createLinearGradient(0, 281, 0, 487);
        bandSheen.addColorStop(0, '#14161b');
        bandSheen.addColorStop(0.22, '#07080a');
        bandSheen.addColorStop(0.78, '#050608');
        bandSheen.addColorStop(1, '#121419');
        ctx.fillStyle = bandSheen;
        ctx.fillRect(0, 281, w, 206);

        // === LEFT: Iconic TARAMPS red sunburst/turbine emblem + italic wordmark ===
        const logoCx = 165;
        const logoCy = 384;
        const wedgeCount = 24;
        const outerR = 92;
        const innerR = 60;
        ctx.save();
        for (let i = 0; i < wedgeCount; i++) {
          const a = (i / wedgeCount) * Math.PI * 2;
          // Leave clean opening on the right-center where "TARAMPS" text extends out
          const normDeg = ((a * 180) / Math.PI + 360) % 360;
          if (normDeg > 332 || normDeg < 30) continue;
          const a0 = a - 0.088;
          const a1 = a + 0.068;
          ctx.beginPath();
          ctx.moveTo(logoCx + Math.cos(a0) * innerR, logoCy + Math.sin(a0) * innerR);
          ctx.lineTo(logoCx + Math.cos(a0 + 0.07) * outerR, logoCy + Math.sin(a0 + 0.07) * outerR);
          ctx.lineTo(logoCx + Math.cos(a1 + 0.07) * outerR, logoCy + Math.sin(a1 + 0.07) * outerR);
          ctx.lineTo(logoCx + Math.cos(a1) * innerR, logoCy + Math.sin(a1) * innerR);
          ctx.closePath();
          ctx.fillStyle = '#ed1c24';
          ctx.fill();
        }

        // Bold dark cutout backing behind lettering so it slices cleanly through turbine ring
        ctx.fillStyle = '#07080a';
        ctx.fillRect(92, 338, 415, 76);

        // Slanted bold white "TARAMPS" wordmark
        ctx.save();
        ctx.translate(108, 396);
        ctx.transform(1, 0, -0.22, 1, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 84px "Arial Black", "Chakra Petch", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('TARAMPS', 0, 0);
        ctx.restore();

        // Tiny registered trademark mark ®
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(496, 334, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('R', 496, 334.5);

        // "— AMPLIFIERS —" subtitle directly underneath wordmark
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(192, 424);
        ctx.lineTo(246, 424);
        ctx.moveTo(418, 424);
        ctx.lineTo(472, 424);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 24px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('AMPLIFIERS', 332, 424);
        ctx.restore();

        // === CENTER-RIGHT: Red "HV" + White "160.000" + "MAXIMUM POWER - 160.000 WATTS" ===
        ctx.save();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.font = '900 86px "Arial Narrow", "Chakra Petch", sans-serif';
        ctx.fillStyle = '#ef1c24';
        ctx.fillText('HV', 704, 396);
        const hvW = ctx.measureText('HV').width;
        ctx.fillStyle = '#f8fafc';
        ctx.fillText('160.000', 704 + hvW - 2, 396);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 19px "Arial Narrow", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MAXIMUM POWER - 160.000 WATTS', 874, 424);
        ctx.restore();

        // === RIGHT: Yellow HIGH VOLTAGE warning badge + 4-LED legend ===
        ctx.save();
        // Rounded yellow outline rectangle
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(1148, 336, 90, 108, 10);
        ctx.stroke();

        // Warning triangle with lightning bolt inside
        ctx.beginPath();
        ctx.moveTo(1193, 348);
        ctx.lineTo(1224, 398);
        ctx.lineTo(1162, 398);
        ctx.closePath();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#facc15';
        ctx.stroke();
        // Lightning bolt
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(1197, 360);
        ctx.lineTo(1184, 378);
        ctx.lineTo(1193, 378);
        ctx.lineTo(1188, 393);
        ctx.lineTo(1203, 373);
        ctx.lineTo(1194, 373);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#facc15';
        ctx.textAlign = 'center';
        ctx.font = '800 11px sans-serif';
        ctx.fillText('HIGH VOLTAGE', 1193, 415);
        ctx.font = '700 9px sans-serif';
        ctx.fillText('ALTA VOLTAGEM', 1193, 430);

        // Status LED silkscreen labels matching real 3D LED dots at x=[1278, 1308, 1338, 1368], y=396
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HV', 1278, 366);
        ctx.fillText('ON', 1308, 366);

        // Bracket leader lines for CLIPPING & PROTECTION
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(1338, 380);
        ctx.lineTo(1338, 346);
        ctx.lineTo(1352, 346);
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.font = '700 13px sans-serif';
        ctx.fillText('CLIPPING', 1358, 350);

        ctx.beginPath();
        ctx.moveTo(1382, 396);
        ctx.lineTo(1408, 396);
        ctx.stroke();
        ctx.fillText('PROTECTION', 1412, 400);

        // Subtle dark circular bezels behind the 3D LEDs
        for (const [lx, ringColor] of [
          [1278, '#22c55e'],
          [1308, '#3b82f6'],
          [1338, '#facc15'],
          [1368, '#ef4444'],
        ] as const) {
          ctx.beginPath();
          ctx.arc(lx, 396, 10, 0, Math.PI * 2);
          ctx.fillStyle = '#111827';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = ringColor;
          ctx.stroke();
        }
        ctx.restore();
      },
      1536,
      768,
    ),

    amp_taramps_hv160000_left_cap: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        ctx.fillStyle = '#111317';
        ctx.fillRect(0, 0, w, h);

        // Subtle matte cast texture specks
        for (let i = 0; i < 650; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.16)';
          ctx.fillRect((i * 73) % w, (i * 41) % h, 2, 2);
        }

        // DANGER HIGH VOLTAGE mini stickers right above the left & right fan grilles
        const drawMiniWarn = (cx: number, cy: number) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.strokeStyle = '#e5e7eb';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(-44, -26, 88, 52);
          ctx.beginPath();
          ctx.moveTo(-26, -18);
          ctx.lineTo(-10, 14);
          ctx.lineTo(-42, 14);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(-24, -10);
          ctx.lineTo(-30, 2);
          ctx.lineTo(-25, 2);
          ctx.lineTo(-28, 11);
          ctx.lineTo(-20, -1);
          ctx.lineTo(-25, -1);
          ctx.closePath();
          ctx.fill();
          ctx.textAlign = 'left';
          ctx.font = '800 12px sans-serif';
          ctx.fillText('DANGER', -5, -4);
          ctx.font = '700 8px sans-serif';
          ctx.fillText('HIGH', -5, 8);
          ctx.fillText('VOLTAGE', -5, 18);
          ctx.restore();
        };
        drawMiniWarn(174, 46);
        drawMiniWarn(850, 46);

        // SPEAKER (+) and SPEAKER (-) crisp white markings above the terminal block
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 22px sans-serif';
        ctx.fillText('SPEAKER', 384, 48);
        ctx.beginPath();
        ctx.arc(446, 48, 15, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#f8fafc';
        ctx.stroke();
        ctx.font = '900 24px sans-serif';
        ctx.fillText('+', 446, 49);

        ctx.fillText('−', 578, 49);
        ctx.beginPath();
        ctx.arc(578, 48, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '800 22px sans-serif';
        ctx.fillText('SPEAKER', 640, 48);
        ctx.restore();
      },
      1024,
      512,
    ),

    amp_taramps_hv160000_right_cap: makeAmpFaceTexture(
      aniso,
      (ctx, w, h) => {
        ctx.fillStyle = '#111317';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.font = '800 24px sans-serif';
        ctx.fillText('TARAMPS HV 160.000  •  CLASS D  •  160,000W RMS  •  0.5 Ω', w / 2, 46);
        ctx.fillStyle = '#ef1c24';
        ctx.fillRect(68, 66, w - 136, 5);

        // Left side (+Z): High-Voltage Power Supply terminal legend (- GND, REM, + POS)
        ctx.fillStyle = '#facc15';
        ctx.font = '800 18px sans-serif';
        ctx.fillText('POWER SUPPLY • HIGH VOLTAGE', 274, 114);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 22px sans-serif';
        ctx.fillText('+ POS', 160, 152);
        ctx.fillText('REM', 272, 152);
        ctx.fillText('− GND', 384, 152);

        // Center: Control Trim Knobs (BASS, LPF, HPF, LEVEL)
        ctx.font = '700 16px sans-serif';
        ctx.fillStyle = '#e2e8f0';
        for (const [label, x] of [
          ['BASS', 462],
          ['LPF', 534],
          ['HPF', 606],
          ['LEVEL', 678],
        ] as const) {
          ctx.fillText(label, x, 138);
        }

        // Right side (-Z): RCA Audio Input
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '800 17px sans-serif';
        ctx.fillText('INPUT', 832, 138);

        ctx.fillStyle = '#ef1c24';
        ctx.fillRect(68, 444, w - 136, 5);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 16px sans-serif';
        ctx.fillText('COMPETITION HIGH VOLTAGE SERIES • MADE IN BRAZIL', w / 2, 476);
      },
      1024,
      512,
    ),

    deco_neon_sign_chanchai_wartech: (() => {
      const [c, ctx] = makeCanvas(2048, 512);
      const tex = finalizeTexture(c, aniso, true);
      const draw = () => {
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.save();
        ctx.font = '700 264px "Kanit", "Noto Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        const cx = c.width * 0.5;
        const cy = c.height * 0.54;
        const text = 'ชาญชัย วอร์เทค';

        // Outer neon green atmospheric bloom halo
        ctx.shadowColor = '#00ff55';
        ctx.shadowBlur = 52;
        ctx.strokeStyle = '#00ff55';
        ctx.lineWidth = 30;
        ctx.strokeText(text, cx, cy);

        // Secondary crisp green aura
        ctx.shadowBlur = 24;
        ctx.strokeStyle = '#22ff66';
        ctx.lineWidth = 18;
        ctx.strokeText(text, cx, cy);

        // Dark charcoal-olive acrylic letter face matching photo
        ctx.shadowBlur = 0;
        const fillGrad = ctx.createLinearGradient(0, cy - 120, 0, cy + 120);
        fillGrad.addColorStop(0, '#1e3524');
        fillGrad.addColorStop(0.5, '#122217');
        fillGrad.addColorStop(1, '#1a2f20');
        ctx.fillStyle = fillGrad;
        ctx.fillText(text, cx, cy);

        // Bright inner neon tube ring
        ctx.shadowColor = '#00ff66';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = '#28ff5c';
        ctx.lineWidth = 11;
        ctx.strokeText(text, cx, cy);

        // White-lime hot filament core highlight
        ctx.shadowBlur = 4;
        ctx.strokeStyle = '#c8ffd6';
        ctx.lineWidth = 3.5;
        ctx.strokeText(text, cx, cy);
        ctx.restore();
        tex.needsUpdate = true;
      };
      draw();
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        void document.fonts.ready.then(draw);
      }
      return tex;
    })(),

    deco_neon_sign_film_fourth: (() => {
      const [c, ctx] = makeCanvas(2048, 512);
      const tex = finalizeTexture(c, aniso, true);
      const drawStar = (sx: number, sy: number, outerR: number, innerR: number) => {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const px = sx + Math.cos(a) * r;
          const py = sy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.lineJoin = 'round';
        // Outer electric blue neon halo
        ctx.shadowColor = '#3b82f6';
        ctx.shadowBlur = 48;
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 26;
        ctx.stroke();

        // Vivid royal-blue acrylic fill
        ctx.shadowBlur = 0;
        const starGrad = ctx.createRadialGradient(sx, sy, 6, sx, sy, outerR);
        starGrad.addColorStop(0, '#38bdf8');
        starGrad.addColorStop(0.55, '#1d4ed8');
        starGrad.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = starGrad;
        ctx.fill();

        // Cyan bevel + white neon outer tube
        ctx.shadowColor = '#60a5fa';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 12;
        ctx.stroke();
        ctx.shadowBlur = 6;
        ctx.strokeStyle = '#f0f9ff';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      };

      const draw = () => {
        ctx.clearRect(0, 0, c.width, c.height);
        const cy = c.height * 0.56;

        // Subtle slight upward curve/stage energy layout matching TikTok photo
        drawStar(150, cy + 8, 92, 42);
        drawStar(1898, cy + 8, 92, 42);

        const drawNeonWord = (
          word: string,
          x: number,
          y: number,
          fontSpec: string,
          glowHex: string,
          fillTop: string,
          fillBot: string,
          rimHex: string,
          coreHex: string,
          outerWidth: number,
          coreWidth: number,
        ) => {
          ctx.save();
          ctx.font = fontSpec;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';

          ctx.shadowColor = glowHex;
          ctx.shadowBlur = 50;
          ctx.strokeStyle = glowHex;
          ctx.lineWidth = outerWidth;
          ctx.strokeText(word, x, y);

          ctx.shadowBlur = 22;
          ctx.strokeStyle = rimHex;
          ctx.lineWidth = outerWidth * 0.62;
          ctx.strokeText(word, x, y);

          ctx.shadowBlur = 0;
          const g = ctx.createLinearGradient(0, y - 130, 0, y + 130);
          g.addColorStop(0, fillTop);
          g.addColorStop(1, fillBot);
          ctx.fillStyle = g;
          ctx.fillText(word, x, y);

          ctx.shadowColor = glowHex;
          ctx.shadowBlur = 12;
          ctx.strokeStyle = coreHex;
          ctx.lineWidth = coreWidth;
          ctx.strokeText(word, x, y);
          ctx.restore();
        };

        // "ฟิล์ม" (Purple + blazing white outline)
        drawNeonWord(
          'ฟิล์ม',
          570,
          cy,
          '700 288px "Kanit", "Noto Sans Thai", sans-serif',
          '#d946ef',
          '#c084fc',
          '#7e22ce',
          '#f0abfc',
          '#ffffff',
          30,
          10,
        );

        // "&" (Electric blue + crisp white/cyan neon outline)
        drawNeonWord(
          '&',
          962,
          cy + 8,
          '700 278px "Chakra Petch", "Kanit", sans-serif',
          '#3b82f6',
          '#38bdf8',
          '#1d4ed8',
          '#60a5fa',
          '#f0f9ff',
          28,
          9,
        );

        // "โฟร์ท" (Purple + blazing white outline)
        drawNeonWord(
          'โฟร์ท',
          1410,
          cy,
          '700 288px "Kanit", "Noto Sans Thai", sans-serif',
          '#d946ef',
          '#c084fc',
          '#7e22ce',
          '#f0abfc',
          '#ffffff',
          30,
          10,
        );

        tex.needsUpdate = true;
      };
      draw();
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        void document.fonts.ready.then(draw);
      }
      return tex;
    })(),

    deco_neon_sign_wairun_furniture: (() => {
      const [c, ctx] = makeCanvas(2048, 512);
      const tex = finalizeTexture(c, aniso, true);
      const draw = () => {
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.save();
        ctx.translate(c.width * 0.5, c.height * 0.57);
        // Energetic italic slant matching the real TikTok concert banner
        ctx.transform(1, 0, -0.18, 1, 0, 0);
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        const wordPink = 'วัยรุ่น';
        const wordGreen = 'เฟอร์นิเจอร์';
        const pinkFont = '700 270px "Kanit", "Noto Sans Thai", sans-serif';
        const greenFont = '700 250px "Kanit", "Noto Sans Thai", sans-serif';

        ctx.font = pinkFont;
        const wPink = ctx.measureText(wordPink).width;
        ctx.font = greenFont;
        const wGreen = ctx.measureText(wordGreen).width;
        const gap = 36;
        const totalW = wPink + gap + wGreen;
        const startX = -totalW * 0.5;

        // Left half: "วัยรุ่น" (Hot pink fill + glowing white-pink neon outline)
        ctx.save();
        ctx.font = pinkFont;
        ctx.textAlign = 'left';
        ctx.shadowColor = '#ff2a7f';
        ctx.shadowBlur = 50;
        ctx.strokeStyle = '#ff2a7f';
        ctx.lineWidth = 30;
        ctx.strokeText(wordPink, startX, 0);

        ctx.shadowBlur = 22;
        ctx.strokeStyle = '#ff6aa2';
        ctx.lineWidth = 18;
        ctx.strokeText(wordPink, startX, 0);

        ctx.shadowBlur = 0;
        const pinkGrad = ctx.createLinearGradient(0, -130, 0, 130);
        pinkGrad.addColorStop(0, '#ff8fb8');
        pinkGrad.addColorStop(0.55, '#ec4899');
        pinkGrad.addColorStop(1, '#db2777');
        ctx.fillStyle = pinkGrad;
        ctx.fillText(wordPink, startX, 0);

        ctx.shadowColor = '#ff5c9e';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = '#fff0f6';
        ctx.lineWidth = 10;
        ctx.strokeText(wordPink, startX, 0);
        ctx.restore();

        // Right half: "เฟอร์นิเจอร์" (Emerald green translucent fill + blazing mint neon outline)
        const greenX = startX + wPink + gap;
        ctx.save();
        ctx.font = greenFont;
        ctx.textAlign = 'left';
        ctx.shadowColor = '#00ff80';
        ctx.shadowBlur = 52;
        ctx.strokeStyle = '#00ff80';
        ctx.lineWidth = 30;
        ctx.strokeText(wordGreen, greenX, 0);

        ctx.shadowBlur = 24;
        ctx.strokeStyle = '#34ff9a';
        ctx.lineWidth = 18;
        ctx.strokeText(wordGreen, greenX, 0);

        ctx.shadowBlur = 0;
        const greenGrad = ctx.createLinearGradient(0, -120, 0, 120);
        greenGrad.addColorStop(0, '#0f764a');
        greenGrad.addColorStop(0.5, '#065f46');
        greenGrad.addColorStop(1, '#047857');
        ctx.fillStyle = greenGrad;
        ctx.fillText(wordGreen, greenX, 0);

        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = '#34ff9a';
        ctx.lineWidth = 10;
        ctx.strokeText(wordGreen, greenX, 0);

        ctx.shadowBlur = 4;
        ctx.strokeStyle = '#d1fae5';
        ctx.lineWidth = 3.5;
        ctx.strokeText(wordGreen, greenX, 0);
        ctx.restore();

        ctx.restore();
        tex.needsUpdate = true;
      };
      draw();
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        void document.fonts.ready.then(draw);
      }
      return tex;
    })(),
  };

  // 9d. Yellow-black rural curve chevron warning sign (ป้ายลูกศรโค้ง)
  const [cvC, cvCtx] = makeCanvas(256, 256);
  cvCtx.fillStyle = '#facc15';
  cvCtx.fillRect(0, 0, 256, 256);
  cvCtx.strokeStyle = '#111827';
  cvCtx.lineWidth = 14;
  cvCtx.strokeRect(8, 8, 240, 240);
  cvCtx.fillStyle = '#111827';
  cvCtx.beginPath();
  cvCtx.moveTo(64, 34);
  cvCtx.lineTo(132, 34);
  cvCtx.lineTo(206, 128);
  cvCtx.lineTo(132, 222);
  cvCtx.lineTo(64, 222);
  cvCtx.lineTo(138, 128);
  cvCtx.closePath();
  cvCtx.fill();
  const curveChevronSign = finalizeTexture(cvC, aniso, true);

  // 10. Ground Grass + Bump
  const [grC, grCtx] = makeCanvas(512, 512);
  const [grB, grBCtx] = makeCanvas(256, 256);
  grCtx.fillStyle = '#4e5f34';
  grCtx.fillRect(0, 0, 512, 512);
  grBCtx.fillStyle = '#808080';
  grBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const g = 78 + Math.floor(Math.random() * 55);
    const rVal = Math.floor(g * (0.72 + Math.random() * 0.25));
    const bVal = Math.floor(g * 0.42);
    grCtx.fillStyle = `rgb(${rVal},${g},${bVal})`;
    grCtx.fillRect(x, y, 3 + Math.random() * 5, 2 + Math.random() * 4);
  }
  for (let i = 0; i < 3500; i++) {
    const shade = 70 + Math.floor(Math.random() * 140);
    grBCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    grBCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3);
  }
  const groundGrass = finalizeTexture(grC, aniso, true, 22, 22);
  const groundGrassBump = finalizeTexture(grB, aniso, false, 22, 22);

  // 11. Gravel dirt trail
  const [gvC, gvCtx] = makeCanvas(512, 512);
  gvCtx.fillStyle = '#6c6252';
  gvCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const v = 82 + Math.floor(Math.random() * 68);
    gvCtx.fillStyle = `rgb(${v + 12},${v + 4},${v - 10})`;
    gvCtx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 5, 2 + Math.random() * 4);
  }
  const gravelRoad = finalizeTexture(gvC, aniso, true, 4, 16);

  // 12. Warehouse concrete yard
  const [coC, coCtx] = makeCanvas(512, 512);
  coCtx.fillStyle = '#7b8087';
  coCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    const v = 105 + Math.floor(Math.random() * 38);
    coCtx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    coCtx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  coCtx.strokeStyle = 'rgba(40,44,52,0.45)';
  coCtx.lineWidth = 3;
  for (let p = 0; p <= 512; p += 128) {
    coCtx.beginPath();
    coCtx.moveTo(p, 0);
    coCtx.lineTo(p, 512);
    coCtx.stroke();
    coCtx.beginPath();
    coCtx.moveTo(0, p);
    coCtx.lineTo(512, p);
    coCtx.stroke();
  }
  const warehouseConcrete = finalizeTexture(coC, aniso, true, 8, 8);

  // 13. Rural Asphalt Road (with dashed yellow center + white shoulders)
  const [asC, asCtx] = makeCanvas(512, 512);
  asCtx.fillStyle = '#2c3037';
  asCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    const v = 35 + Math.floor(Math.random() * 28);
    asCtx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    asCtx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  asCtx.fillStyle = '#d6dce4';
  asCtx.fillRect(26, 0, 12, 512);
  asCtx.fillRect(474, 0, 12, 512);
  asCtx.fillStyle = '#d99a1e';
  for (let y = 16; y < 512; y += 96) {
    asCtx.fillRect(249, y, 14, 56);
  }
  const asphaltRoad = finalizeTexture(asC, aniso, true, 1, 14);

  // 14. Pine Bark
  const [bkC, bkCtx] = makeCanvas(256, 512);
  bkCtx.fillStyle = '#4e3c2f';
  bkCtx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    bkCtx.fillStyle = Math.random() > 0.35 ? '#35261c' : '#73573f';
    bkCtx.fillRect(x, y, 3 + Math.random() * 6, 14 + Math.random() * 34);
  }
  const pineBark = finalizeTexture(bkC, aniso, true, 1, 3);

  // 15. Wat Khok Nao Wooden Hanging Arch Sign
  const [waC, waCtx] = makeCanvas(1024, 384);
  waCtx.fillStyle = '#4d2b10';
  waCtx.fillRect(0, 0, 1024, 384);
  waCtx.strokeStyle = '#d49b28';
  waCtx.lineWidth = 14;
  waCtx.strokeRect(14, 14, 996, 356);
  waCtx.lineWidth = 4;
  waCtx.strokeRect(30, 30, 964, 324);
  waCtx.fillStyle = '#eab308';
  for (const [cx, cy] of [
    [130, 145],
    [894, 145],
  ]) {
    waCtx.beginPath();
    waCtx.arc(cx, cy, 24, 0, Math.PI * 2);
    waCtx.fill();
  }
  waCtx.fillStyle = '#f5b82e';
  waCtx.font = '700 104px "Kanit", sans-serif';
  waCtx.textAlign = 'center';
  waCtx.fillText('วัดนาโคก · วัดโคกนาว', 512, 178);
  waCtx.fillStyle = '#e5a93c';
  waCtx.font = '500 38px "Kanit", sans-serif';
  waCtx.fillText('หมู่ ๒ ต.นาโคก อ.เมือง จ.สมุทรสาคร', 512, 268);
  waCtx.font = '400 28px "Kanit", sans-serif';
  waCtx.fillText('ลานประลองเครื่องเสียงไทย — เครื่องไฟวัยรุ่น 2', 512, 320);
  const watArchSign = finalizeTexture(waC, aniso, true);

  // 16. Wat Na Khok / Wat Khok Nao Red Roadside Sign
  const [wrC, wrCtx] = makeCanvas(512, 200);
  wrCtx.fillStyle = '#6f1414';
  wrCtx.fillRect(0, 0, 512, 200);
  wrCtx.strokeStyle = '#e2e8f0';
  wrCtx.lineWidth = 8;
  wrCtx.strokeRect(8, 8, 496, 184);
  wrCtx.fillStyle = '#f8fafc';
  wrCtx.font = '700 66px "Kanit", sans-serif';
  wrCtx.textAlign = 'center';
  wrCtx.fillText('วัดนาโคก', 256, 108);
  wrCtx.fillStyle = '#fde68a';
  wrCtx.font = '500 26px "Kanit", sans-serif';
  wrCtx.fillText('วัดโคกนาว · ต.นาโคก อ.เมือง จ.สมุทรสาคร', 256, 158);
  const watRedSign = finalizeTexture(wrC, aniso, true);

  // 17. Temple Festival Billboard
  const [wbC, wbCtx] = makeCanvas(512, 320);
  const grad = wbCtx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#047857');
  grad.addColorStop(0.5, '#0369a1');
  grad.addColorStop(1, '#7c2d12');
  wbCtx.fillStyle = grad;
  wbCtx.fillRect(0, 0, 512, 320);
  wbCtx.strokeStyle = '#fbbf24';
  wbCtx.lineWidth = 10;
  wbCtx.strokeRect(8, 8, 496, 304);
  wbCtx.fillStyle = '#fef08a';
  wbCtx.font = '700 34px "Kanit", sans-serif';
  wbCtx.textAlign = 'center';
  wbCtx.fillText('งานประจำปีปิดทอง & ประลองเครื่องไฟ', 256, 66);
  wbCtx.fillStyle = '#facc15';
  wbCtx.font = '700 72px "Kanit", sans-serif';
  wbCtx.fillText('วัดนาโคก', 256, 175);
  wbCtx.fillStyle = '#ffffff';
  wbCtx.font = '600 30px "Kanit", sans-serif';
  wbCtx.fillText('เปิดลานเครื่องเสียงตลอดคืน · ชมฟรี!', 256, 255);
  const watBillboard = finalizeTexture(wbC, aniso, true);

  // 18. Volumetric Blinding Sun Halo / Glare Sprite
  const [sC, sCtx] = makeCanvas(512, 512);
  const sGrad = sCtx.createRadialGradient(256, 256, 6, 256, 256, 252);
  sGrad.addColorStop(0, 'rgba(255, 255, 245, 1.0)');
  sGrad.addColorStop(0.12, 'rgba(255, 244, 210, 0.92)');
  sGrad.addColorStop(0.32, 'rgba(255, 212, 138, 0.48)');
  sGrad.addColorStop(0.62, 'rgba(255, 185, 100, 0.14)');
  sGrad.addColorStop(1, 'rgba(255, 160, 80, 0.0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 512, 512);
  sCtx.save();
  sCtx.translate(256, 256);
  for (let i = 0; i < 6; i++) {
    sCtx.rotate(Math.PI / 6);
    const ray = sCtx.createLinearGradient(-240, 0, 240, 0);
    ray.addColorStop(0, 'rgba(255,240,200,0)');
    ray.addColorStop(0.5, 'rgba(255,248,225,0.22)');
    ray.addColorStop(1, 'rgba(255,240,200,0)');
    sCtx.fillStyle = ray;
    sCtx.fillRect(-240, -5, 480, 10);
  }
  sCtx.restore();
  const sunHalo = finalizeTexture(sC, aniso, true);

  // 19. Soft radial contact shadow
  const [csC, csCtx] = makeCanvas(128, 128);
  const csGrad = csCtx.createRadialGradient(64, 64, 10, 64, 64, 60);
  csGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
  csGrad.addColorStop(0.65, 'rgba(0,0,0,0.22)');
  csGrad.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(csC, aniso, true);

  // 20. Seamless tileable procedural water ripple normal map (NoColorSpace, RepeatWrapping)
  const wSize = 256;
  const [wnC, wnCtx] = makeCanvas(wSize, wSize);
  const hField = new Float32Array(wSize * wSize);
  const twoPi = Math.PI * 2;
  for (let y = 0; y < wSize; y++) {
    const v = y / wSize;
    for (let x = 0; x < wSize; x++) {
      const u = x / wSize;
      // Seamless multi-directional wave heightfield using integer-frequency harmonics
      const h =
        Math.sin(twoPi * (u * 2 + v * 3)) * 0.34 +
        Math.cos(twoPi * (u * 4 - v * 2 + 0.17)) * 0.24 +
        Math.sin(twoPi * (u * 5 + v * 6 + 0.43)) * 0.17 +
        Math.cos(twoPi * (u * 9 - v * 7 + 0.29)) * 0.12 +
        Math.sin(twoPi * (u * 13 + v * 11 + 0.61)) * 0.08 +
        Math.cos(twoPi * (u * 17 - v * 15)) * 0.05;
      hField[y * wSize + x] = h;
    }
  }
  const wnImg = wnCtx.createImageData(wSize, wSize);
  const bumpStrength = 2.6;
  for (let y = 0; y < wSize; y++) {
    const ym = (y - 1 + wSize) % wSize;
    const yp = (y + 1) % wSize;
    for (let x = 0; x < wSize; x++) {
      const xm = (x - 1 + wSize) % wSize;
      const xp = (x + 1) % wSize;
      const dX = (hField[y * wSize + xp] - hField[y * wSize + xm]) * bumpStrength;
      const dY = (hField[yp * wSize + x] - hField[ym * wSize + x]) * bumpStrength;
      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * wSize + x) * 4;
      wnImg.data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      wnImg.data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      wnImg.data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      wnImg.data[idx + 3] = 255;
    }
  }
  wnCtx.putImageData(wnImg, 0, 0);
  const waterNormal = finalizeTexture(wnC, aniso, false, 1, 1);
  waterNormal.wrapS = THREE.RepeatWrapping;
  waterNormal.wrapT = THREE.RepeatWrapping;
  waterNormal.needsUpdate = true;

  // 21. SA Standard Audio H-514 MD Horn Interior Decal (IMG_0871)
  const [saD, saDCtx] = makeCanvas(256, 128);
  saDCtx.clearRect(0, 0, 256, 128);
  saDCtx.save();
  saDCtx.translate(128, 64);
  saDCtx.transform(1, 0, -0.26, 1, 0, 0);
  saDCtx.fillStyle = 'rgba(255,255,255,0.92)';
  saDCtx.fillRect(-94, -38, 188, 76);
  saDCtx.strokeStyle = '#dc2626';
  saDCtx.lineWidth = 6;
  saDCtx.strokeRect(-90, -34, 180, 68);
  saDCtx.fillStyle = '#dc2626';
  saDCtx.font = '900 58px "Chakra Petch", sans-serif';
  saDCtx.textAlign = 'center';
  saDCtx.textBaseline = 'middle';
  saDCtx.fillText('SA', 0, 3);
  saDCtx.restore();
  const saHornLogoDecal = finalizeTexture(saD, aniso, true);

  // 22. SA H-514 MD Front Driver Phase Plug Sticker (IMG_0871)
  const [saC, saCCtx] = makeCanvas(256, 256);
  saCCtx.fillStyle = '#111419';
  saCCtx.fillRect(0, 0, 256, 256);
  const saCapGrad = saCCtx.createRadialGradient(128, 120, 12, 128, 128, 124);
  saCapGrad.addColorStop(0, '#272c35');
  saCapGrad.addColorStop(0.75, '#13161c');
  saCapGrad.addColorStop(1, '#090b0f');
  saCCtx.fillStyle = saCapGrad;
  saCCtx.beginPath();
  saCCtx.arc(128, 128, 122, 0, Math.PI * 2);
  saCCtx.fill();
  saCCtx.strokeStyle = 'rgba(226,232,240,0.72)';
  saCCtx.lineWidth = 3;
  saCCtx.beginPath();
  saCCtx.arc(128, 128, 108, 0, Math.PI * 2);
  saCCtx.stroke();
  saCCtx.fillStyle = '#e2e8f0';
  saCCtx.font = '800 18px "Chakra Petch", sans-serif';
  saCCtx.textAlign = 'center';
  saCCtx.fillText('MODEL', 128, 56);
  saCCtx.fillStyle = '#ffffff';
  saCCtx.font = '900 22px "Chakra Petch", sans-serif';
  saCCtx.fillText('H-514 MD', 128, 82);
  saCCtx.strokeStyle = '#ffffff';
  saCCtx.lineWidth = 3;
  saCCtx.strokeRect(72, 98, 112, 54);
  saCCtx.font = '900 40px "Chakra Petch", sans-serif';
  saCCtx.fillText('SA', 128, 139);
  saCCtx.fillStyle = '#cbd5e1';
  saCCtx.font = '700 12px "Chakra Petch", sans-serif';
  saCCtx.fillText('21" HORN · 2.5" SCREW', 128, 178);
  saCCtx.fillText('STANDARD AUDIO', 128, 198);
  const saDriverCap = finalizeTexture(saC, aniso, true);

  // 23. UGY25KS Silent Generator Side Canopy Fascia (IMG_0870)
  const [gcC, gcCtx] = makeCanvas(1024, 240);
  const gcGrad = gcCtx.createLinearGradient(0, 0, 0, 240);
  gcGrad.addColorStop(0, '#00b4c6');
  gcGrad.addColorStop(0.55, '#009cb0');
  gcGrad.addColorStop(1, '#008396');
  gcCtx.fillStyle = gcGrad;
  gcCtx.fillRect(0, 0, 1024, 240);
  gcCtx.fillStyle = 'rgba(255,255,255,0.14)';
  gcCtx.fillRect(0, 0, 1024, 10);
  gcCtx.fillStyle = '#f8fafc';
  gcCtx.font = '900 94px "Chakra Petch", sans-serif';
  gcCtx.textAlign = 'left';
  gcCtx.fillText('UGY25KS', 48, 118);
  gcCtx.fillStyle = '#e0f2fe';
  gcCtx.font = '800 32px "Chakra Petch", sans-serif';
  gcCtx.fillText('SILENT GENERATOR', 54, 166);
  // Yellow warning triangle badge in middle
  gcCtx.fillStyle = '#facc15';
  gcCtx.beginPath();
  gcCtx.moveTo(575, 112);
  gcCtx.lineTo(607, 174);
  gcCtx.lineTo(543, 174);
  gcCtx.closePath();
  gcCtx.fill();
  gcCtx.strokeStyle = '#111827';
  gcCtx.lineWidth = 4;
  gcCtx.stroke();
  gcCtx.fillStyle = '#111827';
  gcCtx.font = '900 28px sans-serif';
  gcCtx.textAlign = 'center';
  gcCtx.fillText('!', 575, 165);
  // UNIV WORLD CLASS GENERATOR dark emblem badge on right
  gcCtx.fillStyle = '#111827';
  gcCtx.fillRect(676, 62, 290, 96);
  gcCtx.strokeStyle = '#cbd5e1';
  gcCtx.lineWidth = 3;
  gcCtx.strokeRect(676, 62, 290, 96);
  gcCtx.fillStyle = '#ffffff';
  gcCtx.font = '900 28px "Chakra Petch", sans-serif';
  gcCtx.textAlign = 'left';
  gcCtx.fillText('UNIV', 704, 112);
  gcCtx.fillStyle = '#38bdf8';
  gcCtx.font = '700 16px "Chakra Petch", sans-serif';
  gcCtx.fillText('WORLD CLASS', 790, 98);
  gcCtx.fillStyle = '#f8fafc';
  gcCtx.font = '800 22px "Chakra Petch", sans-serif';
  gcCtx.fillText('GENERATOR', 790, 126);
  const generatorCanopySide = finalizeTexture(gcC, aniso, true);

  // 24. UGY25KS Digital Generator Control Module Faceplate (IMG_0870)
  const [gpC, gpCtx] = makeCanvas(512, 384);
  gpCtx.fillStyle = '#14171d';
  gpCtx.fillRect(0, 0, 512, 384);
  gpCtx.strokeStyle = '#334155';
  gpCtx.lineWidth = 6;
  gpCtx.strokeRect(6, 6, 500, 372);
  // Top grille slats on controller box
  for (let row = 0; row < 5; row++) {
    gpCtx.fillStyle = '#07090d';
    gpCtx.fillRect(36, 28 + row * 18, 440, 10);
  }
  // Backlit DeepSea-style LCD screen
  gpCtx.fillStyle = '#0c4a6e';
  gpCtx.fillRect(190, 146, 206, 98);
  gpCtx.strokeStyle = '#64748b';
  gpCtx.lineWidth = 4;
  gpCtx.strokeRect(190, 146, 206, 98);
  gpCtx.fillStyle = '#bae6fd';
  gpCtx.font = '700 26px "Chakra Petch", monospace';
  gpCtx.textAlign = 'left';
  gpCtx.fillText('220V  50Hz', 208, 186);
  gpCtx.fillStyle = '#4ade80';
  gpCtx.font = '800 20px "Chakra Petch", monospace';
  gpCtx.fillText('AUTO · LOAD OK', 208, 224);
  // Status LEDs & rotary selector left of LCD
  gpCtx.fillStyle = '#0f172a';
  gpCtx.beginPath();
  gpCtx.arc(96, 192, 34, 0, Math.PI * 2);
  gpCtx.fill();
  gpCtx.strokeStyle = '#94a3b8';
  gpCtx.lineWidth = 4;
  gpCtx.stroke();
  gpCtx.fillStyle = '#ef4444';
  gpCtx.beginPath();
  gpCtx.arc(442, 166, 10, 0, Math.PI * 2);
  gpCtx.fill();
  gpCtx.fillStyle = '#22c55e';
  gpCtx.beginPath();
  gpCtx.arc(442, 202, 10, 0, Math.PI * 2);
  gpCtx.fill();
  // Bottom row of tactile control buttons (Red Stop / Auto / Manual / Green Start)
  const btnColors = ['#ef4444', '#64748b', '#94a3b8', '#eab308', '#22c55e'];
  for (let b = 0; b < btnColors.length; b++) {
    gpCtx.fillStyle = btnColors[b];
    gpCtx.beginPath();
    gpCtx.arc(174 + b * 54, 304, 15, 0, Math.PI * 2);
    gpCtx.fill();
    gpCtx.strokeStyle = '#090b0f';
    gpCtx.lineWidth = 3;
    gpCtx.stroke();
  }
  const generatorControlPanel = finalizeTexture(gpC, aniso, true);

  // 25. Chatri Sound Side Panel Sticker Decal (matching white badge on Screenshot_20261129_205821_Google)
  const [chatriS, chatriCtx] = makeCanvas(256, 128);
  chatriCtx.fillStyle = '#f8fafc';
  chatriCtx.fillRect(0, 0, 256, 128);
  chatriCtx.strokeStyle = '#1e293b';
  chatriCtx.lineWidth = 4;
  chatriCtx.strokeRect(4, 4, 248, 120);
  chatriCtx.fillStyle = '#0f172a';
  chatriCtx.font = '900 32px "Chakra Petch", sans-serif';
  chatriCtx.textAlign = 'center';
  chatriCtx.fillText('ชาตรี ซาวด์', 128, 52);
  chatriCtx.fillStyle = '#059669';
  chatriCtx.font = '900 20px "Chakra Petch", sans-serif';
  chatriCtx.fillText('CHATRI SOUND', 128, 84);
  chatriCtx.fillStyle = '#475569';
  chatriCtx.font = '700 13px monospace';
  chatriCtx.fillText('C-9000 PRO AMPLIFIER', 128, 108);
  const chatriSideSticker = finalizeTexture(chatriS, aniso, true);

  // 26. Victory Max Onnut 30 Top Recessed Plaque ("Max Onnut 30")
  const [vmC, vmCtx] = makeCanvas(512, 128);
  vmCtx.fillStyle = '#07090d';
  vmCtx.fillRect(0, 0, 512, 128);
  vmCtx.strokeStyle = '#cbd5e1';
  vmCtx.lineWidth = 8;
  vmCtx.beginPath();
  vmCtx.roundRect(10, 10, 492, 108, 22);
  vmCtx.stroke();
  vmCtx.strokeStyle = '#334155';
  vmCtx.lineWidth = 3;
  vmCtx.beginPath();
  vmCtx.roundRect(18, 18, 476, 92, 16);
  vmCtx.stroke();
  vmCtx.fillStyle = '#f1f5f9';
  vmCtx.font = 'italic 700 62px "Chakra Petch", Georgia, serif';
  vmCtx.textAlign = 'center';
  vmCtx.textBaseline = 'middle';
  vmCtx.shadowColor = 'rgba(255,255,255,0.28)';
  vmCtx.shadowBlur = 4;
  vmCtx.fillText('Max Onnut 30', 256, 66);
  const victoryMaxOnnutPlaque = finalizeTexture(vmC, aniso, true);

  // 27. Victory Max Onnut 30 Bottom Recessed Plaque ("VICTORY")
  const [vbC, vbCtx] = makeCanvas(512, 128);
  vbCtx.fillStyle = '#07090d';
  vbCtx.fillRect(0, 0, 512, 128);
  vbCtx.strokeStyle = '#cbd5e1';
  vbCtx.lineWidth = 8;
  vbCtx.beginPath();
  vbCtx.roundRect(10, 10, 492, 108, 22);
  vbCtx.stroke();
  vbCtx.strokeStyle = '#334155';
  vbCtx.lineWidth = 3;
  vbCtx.beginPath();
  vbCtx.roundRect(18, 18, 476, 92, 16);
  vbCtx.stroke();
  const vGrad = vbCtx.createLinearGradient(0, 22, 0, 108);
  vGrad.addColorStop(0, '#ffffff');
  vGrad.addColorStop(0.55, '#cbd5e1');
  vGrad.addColorStop(1, '#94a3b8');
  vbCtx.fillStyle = vGrad;
  vbCtx.font = 'italic 900 72px "Chakra Petch", sans-serif';
  vbCtx.textAlign = 'center';
  vbCtx.textBaseline = 'middle';
  vbCtx.fillText('VICTORY', 256, 68);
  const victoryBottomPlaque = finalizeTexture(vbC, aniso, true);

  // 28. Sculpted Brushed White/Silver Textured Front Bezel Grain
  const [vwC, vwCtx] = makeCanvas(256, 256);
  vwCtx.fillStyle = '#e5e7eb';
  vwCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const tone = 212 + Math.floor(Math.sin(y * 0.45) * 14 + (Math.random() - 0.5) * 20);
    vwCtx.fillStyle = `rgb(${tone}, ${tone + 2}, ${tone + 5})`;
    vwCtx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 18 + Math.random() * 48;
    vwCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(148,163,184,0.22)';
    vwCtx.fillRect(x, y, len, 1.5);
  }
  const victoryWhiteBezelGrain = finalizeTexture(vwC, aniso, true, 2, 1);

  // 29. Victory Gorilla Dustcap Logo fallback (replaced asynchronously with uploaded PNG in speakerModels)
  const [vgC, vgCtx] = makeCanvas(256, 256);
  vgCtx.fillStyle = '#07080b';
  vgCtx.fillRect(0, 0, 256, 256);
  vgCtx.strokeStyle = '#facc15';
  vgCtx.lineWidth = 14;
  vgCtx.beginPath();
  vgCtx.arc(128, 118, 92, 0, Math.PI * 2);
  vgCtx.stroke();
  vgCtx.fillStyle = '#f97316';
  vgCtx.beginPath();
  vgCtx.roundRect(78, 46, 100, 42, 14);
  vgCtx.fill();
  vgCtx.fillStyle = '#facc15';
  vgCtx.fillRect(84, 96, 36, 18);
  vgCtx.fillRect(136, 96, 36, 18);
  vgCtx.fillStyle = '#facc15';
  vgCtx.font = '900 38px "Chakra Petch", sans-serif';
  vgCtx.textAlign = 'center';
  vgCtx.fillText('VICTORY', 128, 232);
  const victoryGorillaDustcap = finalizeTexture(vgC, aniso, true);

  // 30. STOM SOUND SYSTEM - ZOMBIE 21" Center Baffle Texture (FB_IMG_1793755223751)
  const [szC, szCtx] = makeCanvas(512, 512);
  szCtx.fillStyle = '#191c22';
  szCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const g = 18 + Math.floor(Math.random() * 24);
    szCtx.fillStyle = `rgb(${g},${g + 1},${g + 3})`;
    szCtx.fillRect(x, y, 2.5, 2.5);
  }
  // Top STOM SOUND SYSTEM silver/white bordered badge
  szCtx.fillStyle = '#111419';
  szCtx.fillRect(184, 34, 144, 72);
  szCtx.strokeStyle = '#cbd5e1';
  szCtx.lineWidth = 4;
  szCtx.strokeRect(184, 34, 144, 72);
  szCtx.fillStyle = '#f8fafc';
  szCtx.font = '900 36px "Chakra Petch", sans-serif';
  szCtx.textAlign = 'center';
  szCtx.fillText('STOM', 256, 76);
  szCtx.fillStyle = '#cbd5e1';
  szCtx.font = '700 12px sans-serif';
  szCtx.fillText('SOUND SYSTEM', 256, 96);

  // Subtle violet/white nameplate strip below STOM badge
  szCtx.fillStyle = '#312e81';
  szCtx.fillRect(148, 126, 216, 36);
  szCtx.strokeStyle = '#94a3b8';
  szCtx.lineWidth = 2;
  szCtx.strokeRect(148, 126, 216, 36);
  szCtx.fillStyle = '#e0e7ff';
  szCtx.font = '800 18px "Chakra Petch", sans-serif';
  szCtx.fillText('ZOMBIE SERIES', 256, 151);

  // Embossed circular (21) medallion in center
  szCtx.strokeStyle = '#090b0f';
  szCtx.lineWidth = 8;
  szCtx.beginPath();
  szCtx.arc(256, 268, 78, 0, Math.PI * 2);
  szCtx.stroke();
  szCtx.strokeStyle = '#343b46';
  szCtx.lineWidth = 3;
  szCtx.beginPath();
  szCtx.arc(256, 268, 72, 0, Math.PI * 2);
  szCtx.stroke();
  szCtx.fillStyle = '#0c0e12';
  szCtx.font = '900 84px serif';
  szCtx.fillText('21', 258, 298);
  szCtx.fillStyle = '#2d333e';
  szCtx.fillText('21', 255, 295);

  // Embossed ZOMBIE relief lettering at lower center
  szCtx.fillStyle = '#07080b';
  szCtx.font = '900 72px serif';
  szCtx.fillText('ZOMBIE', 259, 444);
  szCtx.fillStyle = '#2c323d';
  szCtx.fillText('ZOMBIE', 255, 440);
  const stomZombieCenter = finalizeTexture(szC, aniso, true);

  // 31. PHITOON INTER 21" Center Stencil Plate (FB_IMG_1793842970718)
  const [piC, piCtx] = makeCanvas(512, 256);
  piCtx.fillStyle = '#1b1e24';
  piCtx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    const g = 22 + Math.floor(Math.random() * 28);
    piCtx.fillStyle = `rgb(${g},${g + 1},${g + 3})`;
    piCtx.fillRect(x, y, 2.5, 2.5);
  }
  // Raised beveled horizontal plate outline matching photo
  piCtx.strokeStyle = '#3a414e';
  piCtx.lineWidth = 4;
  piCtx.beginPath();
  piCtx.moveTo(14, 52);
  piCtx.lineTo(96, 52);
  piCtx.lineTo(124, 72);
  piCtx.lineTo(388, 72);
  piCtx.lineTo(416, 52);
  piCtx.lineTo(498, 52);
  piCtx.lineTo(498, 204);
  piCtx.lineTo(416, 204);
  piCtx.lineTo(388, 184);
  piCtx.lineTo(124, 184);
  piCtx.lineTo(96, 204);
  piCtx.lineTo(14, 204);
  piCtx.closePath();
  piCtx.stroke();
  // Bold white stenciled PHITOON INTER
  piCtx.fillStyle = '#f1f5f9';
  piCtx.font = 'italic 900 44px "Chakra Petch", sans-serif';
  piCtx.textAlign = 'center';
  piCtx.textBaseline = 'middle';
  piCtx.fillText('PHITOON INTER', 256, 130);
  const phitoonCenterPlate = finalizeTexture(piC, aniso, true);

  // 32. Ekachai Outdoor Cinema Sub Stencil Badge (FB_IMG_1793796030280)
  const [ekC, ekCtx] = makeCanvas(512, 128);
  ekCtx.clearRect(0, 0, 512, 128);
  ekCtx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ekCtx.font = '800 32px "Chakra Petch", sans-serif';
  ekCtx.textAlign = 'center';
  ekCtx.textBaseline = 'middle';
  ekCtx.fillText('เอกชัย ณัฐนันท์ ภาพยนตร์', 256, 66);
  const ekachaiStencil = finalizeTexture(ekC, aniso, true);

  // 33. Add Noey Set "Full SYSTEM" Gold Crest Dustcap / Magnet Badge (image_c7347828.png)
  const [anC, anCtx] = makeCanvas(256, 256);
  anCtx.fillStyle = '#11141c';
  anCtx.fillRect(0, 0, 256, 256);
  // Subtle concentric magnet / dustcap rings
  anCtx.strokeStyle = '#252b38';
  anCtx.lineWidth = 4;
  anCtx.beginPath();
  anCtx.arc(128, 128, 118, 0, Math.PI * 2);
  anCtx.stroke();
  // Iconic circular golden halo crest arc
  const goldGrad = anCtx.createLinearGradient(58, 36, 198, 190);
  goldGrad.addColorStop(0, '#fde047');
  goldGrad.addColorStop(0.55, '#f59e0b');
  goldGrad.addColorStop(1, '#ca8a04');
  anCtx.strokeStyle = goldGrad;
  anCtx.lineWidth = 10;
  anCtx.beginPath();
  anCtx.arc(128, 108, 56, 0, Math.PI * 2);
  anCtx.stroke();
  // Mascot silhouette inside gold ring (hat + shades + thumbs up)
  anCtx.fillStyle = '#090b10';
  anCtx.beginPath();
  anCtx.arc(128, 108, 46, 0, Math.PI * 2);
  anCtx.fill();
  anCtx.fillStyle = '#eab308';
  anCtx.beginPath();
  anCtx.ellipse(126, 84, 34, 8, -0.06, 0, Math.PI * 2);
  anCtx.fill();
  anCtx.beginPath();
  anCtx.roundRect(106, 66, 40, 18, 6);
  anCtx.fill();
  // Shades & jacket silhouette
  anCtx.fillStyle = '#38bdf8';
  anCtx.fillRect(108, 95, 14, 7);
  anCtx.fillRect(126, 95, 14, 7);
  anCtx.fillStyle = '#facc15';
  anCtx.beginPath();
  anCtx.roundRect(104, 112, 46, 28, 8);
  anCtx.fill();
  // Bold gold "FULL SYSTEM" emblem text below ring
  anCtx.fillStyle = '#fde047';
  anCtx.font = 'italic 900 22px "Chakra Petch", sans-serif';
  anCtx.textAlign = 'center';
  anCtx.textBaseline = 'middle';
  anCtx.fillText('FULL', 128, 178);
  anCtx.fillStyle = '#f59e0b';
  anCtx.font = 'italic 900 26px "Chakra Petch", sans-serif';
  anCtx.fillText('SYSTEM', 128, 204);
  // Side crimson model ring text accent
  anCtx.fillStyle = '#ef4444';
  anCtx.font = '800 13px monospace';
  anCtx.fillText('ADD NOEY', 128, 232);
  const addNoeyFullSystemBadge = finalizeTexture(anC, aniso, true);

  // 34. Traditional Thai Dragon Water Jar (โอ่งมังกร / โอ่งอาบน้ำ) Glazed Ceramic Texture
  const [vjC, vjCtx] = makeCanvas(512, 256);
  const jarGrad = vjCtx.createLinearGradient(0, 0, 0, 256);
  jarGrad.addColorStop(0, '#5a220c');
  jarGrad.addColorStop(0.22, '#7c3214');
  jarGrad.addColorStop(0.55, '#8c3b19');
  jarGrad.addColorStop(0.84, '#6b280e');
  jarGrad.addColorStop(1, '#3e180a');
  vjCtx.fillStyle = jarGrad;
  vjCtx.fillRect(0, 0, 512, 256);
  // Subtle ceramic wheel-thrown horizontal glaze ribs
  for (let y = 12; y < 248; y += 9) {
    vjCtx.strokeStyle = y % 18 === 0 ? 'rgba(255,220,180,0.08)' : 'rgba(20,8,2,0.14)';
    vjCtx.lineWidth = 2;
    vjCtx.beginPath();
    vjCtx.moveTo(0, y);
    vjCtx.lineTo(512, y);
    vjCtx.stroke();
  }
  // Golden-ochre embossed Thai dragon wave band around the jar belly
  vjCtx.strokeStyle = '#d99b3c';
  vjCtx.lineWidth = 5;
  vjCtx.beginPath();
  for (let x = 0; x <= 512; x += 8) {
    const yy = 122 + Math.sin((x / 512) * Math.PI * 6) * 20;
    if (x === 0) vjCtx.moveTo(x, yy);
    else vjCtx.lineTo(x, yy);
  }
  vjCtx.stroke();
  vjCtx.strokeStyle = '#fbbf24';
  vjCtx.lineWidth = 2.5;
  vjCtx.beginPath();
  for (let x = 0; x <= 512; x += 8) {
    const yy = 122 + Math.sin((x / 512) * Math.PI * 6) * 20;
    if (x === 0) vjCtx.moveTo(x, yy - 4);
    else vjCtx.lineTo(x, yy - 4);
  }
  vjCtx.stroke();
  // Dragon scale / cloud accents along shoulder & lower band
  vjCtx.fillStyle = '#d99b3c';
  for (let i = 0; i < 16; i++) {
    const cx = 16 + i * 32;
    vjCtx.beginPath();
    vjCtx.arc(cx, 66, 6, 0, Math.PI * 2);
    vjCtx.fill();
    vjCtx.beginPath();
    vjCtx.arc(cx, 178, 5, 0, Math.PI * 2);
    vjCtx.fill();
  }
  const villageJarGlaze = finalizeTexture(vjC, aniso, true, 1, 1);

  // 35. Galvanized Zinc Corrugated Jar Lid Texture (ฝาโอ่งสังกะสี)
  const [vlC, vlCtx] = makeCanvas(256, 256);
  vlCtx.fillStyle = '#94a3b8';
  vlCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 14) {
    const cg = vlCtx.createLinearGradient(x, 0, x + 14, 0);
    cg.addColorStop(0, '#64748b');
    cg.addColorStop(0.45, '#cbd5e1');
    cg.addColorStop(1, '#475569');
    vlCtx.fillStyle = cg;
    vlCtx.fillRect(x, 0, 14, 256);
  }
  // Subtle patina & rust rim weathering
  for (let i = 0; i < 420; i++) {
    vlCtx.fillStyle = i % 3 === 0 ? 'rgba(146, 64, 14, 0.14)' : 'rgba(255,255,255,0.09)';
    vlCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 3);
  }
  const villageJarZincLid = finalizeTexture(vlC, aniso, true, 1, 1);

  // 36. Christmas & Winter Festival Snow Ground Texture
  const [snC, snCtx] = makeCanvas(512, 512);
  snCtx.fillStyle = '#e7f0fa';
  snCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const shade = 224 + Math.floor(Math.random() * 31);
    const blue = Math.min(255, shade + 8);
    snCtx.fillStyle = `rgb(${shade},${shade + 3},${blue})`;
    snCtx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 6, 2 + Math.random() * 5);
  }
  for (let i = 0; i < 450; i++) {
    snCtx.fillStyle = 'rgba(186, 214, 240, 0.25)';
    snCtx.beginPath();
    snCtx.arc(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 14, 0, Math.PI * 2);
    snCtx.fill();
  }
  const snowGround = finalizeTexture(snC, aniso, true, 22, 22);

  // 37. Beach Frozen Sea-Ice Skating Rink Texture (clear glacier blue with skate-blade scratch arcs)
  const [irC, irCtx] = makeCanvas(512, 512);
  const irGrad = irCtx.createRadialGradient(256, 256, 40, 256, 256, 260);
  irGrad.addColorStop(0, '#dff5ff');
  irGrad.addColorStop(0.55, '#bde7fb');
  irGrad.addColorStop(0.88, '#93d5f5');
  irGrad.addColorStop(1, '#75c4eb');
  irCtx.fillStyle = irGrad;
  irCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    irCtx.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(125,211,252,0.28)';
    irCtx.lineWidth = 1 + Math.random() * 1.5;
    irCtx.beginPath();
    const cx = 80 + Math.random() * 352;
    const cy = 80 + Math.random() * 352;
    const rad = 28 + Math.random() * 90;
    const a0 = Math.random() * Math.PI * 2;
    irCtx.arc(cx, cy, rad, a0, a0 + 0.7 + Math.random() * 1.3);
    irCtx.stroke();
  }
  const iceRink = finalizeTexture(irC, aniso, true, 2, 2);

  // 38. Municipal Snow-Sweeping Truck Body Texture ("รถกวาดและดูดฝุ่น เทศบาล")
  const [stbC, stbCtx] = makeCanvas(1024, 384);
  stbCtx.fillStyle = '#eab308';
  stbCtx.fillRect(0, 0, 1024, 240);
  stbCtx.fillStyle = '#172554';
  stbCtx.fillRect(0, 240, 1024, 144);
  // Crisp amber/gold lower pinstripe inside navy band
  stbCtx.fillStyle = '#facc15';
  stbCtx.fillRect(0, 294, 1024, 14);
  // Panel door seams on vacuum tank
  stbCtx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  stbCtx.lineWidth = 4;
  stbCtx.strokeRect(18, 22, 292, 200);
  stbCtx.strokeRect(326, 22, 676, 344);
  // Circular Thai Municipal Emblem Seal on front section
  const sealCx = 164;
  const sealCy = 122;
  stbCtx.strokeStyle = '#78350f';
  stbCtx.lineWidth = 4;
  stbCtx.beginPath();
  stbCtx.arc(sealCx, sealCy, 46, 0, Math.PI * 2);
  stbCtx.stroke();
  stbCtx.beginPath();
  stbCtx.arc(sealCx, sealCy, 36, 0, Math.PI * 2);
  stbCtx.stroke();
  stbCtx.fillStyle = '#92400e';
  stbCtx.font = '800 16px "Kanit", sans-serif';
  stbCtx.textAlign = 'center';
  stbCtx.fillText('เทศบาล', sealCx, sealCy + 6);
  // Bold Thai municipal calligraphy + scroll flourishes
  stbCtx.fillStyle = '#1e293b';
  stbCtx.font = '900 72px "Kanit", sans-serif';
  stbCtx.textAlign = 'center';
  stbCtx.fillText('รถกวาดและดูดฝุ่น', 666, 118);
  stbCtx.fillStyle = '#111827';
  stbCtx.font = '900 62px "Kanit", sans-serif';
  stbCtx.fillText('❧  เทศบาล  ☙', 666, 198);
  // Top frost / snow drift clinging along top edge of hopper tank
  stbCtx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  stbCtx.beginPath();
  stbCtx.moveTo(0, 0);
  stbCtx.lineTo(1024, 0);
  stbCtx.lineTo(1024, 34);
  for (let sx = 1024; sx >= 0; sx -= 48) {
    stbCtx.lineTo(sx, 24 + Math.sin(sx * 0.03) * 14);
  }
  stbCtx.closePath();
  stbCtx.fill();
  const snowTruckBody = finalizeTexture(stbC, aniso, true);

  // 39. Thai Truck License Plate ("ขน 4582")
  const [stpC, stpCtx] = makeCanvas(256, 128);
  stpCtx.fillStyle = '#f8fafc';
  stpCtx.fillRect(0, 0, 256, 128);
  stpCtx.strokeStyle = '#0f172a';
  stpCtx.lineWidth = 6;
  stpCtx.strokeRect(5, 5, 246, 118);
  stpCtx.fillStyle = '#0f172a';
  stpCtx.font = '900 56px "Kanit", sans-serif';
  stpCtx.textAlign = 'center';
  stpCtx.textBaseline = 'middle';
  stpCtx.fillText('ขน 4582', 128, 56);
  stpCtx.font = '700 18px "Kanit", sans-serif';
  stpCtx.fillText('กรุงเทพมหานคร', 128, 102);
  const snowTruckPlate = finalizeTexture(stpC, aniso, true);

  return {
    duratexBump,
    hexGrilleAlpha,
    hexGrilleAlbedo,
    wartechBadge,
    nexonBadge,
    chAudioBadge,
    gipOutline,
    meowEngrave,
    uAcousticBadge,
    uAcousticSide,
    wartechAmpFace,
    nexonTurboCap,
    nexonRearSpec,
    dxCutoutAlpha,
    dxCutoutAlbedo,
    tamumiConeTex,
    thaiFlag,
    cinemaScreenFrame,
    cinemaMarqueeBanner,
    ampFaces,
    curveChevronSign,
    groundGrass,
    groundGrassBump,
    gravelRoad,
    warehouseConcrete,
    asphaltRoad,
    pineBark,
    watArchSign,
    watRedSign,
    watBillboard,
    sunHalo,
    contactShadow,
    waterNormal,
    saHornLogoDecal,
    saDriverCap,
    generatorCanopySide,
    generatorControlPanel,
    chatriSideSticker,
    victoryMaxOnnutPlaque,
    victoryBottomPlaque,
    victoryWhiteBezelGrain,
    victoryGorillaDustcap,
    stomZombieCenter,
    phitoonCenterPlate,
    ekachaiStencil,
    addNoeyFullSystemBadge,
    villageJarGlaze,
    villageJarZincLid,
    snowGround,
    iceRink,
    snowTruckBody,
    snowTruckPlate,
    teamAudioHexAlpha,
    teamAudioHexAlbedo,
  };
}

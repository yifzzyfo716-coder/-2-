import * as THREE from 'three';
import { getVehicleCatalogItem } from './catalog';
import type { ProceduralTexturePack } from './textures';
import type { VehicleModelId } from './types';

export interface VehicleVisualRig {
  root: THREE.Group;
  chassisBodyGroup: THREE.Group;
  frontLeftSteerPivot: THREE.Group;
  frontRightSteerPivot: THREE.Group;
  wheelSpinMeshes: THREE.Object3D[];
  brakeLightMat: THREE.MeshStandardMaterial;
  headLightMat: THREE.MeshStandardMaterial;
  sweeperBrushes?: THREE.Object3D[];
  beaconMats?: THREE.MeshStandardMaterial[];
  snowSprayPoints?: THREE.Points;
}

/**
 * Builds a stylized-realistic 2021 Isuzu D-Max pickup truck (or Municipal Snow-Sweeper Truck) in local orientation:
 * - Front bumper / headlights face -Z
 * - Cargo bed / box / tank spans +Z (z = +0.15 .. +2.68)
 * - Tires sit cleanly on y = 0
 */
export function buildVehicleVisualRig(
  modelId: VehicleModelId,
  texPack?: ProceduralTexturePack,
): VehicleVisualRig {
  const meta = getVehicleCatalogItem(modelId);
  const isBoxVariant = modelId === 'isuzu_dmax_2021_box';
  const isSnowTruck = modelId === 'isuzu_snow_sweeper_truck';

  const root = new THREE.Group();
  const chassisBodyGroup = new THREE.Group();
  root.add(chassisBodyGroup);

  const paintMat = new THREE.MeshStandardMaterial({
    color: isSnowTruck ? 0xf59e0b : isBoxVariant ? 0xd2d8e0 : 0xf4f6fa,
    roughness: 0.24,
    metalness: isSnowTruck ? 0.28 : isBoxVariant ? 0.52 : 0.22,
  });
  const lowerBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.35,
    metalness: 0.3,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.92,
    metalness: 0.05,
  });
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.1,
    metalness: 0.5,
    transparent: true,
    opacity: 0.85,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x171b22,
    roughness: 0.68,
    metalness: 0.25,
  });
  const chassisFrameMat = new THREE.MeshStandardMaterial({
    color: 0x101318,
    roughness: 0.85,
    metalness: 0.4,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.92,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1524,
    roughness: 0.08,
    metalness: 0.3,
    transparent: true,
    opacity: 0.78,
  });
  const alloyBronzeMat = new THREE.MeshStandardMaterial({
    color: 0xa16207,
    roughness: 0.26,
    metalness: 0.78,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    roughness: 0.88,
    metalness: 0.05,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.7,
    roughness: 0.12,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });
  const boxAluminumMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.34,
    metalness: 0.35,
  });

  // 1. Ladder frame rails + underbody
  const frameBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 4.95), chassisFrameMat);
  frameBox.position.set(0, 0.34, 0.08);
  chassisBodyGroup.add(frameBox);

  // 2. Front Engine Hood & Front Fascia (z: -2.45 .. -1.15)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 1.32), paintMat);
  hood.position.set(0, 0.76, -1.78);
  hood.castShadow = true;
  hood.receiveShadow = true;
  chassisBodyGroup.add(hood);

  // Sculpted hood power bulge
  const hoodSlant = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 1.24), paintMat);
  hoodSlant.position.set(0, 1.05, -1.76);
  hoodSlant.rotation.x = 0.08;
  chassisBodyGroup.add(hoodSlant);

  // Front Bumper + Twin Chrome Isuzu D-Max 2021 Grille
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.34, 0.24), paintMat);
  frontBumper.position.set(0, 0.48, -2.42);
  frontBumper.castShadow = true;
  chassisBodyGroup.add(frontBumper);

  const lowerDam = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.2, 0.22), darkTrimMat);
  lowerDam.position.set(0, 0.36, -2.45);
  chassisBodyGroup.add(lowerDam);

  const grilleBacking = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 0.08), darkTrimMat);
  grilleBacking.position.set(0, 0.8, -2.45);
  chassisBodyGroup.add(grilleBacking);

  for (const barY of [0.88, 0.75]) {
    const fangBar = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.075, 0.1), chromeMat);
    fangBar.position.set(0, barY, -2.47);
    chassisBodyGroup.add(fangBar);
  }

  // Headlights + LED DRLs
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.16), headLightMat);
    hl.position.set(sx * 0.74, 0.84, -2.42);
    hl.rotation.y = sx * -0.14;
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.12), darkTrimMat);
    fog.position.set(sx * 0.76, 0.5, -2.48);
    chassisBodyGroup.add(hl, fog);
  }

  // License plate front
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.04), boxAluminumMat);
  plate.position.set(0, 0.44, -2.55);
  chassisBodyGroup.add(plate);

  // 3. Single-Cab / Space-Cab Compartment (z: -1.15 .. +0.08)
  const cabLower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 1.24), paintMat);
  cabLower.position.set(0, 0.74, -0.54);
  cabLower.castShadow = true;
  chassisBodyGroup.add(cabLower);

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 1.02), paintMat);
  cabRoof.position.set(0, 1.66, -0.44);
  cabRoof.castShadow = true;
  chassisBodyGroup.add(cabRoof);

  // Pillars + Rear Cab Wall
  const cabBackWall = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.66, 0.14), paintMat);
  cabBackWall.position.set(0, 1.34, 0.02);
  chassisBodyGroup.add(cabBackWall);

  for (const sx of [-1, 1]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.68, 0.12), darkTrimMat);
    aPillar.position.set(sx * 0.81, 1.33, -0.96);
    aPillar.rotation.x = -0.52;
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.66, 0.14), paintMat);
    bPillar.position.set(sx * 0.85, 1.34, -0.02);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.14), chromeMat);
    mirror.position.set(sx * 1.03, 1.12, -0.84);
    const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.84), glassMat);
    doorWin.position.set(sx * 0.87, 1.32, -0.48);
    chassisBodyGroup.add(aPillar, bPillar, mirror, doorWin);
  }

  // Slanted Windshield + Interior Dash & Steering Wheel
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.68, 0.06), glassMat);
  windshield.position.set(0, 1.34, -0.95);
  windshield.rotation.x = -0.52;
  chassisBodyGroup.add(windshield);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.24, 0.36), darkTrimMat);
  dash.position.set(0, 1.04, -0.92);
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 16), darkTrimMat);
  steerWheel.position.set(0.42, 1.16, -0.82);
  steerWheel.rotation.x = -0.35;
  chassisBodyGroup.add(dash, steerWheel);

  // 4. Rear Pickup Cargo Bed (z: +0.12 .. +2.68, bedFloorY = 0.88)
  const bedLen = 2.58;
  const bedCenterZ = 1.42;
  const bedFloorY = meta?.bedFloorY ?? 0.88;
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.1, bedLen), darkTrimMat);
  bedFloor.position.set(0, bedFloorY - 0.05, bedCenterZ);
  bedFloor.receiveShadow = true;
  chassisBodyGroup.add(bedFloor);

  for (const sx of [-1, 1]) {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, bedLen), paintMat);
    sidePanel.position.set(sx * 0.91, bedFloorY + 0.04, bedCenterZ);
    sidePanel.castShadow = true;
    sidePanel.receiveShadow = true;
    chassisBodyGroup.add(sidePanel);

    const railCap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, bedLen), darkTrimMat);
    railCap.position.set(sx * 0.91, bedFloorY + 0.35, bedCenterZ);
    chassisBodyGroup.add(railCap);

    // Smoked LED Taillights at +Z rear corners
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.12), brakeLightMat);
    tail.position.set(sx * 0.87, bedFloorY + 0.06, 2.71);
    chassisBodyGroup.add(tail);
  }

  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.56, 0.1), paintMat);
  tailgate.position.set(0, bedFloorY + 0.04, 2.68);
  tailgate.castShadow = true;
  chassisBodyGroup.add(tailgate);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.2), darkTrimMat);
  rearBumper.position.set(0, 0.44, 2.74);
  chassisBodyGroup.add(rearBumper);

  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.32, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(-0.62, 0.34, 2.74);
  chassisBodyGroup.add(exhaust);

  // 5. Variant-Specific Cargo Upper Structure
  const sweeperBrushes: THREE.Object3D[] = [];
  const beaconMats: THREE.MeshStandardMaterial[] = [];
  let snowSprayPoints: THREE.Points | undefined;

  if (isSnowTruck) {
    // Detailed Municipal Vacuum Snow-Sweeping Truck matching Snow-covered_road_sweeping_truck photo:
    // Upper amber-yellow tank with "รถกวาดและดูดฝุ่น เทศบาล" decal, navy lower band + gold pin-stripe
    const tankSideMat = texPack
      ? new THREE.MeshStandardMaterial({ map: texPack.snowTruckBody, roughness: 0.34, metalness: 0.18 })
      : paintMat;
    const plateMat = texPack
      ? new THREE.MeshStandardMaterial({ map: texPack.snowTruckPlate, roughness: 0.38, metalness: 0.1 })
      : boxAluminumMat;
    const amberBeaconMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const greenBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    beaconMats.push(amberBeaconMat, greenBeaconMat);

    // Cab navy blue door beltline + front chrome Hino-style emblem + navy step skirt
    const cabNavyBand = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.28, 1.32), lowerBlueMat);
    cabNavyBand.position.set(0, 0.62, -0.58);
    chassisBodyGroup.add(cabNavyBand);
    const cabGoldStripe = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.035, 1.34), paintMat);
    cabGoldStripe.position.set(0, 0.68, -0.58);
    chassisBodyGroup.add(cabGoldStripe);

    const grilleLogo = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 16), chromeMat);
    grilleLogo.position.set(0, 0.81, -2.51);
    chassisBodyGroup.add(grilleLogo);

    // Windshield black twin wiper blades + frosted snow bank on windshield base
    for (const wx of [-0.34, 0.28]) {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.025), darkTrimMat);
      wiper.position.set(wx, 1.14, -1.07);
      wiper.rotation.z = 0.22;
      wiper.rotation.x = -0.52;
      chassisBodyGroup.add(wiper);
    }
    const windSnow = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.19, 0.05), snowMat);
    windSnow.position.set(0, 1.16, -1.03);
    windSnow.rotation.x = -0.52;
    chassisBodyGroup.add(windSnow);

    // Heavy municipal vacuum tank body with textured side panels + top bevel arch
    const tankCore = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.48, 2.58), paintMat);
    tankCore.position.set(0, bedFloorY + 0.78, 1.42);
    tankCore.castShadow = true;
    chassisBodyGroup.add(tankCore);

    for (const sx of [-1, 1]) {
      const sideDecal = new THREE.Mesh(new THREE.PlaneGeometry(2.54, 1.38), tankSideMat);
      sideDecal.position.set(sx * 0.976, bedFloorY + 0.76, 1.42);
      sideDecal.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      chassisBodyGroup.add(sideDecal);
    }

    const tankLowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.42, 2.66), lowerBlueMat);
    tankLowerSkirt.position.set(0, bedFloorY + 0.21, 1.42);
    tankLowerSkirt.castShadow = true;
    chassisBodyGroup.add(tankLowerSkirt);

    // Thick realistic snow drift caps along tank roof, cab roof, hood, and mirrors
    const tankSnowCap = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 2.5), snowMat);
    tankSnowCap.position.set(0, bedFloorY + 1.56, 1.4);
    chassisBodyGroup.add(tankSnowCap);

    const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 1.12), snowMat);
    roofSnow.position.set(0, 1.75, -0.44);
    chassisBodyGroup.add(roofSnow);

    const hoodSnow = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.14, 1.24), snowMat);
    hoodSnow.position.set(0, 1.1, -1.78);
    chassisBodyGroup.add(hoodSnow);

    for (const sx of [-1, 1]) {
      const mirrorSnow = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.06, 0.16), snowMat);
      mirrorSnow.position.set(sx * 1.03, 1.21, -0.84);
      chassisBodyGroup.add(mirrorSnow);
    }

    // Hanging Thai traditional flower garland (พวงมาลัย) on passenger side mirror (-X)
    const garlandGroup = new THREE.Group();
    garlandGroup.position.set(-1.05, 0.99, -0.84);
    const jasmineRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.018, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }),
    );
    const marigoldBud = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }),
    );
    marigoldBud.position.y = -0.068;
    const redRibbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.018, 0.07, 6),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }),
    );
    redRibbon.position.y = -0.105;
    garlandGroup.add(jasmineRing, marigoldBud, redRibbon);
    chassisBodyGroup.add(garlandGroup);

    // Icicles hanging under front bumper, step rails, and tank edge
    for (const ix of [-0.78, -0.48, -0.18, 0.18, 0.48, 0.78]) {
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16 + (Math.abs(ix) % 0.08), 5), iceMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(ix, 0.27, -2.5);
      chassisBodyGroup.add(icicle);
    }
    for (const sx of [-1, 1]) {
      for (const iz of [0.38, 0.78, 2.08, 2.42]) {
        const sideIcicle = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.15, 5), iceMat);
        sideIcicle.rotation.x = Math.PI;
        sideIcicle.position.set(sx * 0.96, bedFloorY - 0.04, iz);
        chassisBodyGroup.add(sideIcicle);
      }
    }

    // Corrugated vacuum suction hose & hydraulic arm underneath tank
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.55, bedFloorY + 0.12, 0.7),
      new THREE.Vector3(0.68, 0.64, 0.52),
      new THREE.Vector3(0.58, 0.34, 0.42),
    ]);
    const suctionHose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 12, 0.095, 10, false), darkTrimMat);
    chassisBodyGroup.add(suctionHose);

    // Animated Twin Gutter Rotary Disc Brushes + Wide Horizontal Roller Brush underneath chassis
    const bristleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    const snowDustMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.92 });
    for (const sx of [-1, 1]) {
      const discHub = new THREE.Group();
      discHub.position.set(sx * 0.76, 0.14, 0.38);

      const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), darkTrimMat);
      hubCap.position.y = 0.08;
      const snowCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 12), snowDustMat);
      snowCollar.position.y = 0.05;
      discHub.add(hubCap, snowCollar);

      // Steel & nylon radial sweeping bristles
      for (let b = 0; b < 12; b++) {
        const ang = (b / 12) * Math.PI * 2;
        const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.18), bristleMat);
        tuft.position.set(Math.cos(ang) * 0.24, -0.02, Math.sin(ang) * 0.24);
        tuft.rotation.y = -ang;
        tuft.rotation.z = 0.22;
        discHub.add(tuft);
      }
      chassisBodyGroup.add(discHub);
      sweeperBrushes.push(discHub);
    }

    // Center wide cylindrical road-sweeping roller brush
    const centerRoller = new THREE.Group();
    centerRoller.position.set(0, 0.15, 0.56);
    const rollerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.24, 14), bristleMat);
    rollerDrum.rotation.z = Math.PI / 2;
    centerRoller.add(rollerDrum);
    for (let fin = 0; fin < 6; fin++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.03, 0.32), snowDustMat);
      blade.rotation.x = (fin / 6) * Math.PI;
      centerRoller.add(blade);
    }
    chassisBodyGroup.add(centerRoller);
    sweeperBrushes.push(centerRoller);

    // Subtle swirling snow-spray cloud kicked up behind the sweeping brushes
    const sprayCount = 36;
    const sprayPos = new Float32Array(sprayCount * 3);
    for (let i = 0; i < sprayCount; i++) {
      sprayPos[i * 3] = (Math.random() - 0.5) * 1.9;
      sprayPos[i * 3 + 1] = 0.08 + Math.random() * 0.55;
      sprayPos[i * 3 + 2] = 0.45 + Math.random() * 1.5;
    }
    const sprayGeo = new THREE.BufferGeometry();
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
    snowSprayPoints = new THREE.Points(
      sprayGeo,
      new THREE.PointsMaterial({ color: 0xf8fafc, size: 0.14, transparent: true, opacity: 0.72, depthWrite: false }),
    );
    chassisBodyGroup.add(snowSprayPoints);

    // Roof green/amber beacons (left/right cab roof & rear tank top)
    const leftBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.14, 12), greenBeaconMat);
    leftBeacon.position.set(-0.48, 1.85, -0.78);
    const rightBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.14, 12), amberBeaconMat);
    rightBeacon.position.set(0.48, 1.85, -0.78);
    const rearBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.13, 12), amberBeaconMat);
    rearBeacon.position.set(0, bedFloorY + 1.68, 2.52);
    chassisBodyGroup.add(leftBeacon, rightBeacon, rearBeacon);

    // Front & Rear License Plates ("ขน 4582")
    const frontPlateMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.04), plateMat);
    frontPlateMesh.position.set(0, 0.46, -2.56);
    const rearPlateMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.17, 0.04), plateMat);
    rearPlateMesh.position.set(0, 0.46, 2.85);
    chassisBodyGroup.add(frontPlateMesh, rearPlateMesh);
  } else if (isBoxVariant) {
    // Tall aluminum cargo box (ตู้ทึบรถแห่) over the bed with openable rear silhouette & aerodynamic cab deflector
    const boxY0 = bedFloorY + 0.35;
    const boxH = 1.62;
    const boxWallT = 0.06;
    for (const sx of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(boxWallT, boxH, bedLen - 0.08), boxAluminumMat);
      wall.position.set(sx * 0.91, boxY0 + boxH / 2, bedCenterZ);
      wall.castShadow = true;
      wall.receiveShadow = true;
      chassisBodyGroup.add(wall);
    }
    const boxRoof = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, bedLen + 0.02), boxAluminumMat);
    boxRoof.position.set(0, boxY0 + boxH, bedCenterZ);
    boxRoof.castShadow = true;
    chassisBodyGroup.add(boxRoof);

    // Aerodynamic sloped wind deflector over cab roof
    const aeroNose = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.72, 1.05), boxAluminumMat);
    aeroNose.position.set(0, 2.02, -0.35);
    aeroNose.rotation.x = -0.58;
    aeroNose.castShadow = true;
    chassisBodyGroup.add(aeroNose);

    // Front wall of aluminum box behind cab
    const boxFront = new THREE.Mesh(new THREE.BoxGeometry(1.82, boxH, 0.06), boxAluminumMat);
    boxFront.position.set(0, boxY0 + boxH / 2, 0.16);
    chassisBodyGroup.add(boxFront);

    // Corner chrome vertical trim rails at rear
    for (const sx of [-1, 1]) {
      const cornerPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, boxH, 0.08), chromeMat);
      cornerPost.position.set(sx * 0.91, boxY0 + boxH / 2, 2.66);
      chassisBodyGroup.add(cornerPost);
    }
  } else {
    // Racing Sound System Chrome Roll-Bar Rack (คอกซิ่งเครื่องเสียง)
    const rackBaseY = bedFloorY + 0.36;
    const rackTopY = rackBaseY + 0.72;
    for (const sx of [-1, 1]) {
      for (const rz of [0.24, 1.38, 2.52]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.74, 10), chromeMat);
        post.position.set(sx * 0.88, rackBaseY + 0.36, rz);
        chassisBodyGroup.add(post);
      }
      const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.34, 10), chromeMat);
      topRail.rotation.x = Math.PI / 2;
      topRail.position.set(sx * 0.88, rackTopY, 1.38);
      chassisBodyGroup.add(topRail);
    }
    const frontCrossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.78, 10), chromeMat);
    frontCrossBar.rotation.z = Math.PI / 2;
    frontCrossBar.position.set(0, rackTopY, 0.24);
    chassisBodyGroup.add(frontCrossBar);
  }

  // 6. 4 Bronze TE37 6-Spoke Sport Wheels (Radius = 0.36m, hub at y = 0.36)
  const wheelRadius = 0.36;
  const wheelSpinMeshes: THREE.Object3D[] = [];

  const createWheel = (isRightSide: boolean): THREE.Group => {
    const wSpin = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.25, 22), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wSpin.add(tire);

    const rimBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.26, 18), alloyBronzeMat);
    rimBarrel.rotation.z = Math.PI / 2;
    wSpin.add(rimBarrel);

    // 6-Spoke TE37 star face
    const sideSign = isRightSide ? 1 : -1;
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.055, 0.44), alloyBronzeMat);
      spoke.position.set(sideSign * 0.125, 0, 0);
      spoke.rotation.x = ang;
      wSpin.add(spoke);
    }
    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.27, 12), darkTrimMat);
    centerCap.rotation.z = Math.PI / 2;
    wSpin.add(centerCap);

    wheelSpinMeshes.push(wSpin);
    return wSpin;
  };

  const frontLeftSteerPivot = new THREE.Group();
  frontLeftSteerPivot.position.set(-0.88, wheelRadius, -1.56);
  frontLeftSteerPivot.add(createWheel(false));

  const frontRightSteerPivot = new THREE.Group();
  frontRightSteerPivot.position.set(0.88, wheelRadius, -1.56);
  frontRightSteerPivot.add(createWheel(true));

  const rearLeft = createWheel(false);
  rearLeft.position.set(-0.88, wheelRadius, 1.54);

  const rearRight = createWheel(true);
  rearRight.position.set(0.88, wheelRadius, 1.54);

  root.add(frontLeftSteerPivot, frontRightSteerPivot, rearLeft, rearRight);

  return {
    root,
    chassisBodyGroup,
    frontLeftSteerPivot,
    frontRightSteerPivot,
    wheelSpinMeshes,
    brakeLightMat,
    headLightMat,
    sweeperBrushes: sweeperBrushes.length > 0 ? sweeperBrushes : undefined,
    beaconMats: beaconMats.length > 0 ? beaconMats : undefined,
    snowSprayPoints,
  };
}

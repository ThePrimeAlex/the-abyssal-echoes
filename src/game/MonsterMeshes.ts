import * as THREE from 'three';
import { MonsterType } from '../types';

// Procedural texture cache to prevent memory leaks
const textureCache = new Map<string, THREE.CanvasTexture>();

function getVeinyFleshTexture(): THREE.CanvasTexture {
  if (textureCache.has('veiny_flesh')) return textureCache.get('veiny_flesh')!;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Base raw fleshy crimson-brown tone
  ctx.fillStyle = '#2d1111';
  ctx.fillRect(0, 0, 256, 256);

  // Fleshy noise/mottling
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = Math.random() > 0.55 ? '#150505' : '#451818';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Creeping dark purple/black varicose veins
  ctx.strokeStyle = '#5a051c';
  for (let v = 0; v < 14; v++) {
    ctx.lineWidth = 0.5 + Math.random() * 2;
    let x = Math.random() * 256;
    let y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 12; s++) {
      x += (Math.random() - 0.5) * 28;
      y += (Math.random() - 0.5) * 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 2);
  textureCache.set('veiny_flesh', texture);
  return texture;
}

function getBloodshotEyeTexture(): THREE.CanvasTexture {
  if (textureCache.has('bloodshot_eye')) return textureCache.get('bloodshot_eye')!;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Yellowed, decaying sclera white
  ctx.fillStyle = '#eadeca';
  ctx.fillRect(0, 0, 256, 256);

  // Thousands of tiny capillary veins spreading outward from pupil area
  ctx.strokeStyle = '#b91c1c';
  const cx = 128, cy = 128;
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2 + Math.random() * 0.2;
    let x = cx + Math.cos(angle) * 35;
    let y = cy + Math.sin(angle) * 35;
    ctx.beginPath();
    ctx.moveTo(x, y);

    const steps = 8 + Math.floor(Math.random() * 6);
    for (let s = 0; s < steps; s++) {
      const dist = 35 + (s * 12);
      const angleJitter = angle + (Math.random() - 0.5) * 0.35;
      x = cx + Math.cos(angleJitter) * dist;
      y = cy + Math.sin(angleJitter) * dist;
      ctx.lineWidth = Math.max(0.6, 2.5 * (1 - s / steps));
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Crimson Ring around iris boundary
  ctx.strokeStyle = '#6f0303';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 35, 0, Math.PI * 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  textureCache.set('bloodshot_eye', texture);
  return texture;
}

function getCrackedPorcelainTexture(): THREE.CanvasTexture {
  if (textureCache.has('porcelain')) return textureCache.get('porcelain')!;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Ghostly pale white with cold ambient shadows
  ctx.fillStyle = '#eaeaea';
  ctx.fillRect(0, 0, 256, 256);

  // Sharp, fractured cracks in porcelain
  ctx.strokeStyle = '#020205';
  ctx.lineWidth = 1.0;
  for (let c = 0; c < 8; c++) {
    let x = Math.random() * 256;
    let y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += (Math.random() - 0.5) * 35;
      y += (Math.random() - 0.5) * 35;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Black teardrops & dried crusty blood splatters
  ctx.fillStyle = '#4a0303';
  for (let s = 0; s < 12; s++) {
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grimy decay smears
  const grad = ctx.createRadialGradient(128, 128, 40, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(10,12,8,0.75)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  textureCache.set('porcelain', texture);
  return texture;
}

function getCharredFleshTexture(): THREE.CanvasTexture {
  if (textureCache.has('charred')) return textureCache.get('charred')!;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Pitch obsidian black / soot grey
  ctx.fillStyle = '#111113';
  ctx.fillRect(0, 0, 256, 256);

  // Molten red/orange glowing embers cracks
  ctx.strokeStyle = '#ea580c';
  for (let i = 0; i < 10; i++) {
    ctx.lineWidth = 2.2;
    let x = Math.random() * 256;
    let y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (Math.random() - 0.5) * 45;
      y += (Math.random() - 0.5) * 45;
      ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Hot yellow inner core
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  textureCache.set('charred', texture);
  return texture;
}

export function createMonsterMesh(type: MonsterType): THREE.Group {
  const group = new THREE.Group();

  // Helper to attach universal unhinged jaw that gapes open when entity is frozen by light
  const attachUniversalJaw = (parentGroup: THREE.Group, baseY = 2.0) => {
    const jawGeo = new THREE.CylinderGeometry(0.12, 0.16, 0.22, 10);
    const jawMat = new THREE.MeshBasicMaterial({ color: '#000000' });
    const jaw = new THREE.Mesh(jawGeo, jawMat);
    jaw.position.set(0, baseY - 0.1, 0.2);
    jaw.rotation.x = Math.PI / 2;
    jaw.userData = { isJaw: true, defaultY: baseY - 0.1, defaultRotX: Math.PI / 2 };
    jaw.visible = false;
    parentGroup.add(jaw);
  };

  switch (type) {
    case 'SILENT_LURKER': {
      // Porcelain-visaged shade with weeping black blood trails, fractured hollow eyes, ribcage & razor claws
      const torsoGeo = new THREE.BoxGeometry(0.55, 1.5, 0.35);
      const shadeMat = new THREE.MeshStandardMaterial({
        color: '#0f172a',
        map: getVeinyFleshTexture(),
        roughness: 0.9,
        metalness: 0.1,
      });
      const torso = new THREE.Mesh(torsoGeo, shadeMat);
      torso.position.y = 1.35;
      group.add(torso);

      // Exposed Ribcage
      for (let r = 0; r < 4; r++) {
        const ribGeo = new THREE.TorusGeometry(0.32 - r * 0.02, 0.02, 6, 12, Math.PI);
        const ribMat = new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.5 });
        const rib = new THREE.Mesh(ribGeo, ribMat);
        rib.position.set(0, 1.5 - r * 0.18, 0.12);
        rib.rotation.x = -0.2;
        group.add(rib);
      }

      // Porcelain Mask Head
      const headGeo = new THREE.SphereGeometry(0.26, 16, 16);
      const maskMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        map: getCrackedPorcelainTexture(),
        roughness: 0.15,
        metalness: 0.25,
      });
      const head = new THREE.Mesh(headGeo, maskMat);
      head.position.y = 2.35;
      head.userData = { isHead: true };
      group.add(head);

      // Hollow Eye Sockets
      const socketGeo = new THREE.SphereGeometry(0.07, 8, 8);
      const socketMat = new THREE.MeshBasicMaterial({ color: '#000000' });
      const socketL = new THREE.Mesh(socketGeo, socketMat);
      socketL.position.set(-0.09, 2.38, 0.22);
      socketL.userData = { isEye: true };
      const socketR = new THREE.Mesh(socketGeo, socketMat);
      socketR.position.set(0.09, 2.38, 0.22);
      socketR.userData = { isEye: true };
      group.add(socketL, socketR);

      // Black Blood Tear Trails
      const tearGeo = new THREE.BoxGeometry(0.03, 0.35, 0.02);
      const tearMat = new THREE.MeshBasicMaterial({ color: '#050505' });
      const tearL = new THREE.Mesh(tearGeo, tearMat);
      tearL.position.set(-0.09, 2.2, 0.24);
      const tearR = new THREE.Mesh(tearGeo, tearMat);
      tearR.position.set(0.09, 2.2, 0.24);
      group.add(tearL, tearR);

      // Elongated Blade Arms
      const armGeo = new THREE.CylinderGeometry(0.04, 0.01, 1.4, 8);
      const bladeMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.95, roughness: 0.1 });
      const armL = new THREE.Mesh(armGeo, bladeMat);
      armL.position.set(-0.4, 1.2, 0.2);
      armL.rotation.z = -0.3;
      armL.rotation.x = 0.5;

      const armR = new THREE.Mesh(armGeo, bladeMat);
      armR.position.set(0.4, 1.2, 0.2);
      armR.rotation.z = 0.3;
      armR.rotation.x = 0.5;
      group.add(armL, armR);

      // Dark Crimson Aura Point Light
      const pLight = new THREE.PointLight(0x991b1b, 2.5, 7);
      pLight.position.set(0, 2.3, 0.3);
      group.add(pLight);

      attachUniversalJaw(group, 2.3);
      break;
    }

    case 'OCULUS_CHASER': {
      // Massive Floating Optic Horror with sclera, glowing red iris, black pupil, dual-jaw teeth & writhing tentacles
      const scleraGeo = new THREE.SphereGeometry(0.65, 24, 24);
      const scleraMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        map: getBloodshotEyeTexture(),
        roughness: 0.1,
        metalness: 0.1,
      });
      const sclera = new THREE.Mesh(scleraGeo, scleraMat);
      sclera.position.y = 2.4;
      group.add(sclera);

      const irisGeo = new THREE.SphereGeometry(0.28, 16, 16);
      const irisMat = new THREE.MeshBasicMaterial({ color: '#ff0000' });
      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.position.set(0, 2.4, 0.46);
      group.add(iris);

      const pupilGeo = new THREE.SphereGeometry(0.12, 12, 12);
      const pupilMat = new THREE.MeshBasicMaterial({ color: '#000000' });
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(0, 2.4, 0.58);
      group.add(pupil);

      // Razor Fang Jaw Frame under the eye
      const jawGeo = new THREE.BoxGeometry(0.5, 0.15, 0.35);
      const jawMat = new THREE.MeshStandardMaterial({ color: '#310202', roughness: 0.5 });
      const jaw = new THREE.Mesh(jawGeo, jawMat);
      jaw.position.set(0, 1.95, 0.3);
      group.add(jaw);

      for (let f = -0.2; f <= 0.2; f += 0.06) {
        const fangGeo = new THREE.ConeGeometry(0.025, 0.16, 6);
        const fangMat = new THREE.MeshBasicMaterial({ color: '#fcfcfc' });
        const fang = new THREE.Mesh(fangGeo, fangMat);
        fang.position.set(f, 2.02, 0.42);
        fang.rotation.x = Math.PI;
        group.add(fang);
      }

      // 8 Writhing Fiery Back Tentacles
      const tentacleGeo = new THREE.CylinderGeometry(0.05, 0.015, 2.2, 8);
      const tentacleMat = new THREE.MeshStandardMaterial({
        color: '#991b1b',
        map: getVeinyFleshTexture(),
        roughness: 0.8,
      });

      for (let t = 0; t < 8; t++) {
        const tentacle = new THREE.Mesh(tentacleGeo, tentacleMat);
        const angle = (t / 8) * Math.PI * 2;
        tentacle.position.set(Math.cos(angle) * 0.45, 2.4 + Math.sin(angle) * 0.45, -0.3);
        tentacle.rotation.z = Math.cos(angle) * 0.9;
        tentacle.rotation.x = -0.6;
        group.add(tentacle);
      }

      // Crimson Point Light
      const redLight = new THREE.PointLight(0xef4444, 2.8, 9);
      redLight.position.set(0, 2.4, 0.7);
      group.add(redLight);
      break;
    }

    case 'INK_SLUDGE': {
      // Liquid pitch-black pool with bubbling dark tendrils & glowing purple eye clusters
      const lakeGeo = new THREE.CylinderGeometry(1.5, 1.7, 0.1, 24);
      const lakeMat = new THREE.MeshStandardMaterial({
        color: '#020204',
        roughness: 0.05,
        metalness: 0.95,
      });
      const lake = new THREE.Mesh(lakeGeo, lakeMat);
      lake.position.y = 0.05;
      group.add(lake);

      // 8 Rising Sludge Leviathan Tendrils with clawed ends
      const tendrilGeo = new THREE.ConeGeometry(0.16, 1.5, 10);
      const tendrilMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.2, metalness: 0.8 });

      for (let k = 0; k < 8; k++) {
        const tendril = new THREE.Mesh(tendrilGeo, tendrilMat);
        const angle = (k * Math.PI * 2) / 8;
        tendril.position.set(Math.cos(angle) * 0.7, 0.6, Math.sin(angle) * 0.7);
        tendril.rotation.x = (Math.random() - 0.5) * 0.5;
        tendril.rotation.z = (Math.random() - 0.5) * 0.5;
        group.add(tendril);
      }

      // Glowing Purple Eye Orbs emerging from pool
      const eyeGeo = new THREE.SphereGeometry(0.09, 8, 8);
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#c084fc' });
      [
        { x: -0.5, z: 0.4 },
        { x: 0.4, z: -0.5 },
        { x: 0.2, z: 0.5 },
        { x: -0.4, z: -0.3 },
        { x: 0.0, z: 0.0 },
      ].forEach((p) => {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(p.x, 0.15, p.z);
        group.add(eye);
      });

      // Purple Aura Point Light
      const pLight = new THREE.PointLight(0xc084fc, 2.5, 7);
      pLight.position.set(0, 0.8, 0);
      group.add(pLight);
      break;
    }

    case 'BLIND_STALKER': {
      // Towering stone armored gargoyle with bandaged head & glowing emerald shoulder spikes
      const torsoGeo = new THREE.BoxGeometry(0.9, 1.7, 0.6);
      const stoneMat = new THREE.MeshStandardMaterial({
        color: '#1f2937',
        map: getVeinyFleshTexture(),
        roughness: 0.8,
        metalness: 0.3,
      });
      const torso = new THREE.Mesh(torsoGeo, stoneMat);
      torso.position.y = 1.5;
      group.add(torso);

      // Bandaged Head with hollow ear cavities
      const headGeo = new THREE.BoxGeometry(0.48, 0.5, 0.48);
      const bandageMat = new THREE.MeshStandardMaterial({
        color: '#78716c',
        map: getCrackedPorcelainTexture(),
        roughness: 0.9,
      });
      const head = new THREE.Mesh(headGeo, bandageMat);
      head.position.y = 2.55;
      group.add(head);

      // Glowing Emerald shoulder spikes
      const spikeGeo = new THREE.ConeGeometry(0.16, 0.9, 8);
      const spikeMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
      const spikeL = new THREE.Mesh(spikeGeo, spikeMat);
      spikeL.position.set(-0.55, 2.35, 0);
      spikeL.rotation.z = -0.5;

      const spikeR = new THREE.Mesh(spikeGeo, spikeMat);
      spikeR.position.set(0.55, 2.35, 0);
      spikeR.rotation.z = 0.5;

      group.add(spikeL, spikeR);

      // Heavy Gauntlets
      const gauntletGeo = new THREE.BoxGeometry(0.3, 0.6, 0.3);
      const gauntletMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.8 });
      const gL = new THREE.Mesh(gauntletGeo, gauntletMat);
      gL.position.set(-0.55, 1.2, 0.2);
      const gR = new THREE.Mesh(gauntletGeo, gauntletMat);
      gR.position.set(0.55, 1.2, 0.2);
      group.add(gL, gR);

      // Emerald Aura Light
      const pLight = new THREE.PointLight(0x10b981, 2.5, 8);
      pLight.position.set(0, 2.55, 0.4);
      group.add(pLight);
      break;
    }

    case 'SIGHTLESS_SCREAMER': {
      // Floating shrieking phantom with gaping skeletal unhinged jaw & tattered red robes
      const robeGeo = new THREE.ConeGeometry(0.6, 2.5, 12, 1, true);
      const robeMat = new THREE.MeshStandardMaterial({
        color: '#7f1d1d',
        map: getVeinyFleshTexture(),
        roughness: 0.8,
        side: THREE.DoubleSide,
      });
      const robe = new THREE.Mesh(robeGeo, robeMat);
      robe.position.y = 1.3;
      robe.rotation.x = Math.PI;
      group.add(robe);

      // Screaming skeletal head
      const headGeo = new THREE.SphereGeometry(0.3, 16, 16);
      const headMat = new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        map: getCrackedPorcelainTexture(),
        roughness: 0.4,
      });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 2.35;
      group.add(head);

      // Wide open unhinged screaming mouth with needle teeth
      const mouthGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.3, 10);
      const mouthMat = new THREE.MeshBasicMaterial({ color: '#000000' });
      const mouth = new THREE.Mesh(mouthGeo, mouthMat);
      mouth.position.set(0, 2.25, 0.2);
      mouth.rotation.x = Math.PI / 2;
      group.add(mouth);

      // Needle teeth
      for (let t = 0; t < 6; t++) {
        const toothGeo = new THREE.ConeGeometry(0.015, 0.08, 4);
        const toothMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
        const tooth = new THREE.Mesh(toothGeo, toothMat);
        const angle = (t / 6) * Math.PI * 2;
        tooth.position.set(Math.cos(angle) * 0.1, 2.25 + Math.sin(angle) * 0.1, 0.32);
        group.add(tooth);
      }

      // Glowing crimson eyes
      const eyeGeo = new THREE.SphereGeometry(0.06, 8, 8);
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff0000' });
      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.11, 2.42, 0.24);
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.11, 2.42, 0.24);
      group.add(eyeL, eyeR);

      // Screamer Fiery Red Light
      const redLight = new THREE.PointLight(0xef4444, 3.0, 9);
      redLight.position.set(0, 2.35, 0.5);
      group.add(redLight);
      break;
    }

    case 'SHADE_OF_DARKNESS': {
      // Pitch black smoky void sphere with orbiting crimson runes & glowing eye
      const coreGeo = new THREE.SphereGeometry(0.7, 24, 24);
      const coreMat = new THREE.MeshStandardMaterial({ color: '#030712', roughness: 0.9 });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.65;
      group.add(core);

      // Dual outer particle rings
      const ringGeo = new THREE.TorusGeometry(0.9, 0.06, 8, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: '#f43f5e' });
      const ring1 = new THREE.Mesh(ringGeo, ringMat);
      ring1.position.y = 1.65;
      ring1.rotation.x = Math.PI / 3;

      const ring2 = new THREE.Mesh(ringGeo, ringMat);
      ring2.position.y = 1.65;
      ring2.rotation.y = Math.PI / 3;
      group.add(ring1, ring2);

      // Single large crimson eye
      const eyeGeo = new THREE.SphereGeometry(0.2, 16, 16);
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#e11d48' });
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(0, 1.65, 0.58);
      group.add(eye);

      const darkLight = new THREE.PointLight(0xf43f5e, 2.5, 7);
      darkLight.position.set(0, 1.65, 0.7);
      group.add(darkLight);
      break;
    }

    case 'PULSE_BANSHEE': {
      // Floating cyan luminous matrix ghost maiden with electric halo & EMP rings
      const ghostGeo = new THREE.CylinderGeometry(0.14, 0.55, 2.3, 16);
      const ghostMat = new THREE.MeshStandardMaterial({
        color: '#06b6d4',
        roughness: 0.1,
        transparent: true,
        opacity: 0.85,
      });
      const ghost = new THREE.Mesh(ghostGeo, ghostMat);
      ghost.position.y = 1.4;
      group.add(ghost);

      // Pulsing energy rings
      const ringGeo = new THREE.TorusGeometry(0.6, 0.05, 8, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
      const ring1 = new THREE.Mesh(ringGeo, ringMat);
      ring1.position.y = 1.2;
      const ring2 = new THREE.Mesh(ringGeo, ringMat);
      ring2.position.y = 1.95;
      ring2.rotation.x = Math.PI / 4;
      group.add(ring1, ring2);

      // Visor Eye Band
      const visorGeo = new THREE.BoxGeometry(0.28, 0.08, 0.12);
      const visorMat = new THREE.MeshBasicMaterial({ color: '#a5f3fc' });
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.set(0, 2.2, 0.18);
      group.add(visor);

      const cyanLight = new THREE.PointLight(0x06b6d4, 2.8, 9);
      cyanLight.position.set(0, 1.6, 0.4);
      group.add(cyanLight);
      break;
    }

    case 'MIRAGE_DOPPELGANGER': {
      // Glassy crystalline reflective mirror figure
      const bodyGeo = new THREE.OctahedronGeometry(0.6, 2);
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        roughness: 0.05,
        metalness: 0.95,
        transparent: true,
        opacity: 0.88,
      });
      const bodyTop = new THREE.Mesh(bodyGeo, glassMat);
      bodyTop.position.y = 1.95;
      bodyTop.scale.set(0.9, 1.6, 0.9);

      const bodyBot = new THREE.Mesh(bodyGeo, glassMat);
      bodyBot.position.y = 0.85;
      bodyBot.scale.set(0.7, 1.4, 0.7);

      // Shard spikes
      for (let s = 0; s < 4; s++) {
        const shardGeo = new THREE.ConeGeometry(0.08, 0.6, 4);
        const shard = new THREE.Mesh(shardGeo, glassMat);
        const angle = (s * Math.PI * 2) / 4;
        shard.position.set(Math.cos(angle) * 0.45, 1.95, Math.sin(angle) * 0.45);
        shard.rotation.z = Math.cos(angle) * 0.5;
        group.add(shard);
      }

      const glassLight = new THREE.PointLight(0x38bdf8, 2.5, 7);
      glassLight.position.set(0, 1.5, 0.4);

      group.add(bodyTop, bodyBot, glassLight);
      break;
    }

    case 'CRAWLING_WRAITH': {
      // Low crawling arachnid horror with 8 jointed legs & glowing yellow compound eyes
      const bodyGeo = new THREE.BoxGeometry(0.8, 0.45, 1.3);
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.8 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.45;
      group.add(body);

      // 8 Spidery legs
      const legGeo = new THREE.CylinderGeometry(0.05, 0.02, 1.1, 8);
      const legMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.5 });

      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const row = Math.floor(i / 2) - 1.5;
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.set(side * 0.55, 0.35, row * 0.32);
        leg.rotation.z = side * 0.85;
        group.add(leg);
      }

      // Venom fangs
      const fangGeo = new THREE.ConeGeometry(0.04, 0.25, 4);
      const fangMat = new THREE.MeshBasicMaterial({ color: '#a3e635' });
      const fangL = new THREE.Mesh(fangGeo, fangMat);
      fangL.position.set(-0.15, 0.3, 0.7);
      fangL.rotation.x = Math.PI / 2;
      const fangR = new THREE.Mesh(fangGeo, fangMat);
      fangR.position.set(0.15, 0.3, 0.7);
      fangR.rotation.x = Math.PI / 2;
      group.add(fangL, fangR);

      // 6 Yellow glowing compound eyes
      const eyeGeo = new THREE.SphereGeometry(0.065, 8, 8);
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#eab308' });
      for (let e = 0; e < 6; e++) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set((e - 2.5) * 0.12, 0.52, 0.62);
        group.add(eye);
      }

      const yellowLight = new THREE.PointLight(0xeab308, 2.2, 6);
      yellowLight.position.set(0, 0.55, 0.7);
      group.add(yellowLight);
      break;
    }

    case 'PHANTOM_COLLECTOR': {
      // Hooded Reaper holding an ornate iron cage lantern with glowing spirit fire
      const cloakGeo = new THREE.CylinderGeometry(0.26, 0.6, 2.5, 12);
      const cloakMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9, metalness: 0.2 });
      const cloak = new THREE.Mesh(cloakGeo, cloakMat);
      cloak.position.y = 1.25;
      group.add(cloak);

      // Hood & Skeletal Face
      const hoodGeo = new THREE.SphereGeometry(0.35, 12, 12);
      const hoodMat = new THREE.MeshStandardMaterial({ color: '#020617', roughness: 0.95 });
      const hood = new THREE.Mesh(hoodGeo, hoodMat);
      hood.position.y = 2.45;
      group.add(hood);

      const skullGeo = new THREE.SphereGeometry(0.2, 10, 10);
      const skullMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3 });
      const skull = new THREE.Mesh(skullGeo, skullMat);
      skull.position.set(0, 2.42, 0.12);
      group.add(skull);

      // Iron Cage Lantern in hand with glowing spirit fire
      const lanternGeo = new THREE.BoxGeometry(0.25, 0.38, 0.25);
      const lanternMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.9, roughness: 0.2 });
      const lantern = new THREE.Mesh(lanternGeo, lanternMat);
      lantern.position.set(0.5, 1.35, 0.4);
      group.add(lantern);

      const fireGeo = new THREE.SphereGeometry(0.1, 8, 8);
      const fireMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
      const fire = new THREE.Mesh(fireGeo, fireMat);
      fire.position.set(0.5, 1.35, 0.4);
      group.add(fire);

      const lanternLight = new THREE.PointLight(0xf59e0b, 2.8, 8);
      lanternLight.position.set(0.5, 1.35, 0.45);
      group.add(lanternLight);
      break;
    }

    case 'HOLLOW_WARDEN': {
      // Massive rusted iron suit of executioner armor with green furnace chest
      const bodyGeo = new THREE.BoxGeometry(0.9, 1.8, 0.6);
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#27272a', metalness: 0.85, roughness: 0.4 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 1.45;
      group.add(body);

      // Glowing Green Furnace Grate
      const furnaceGeo = new THREE.BoxGeometry(0.45, 0.45, 0.12);
      const furnaceMat = new THREE.MeshBasicMaterial({ color: '#22c55e' });
      const furnace = new THREE.Mesh(furnaceGeo, furnaceMat);
      furnace.position.set(0, 1.45, 0.31);
      group.add(furnace);

      // Horned Iron Visor Helmet
      const headGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
      const headMat = new THREE.MeshStandardMaterial({ color: '#18181b', metalness: 0.9, roughness: 0.3 });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 2.5;
      group.add(head);

      const visorGeo = new THREE.BoxGeometry(0.32, 0.09, 0.06);
      const visorMat = new THREE.MeshBasicMaterial({ color: '#4ade80' });
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.set(0, 2.5, 0.24);
      group.add(visor);

      const furnaceLight = new THREE.PointLight(0x22c55e, 2.8, 8);
      furnaceLight.position.set(0, 1.45, 0.45);
      group.add(furnaceLight);
      break;
    }

    case 'WEEPING_EXECUTIONER': {
      // Tall porcelain mannequin with bloody tear tracks & razor claw hands
      const bodyGeo = new THREE.CylinderGeometry(0.24, 0.22, 2.5, 12);
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.1, metalness: 0.1 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 1.35;
      group.add(body);

      const headGeo = new THREE.SphereGeometry(0.28, 16, 16);
      const head = new THREE.Mesh(headGeo, bodyMat);
      head.position.y = 2.55;
      group.add(head);

      // Blood tear tracks
      const tearGeo = new THREE.BoxGeometry(0.04, 0.32, 0.02);
      const tearMat = new THREE.MeshBasicMaterial({ color: '#991b1b' });
      const tearL = new THREE.Mesh(tearGeo, tearMat);
      tearL.position.set(-0.09, 2.45, 0.26);
      const tearR = new THREE.Mesh(tearGeo, tearMat);
      tearR.position.set(0.09, 2.45, 0.26);
      group.add(tearL, tearR);

      // Razor Claw Blades on hands
      const clawGeo = new THREE.ConeGeometry(0.025, 0.45, 4);
      const clawMat = new THREE.MeshStandardMaterial({ color: '#450a0a', metalness: 0.8 });
      for (let c = -0.1; c <= 0.1; c += 0.1) {
        const clawL = new THREE.Mesh(clawGeo, clawMat);
        clawL.position.set(-0.38 + c, 1.15, 0.22);
        clawL.rotation.x = Math.PI / 3;

        const clawR = new THREE.Mesh(clawGeo, clawMat);
        clawR.position.set(0.38 + c, 1.15, 0.22);
        clawR.rotation.x = Math.PI / 3;
        group.add(clawL, clawR);
      }

      const redLight = new THREE.PointLight(0x991b1b, 2.5, 7);
      redLight.position.set(0, 2.55, 0.45);
      group.add(redLight);
      break;
    }

    case 'BLOOD_SIREN': {
      // Crimson demon with floating razor horns & pulsing core
      const coreGeo = new THREE.OctahedronGeometry(0.52, 2);
      const coreMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.2, metalness: 0.7 });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.7;
      group.add(core);

      // 4 Floating Curved Razor Horns
      const hornGeo = new THREE.ConeGeometry(0.1, 0.9, 8);
      const hornMat = new THREE.MeshStandardMaterial({ color: '#450a0a', metalness: 0.9 });
      for (let h = 0; h < 4; h++) {
        const horn = new THREE.Mesh(hornGeo, hornMat);
        const side = h % 2 === 0 ? 1 : -1;
        const level = h < 2 ? 2.4 : 2.0;
        horn.position.set(side * 0.35, level, 0);
        horn.rotation.z = side * -0.55;
        group.add(horn);
      }

      const ringGeo = new THREE.TorusGeometry(0.7, 0.045, 8, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 1.7;
      ring.rotation.x = Math.PI / 4;
      group.add(ring);

      const sirenLight = new THREE.PointLight(0xdc2626, 2.8, 9);
      sirenLight.position.set(0, 1.7, 0.45);
      group.add(sirenLight);
      break;
    }

    case 'VOID_CRAWLER': {
      // Multi-jointed obsidian centipede skittering with 8 purple eyes
      const bodyGeo = new THREE.BoxGeometry(0.7, 0.3, 1.8);
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.2, metalness: 0.8 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.3;
      group.add(body);

      // 8 Glowing Purple Compound Eyes
      const eyeGeo = new THREE.SphereGeometry(0.055, 8, 8);
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#c084fc' });
      for (let i = 0; i < 8; i++) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        const side = i % 2 === 0 ? 0.15 : -0.15;
        const row = Math.floor(i / 2);
        eye.position.set(side, 0.36, 0.8 - row * 0.18);
        group.add(eye);
      }

      // 10 Skittering Legs
      const legGeo = new THREE.CylinderGeometry(0.035, 0.015, 0.9, 6);
      const legMat = new THREE.MeshStandardMaterial({ color: '#18181b' });
      for (let l = 0; l < 10; l++) {
        const side = l % 2 === 0 ? 1 : -1;
        const row = Math.floor(l / 2) - 2;
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.set(side * 0.5, 0.22, row * 0.32);
        leg.rotation.z = side * 0.9;
        group.add(leg);
      }

      const purpleLight = new THREE.PointLight(0xc084fc, 2.5, 7);
      purpleLight.position.set(0, 0.42, 0.85);
      group.add(purpleLight);
      break;
    }

    case 'OBSCURED_PHANTOM': {
      // Shadow figure with halo & white skull face
      const bodyGeo = new THREE.CylinderGeometry(0.28, 0.4, 2.3, 12);
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#030712', roughness: 0.9 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 1.35;
      group.add(body);

      const haloGeo = new THREE.TorusGeometry(0.4, 0.045, 8, 24);
      const haloMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 2.75;
      halo.rotation.x = Math.PI / 2;
      group.add(halo);

      const skullGeo = new THREE.SphereGeometry(0.24, 12, 12);
      const skullMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.2 });
      const skull = new THREE.Mesh(skullGeo, skullMat);
      skull.position.set(0, 2.35, 0.12);
      group.add(skull);

      const whiteLight = new THREE.PointLight(0xf8fafc, 2.5, 8);
      whiteLight.position.set(0, 2.55, 0.35);
      group.add(whiteLight);
      break;
    }

    case 'TORMENTED_MAIDEN': {
      // Veiled maiden with orbiting spectral chains
      const dressGeo = new THREE.ConeGeometry(0.55, 2.5, 12);
      const dressMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9 });
      const dress = new THREE.Mesh(dressGeo, dressMat);
      dress.position.y = 1.25;
      group.add(dress);

      const chainRingGeo = new THREE.TorusGeometry(0.75, 0.05, 8, 20);
      const chainMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.9, roughness: 0.2 });
      const chain1 = new THREE.Mesh(chainRingGeo, chainMat);
      chain1.position.y = 1.55;
      chain1.rotation.x = Math.PI / 3;

      const chain2 = new THREE.Mesh(chainRingGeo, chainMat);
      chain2.position.y = 1.85;
      chain2.rotation.y = Math.PI / 4;
      group.add(chain1, chain2);

      const violetLight = new THREE.PointLight(0x8b5cf6, 2.5, 8);
      violetLight.position.set(0, 1.85, 0.35);
      group.add(violetLight);
      break;
    }

    case 'SOUL_REAPER': {
      // Skeletal lich with glowing blue scythe
      const bodyGeo = new THREE.CylinderGeometry(0.22, 0.48, 2.5, 10);
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.8 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 1.35;
      group.add(body);

      // Glowing Cyan Scythe
      const scytheGeo = new THREE.BoxGeometry(0.07, 2.9, 0.07);
      const scytheBladeGeo = new THREE.ConeGeometry(0.25, 0.95, 6);
      const scytheMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
      const scytheHandle = new THREE.Mesh(scytheGeo, scytheMat);
      scytheHandle.position.set(0.48, 1.55, 0);

      const scytheBlade = new THREE.Mesh(scytheBladeGeo, scytheMat);
      scytheBlade.position.set(0.48, 2.85, 0.38);
      scytheBlade.rotation.x = Math.PI / 2;
      group.add(scytheHandle, scytheBlade);

      const blueLight = new THREE.PointLight(0x38bdf8, 2.8, 9);
      blueLight.position.set(0.48, 2.55, 0.45);
      group.add(blueLight);
      break;
    }

    case 'SHADOW_MIRROR': {
      // Shadow clone with neon sky-blue eyes & floating mirror shards
      const bodyGeo = new THREE.CylinderGeometry(0.26, 0.26, 2.3, 12);
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.1, metalness: 0.9 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 1.25;
      group.add(body);

      const eyeGeo = new THREE.SphereGeometry(0.065, 8, 8);
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.09, 2.25, 0.24);
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.09, 2.25, 0.24);
      group.add(eyeL, eyeR);

      const mirrorLight = new THREE.PointLight(0x38bdf8, 2.5, 7);
      mirrorLight.position.set(0, 2.25, 0.35);
      group.add(mirrorLight);
      break;
    }

    case 'ABYSSAL_STALKER': {
      // Deep sea angler beast with a long stalk and glowing green lure
      const bodyGeo = new THREE.BoxGeometry(0.75, 1.4, 0.7);
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#064e3b', roughness: 0.5, metalness: 0.3 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 1.35;
      group.add(body);

      const lureStalkGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8);
      const lureStalk = new THREE.Mesh(lureStalkGeo, bodyMat);
      lureStalk.position.set(0, 2.2, 0.4);
      lureStalk.rotation.x = 0.55;
      group.add(lureStalk);

      const lureBulbGeo = new THREE.SphereGeometry(0.16, 12, 12);
      const lureBulbMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
      const lureBulb = new THREE.Mesh(lureBulbGeo, lureBulbMat);
      lureBulb.position.set(0, 2.55, 0.6);
      group.add(lureBulb);

      const greenLight = new THREE.PointLight(0x10b981, 2.8, 8);
      greenLight.position.set(0, 2.55, 0.65);
      group.add(greenLight);
      break;
    }

    case 'DREAD_LURKER': {
      // Horned shadow demon with golden eyes & spiked shoulder pauldrons
      const bodyGeo = new THREE.BoxGeometry(0.8, 1.8, 0.6);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: '#1c1917',
        map: getCharredFleshTexture(),
        roughness: 0.85,
        metalness: 0.3,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 1.5;
      group.add(body);

      const eyeGeo = new THREE.SphereGeometry(0.075, 8, 8);
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.12, 2.4, 0.3);
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.12, 2.4, 0.3);
      group.add(eyeL, eyeR);

      // Dual curved ram horns
      const hornGeo = new THREE.ConeGeometry(0.09, 0.7, 6);
      const hornMat = new THREE.MeshStandardMaterial({ color: '#451a03' });
      const horn1 = new THREE.Mesh(hornGeo, hornMat);
      horn1.position.set(-0.22, 2.65, 0);
      horn1.rotation.z = -0.35;
      const horn2 = new THREE.Mesh(hornGeo, hornMat);
      horn2.position.set(0.22, 2.65, 0);
      horn2.rotation.z = 0.35;
      group.add(horn1, horn2);

      const amberLight = new THREE.PointLight(0xf59e0b, 2.5, 8);
      amberLight.position.set(0, 2.4, 0.45);
      group.add(amberLight);
      break;
    }

    case 'NIGHTMARE_BANSHEE': {
      // Burning ember demon with glowing orange flames
      const bodyGeo = new THREE.CylinderGeometry(0.2, 0.55, 2.5, 12);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: '#ea580c',
        map: getCharredFleshTexture(),
        roughness: 0.6,
        metalness: 0.5,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 1.35;
      group.add(body);

      const ringGeo = new THREE.TorusGeometry(0.7, 0.065, 8, 20);
      const ringMat = new THREE.MeshBasicMaterial({ color: '#f97316' });
      const ring1 = new THREE.Mesh(ringGeo, ringMat);
      ring1.position.y = 1.75;
      ring1.rotation.x = Math.PI / 3;

      const ring2 = new THREE.Mesh(ringGeo, ringMat);
      ring2.position.y = 2.05;
      ring2.rotation.z = Math.PI / 4;
      group.add(ring1, ring2);

      const orangeLight = new THREE.PointLight(0xf97316, 3.2, 9);
      orangeLight.position.set(0, 1.85, 0.45);
      group.add(orangeLight);
      break;
    }

    case 'APEX_NIGHTMARE': {
      // Floor 22 Apex Eldritch horror with 3 floating eye-orbs and dark crown
      const coreGeo = new THREE.DodecahedronGeometry(0.8, 1);
      const coreMat = new THREE.MeshStandardMaterial({
        color: '#4c0519',
        map: getCharredFleshTexture(),
        roughness: 0.15,
        metalness: 0.85,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.75;
      group.add(core);

      const crownGeo = new THREE.TorusGeometry(0.85, 0.08, 8, 28);
      const crownMat = new THREE.MeshBasicMaterial({ color: '#f43f5e' });
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = 2.55;
      crown.rotation.x = Math.PI / 2;
      group.add(crown);

      for (let i = 0; i < 3; i++) {
        const eyeOrbGeo = new THREE.SphereGeometry(0.16, 12, 12);
        const eyeOrbMat = new THREE.MeshStandardMaterial({
          color: '#e11d48',
          map: getBloodshotEyeTexture(),
          roughness: 0.2,
        });
        const eyeOrb = new THREE.Mesh(eyeOrbGeo, eyeOrbMat);
        const angle = (i * Math.PI * 2) / 3;
        eyeOrb.position.set(Math.cos(angle) * 1.0, 1.75, Math.sin(angle) * 1.0);
        group.add(eyeOrb);
      }

      const apexLight = new THREE.PointLight(0xe11d48, 3.5, 11);
      apexLight.position.set(0, 2.05, 0.55);
      group.add(apexLight);
      break;
    }

    case 'FROST_SPECIMEN': {
      // Floor 23 Cryogenic Specimen with neon blue eyes and 8 surrounding icicles
      const torsoGeo = new THREE.BoxGeometry(0.55, 1.3, 0.45);
      const iceMat = new THREE.MeshStandardMaterial({
        color: '#0891b2',
        roughness: 0.1,
        metalness: 0.9,
        transparent: true,
        opacity: 0.85,
      });
      const torso = new THREE.Mesh(torsoGeo, iceMat);
      torso.position.y = 1.35;
      group.add(torso);

      // 8 Ice spikes (icicles) surrounding torso
      for (let i = 0; i < 8; i++) {
        const spikeGeo = new THREE.ConeGeometry(0.08, 0.65, 4);
        const spike = new THREE.Mesh(spikeGeo, iceMat);
        const angle = (i / 8) * Math.PI * 2;
        spike.position.set(Math.cos(angle) * 0.45, 1.35 + (Math.random() - 0.5) * 0.3, Math.sin(angle) * 0.45);
        spike.rotation.x = Math.random() * 0.4;
        spike.rotation.z = angle + Math.PI / 2;
        group.add(spike);
      }

      // Neon-blue eyes
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
      eyeL.position.set(-0.12, 1.85, 0.22);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
      eyeR.position.set(0.12, 1.85, 0.22);
      group.add(eyeL, eyeR);

      const iceLight = new THREE.PointLight('#06b6d4', 3.0, 10);
      iceLight.position.set(0, 1.85, 0.4);
      group.add(iceLight);
      break;
    }

    case 'ROT_SHADOW': {
      // Floor 24 Overgrown Moss Shadow with dangling vine appendages
      const torsoGeo = new THREE.DodecahedronGeometry(0.5, 0);
      const mossMat = new THREE.MeshStandardMaterial({
        color: '#14532d',
        roughness: 0.95,
        map: getVeinyFleshTexture(),
      });
      const torso = new THREE.Mesh(torsoGeo, mossMat);
      torso.position.y = 1.35;
      group.add(torso);

      // Dangling vine arms
      const vineMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.9 });
      for (let v = 0; v < 4; v++) {
        const vineGeo = new THREE.CylinderGeometry(0.04, 0.02, 1.1, 6);
        const vine = new THREE.Mesh(vineGeo, vineMat);
        vine.position.set(v % 2 === 0 ? -0.35 : 0.35, 1.0 - (v > 1 ? 0.2 : 0), 0.15 - (v % 2) * 0.1);
        vine.rotation.z = v % 2 === 0 ? -0.2 : 0.2;
        group.add(vine);
      }

      // Glowing green eyes
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#22c55e' });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
      eyeL.position.set(-0.1, 1.65, 0.32);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
      eyeR.position.set(0.1, 1.65, 0.32);
      group.add(eyeL, eyeR);

      const greenLight = new THREE.PointLight('#22c55e', 2.5, 8);
      greenLight.position.set(0, 1.65, 0.4);
      group.add(greenLight);
      break;
    }

    case 'PHANTASM_BELL': {
      // Floor 25 Ethereal Bell Cathedral Spirit with violet light
      const torsoGeo = new THREE.ConeGeometry(0.4, 1.4, 8);
      const ghostMat = new THREE.MeshStandardMaterial({
        color: '#4a2040',
        transparent: true,
        opacity: 0.75,
        roughness: 0.3,
      });
      const torso = new THREE.Mesh(torsoGeo, ghostMat);
      torso.position.y = 1.35;
      torso.rotation.x = Math.PI;
      group.add(torso);

      // Huge brass bell hovering beneath the spectral hood
      const bellGeo = new THREE.CylinderGeometry(0.3, 0.42, 0.45, 12);
      const bellMat = new THREE.MeshStandardMaterial({
        color: '#d97706',
        metalness: 0.95,
        roughness: 0.25,
      });
      const bell = new THREE.Mesh(bellGeo, bellMat);
      bell.position.set(0, 0.75, 0);
      group.add(bell);

      // Soft purple/violet head sphere
      const headGeo = new THREE.SphereGeometry(0.24, 16, 16);
      const headMat = new THREE.MeshBasicMaterial({ color: '#a855f7' });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(0, 1.85, 0);
      group.add(head);

      const purpleLight = new THREE.PointLight('#c084fc', 3.5, 11);
      purpleLight.position.set(0, 1.85, 0.3);
      group.add(purpleLight);
      break;
    }

    case 'LAVA_GOLIATH': {
      // Floor 26 Volcano Core Stone Titan
      const titanMat = new THREE.MeshStandardMaterial({
        color: '#1c1917',
        roughness: 0.9,
        metalness: 0.15,
      });
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.4, 0.65), titanMat);
      core.position.y = 1.15;
      group.add(core);

      // Red/yellow hot glowing lava veins (mini boxes)
      const lavaMat = new THREE.MeshBasicMaterial({ color: '#f97316' });
      for (let i = 0; i < 6; i++) {
        const vein = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.08), lavaMat);
        vein.position.set((Math.random() - 0.5) * 0.7, 1.0 + (Math.random() - 0.5) * 0.6, 0.33);
        group.add(vein);
      }

      // Burning red glowing head
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), titanMat);
      head.position.y = 1.95;
      group.add(head);

      const lavaEyes = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.08), lavaMat);
      lavaEyes.position.set(0, 2.0, 0.18);
      group.add(lavaEyes);

      const heatLight = new THREE.PointLight('#ef4444', 4.0, 12);
      heatLight.position.set(0, 1.95, 0.4);
      group.add(heatLight);
      break;
    }

    case 'CLOCKWORK_WATCHER': {
      // Floor 27 Haunted Mechanical Watcher with brass gears
      const brassMat = new THREE.MeshStandardMaterial({
        color: '#b45309',
        metalness: 0.9,
        roughness: 0.2,
      });
      const chassis = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.1, 8), brassMat);
      chassis.position.y = 1.25;
      group.add(chassis);

      // Spinning gear meshes
      const gearGeo = new THREE.TorusGeometry(0.35, 0.06, 6, 16);
      const gear1 = new THREE.Mesh(gearGeo, brassMat);
      gear1.position.set(0, 1.65, 0);
      gear1.rotation.x = Math.PI / 2;
      group.add(gear1);

      // Giant lens eyeball with cyan camera shutter pattern
      const lensGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.15, 8);
      const lensMat = new THREE.MeshBasicMaterial({ color: '#06b6d4' });
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(0, 1.25, 0.3);
      lens.rotation.x = Math.PI / 2;
      group.add(lens);

      const clockLight = new THREE.PointLight('#06b6d4', 3.0, 9);
      clockLight.position.set(0, 1.25, 0.45);
      group.add(clockLight);
      break;
    }

    default: {
      // High-detail Shadow Stalker Mesh Fallback
      const torsoGeo = new THREE.BoxGeometry(0.5, 1.4, 0.35);
      const torsoMat = new THREE.MeshStandardMaterial({
        color: '#090d16',
        roughness: 0.85,
        metalness: 0.3,
      });
      const torso = new THREE.Mesh(torsoGeo, torsoMat);
      torso.position.y = 1.3;
      group.add(torso);

      // Exposed Skeletal Ribcage
      for (let r = 0; r < 4; r++) {
        const ribGeo = new THREE.TorusGeometry(0.28 - r * 0.02, 0.02, 6, 12, Math.PI);
        const ribMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 });
        const rib = new THREE.Mesh(ribGeo, ribMat);
        rib.position.set(0, 1.45 - r * 0.16, 0.12);
        rib.rotation.x = -0.15;
        group.add(rib);
      }

      // Skull Head with Glowing Crimson Sockets
      const headGeo = new THREE.SphereGeometry(0.25, 16, 16);
      const headMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3 });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 2.25;
      head.userData = { isHead: true };
      group.add(head);

      const eyeGeo = new THREE.SphereGeometry(0.06, 8, 8);
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.08, 2.28, 0.2);
      eyeL.userData = { isEye: true };
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.08, 2.28, 0.2);
      eyeR.userData = { isEye: true };
      group.add(eyeL, eyeR);

      // Elongated Claw Arms
      const armGeo = new THREE.CylinderGeometry(0.035, 0.015, 1.3, 8);
      const armMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.8 });
      const armL = new THREE.Mesh(armGeo, armMat);
      armL.position.set(-0.38, 1.15, 0.15);
      armL.rotation.z = -0.25;
      const armR = new THREE.Mesh(armGeo, armMat);
      armR.position.set(0.38, 1.15, 0.15);
      armR.rotation.z = 0.25;
      group.add(armL, armR);

      const redLight = new THREE.PointLight(0xef4444, 2.5, 8);
      redLight.position.set(0, 2.25, 0.35);
      group.add(redLight);
      break;
    }
  }

  // Ensure every monster group has a jaw structure attached for frozen reaction
  let hasJaw = false;
  group.traverse((child) => {
    if (child.userData && child.userData.isJaw) hasJaw = true;
  });
  if (!hasJaw) {
    attachUniversalJaw(group, 2.1);
  }

  return group;
}

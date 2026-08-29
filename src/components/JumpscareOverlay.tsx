import React, { useEffect, useRef, useState } from 'react';
import { MonsterEntity } from '../types';
import { Skull, RotateCcw, Home, Zap, Eye, Ghost, Play } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface JumpscareOverlayProps {
  monster: MonsterEntity | null;
  floorNumber: number;
  playerSanity?: number;
  proximity?: number;
  onRestartFloor: () => void;
  onRestartGame: () => void;
  onReturnToMenu: () => void;
}

export type JumpscareStyle =
  | 'pale_mask'
  | 'oculus_eye'
  | 'ink_drown'
  | 'gargoyle_crush'
  | 'screamer_vortex'
  | 'void_orb'
  | 'cyan_glitch'
  | 'spider_swarm'
  | 'mirror_split'
  | 'lantern_reaper'
  | 'furnace_ember'
  | 'scythe_guillotine'
  | 'blood_burst'
  | 'void_pounce'
  | 'camo_glitch'
  | 'maiden_wail'
  | 'frost_reaper'
  | 'mirror_shatter'
  | 'deep_angler'
  | 'horned_maul'
  | 'hellfire_banshee'
  | 'apex_void_core'
  | 'throw_void'
  | 'flicker_pursuit'
  | 'weeping_angel_lights'
  | 'shadow_tendrils'
  | 'spectral_skull'
  | 'flesh_maw'
  | 'static_glitch_entity'
  | 'abyssal_reaper';

export type JumpscareMode = 'chase' | 'peekaboo' | 'direct' | 'door_sequence' | 'throw_void' | 'flicker_pursuit' | 'weeping_angel_lights' | 'void_smile';

export const getEntityJumpscareStyle = (monsterType?: string): JumpscareStyle => {
  if (!monsterType) return 'pale_mask';
  switch (monsterType) {
    case 'SILENT_LURKER': return 'pale_mask';
    case 'OCULUS_CHASER': return 'oculus_eye';
    case 'INK_SLUDGE': return 'ink_drown';
    case 'BLIND_STALKER': return 'gargoyle_crush';
    case 'SIGHTLESS_SCREAMER': return 'screamer_vortex';
    case 'SHADE_OF_DARKNESS': return 'void_orb';
    case 'PULSE_BANSHEE': return 'cyan_glitch';
    case 'CRAWLING_WRAITH': return 'spider_swarm';
    case 'MIRAGE_DOPPELGANGER': return 'mirror_split';
    case 'PHANTOM_COLLECTOR': return 'lantern_reaper';
    case 'HOLLOW_WARDEN': return 'furnace_ember';
    case 'WEEPING_EXECUTIONER': return 'scythe_guillotine';
    case 'BLOOD_SIREN': return 'blood_burst';
    case 'VOID_CRAWLER': return 'void_pounce';
    case 'OBSCURED_PHANTOM': return 'camo_glitch';
    case 'TORMENTED_MAIDEN': return 'maiden_wail';
    case 'SOUL_REAPER': return 'frost_reaper';
    case 'SHADOW_MIRROR': return 'mirror_shatter';
    case 'ABYSSAL_STALKER': return 'deep_angler';
    case 'DREAD_LURKER': return 'horned_maul';
    case 'NIGHTMARE_BANSHEE': return 'hellfire_banshee';
    case 'APEX_NIGHTMARE': return 'apex_void_core';
    case 'THROWN_INTO_VOID': return 'throw_void';
    case 'FLICKER_PURSUER': return 'flicker_pursuit';
    case 'WEEPING_ANGEL_LIGHTS': return 'weeping_angel_lights';
    case 'FROST_SPECIMEN': return 'spectral_skull';
    case 'ROT_SHADOW': return 'shadow_tendrils';
    case 'PHANTASM_BELL': return 'abyssal_reaper';
    case 'LAVA_GOLIATH': return 'flesh_maw';
    case 'CLOCKWORK_WATCHER': return 'static_glitch_entity';
    default: return 'pale_mask';
  }
};

export const getDefaultJumpscareMode = (monsterType?: string): JumpscareMode => {
  if (!monsterType) return 'peekaboo';
  if (['SILENT_LURKER', 'OBSCURED_PHANTOM', 'MIRAGE_DOPPELGANGER', 'CRAWLING_WRAITH'].includes(monsterType)) {
    return 'peekaboo';
  }
  if (['APEX_NIGHTMARE', 'VOID_CRAWLER', 'DREAD_LURKER'].includes(monsterType)) {
    return 'throw_void';
  }
  if (['HOLLOW_WARDEN'].includes(monsterType)) {
    return 'door_sequence';
  }
  if (['WEEPING_EXECUTIONER'].includes(monsterType)) {
    return 'weeping_angel_lights';
  }
  if (['SHADE_OF_DARKNESS', 'ABYSSAL_STALKER'].includes(monsterType)) {
    return 'void_smile';
  }
  if (['PULSE_BANSHEE', 'NIGHTMARE_BANSHEE'].includes(monsterType)) {
    return 'flicker_pursuit';
  }
  return 'chase';
};

export const JumpscareOverlay: React.FC<JumpscareOverlayProps> = ({
  monster,
  floorNumber,
  playerSanity = 50,
  proximity = 1.5,
  onRestartFloor,
  onRestartGame,
  onReturnToMenu,
}) => {
  const [phase, setPhase] = useState<'jumpscare' | 'gameover'>('jumpscare');
  const [mode, setMode] = useState<JumpscareMode>(() => getDefaultJumpscareMode(monster?.type));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const style = getEntityJumpscareStyle(monster?.type);

  // Dynamic Jumpscare Engine calculation
  const dynamicFactor = React.useMemo(() => {
    // Proximity scale: closer = faster approach, farther = slower approach
    const proximityMultiplier = Math.max(0.55, Math.min(1.45, proximity / 1.5));
    
    // Sanity scale: low sanity = frantic, chaotic, and faster/volatile jumpscares
    const baseSanityFactor = 0.65 + (playerSanity / 100) * 0.55;
    // Add volatile jitter for lower sanity players to feel a sudden frantic lunging threat
    const jitterFactor = (Math.random() - 0.5) * (1.0 - playerSanity / 100) * 0.35;
    
    return Math.max(0.45, Math.min(1.75, proximityMultiplier * (baseSanityFactor + jitterFactor)));
  }, [playerSanity, proximity]);

  const baseTimeout = React.useMemo(() => {
    let base = 3200;
    if (mode === 'void_smile') base = 4200;
    if (mode === 'weeping_angel_lights') base = 4000;
    if (mode === 'throw_void') base = 4500;
    if (mode === 'flicker_pursuit') base = 3800;
    return base;
  }, [mode]);

  const timeoutMs = React.useMemo(() => {
    return Math.round(baseTimeout * dynamicFactor);
  }, [baseTimeout, dynamicFactor]);

  const speedMultiplier = React.useMemo(() => {
    return baseTimeout / timeoutMs;
  }, [baseTimeout, timeoutMs]);

  useEffect(() => {
    setPhase('jumpscare');

    if (monster) {
      if (monster.type === 'SIGHTLESS_SCREAMER') {
        horrorAudio.playMonsterRoar();
      } else if (monster.type === 'BLIND_STALKER') {
        horrorAudio.playJumpscareStinger();
      } else if (monster.type === 'SHADE_OF_DARKNESS') {
        horrorAudio.playMonsterWarningGrowl();
        horrorAudio.playJumpscareStinger();
      } else {
        horrorAudio.playJumpscareStinger();
      }
    }

    const timer = setTimeout(() => {
      setPhase('gameover');
    }, timeoutMs);

    return () => {
      clearTimeout(timer);
    };
  }, [monster, timeoutMs]);

  // 60FPS Multi-Varied Procedural Horror Canvas Jumpscare Loop
  useEffect(() => {
    if (phase !== 'jumpscare') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let startTime = performance.now();

    // Blood splatters state
    const bloodSplatters = Array.from({ length: 24 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      radius: 12 + Math.random() * 45,
      dripY: 0,
      speed: 1.5 + Math.random() * 3.5,
    }));

    // Helper to draw entity graphics on canvas
    const drawMonsterGraphics = (c: CanvasRenderingContext2D, st: JumpscareStyle, elapsed: number, pass: 'main' | 'cyan' | 'red' | 'peekaboo' | 'unhinged') => {
      c.save();

      if (pass === 'cyan') {
        c.strokeStyle = '#06b6d4';
        c.fillStyle = '#0891b2';
      } else if (pass === 'red') {
        c.strokeStyle = '#f43f5e';
        c.fillStyle = '#be123c';
      }

      if (st === 'oculus_eye') {
        // OCULUS CHASER: Giant pulsating eyeball with writhing red tendrils & unhinged jaw
        c.fillStyle = pass === 'cyan' ? '#0891b2' : pass === 'red' ? '#be123c' : '#111';
        c.beginPath(); c.arc(0, 0, 95, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#b91c1c';
        c.beginPath(); c.arc(0, 0, 80, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#000';
        c.beginPath(); c.arc(Math.sin(elapsed * 20) * 12, Math.cos(elapsed * 20) * 12, 38, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f87171';
        c.beginPath(); c.arc(Math.sin(elapsed * 20) * 12, Math.cos(elapsed * 20) * 12, 14, 0, Math.PI * 2); c.fill();

        // Gaping unhinged jaw under eyeball
        if (pass === 'unhinged' || pass === 'main') {
          c.fillStyle = '#450a0a';
          c.fillRect(-65, 50, 130, 55);
          c.fillStyle = '#fff';
          for (let f = -55; f <= 55; f += 14) {
            c.beginPath(); c.moveTo(f, 50); c.lineTo(f + 6, 85); c.lineTo(f + 12, 50); c.fill();
          }
        }

        c.strokeStyle = '#ef4444'; c.lineWidth = 8;
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + elapsed * 3;
          c.beginPath(); c.moveTo(Math.cos(ang) * 80, Math.sin(ang) * 80);
          c.lineTo(Math.cos(ang) * 190 + Math.sin(elapsed * 15 + i) * 22, Math.sin(ang) * 190 + Math.cos(elapsed * 15 + i) * 22);
          c.stroke();
        }
      } else if (st === 'screamer_vortex') {
        // SIGHTLESS SCREAMER: Distorted 180-degree unhinged jaw with pulsing red acoustic wave rings
        c.fillStyle = '#450a0a';
        c.beginPath(); c.ellipse(0, 0, 85, 145, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#000';
        c.beginPath(); c.ellipse(0, 30, 60, 105 + Math.sin(elapsed * 35) * 25, 0, 0, Math.PI * 2); c.fill();
        // Sharp fangs line throat
        c.fillStyle = '#fecdd3';
        for (let t = -50; t <= 50; t += 12) {
          c.beginPath(); c.moveTo(t, -60); c.lineTo(t + 5, -25); c.lineTo(t + 10, -60); c.fill();
          c.beginPath(); c.moveTo(t, 120); c.lineTo(t + 5, 80); c.lineTo(t + 10, 120); c.fill();
        }
        c.strokeStyle = '#dc2626'; c.lineWidth = 6;
        for (let r = 1; r <= 6; r++) {
          c.beginPath(); c.arc(0, 30, (r * 45 + elapsed * 180) % 270, 0, Math.PI * 2); c.stroke();
        }
      } else if (st === 'spider_swarm') {
        // CRAWLING WRAITH: Multi-legged spider head with 8 glowing eyes and dripping venom fangs
        c.fillStyle = '#1e1b4b';
        c.beginPath(); c.arc(0, 0, 85, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#84cc16'; c.lineWidth = 9;
        for (let leg = 0; leg < 8; leg++) {
          const legAngle = (leg / 8) * Math.PI * 2 + Math.sin(elapsed * 16.0 + leg) * 0.6;
          c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(legAngle) * 170, Math.sin(legAngle) * 170); c.stroke();
        }
        // 8 glowing lime eyes
        c.fillStyle = '#a3e635';
        for (let e = 0; e < 8; e++) {
          const ex = -40 + (e % 4) * 26;
          const ey = -35 + Math.floor(e / 4) * 22;
          c.beginPath(); c.arc(ex, ey, 8, 0, Math.PI * 2); c.fill();
        }
        // Fangs
        c.fillStyle = '#84cc16';
        c.beginPath(); c.moveTo(-22, 45); c.lineTo(-12, 100); c.lineTo(0, 45); c.fill();
        c.beginPath(); c.moveTo(22, 45); c.lineTo(12, 100); c.lineTo(0, 45); c.fill();
      } else if (st === 'ink_drown') {
        // INK SLUDGE: Viscous pitch-black sludge vortex with glowing acid green eyes
        c.fillStyle = '#020617';
        c.beginPath(); c.arc(0, 0, 110, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#10b981'; c.lineWidth = 8;
        c.beginPath(); c.arc(0, 0, 125 + Math.sin(elapsed * 20) * 15, 0, Math.PI * 2); c.stroke();
        // Glowing cat eyes
        c.fillStyle = '#34d399';
        c.beginPath(); c.ellipse(-35, -20, 20, 8, -0.2, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(35, -20, 20, 8, 0.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#000';
        c.beginPath(); c.ellipse(-35, -20, 4, 8, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(35, -20, 4, 8, 0, 0, Math.PI * 2); c.fill();
        // Dripping ink tendrils
        c.fillStyle = '#050505';
        for (let d = -80; d <= 80; d += 20) {
          c.fillRect(d, 40, 12, 60 + Math.sin(elapsed * 12 + d) * 30);
        }
      } else if (st === 'gargoyle_crush') {
        // BLIND STALKER: Spiked obsidian gargoyle smashing fists into camera glass
        c.fillStyle = '#1c1917';
        c.beginPath();
        c.moveTo(0, -110); c.lineTo(85, -10); c.lineTo(50, 100); c.lineTo(-50, 100); c.lineTo(-85, -10); c.closePath(); c.fill();
        // Massive horns
        c.fillStyle = '#44403c';
        c.beginPath(); c.moveTo(-50, -60); c.lineTo(-130, -130); c.lineTo(-30, -80); c.fill();
        c.beginPath(); c.moveTo(50, -60); c.lineTo(130, -130); c.lineTo(30, -80); c.fill();
        // Glowing amber eyes
        c.fillStyle = '#f59e0b';
        c.beginPath(); c.arc(-35, -15, 16, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(35, -15, 16, 0, Math.PI * 2); c.fill();
        // Stone fist smashing
        c.fillStyle = '#292524';
        c.beginPath(); c.arc(0, 60, 55, 0, Math.PI * 2); c.fill();
      } else if (st === 'void_orb') {
        // SHADE OF DARKNESS: Swirling black hole singularity with purple electric arcs
        c.fillStyle = '#000000';
        c.beginPath(); c.arc(0, 0, 95, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#a855f7'; c.lineWidth = 10;
        c.beginPath(); c.arc(0, 0, 115 + Math.sin(elapsed * 25) * 12, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = '#c084fc'; c.lineWidth = 4;
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2 + elapsed * 8;
          c.beginPath(); c.moveTo(0, 0);
          c.lineTo(Math.cos(ang) * 160, Math.sin(ang) * 160); c.stroke();
        }
      } else if (st === 'cyan_glitch') {
        // PULSE BANSHEE: Cybernetic EMP banshee with flashing cyan matrix lines
        c.fillStyle = '#030712';
        c.fillRect(-80, -100, 160, 200);
        c.strokeStyle = '#06b6d4'; c.lineWidth = 5;
        c.strokeRect(-80, -100, 160, 200);
        // Visor grid
        c.fillStyle = '#22d3ee';
        c.fillRect(-60, -40, 120, 25);
        c.fillStyle = '#000';
        c.font = 'bold 16px monospace';
        c.fillText('SYSTEM_FATAL', -50, -22);
        // Electric wire cables
        c.strokeStyle = '#67e8f9'; c.lineWidth = 6;
        for (let w = -60; w <= 60; w += 30) {
          c.beginPath(); c.moveTo(w, 20); c.lineTo(w + Math.sin(elapsed * 30 + w) * 15, 110); c.stroke();
        }
      } else if (st === 'mirror_split') {
        // MIRAGE DOPPELGANGER: Shattered mirror reflection with 3 ghostly faces
        for (let m = -1; m <= 1; m++) {
          c.save();
          c.translate(m * 90, m * 20);
          c.fillStyle = '#0f172a';
          c.beginPath(); c.ellipse(0, 0, 45, 65, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#38bdf8';
          c.beginPath(); c.arc(-18, -15, 9, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(18, -15, 9, 0, Math.PI * 2); c.fill();
          c.restore();
        }
      } else if (st === 'lantern_reaper') {
        // PHANTOM COLLECTOR: Cage-lantern warden with floating soul flame
        c.fillStyle = '#1e293b';
        c.beginPath(); c.arc(0, -20, 75, 0, Math.PI * 2); c.fill();
        // Cage lantern
        c.strokeStyle = '#38bdf8'; c.lineWidth = 6;
        c.strokeRect(-45, 20, 90, 80);
        c.fillStyle = '#60a5fa';
        c.beginPath(); c.arc(0, 60, 28 + Math.sin(elapsed * 25) * 8, 0, Math.PI * 2); c.fill();
      } else if (st === 'furnace_ember') {
        // HOLLOW WARDEN: Infernal furnace chest bursting with fire embers
        c.fillStyle = '#27272a';
        c.fillRect(-85, -90, 170, 180);
        // Glowing furnace grate
        c.fillStyle = '#ea580c';
        c.fillRect(-65, -30, 130, 100);
        c.fillStyle = '#fef08a';
        for (let g = -50; g <= 50; g += 25) {
          c.fillRect(g, -20, 12, 80);
        }
        // Embers
        c.fillStyle = '#f97316';
        for (let e = 0; e < 12; e++) {
          c.beginPath(); c.arc(Math.sin(elapsed * 15 + e) * 70, -80 + Math.cos(elapsed * 10 + e) * 50, 6, 0, Math.PI * 2); c.fill();
        }
      } else if (st === 'scythe_guillotine') {
        // WEEPING EXECUTIONER: Giant guillotine scythe blade slicing down camera
        c.strokeStyle = '#ef4444'; c.lineWidth = 14;
        c.beginPath(); c.moveTo(-160, -120); c.lineTo(160, 120); c.stroke();
        c.fillStyle = '#991b1b';
        c.beginPath(); c.arc(0, 0, 50, 0, Math.PI * 2); c.fill();
      } else if (st === 'blood_burst') {
        // BLOOD SIREN: Razor horned crimson demon queen
        c.fillStyle = '#881337';
        c.beginPath(); c.ellipse(0, 0, 80, 110, 0, 0, Math.PI * 2); c.fill();
        // Curved demon horns
        c.strokeStyle = '#fda4af'; c.lineWidth = 12;
        c.beginPath(); c.arc(-60, -70, 50, 0, Math.PI); c.stroke();
        c.beginPath(); c.arc(60, -70, 50, 0, Math.PI); c.stroke();
        // Glowing red eyes
        c.fillStyle = '#f43f5e';
        c.beginPath(); c.arc(-30, -20, 14, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(30, -20, 14, 0, Math.PI * 2); c.fill();
      } else if (st === 'void_pounce') {
        // VOID CRAWLER: Eldritch centipede with purple glowing mandibles
        c.fillStyle = '#2e1065';
        c.beginPath(); c.arc(0, 0, 90, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#c084fc';
        c.beginPath(); c.moveTo(-40, 20); c.lineTo(-80, 90); c.lineTo(-10, 40); c.fill();
        c.beginPath(); c.moveTo(40, 20); c.lineTo(80, 90); c.lineTo(10, 40); c.fill();
      } else if (st === 'camo_glitch') {
        // OBSCURED PHANTOM: Optical active camo wireframe
        c.strokeStyle = '#c084fc'; c.lineWidth = 4;
        c.beginPath(); c.ellipse(0, 0, 85, 115, 0, 0, Math.PI * 2); c.stroke();
        for (let y = -90; y <= 90; y += 20) {
          c.beginPath(); c.moveTo(-80, y); c.lineTo(80, y); c.stroke();
        }
      } else if (st === 'maiden_wail') {
        // TORMENTED MAIDEN: Weeping ghost maiden with spectral white hair
        c.fillStyle = '#475569';
        c.beginPath(); c.ellipse(0, 0, 75, 110, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f8fafc';
        c.beginPath(); c.arc(0, -60, 60, 0, Math.PI); c.fill();
        c.fillStyle = '#ec4899';
        c.beginPath(); c.arc(-25, -15, 10, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(25, -15, 10, 0, Math.PI * 2); c.fill();
      } else if (st === 'frost_reaper') {
        // SOUL REAPER: Frost-scythe soul archon
        c.fillStyle = '#0f172a';
        c.beginPath(); c.ellipse(0, 0, 85, 115, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#38bdf8'; c.lineWidth = 10;
        c.strokeRect(-75, -100, 150, 200);
        c.fillStyle = '#7dd3fc';
        c.beginPath(); c.arc(-30, -20, 12, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(30, -20, 12, 0, Math.PI * 2); c.fill();
      } else if (st === 'mirror_shatter') {
        // SHADOW MIRROR: Obsidian mirror exploding into glass shards
        c.fillStyle = '#020617';
        c.fillRect(-85, -115, 170, 230);
        c.strokeStyle = '#94a3b8'; c.lineWidth = 5;
        for (let s = 0; s < 12; s++) {
          const a = (s / 12) * Math.PI * 2;
          c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 110, Math.sin(a) * 110); c.stroke();
        }
      } else if (st === 'deep_angler') {
        // ABYSSAL STALKER: Deep sea angler leviathan with green lure bulb
        c.fillStyle = '#052e16';
        c.beginPath(); c.ellipse(0, 20, 95, 110, 0, 0, Math.PI * 2); c.fill();
        // Lure bulb
        c.fillStyle = '#4ade80';
        c.beginPath(); c.arc(0, -110, 22 + Math.sin(elapsed * 20) * 6, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#22c55e'; c.lineWidth = 5;
        c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -110); c.stroke();
        // Needle teeth
        c.fillStyle = '#f0fdf4';
        for (let t = -70; t <= 70; t += 14) {
          c.fillRect(t, 20, 6, 40);
        }
      } else if (st === 'horned_maul') {
        // DREAD LURKER: Dual horned demon face
        c.fillStyle = '#450a0a';
        c.beginPath(); c.ellipse(0, 0, 85, 120, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ef4444';
        c.beginPath(); c.arc(-32, -25, 16, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(32, -25, 16, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#000';
        c.fillRect(-50, 35, 100, 45);
      } else if (st === 'hellfire_banshee') {
        // NIGHTMARE BANSHEE: Infernal banshee engulfed in double spinning fire rings
        c.fillStyle = '#7c2d12';
        c.beginPath(); c.arc(0, 0, 90, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#f97316'; c.lineWidth = 10;
        c.beginPath(); c.arc(0, 0, 125, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = '#fef08a'; c.lineWidth = 6;
        c.beginPath(); c.arc(0, 0, 145, 0, Math.PI * 2); c.stroke();
      } else if (st === 'apex_void_core') {
        // APEX NIGHTMARE
        c.fillStyle = '#18181b';
        c.beginPath(); c.arc(0, 0, 120, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#e11d48'; c.lineWidth = 8; c.stroke();
        for (let e = 0; e < 3; e++) {
          const ang = (e / 3) * Math.PI * 2 + elapsed * 5;
          c.fillStyle = '#f43f5e';
          c.beginPath(); c.arc(Math.cos(ang) * 90, Math.sin(ang) * 90, 22, 0, Math.PI * 2); c.fill();
        }
      } else if (st === 'shadow_tendrils') {
        // ROT SHADOW / shadow_tendrils: Wild writhing black/green vines
        c.strokeStyle = '#14532d'; c.lineWidth = 14;
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2 + elapsed * 2.5;
          const len = 140 + Math.sin(elapsed * 12 + i) * 35;
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(Math.cos(ang + 0.3) * len * 0.5, Math.sin(ang + 0.3) * len * 0.5, Math.cos(ang) * len, Math.sin(ang) * len);
          c.stroke();
        }
        c.fillStyle = '#052e16';
        c.beginPath(); c.arc(0, 0, 80, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#22c55e';
        c.beginPath(); c.arc(-25, -20, 14, 0, Math.PI * 2); c.arc(25, -20, 14, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#000';
        c.beginPath(); c.arc(-25, -20, 5, 0, Math.PI * 2); c.arc(25, -20, 5, 0, Math.PI * 2); c.fill();
      } else if (st === 'spectral_skull') {
        // FROST SPECIMEN / spectral_skull: Floating green-blue translucent skull with frost spikes
        c.fillStyle = 'rgba(20, 184, 166, 0.45)';
        c.beginPath();
        c.ellipse(0, -20, 85, 95, 0, 0, Math.PI * 2);
        c.fill();
        // Skull jaw
        c.fillRect(-45, 45, 90, 55);
        c.fillStyle = '#000';
        // Eye sockets
        c.beginPath(); c.arc(-30, -15, 22, 0, Math.PI * 2); c.arc(30, -15, 22, 0, Math.PI * 2); c.fill();
        // Nose cavity
        c.beginPath();
        c.moveTo(0, 5); c.lineTo(-8, 25); c.lineTo(8, 25);
        c.closePath(); c.fill();
        // Teeth
        c.strokeStyle = 'rgba(20, 184, 166, 0.9)'; c.lineWidth = 4;
        for (let xPos = -35; xPos <= 35; xPos += 14) {
          c.beginPath(); c.moveTo(xPos, 45); c.lineTo(xPos, 75); c.stroke();
        }
        // Glowing cyan pupil dots
        c.fillStyle = '#22d3ee';
        c.beginPath();
        c.arc(-30 + Math.sin(elapsed * 8) * 4, -15 + Math.cos(elapsed * 8) * 4, 6, 0, Math.PI * 2);
        c.arc(30 + Math.sin(elapsed * 8) * 4, -15 + Math.cos(elapsed * 8) * 4, 6, 0, Math.PI * 2);
        c.fill();
      } else if (st === 'flesh_maw') {
        // LAVA GOLIATH / flesh_maw: Concentric spinning loops of terrifying volcanic fangs
        c.fillStyle = '#1e0505';
        c.beginPath(); c.arc(0, 0, 160, 0, Math.PI * 2); c.fill();
        // Molten ring
        c.strokeStyle = '#f97316'; c.lineWidth = 16;
        c.beginPath(); c.arc(0, 0, 130, 0, Math.PI * 2); c.stroke();
        
        // Spin teeth rings
        c.save();
        c.rotate(elapsed * 4.5);
        c.fillStyle = '#fff';
        for (let i = 0; i < 20; i++) {
          const ang = (i / 20) * Math.PI * 2;
          c.beginPath();
          c.moveTo(Math.cos(ang) * 115, Math.sin(ang) * 115);
          c.lineTo(Math.cos(ang) * 90 - Math.sin(ang) * 10, Math.sin(ang) * 90 + Math.cos(ang) * 10);
          c.lineTo(Math.cos(ang) * 115 + Math.sin(ang) * 12, Math.sin(ang) * 115 - Math.cos(ang) * 12);
          c.fill();
        }
        c.restore();

        c.save();
        c.rotate(-elapsed * 6.0);
        c.fillStyle = '#fca5a5';
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2;
          c.beginPath();
          c.moveTo(Math.cos(ang) * 75, Math.sin(ang) * 75);
          c.lineTo(Math.cos(ang) * 55 - Math.sin(ang) * 8, Math.sin(ang) * 55 + Math.cos(ang) * 8);
          c.lineTo(Math.cos(ang) * 75 + Math.sin(ang) * 10, Math.sin(ang) * 75 - Math.cos(ang) * 10);
          c.fill();
        }
        c.restore();

        // Dark deep throat center
        c.fillStyle = '#000';
        c.beginPath(); c.arc(0, 0, 40, 0, Math.PI * 2); c.fill();
      } else if (st === 'static_glitch_entity') {
        // CLOCKWORK_WATCHER / static_glitch_entity: CRT analog television frame and high speed green grid scans
        c.strokeStyle = '#3b82f6'; c.lineWidth = 12;
        c.strokeRect(-120, -100, 240, 200);
        // Draw static inside
        c.fillStyle = 'rgba(15, 23, 42, 0.85)';
        c.fillRect(-114, -94, 228, 188);
        
        // Random digital matrix noise blocks
        c.fillStyle = '#60a5fa';
        for (let n = 0; n < 15; n++) {
          const blockW = 15 + Math.random() * 35;
          const blockH = 6 + Math.random() * 14;
          c.fillRect(-110 + Math.random() * (220 - blockW), -90 + Math.random() * (180 - blockH), blockW, blockH);
        }
        
        // Red digital targeting reticle
        c.strokeStyle = '#ef4444'; c.lineWidth = 3;
        c.beginPath();
        c.arc(0, 0, 45, 0, Math.PI * 2);
        c.moveTo(-60, 0); c.lineTo(60, 0);
        c.moveTo(0, -60); c.lineTo(0, 60);
        c.stroke();
      } else if (st === 'abyssal_reaper') {
        // PHANTASM_BELL / abyssal_reaper: Dark cloaked skeletal wraith with high speed purple scythe slices
        c.fillStyle = '#0f172a';
        c.beginPath();
        c.moveTo(-90, 100);
        c.lineTo(0, -110);
        c.lineTo(90, 100);
        c.closePath(); c.fill();
        
        // Skeletal face structure
        c.fillStyle = '#cbd5e1';
        c.beginPath(); c.ellipse(0, -25, 45, 55, 0, 0, Math.PI * 2); c.fill();
        
        // Glowing violet eyes
        c.fillStyle = '#c084fc';
        c.beginPath(); c.arc(-16, -25, 11, 0, Math.PI * 2); c.arc(16, -25, 11, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(-16, -25, 4, 0, Math.PI * 2); c.arc(16, -25, 4, 0, Math.PI * 2); c.fill();

        // Giant purple scythe sweep lines crossing screen
        c.strokeStyle = 'rgba(168, 85, 247, 0.72)'; c.lineWidth = 14;
        c.beginPath();
        c.arc(0, 0, 150, Math.PI * 0.9, Math.PI * 1.8);
        c.stroke();
        c.beginPath();
        c.arc(0, 0, 175, Math.PI * 1.1, Math.PI * 2.0);
        c.stroke();
      } else {
        // PALE PORCELAIN MASK (Default)
        c.fillStyle = pass === 'cyan' ? '#0891b2' : pass === 'red' ? '#be123c' : '#f1f5f9';
        c.beginPath(); c.ellipse(0, 0, 90, 120, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#000000';
        c.beginPath();
        c.arc(-35, -30, 22, 0, Math.PI * 2);
        c.arc(35, -30, 22, 0, Math.PI * 2);
        c.ellipse(0, 45, 32, pass === 'unhinged' ? 65 : 42, 0, 0, Math.PI * 2);
        c.fill();

        // Blood weeping eyes
        c.fillStyle = '#991b1b';
        c.fillRect(-37, -10, 6, 90);
        c.fillRect(33, -10, 6, 90);
      }

      c.restore();
    };

    const renderAnim = (now: number) => {
      const realElapsed = (now - startTime) / 1000;
      const elapsed = realElapsed * speedMultiplier;
      const w = (canvas.width = window.innerWidth);
      const h = (canvas.height = window.innerHeight);

      // Clear dark background with red pulse
      const flash = Math.sin(elapsed * 25) > 0.4 ? 0.25 : 0.05;
      ctx.fillStyle = `rgba(${Math.floor(20 + flash * 100)}, 2, 2, 1)`;
      ctx.fillRect(0, 0, w, h);

      ctx.save();

      // Camera earthquake shake (skillfully adjusted)
      let shakeIntensity = Math.max(0, (elapsed - 0.2) * 20); // build up slowly
      if (elapsed > 2.8) shakeIntensity = 60 + Math.random() * 20; // intense at the end
      if (mode === 'void_smile') shakeIntensity = 0; // no shake for void smile
      if (mode === 'flicker_pursuit' && elapsed < 3.0) shakeIntensity = 2; // subtle rumble

      const shakeX = (Math.random() - 0.5) * shakeIntensity;
      const shakeY = (Math.random() - 0.5) * shakeIntensity;
      ctx.translate(w / 2 + shakeX, h / 2 + shakeY);

      if (mode === 'chase') {
        // --- SCREEN CHASE JUMPSCARE: Monster sprints down dark corridor towards screen ---
        ctx.save();

        // Corridor tunnel perspective lines
        ctx.strokeStyle = 'rgba(150, 0, 0, 0.4)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(-w / 2, -h / 2);
        ctx.moveTo(0, 0); ctx.lineTo(w / 2, -h / 2);
        ctx.moveTo(0, 0); ctx.lineTo(-w / 2, h / 2);
        ctx.moveTo(0, 0); ctx.lineTo(w / 2, h / 2);
        ctx.stroke();

        // Exponential charging speed scale: starts far at 0.08, smashes camera at 4.5
        const chaseProgress = Math.min(1.0, elapsed / 1.3);
        const scale = 0.08 + Math.pow(chaseProgress, 2.8) * 4.4;

        // Speed motion blur lines
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.lineWidth = 2;
        for (let l = 0; l < 16; l++) {
          const angle = (l / 16) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * 20, Math.sin(angle) * 20);
          ctx.lineTo(Math.cos(angle) * (120 + scale * 90), Math.sin(angle) * (120 + scale * 90));
          ctx.stroke();
        }

        // Chromatic Aberration Red/Cyan split
        const chromOffset = Math.min(28, scale * 7);
        ctx.save();
        ctx.translate(-chromOffset, 0);
        ctx.globalAlpha = 0.45;
        drawMonsterGraphics(ctx, style, elapsed, 'cyan');
        ctx.restore();

        ctx.save();
        ctx.translate(chromOffset, 0);
        ctx.globalAlpha = 0.45;
        drawMonsterGraphics(ctx, style, elapsed, 'red');
        ctx.restore();

        // Main monster charge
        ctx.save();
        ctx.scale(scale, scale);
        drawMonsterGraphics(ctx, style, elapsed, scale > 3.2 ? 'unhinged' : 'main');
        ctx.restore();

        // Glass cracking when monster hits camera glass
        if (scale > 3.0) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          for (let c = 0; c < 12; c++) {
            const a = (c / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * (w * 0.45), Math.sin(a) * (h * 0.45));
            ctx.stroke();
          }
        }

        ctx.restore();
      } else if (mode === 'peekaboo') {
        // --- PEEKABOO JUMPSCARE: Entity peeks from dark corner, cocks head, then SNAP-LUNGES ---
        ctx.save();

        const peekDuration = 1.1; // 1.1s creepy peek

        if (elapsed < peekDuration) {
          // STAGE 1: Creepy Corner Peek
          const peekProgress = Math.min(1.0, elapsed / peekDuration);
          const startX = w * 0.42;
          const startY = -h * 0.42;
          const peekX = w * 0.28;
          const peekY = -h * 0.25;

          const curX = startX + (peekX - startX) * Math.sin((peekProgress * Math.PI) / 2);
          const curY = startY + (peekY - startY) * Math.sin((peekProgress * Math.PI) / 2);

          ctx.translate(curX, curY);
          // Unnatural 32 degree head tilt
          ctx.rotate(0.55);

          ctx.save();
          ctx.scale(1.8, 1.8);
          drawMonsterGraphics(ctx, style, elapsed, 'peekaboo');
          ctx.restore();

          // Dark shadow door frame hiding half the face
          ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
          ctx.fillRect(-120, -120, 120, 240);
        } else {
          // STAGE 2: Bone Snap & Violent Lunge into Camera Lens!
          const lungeElapsed = elapsed - peekDuration;
          const lungeProgress = Math.min(1.0, lungeElapsed / 1.0);

          const startX = w * 0.28;
          const startY = -h * 0.25;
          const curX = startX * (1.0 - lungeProgress);
          const curY = startY * (1.0 - lungeProgress);

          const scale = 1.8 + Math.pow(lungeProgress, 2.5) * 3.4;

          ctx.translate(curX, curY);
          ctx.scale(scale, scale);
          drawMonsterGraphics(ctx, style, elapsed, 'unhinged');
        }

        ctx.restore();
      } else if (mode === 'door_sequence') {
        // --- DOOR JUMPSCARE SEQUENCE (DOOR AFTER DOOR -> CAMERA GRAB -> LENS CRACK) ---
        ctx.save();

        // Dark corridor walls perspective
        ctx.fillStyle = '#060608';
        ctx.fillRect(-w / 2, -h / 2, w, h);

        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 4;
        // Corridor perspective floor/ceiling lines
        ctx.beginPath();
        ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(-w * 0.15, -h * 0.15);
        ctx.moveTo(w / 2, -h / 2); ctx.lineTo(w * 0.15, -h * 0.15);
        ctx.moveTo(-w / 2, h / 2); ctx.lineTo(-w * 0.15, h * 0.15);
        ctx.moveTo(w / 2, h / 2); ctx.lineTo(w * 0.15, h * 0.15);
        ctx.stroke();

        // 3 Doors in sequence opening
        const step1Open = elapsed >= 0.5;
        const step2Open = elapsed >= 1.0;
        const step3Open = elapsed >= 1.5;

        // DOOR 1 (Far background)
        ctx.save();
        ctx.fillStyle = step1Open ? '#450a0a' : '#1c1917';
        ctx.strokeStyle = '#27272a';
        ctx.lineWidth = 3;
        ctx.strokeRect(-w * 0.08, -h * 0.12, w * 0.16, h * 0.24);
        ctx.fillRect(-w * 0.08, -h * 0.12, w * 0.16, h * 0.24);
        if (step1Open) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(-w * 0.07, -h * 0.11, w * 0.14, h * 0.22);
        }
        ctx.restore();

        // DOOR 2 (Mid distance)
        ctx.save();
        ctx.fillStyle = step2Open ? '#7f1d1d' : '#292524';
        ctx.strokeStyle = '#3f3f46';
        ctx.lineWidth = 5;
        ctx.strokeRect(-w * 0.2, -h * 0.25, w * 0.4, h * 0.5);
        ctx.fillRect(-w * 0.2, -h * 0.25, w * 0.4, h * 0.5);
        if (step2Open) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(-w * 0.18, -h * 0.23, w * 0.36, h * 0.46);
        }
        ctx.restore();

        // DOOR 3 (Right in front)
        ctx.save();
        if (step3Open) {
          // Door 3 Burst Open Wide
          ctx.fillStyle = '#000000';
          ctx.fillRect(-w * 0.38, -h * 0.42, w * 0.76, h * 0.84);

          // Entity Clawed Hand & Face Lunges out
          const grabProgress = Math.min(1.0, (elapsed - 1.5) / 0.8);
          const handScale = 1.0 + grabProgress * 4.5;

          ctx.save();
          ctx.scale(handScale, handScale);
          drawMonsterGraphics(ctx, style, elapsed, 'unhinged');

          // Clawed Hand Reaching into Camera Lens
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.arc(0, h * 0.1, 80 * handScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Camera Lens Glass Shatter / Crack Overlay on Impact
          if (grabProgress > 0.4) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.lineTo(-w * 0.4, -h * 0.3);
            ctx.moveTo(0, 0); ctx.lineTo(w * 0.35, -h * 0.4);
            ctx.moveTo(0, 0); ctx.lineTo(-w * 0.25, h * 0.35);
            ctx.moveTo(0, 0); ctx.lineTo(w * 0.4, h * 0.25);
            ctx.stroke();

            // Screen Glitch Red Flash
            ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
            ctx.fillRect(-w / 2, -h / 2, w, h);
          }
        } else {
          // Door 3 Closed
          ctx.fillStyle = '#3f2d20';
          ctx.strokeStyle = '#52525b';
          ctx.lineWidth = 8;
          ctx.strokeRect(-w * 0.38, -h * 0.42, w * 0.76, h * 0.84);
          ctx.fillRect(-w * 0.38, -h * 0.42, w * 0.76, h * 0.84);
        }
        ctx.restore();

        ctx.restore();
        } else if (mode === 'throw_void') {
        // --- THROW INTO VOID JUMPSCARE ---
        // 1. Entity throws a body away
        // 2. Entity turns head to face camera
        // 3. Entity grabs camera (scales up)
        // 4. Camera spins into dark void
        ctx.save();
        const stage1 = 0.8; // throwing someone
        const stage2 = 1.3; // head turn
        const stage3 = 2.0; // grab camera
        const stage4 = 2.8; // spin into void
        
        if (elapsed < stage1) {
          // Monster seen from back/side, throwing a generic grey body
          ctx.translate(-w * 0.1, 0);
          ctx.scale(1.2, 1.2);
          
          // Draw a generic body flying away
          const throwProgress = elapsed / stage1;
          ctx.save();
          ctx.translate(-150 - throwProgress * 400, 100 - throwProgress * 200 + Math.pow(throwProgress, 2) * 300);
          ctx.rotate(throwProgress * Math.PI * 4);
          ctx.fillStyle = '#334155';
          ctx.fillRect(-20, -50, 40, 100);
          ctx.beginPath(); ctx.arc(0, -60, 20, 0, Math.PI * 2); ctx.fill();
          // Limbs
          ctx.fillRect(-35, -40, 10, 60); ctx.fillRect(25, -40, 10, 60);
          ctx.fillRect(-15, 50, 12, 60); ctx.fillRect(5, 50, 12, 60);
          ctx.restore();
          
          // Draw Monster (side profile roughly, maybe just draw main unhinged face but rotated)
          ctx.save();
          ctx.scale(0.8, 0.8);
          // Just draw the monster with some rotation to simulate looking away
          ctx.rotate(-0.8);
          drawMonsterGraphics(ctx, style, elapsed, 'main');
          ctx.restore();
          
        } else if (elapsed < stage2) {
          // Entity snaps head to look at camera
          const snapProgress = (elapsed - stage1) / (stage2 - stage1);
          ctx.save();
          ctx.translate(-w * 0.1 * (1 - snapProgress), 0);
          ctx.scale(1.2 + snapProgress * 0.5, 1.2 + snapProgress * 0.5);
          // Snap rotation from -0.8 to 0
          ctx.rotate(-0.8 * (1 - Math.pow(snapProgress, 4))); 
          drawMonsterGraphics(ctx, style, elapsed, snapProgress > 0.5 ? 'unhinged' : 'main');
          ctx.restore();
          
        } else if (elapsed < stage3) {
          // Entity grabs camera
          const grabProgress = (elapsed - stage2) / (stage3 - stage2);
          ctx.save();
          const scale = 1.7 + Math.pow(grabProgress, 3) * 5.0;
          ctx.scale(scale, scale);
          drawMonsterGraphics(ctx, style, elapsed, 'unhinged');
          
          // Draw hands grabbing the sides
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-80 - 100 * (1-grabProgress), -30, 40, 150);
          ctx.fillRect(40 + 100 * (1-grabProgress), -30, 40, 150);
          ctx.restore();
          
        } else {
          // Camera thrown into void (spin and shrink)
          const voidProgress = (elapsed - stage3) / (stage4 - stage3);
          
          // Make background pure black
          ctx.fillStyle = '#000000';
          ctx.fillRect(-w/2 - 500, -h/2 - 500, w+1000, h+1000);
          
          ctx.save();
          // The view of the monster recedes and spins
          ctx.rotate(voidProgress * Math.PI * 4);
          const shrinkScale = 6.7 * Math.max(0, (1.0 - Math.pow(voidProgress, 2) * 1.5));
          if (shrinkScale > 0) {
            ctx.scale(shrinkScale, shrinkScale);
            drawMonsterGraphics(ctx, style, elapsed, 'unhinged');
          }
          ctx.restore();
          
          // Wind lines for falling backward effect
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
          ctx.lineWidth = 3;
          for(let i=0; i<30; i++) {
             const angle = Math.random() * Math.PI * 2;
             const dist = 50 + Math.random() * 400 + Math.pow(voidProgress, 2) * 800;
             const length = 100 + Math.random() * 200;
             ctx.beginPath();
             ctx.moveTo(Math.cos(angle) * dist, Math.sin(angle) * dist);
             ctx.lineTo(Math.cos(angle) * (dist + length), Math.sin(angle) * (dist + length));
             ctx.stroke();
          }
        }
        ctx.restore();
      } else if (mode === 'flicker_pursuit') {
        // --- FLICKER PURSUIT JUMPSCARE ---
        ctx.save();
        
        const stage1 = 1.0;
        const stage2 = 3.0; // pursuit stage
        
        ctx.fillStyle = '#060608';
        ctx.fillRect(-w/2, -h/2, w, h);
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-w/2, -h/2); ctx.lineTo(-w*0.15, -h*0.15);
        ctx.moveTo(w/2, -h/2); ctx.lineTo(w*0.15, -h*0.15);
        ctx.moveTo(-w/2, h/2); ctx.lineTo(-w*0.15, h*0.15);
        ctx.moveTo(w/2, h/2); ctx.lineTo(w*0.15, h*0.15);
        ctx.stroke();

        let isLightOn = true;
        if (elapsed > stage1 && elapsed < stage2) {
          isLightOn = Math.random() > 0.4;
        } else if (elapsed > stage2) {
          isLightOn = true;
        }

        if (!isLightOn) {
          ctx.fillStyle = '#000';
          ctx.fillRect(-w/2, -h/2, w, h);
        } else {
          ctx.save();
          if (elapsed < stage1) {
            ctx.scale(0.3, 0.3);
            ctx.translate(0, 100);
            drawMonsterGraphics(ctx, style, elapsed, 'main');
          } else if (elapsed < stage2) {
            const progress = (elapsed - stage1) / (stage2 - stage1);
            const scale = 0.3 + Math.pow(progress, 2) * 1.5;
            ctx.scale(scale, scale);
            ctx.translate(0, 100 - progress * 80);
            drawMonsterGraphics(ctx, style, Math.floor(progress * 15), 'main'); // jitter frame
          } else {
            const scale = 3.8;
            ctx.scale(scale, scale);
            drawMonsterGraphics(ctx, style, elapsed, 'unhinged');
          }
          ctx.restore();
        }
        ctx.restore();
      } else if (mode === 'weeping_angel_lights') {
        // --- WEEPING ANGEL LIGHTS JUMPSCARE ---
        ctx.save();
        
        ctx.fillStyle = '#060608';
        ctx.fillRect(-w/2, -h/2, w, h);
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-w/2, -h/2); ctx.lineTo(-w*0.15, -h*0.15);
        ctx.moveTo(w/2, -h/2); ctx.lineTo(w*0.15, -h*0.15);
        ctx.moveTo(-w/2, h/2); ctx.lineTo(-w*0.15, h*0.15);
        ctx.moveTo(w/2, h/2); ctx.lineTo(w*0.15, h*0.15);
        ctx.stroke();

        let isLightOn = true;
        let scale = 0.3;
        let yOffset = 100;
        let showEntity = true;
        let faceMode: 'main' | 'unhinged' | 'peekaboo' = 'main';

        const beat = elapsed % 0.8;
        const phaseIdx = Math.floor(elapsed / 0.8);
        
        if (beat < 0.15 && phaseIdx < 4) isLightOn = false;
        
        if (phaseIdx === 0) {
          scale = 0.4;
        } else if (phaseIdx === 1) {
          scale = 1.0;
          yOffset = 50;
        } else if (phaseIdx === 2) {
          scale = 1.8;
          yOffset = 0;
        } else if (phaseIdx === 3) {
          showEntity = false;
        } else {
          isLightOn = true;
          scale = 4.2;
          yOffset = -30;
          faceMode = 'unhinged';
          // Shake
          ctx.translate(Math.random() * 20 - 10, Math.random() * 20 - 10);
        }

        if (!isLightOn) {
          ctx.fillStyle = '#000';
          ctx.fillRect(-w/2, -h/2, w, h);
        } else if (showEntity) {
          ctx.save();
          ctx.scale(scale, scale);
          ctx.translate(0, yOffset);
          drawMonsterGraphics(ctx, style, phaseIdx, faceMode);
          ctx.restore();
        }
        ctx.restore();
      } else if (mode === 'void_smile') {
        // --- VOID SMILE JUMPSCARE ---
        ctx.save();
        
        ctx.fillStyle = '#000000';
        ctx.fillRect(-w/2, -h/2, w, h);
        
        const stage1 = 0.8;
        const stage2 = 1.8;
        const stage3 = 2.8;
        const stage4 = 3.6;

        ctx.save();
        if (elapsed > stage3) {
          const closeProgress = Math.min(1.0, (elapsed - stage3) / (stage4 - stage3));
          const s = 1 + closeProgress * 12;
          ctx.scale(s, s);
          ctx.translate(Math.random() * 10 - 5, Math.random() * 10 - 5);
        }

        ctx.translate(0, -30); 

        if (elapsed > 0.3) {
          const eyeProgress = Math.min(1.0, (elapsed - 0.3) / stage1);
          const eyeColor = elapsed > stage3 ? '#ff0000' : '#ffffff';
          
          // Draw left eye (human shape)
          ctx.save();
          ctx.translate(-90, -50);
          if (elapsed > stage3) {
            ctx.rotate(0.2); // curve unnaturally
            ctx.scale(1.2, 0.5); // squish
          } else {
            ctx.rotate(-0.1 * eyeProgress);
          }
          ctx.beginPath();
          ctx.moveTo(-35 * eyeProgress, 0);
          ctx.quadraticCurveTo(0, -25 * eyeProgress, 35 * eyeProgress, 0);
          ctx.quadraticCurveTo(0, 25 * eyeProgress, -35 * eyeProgress, 0);
          ctx.fillStyle = eyeColor;
          ctx.fill();
          // Pupil
          if (eyeProgress > 0.5) {
             ctx.beginPath();
             ctx.arc(0, 0, 10 * eyeProgress, 0, Math.PI * 2);
             ctx.fillStyle = '#000000';
             ctx.fill();
          }
          ctx.restore();

          // Draw right eye
          ctx.save();
          ctx.translate(90, -50);
          if (elapsed > stage3) {
            ctx.rotate(-0.2); // curve unnaturally
            ctx.scale(1.2, 0.5);
          } else {
            ctx.rotate(0.1 * eyeProgress);
          }
          ctx.beginPath();
          ctx.moveTo(-35 * eyeProgress, 0);
          ctx.quadraticCurveTo(0, -25 * eyeProgress, 35 * eyeProgress, 0);
          ctx.quadraticCurveTo(0, 25 * eyeProgress, -35 * eyeProgress, 0);
          ctx.fillStyle = eyeColor;
          ctx.fill();
          // Pupil
          if (eyeProgress > 0.5) {
             ctx.beginPath();
             ctx.arc(0, 0, 10 * eyeProgress, 0, Math.PI * 2);
             ctx.fillStyle = '#000000';
             ctx.fill();
          }
          ctx.restore();
        }

        if (elapsed > stage1) {
          const smileProgress = Math.min(1.0, (elapsed - stage1) / (stage2 - stage1));
          ctx.strokeStyle = elapsed > stage3 ? '#ff0000' : '#ffffff';
          ctx.lineWidth = elapsed > stage3 ? 20 : 6;
          ctx.lineCap = 'round';
          
          if (elapsed > stage3) {
             // Jaws open wide to eat player
             ctx.beginPath();
             ctx.moveTo(-180, 50);
             ctx.quadraticCurveTo(0, -50 + Math.random() * 20, 180, 50);
             ctx.quadraticCurveTo(0, 200 + Math.random() * 20, -180, 50);
             ctx.stroke();
             
             // Huge jagged teeth
             ctx.fillStyle = '#ff0000';
             for(let i=0; i<7; i++) {
                ctx.beginPath();
                const tx = -140 + i*45;
                ctx.moveTo(tx, -10 + i * 5);
                ctx.lineTo(tx + 15, 60 + Math.random()*20);
                ctx.lineTo(tx + 30, -10 + i * 5);
                ctx.fill();
                
                ctx.beginPath();
                ctx.moveTo(tx, 140 - i * 5);
                ctx.lineTo(tx + 15, 60 - Math.random()*20);
                ctx.lineTo(tx + 30, 140 - i * 5);
                ctx.fill();
             }
          } else {
             // Unnaturally curving wide smile
             ctx.beginPath();
             ctx.moveTo(-150 * smileProgress, 20);
             ctx.bezierCurveTo(
               -50 * smileProgress, 100 * smileProgress, 
               50 * smileProgress, 100 * smileProgress, 
               150 * smileProgress, 20
             );
             ctx.stroke();
             
             // curl the edges up unnaturally
             if (smileProgress > 0.8) {
               const curl = (smileProgress - 0.8) * 5; // 0 to 1
               ctx.save();
               ctx.translate(-150, 20);
               ctx.beginPath();
               ctx.arc(-10 * curl, 0, 10 * curl, 0, Math.PI * 1.5, true);
               ctx.stroke();
               ctx.restore();
               
               ctx.save();
               ctx.translate(150, 20);
               ctx.beginPath();
               ctx.arc(10 * curl, 0, 10 * curl, Math.PI, -Math.PI * 0.5, false);
               ctx.stroke();
               ctx.restore();
             }
          }
        }
        ctx.restore();
        ctx.restore();
      } else {
        // --- DIRECT LUNGE (Classic) ---
        ctx.save();
        const scale = Math.min(3.8, 0.6 + Math.pow(elapsed * 1.6, 1.6));
        ctx.scale(scale, scale);
        drawMonsterGraphics(ctx, style, elapsed, 'unhinged');
        ctx.restore();
      }

      ctx.restore();

      // 1. CRT Scanlines and VHS glitch effects for horror atmosphere
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let y = 0; y < h; y += 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Random dramatic horizontal scan glitch bars
      if (Math.random() < 0.2) {
        ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255, 0, 0, 0.12)' : 'rgba(0, 255, 255, 0.12)';
        const barHeight = 4 + Math.random() * 40;
        const barY = Math.random() * h;
        ctx.fillRect(0, barY, w, barHeight);
      }

      // Random flickering red digital noise
      if (Math.random() < 0.12) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
        ctx.font = 'bold 14px monospace';
        ctx.fillText('WARNING: SANITY CRITICAL', 30 + Math.random() * 40, 50 + Math.random() * (h - 100));
      }

      // 2. High-quality Panic Tunnel Vignette
      const vignette = ctx.createRadialGradient(w / 2, h / 2, w * 0.15, w / 2, h / 2, w * 0.72);
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignette.addColorStop(0.5, 'rgba(40, 2, 2, 0.45)');
      vignette.addColorStop(1, 'rgba(0, 0, 0, 0.95)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);

      // 3. Organic Blood Splatters dripping down camera glass
      bloodSplatters.forEach((b) => {
        b.dripY += b.speed;
        
        // Draw the main impact splat
        ctx.fillStyle = 'rgba(127, 29, 29, 0.95)';
        ctx.beginPath();
        const sY = b.y + b.dripY;
        const numPoints = 8;
        for (let i = 0; i < numPoints; i++) {
          const angle = (i / numPoints) * Math.PI * 2;
          const jitterRadius = b.radius * (0.85 + Math.sin(angle * 3) * 0.25);
          const px = b.x + Math.cos(angle) * jitterRadius;
          const py = sY + Math.sin(angle) * jitterRadius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        // Dark crusty center
        ctx.fillStyle = 'rgba(64, 4, 4, 0.98)';
        ctx.beginPath();
        ctx.arc(b.x, sY, b.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();

        // Tapered dripping tail
        ctx.fillStyle = 'rgba(110, 15, 15, 0.85)';
        ctx.beginPath();
        ctx.moveTo(b.x - b.radius * 0.22, b.y);
        ctx.quadraticCurveTo(b.x - b.radius * 0.08, sY, b.x, sY);
        ctx.quadraticCurveTo(b.x + b.radius * 0.08, sY, b.x + b.radius * 0.22, b.y);
        ctx.fill();

        // Small trailing drops below drip
        if (Math.sin(elapsed * 4 + b.x) > 0.4) {
          ctx.beginPath();
          ctx.arc(b.x, sY + b.radius * 1.5, b.radius * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      animationFrameId = requestAnimationFrame(renderAnim);
    };

    animationFrameId = requestAnimationFrame(renderAnim);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [phase, style, mode]);

  if (!monster) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none bg-black">
      {phase === 'jumpscare' ? (
        /* PHASE 1: 60FPS ANIMATED HORROR JUMPSCARE CANVAS */
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-black">
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* Dynamic Stalker Title Banner */}
          <div className="absolute bottom-10 inset-x-0 text-center pointer-events-none z-20 px-4">
            <h1 className="text-3xl md:text-5xl font-black font-mono tracking-[0.25em] text-red-500 drop-shadow-[0_0_35px_#f00] uppercase animate-pulse">
              DEVOURED BY {monster.name}
            </h1>
            <p className="text-xs text-[#d2c8b0]/90 font-serif italic mt-2">
              Jumpscare Sequence: <span className="text-amber-400 font-mono uppercase font-bold">{mode.toUpperCase()}</span> | Style: <span className="text-red-400 font-mono uppercase font-bold">{style.replace('_', ' ')}</span>
            </p>
          </div>
        </div>
      ) : (
        /* PHASE 2: DEFEAT & RESTART SCREEN WITH MAIN MENU BUTTON */
        <div className="relative z-10 max-w-lg w-full bg-[#050505] border border-[#8b0000]/80 p-6 md:p-8 rounded-sm shadow-[0_0_80px_rgba(139,0,0,0.5)] text-center font-serif text-[#d2c8b0] space-y-6">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-[#1a1510] border border-[#8b0000] rounded-sm flex items-center justify-center shadow-[0_0_30px_rgba(139,0,0,0.5)]">
              <Skull className="w-8 h-8 text-[#8b0000]" />
            </div>
          </div>

          <div>
            <h2 className="text-2xl md:text-3xl font-bold font-sans tracking-[0.2em] text-[#8b0000] uppercase">
              SANITY EXTINGUISHED
            </h2>
            <p className="text-xs text-[#d2c8b0]/60 mt-2 font-serif italic">
              The silent stalkers of <span className="text-[#d2c8b0]">Floor {floorNumber}</span> claimed you in the dark.
            </p>
          </div>

          <div className="bg-[#1a1510]/80 border border-[#d2c8b0]/15 p-4 rounded-sm text-left text-xs space-y-2 text-[#d2c8b0]/80">
            <div className="flex justify-between font-sans text-[11px] uppercase tracking-wider">
              <span className="text-[#d2c8b0]/40">Hostile Entity:</span>
              <span className="text-[#8b0000] font-bold">{monster.name}</span>
            </div>
            <div className="flex justify-between font-sans text-[11px] uppercase tracking-wider">
              <span className="text-[#d2c8b0]/40">Floor Depth:</span>
              <span className="text-amber-500 font-bold">Floor {floorNumber} / 20</span>
            </div>
            <div className="text-[11px] text-[#d2c8b0]/50 italic font-serif pt-2 border-t border-[#d2c8b0]/10 leading-relaxed">
              💡 Survival Tip: Shine your flashlight directly on entity eyes to freeze & unhinge them until they glitch and teleport away!
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-2 font-sans text-xs uppercase tracking-wider font-bold">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={onRestartFloor}
                className="flex-1 bg-[#8b0000] hover:bg-red-800 text-[#d2c8b0] py-3 px-4 rounded-sm border border-red-900 shadow-md flex items-center justify-center gap-2 transition"
              >
                <RotateCcw className="w-4 h-4" />
                Retry Floor {floorNumber}
              </button>
              <button
                onClick={onRestartGame}
                className="flex-1 bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0]/80 hover:text-[#d2c8b0] py-3 px-4 rounded-sm border border-[#d2c8b0]/20 transition"
              >
                Start From Floor 1
              </button>
            </div>

            {/* MAIN MENU BUTTON */}
            <button
              onClick={onReturnToMenu}
              className="w-full bg-[#120f0c] hover:bg-[#1a1510] text-[#d2c8b0] py-3 px-4 rounded-sm border border-[#d2c8b0]/30 shadow-lg flex items-center justify-center gap-2 transition"
            >
              <Home className="w-4 h-4 text-amber-500" />
              Go to Main Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

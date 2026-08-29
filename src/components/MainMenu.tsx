import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Difficulty } from '../types';
import { Eye, Volume2, VolumeX, ShieldAlert, Sparkles, Skull, Play, Flame, Users, BookOpen, Package, Sliders, FileText, PartyPopper, Coins, Send, MessageSquare } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface MainMenuProps {
  onStartGame: (floorNum: number, difficulty: Difficulty) => void;
  onStartSpeedrun: () => void;
  onOpenMultiplayer: () => void;
  onOpenBestiary: () => void;
  onOpenItemIndex: () => void;
  onOpenJumpscareIndex: () => void;
  onOpenUpdateLog: () => void;
  onOpenSettings: () => void;
  onOpenDanceFloor: () => void;
  onOpenShop: () => void;
  mouseSensitivity: number;
  onUpdateSensitivity: (val: number) => void;
  maxFloorUnlocked: number;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onStartGame,
  onStartSpeedrun,
  onOpenMultiplayer,
  onOpenBestiary,
  onOpenItemIndex,
  onOpenJumpscareIndex,
  onOpenUpdateLog,
  onOpenSettings,
  onOpenDanceFloor,
  onOpenShop,
  mouseSensitivity,
  onUpdateSensitivity,
  maxFloorUnlocked,
}) => {
  const [selectedFloor, setSelectedFloor] = useState<number>(maxFloorUnlocked || 1);
  const [difficulty, setDifficulty] = useState<Difficulty>('Normal');
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const menuCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!menuCanvasRef.current) return;

    const canvas = menuCanvasRef.current;
    let width = window.innerWidth;
    let height = window.innerHeight;

    // 1. Setup Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#050505', 0.075);

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 50);
    camera.position.set(0, 0, 5);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 2. Build 3D first-person tunnel geometry
    const tunnelGroup = new THREE.Group();
    scene.add(tunnelGroup);

    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0x161310,
      roughness: 0.9,
      metalness: 0.1,
    });
    const columnMaterial = new THREE.MeshStandardMaterial({
      color: 0x0c0907,
      roughness: 0.95,
      metalness: 0.2,
    });

    for (let i = 0; i < 15; i++) {
      const zPos = -i * 4;

      // Left Wall
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 4), wallMaterial);
      leftWall.position.set(-3, 0, zPos);
      tunnelGroup.add(leftWall);

      // Right Wall
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 4), wallMaterial);
      rightWall.position.set(3, 0, zPos);
      tunnelGroup.add(rightWall);

      // Floor
      const floor = new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 4), wallMaterial);
      floor.position.set(0, -2, zPos);
      tunnelGroup.add(floor);

      // Ceiling
      const ceiling = new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 4), wallMaterial);
      ceiling.position.set(0, 2, zPos);
      tunnelGroup.add(ceiling);

      // Archway Pillars
      const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), columnMaterial);
      leftPillar.position.set(-2.8, 0, zPos);
      tunnelGroup.add(leftPillar);

      const rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), columnMaterial);
      rightPillar.position.set(2.8, 0, zPos);
      tunnelGroup.add(rightPillar);

      // Ceiling Arch Beam
      const archBeam = new THREE.Mesh(new THREE.BoxGeometry(6, 0.25, 0.25), columnMaterial);
      archBeam.position.set(0, 1.8, zPos);
      tunnelGroup.add(archBeam);
    }

    // 3. Add dynamic lighting
    const flashlight = new THREE.SpotLight(0xd2c8b0, 15, 28, Math.PI / 4.2, 0.6, 1);
    flashlight.position.set(0, 0, 5);
    scene.add(flashlight);
    scene.add(flashlight.target);

    // Eerie red warning light flashing deep in the corridor
    const alertLight = new THREE.PointLight(0xff0000, 1.0, 15);
    alertLight.position.set(0, 0.5, -20);
    scene.add(alertLight);

    const ambient = new THREE.AmbientLight(0x0f0c08, 0.12);
    scene.add(ambient);

    // 4. Floating atmospheric dust particles
    const particleCount = 80;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 6;     // x
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4; // y
      positions[i * 3 + 2] = -Math.random() * 40;       // z
    }
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: 0xd2c8b0,
      size: 0.04,
      transparent: true,
      opacity: 0.3,
    });
    const dustParticles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(dustParticles);

    // 5. Mouse tracking interaction for first-person looking
    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth) - 0.5;
      mouseY = (e.clientY / window.innerHeight) - 0.5;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // 6. Handle Resizing
    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    // 7. Animation Loop (Slow head-bobbing walk down corridor)
    let clock = new THREE.Clock();
    let frameId: number;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Camera forward crawl looping every 4 meters
      const speed = 0.45;
      const progress = (elapsed * speed) % 4;
      tunnelGroup.position.z = progress;

      // Natural FPV Head-bobbing translation
      const bobFreq = 1.6;
      const bobAmp = 0.04;
      camera.position.y = Math.sin(elapsed * bobFreq) * bobAmp;
      camera.position.x = Math.cos(elapsed * bobFreq * 0.5) * bobAmp * 0.4;

      // Dynamic look orientation based on mouse positions
      camera.rotation.y += (-mouseX * 0.4 - camera.rotation.y) * 0.06;
      camera.rotation.x += (-mouseY * 0.25 - camera.rotation.x) * 0.06;

      // Sync Spotlight with first person camera orientation and point target
      flashlight.position.copy(camera.position);
      const lookTarget = new THREE.Vector3(0, 0, -10);
      lookTarget.applyQuaternion(camera.quaternion);
      flashlight.target.position.copy(camera.position).add(lookTarget);

      // Flickering light bulb animation
      const flicker = Math.random() < 0.012 ? 0.2 : (1.0 + Math.sin(elapsed * 45) * 0.12);
      flashlight.intensity = 15 * flicker;

      // Pulse red alert light
      alertLight.intensity = (0.5 + Math.sin(elapsed * 3.5) * 0.4);

      // Slowly drift dust particles closer
      const posArray = particleGeometry.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        posArray[i * 3 + 2] += 0.02; // move forward
        if (posArray[i * 3 + 2] > 5) {
          posArray[i * 3 + 2] = -40; // recycle back in distance
        }
      }
      particleGeometry.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Subterranean Telemetry Feedback State
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackCategory, setFeedbackCategory] = useState<'bug' | 'suggestion' | 'horror' | 'custom_floor' | 'other'>('suggestion');
  const [feedbackStatus, setFeedbackStatus] = useState<'idle' | 'transmitting' | 'sent'>('idle');
  const [pastFeedback, setPastFeedback] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('abyssal_feedback_telemetry') || '[]');
    } catch {
      return [];
    }
  });

  // Tab state for Community Center
  const [activeCommunityTab, setActiveCommunityTab] = useState<'contact' | 'vote'>('contact');

  // Interactive Poll Voting state
  const [votes, setVotes] = useState<Record<string, number>>(() => {
    try {
      const stored = localStorage.getItem('abyssal_community_votes');
      return stored ? JSON.parse(stored) : {
        map_lab: 148,
        map_cathedral: 94,
        map_mines: 112,
        entity_phasing: 204,
        entity_chronos: 157,
        entity_liquid: 86
      };
    } catch {
      return {
        map_lab: 148,
        map_cathedral: 94,
        map_mines: 112,
        entity_phasing: 204,
        entity_chronos: 157,
        entity_liquid: 86
      };
    }
  });

  const [hasVoted, setHasVoted] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('abyssal_has_voted') || '{}');
    } catch {
      return {};
    }
  });

  const handleVote = (pollId: string, optionId: string) => {
    const key = `${pollId}_${optionId}`;
    if (hasVoted[pollId]) return;

    horrorAudio.playPuzzleSolvedChime();
    setVotes((prev) => {
      const updated = { ...prev, [key]: (prev[key] || 0) + 1 };
      localStorage.setItem('abyssal_community_votes', JSON.stringify(updated));
      return updated;
    });

    setHasVoted((prev) => {
      const updated = { ...prev, [pollId]: true };
      localStorage.setItem('abyssal_has_voted', JSON.stringify(updated));
      return updated;
    });
  };

  const handleSubmitFeedback = () => {
    if (!feedbackText.trim()) return;
    setFeedbackStatus('transmitting');
    horrorAudio.playGlassCrack();

    setTimeout(() => {
      const newEntry = {
        id: Date.now(),
        category: feedbackCategory,
        text: feedbackText,
        timestamp: new Date().toLocaleDateString(),
      };
      const updated = [newEntry, ...pastFeedback].slice(0, 4); // Keep last 4
      setPastFeedback(updated);
      localStorage.setItem('abyssal_feedback_telemetry', JSON.stringify(updated));
      setFeedbackText('');
      setFeedbackStatus('sent');
      horrorAudio.playPuzzleSolvedChime();

      setTimeout(() => {
        setFeedbackStatus('idle');
      }, 2500);
    }, 1500);
  };

  const handleStart = (floorToStart: number = selectedFloor) => {
    horrorAudio.init();
    onStartGame(floorToStart, difficulty);
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    horrorAudio.setMuted(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030303] font-serif text-[#d2c8b0] select-none overflow-hidden">
      {/* 3D First-Person Hallway Background Canvas */}
      <canvas ref={menuCanvasRef} className="absolute inset-0 z-0 w-full h-full object-cover opacity-75 pointer-events-none" />

      {/* Grain Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#d2c8b0_1px,transparent_1px)] [background-size:32px_32px] opacity-5 pointer-events-none z-0" />

      <div className="relative z-10 max-w-3xl w-full mx-4 bg-[#050505]/85 border border-[#d2c8b0]/15 rounded-sm p-6 md:p-8 backdrop-blur-sm shadow-[0_0_100px_rgba(0,0,0,0.95)] space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Title Header */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-2 bg-[#1a1510] border border-[#d2c8b0]/20 text-[#d2c8b0]/80 px-3 py-1 rounded-sm text-[10px] uppercase font-sans tracking-[0.3em]">
            <Skull className="w-3.5 h-3.5 text-[#8b0000]" />
            Subterranean Survival Simulator
          </div>
          <h1 className="text-3xl md:text-5xl font-bold tracking-[0.25em] text-[#d2c8b0] uppercase drop-shadow-[0_0_20px_rgba(210,200,176,0.1)]">
            ABYSSAL ECHOES
          </h1>
          <p className="text-xs text-[#d2c8b0]/60 max-w-lg mx-auto font-serif italic">
            22 subterranean floors of silent shadow stalkers, darkness sanity decay, and floor rituals.
          </p>
        </div>

        {/* LOBBY INDEX LOGS & SETTINGS ROW */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => {
              horrorAudio.init();
              onOpenBestiary();
            }}
            className="bg-[#120d09] hover:bg-[#1f1710] border border-red-900/50 hover:border-red-500 py-2.5 px-2.5 rounded-sm text-left transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-red-400 group-hover:scale-110 transition" />
              <div className="font-sans font-bold text-[9px] uppercase tracking-wider text-[#d2c8b0]">
                BESTIARY
              </div>
            </div>
            <span className="text-[8px] font-mono text-red-400/70">3D</span>
          </button>

          <button
            type="button"
            onClick={() => {
              horrorAudio.init();
              onOpenItemIndex();
            }}
            className="bg-[#120d09] hover:bg-[#1f1710] border border-amber-900/50 hover:border-amber-500 py-2.5 px-2.5 rounded-sm text-left transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition" />
              <div className="font-sans font-bold text-[9px] uppercase tracking-wider text-[#d2c8b0]">
                ITEM LOG
              </div>
            </div>
            <span className="text-[8px] font-mono text-amber-400/70">GEAR</span>
          </button>

          <button
            type="button"
            onClick={() => {
              horrorAudio.init();
              onOpenJumpscareIndex();
            }}
            className="bg-[#120d09] hover:bg-[#1f1710] border border-rose-900/50 hover:border-rose-500 py-2.5 px-2.5 rounded-sm text-left transition flex items-center justify-between group shadow-[0_0_12px_rgba(225,29,72,0.15)]"
          >
            <div className="flex items-center gap-1.5">
              <Skull className="w-3.5 h-3.5 text-rose-500 group-hover:scale-110 transition animate-pulse" />
              <div className="font-sans font-bold text-[9px] uppercase tracking-wider text-rose-300">
                JUMPSCARES
              </div>
            </div>
            <span className="text-[8px] font-mono text-rose-400/80">INDEX</span>
          </button>

          <button
            type="button"
            onClick={() => {
              horrorAudio.init();
              onOpenUpdateLog();
            }}
            className="bg-[#120d09] hover:bg-[#1f1710] border border-cyan-900/50 hover:border-cyan-500 py-2.5 px-2.5 rounded-sm text-left transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition" />
              <div className="font-sans font-bold text-[9px] uppercase tracking-wider text-[#d2c8b0]">
                UPDATES
              </div>
            </div>
            <span className="text-[8px] font-mono text-cyan-400/70">v2.7</span>
          </button>

          <button
            type="button"
            onClick={() => {
              horrorAudio.init();
              onOpenSettings();
            }}
            className="bg-[#120d09] hover:bg-[#1f1710] border border-[#d2c8b0]/20 hover:border-[#d2c8b0] py-2.5 px-2.5 rounded-sm text-left transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#d2c8b0]/80 group-hover:scale-110 transition" />
              <div className="font-sans font-bold text-[9px] uppercase tracking-wider text-[#d2c8b0]">
                SETTINGS
              </div>
            </div>
            <span className="text-[8px] font-mono text-[#d2c8b0]/50">AUDIO</span>
          </button>
        </div>

        {/* PROTOTYPE DANCE FLOOR & UPGRADES SHOP ROW */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              horrorAudio.init();
              onOpenDanceFloor();
            }}
            className="bg-gradient-to-r from-fuchsia-950/80 via-purple-950/80 to-pink-950/80 hover:from-fuchsia-900 hover:to-pink-900 border border-fuchsia-500/70 p-3.5 rounded-sm text-left transition shadow-[0_0_25px_rgba(217,70,239,0.25)] group flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded bg-fuchsia-900/60 border border-fuchsia-400 text-fuchsia-300 group-hover:scale-110 transition animate-bounce">
                <PartyPopper className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-sans font-black text-xs uppercase tracking-wider text-fuchsia-200">
                    🕺 ENTITY DANCE FLOOR
                  </span>
                  <span className="text-[9px] font-mono bg-fuchsia-500/30 text-fuchsia-300 px-1.5 py-0.2 rounded font-bold uppercase">
                    PROTOTYPE
                  </span>
                </div>
                <p className="text-[10px] text-fuchsia-200/70 font-serif italic mt-0.5">
                  Dance with Entity 1 & the stalkers on a neon 3D disco floor!
                </p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              horrorAudio.init();
              onOpenShop();
            }}
            className="bg-gradient-to-r from-amber-950/80 via-yellow-950/80 to-amber-950/80 hover:from-amber-900 hover:to-yellow-900 border border-amber-500/70 p-3.5 rounded-sm text-left transition shadow-[0_0_25px_rgba(245,158,11,0.25)] group flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded bg-amber-900/60 border border-amber-400 text-amber-300 group-hover:scale-110 transition">
                <Coins className="w-5 h-5 text-yellow-400 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-sans font-black text-xs uppercase tracking-wider text-amber-200">
                    🛒 PERMANENT UPGRADES SHOP
                  </span>
                  <span className="text-[9px] font-mono bg-amber-500/30 text-yellow-300 px-1.5 py-0.2 rounded font-bold uppercase">
                    QUARTERMASTER
                  </span>
                </div>
                <p className="text-[10px] text-amber-200/70 font-serif italic mt-0.5">
                  Buy speed boots, battery capacity, radar & UV overdrive!
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* Game Mode Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
          {/* MULTIPLAYER LOBBY (2-4P) BUTTON */}
          <button
            type="button"
            onClick={() => {
              horrorAudio.init();
              onOpenMultiplayer();
            }}
            className="bg-gradient-to-r from-emerald-950/80 to-amber-950/80 hover:from-emerald-900 hover:to-amber-900 border border-emerald-500/60 p-3.5 rounded-sm text-left transition shadow-[0_0_20px_rgba(16,185,129,0.2)] group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-400 font-sans font-bold text-[11px] uppercase tracking-wider">
                  <Users className="w-4 h-4 text-emerald-400 animate-pulse" />
                  MULTIPLAYER (2-4P)
                </div>
                <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded uppercase">CO-OP</span>
              </div>
              <p className="text-[10px] text-[#d2c8b0]/70 font-serif italic mt-1 leading-snug">
                Local 2P Split-Screen or 2-4P LAN/Room Code with 2 active Stalkers!
              </p>
            </div>
          </button>

          {/* SPEEDRUN PURSUIT MODE BUTTON */}
          <button
            onClick={() => {
              horrorAudio.init();
              onStartSpeedrun();
            }}
            className="bg-gradient-to-r from-amber-950/80 to-red-950/80 hover:from-amber-900 hover:to-red-900 border border-amber-500/60 p-3.5 rounded-sm text-left transition shadow-[0_0_20px_rgba(245,158,11,0.2)] group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-amber-400 font-sans font-bold text-[11px] uppercase tracking-wider">
                  <Flame className="w-4 h-4 text-amber-500 animate-pulse" />
                  SPEEDRUN PURSUIT
                </div>
                <span className="text-[9px] font-mono bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded uppercase">SPEED</span>
              </div>
              <p className="text-[10px] text-[#d2c8b0]/70 font-serif italic mt-1 leading-snug">
                Sprint down hazardous procedural corridors escaping relentless pursuers!
              </p>
            </div>
          </button>

          {/* CONTINUE DESCENT BUTTON */}
          {maxFloorUnlocked > 1 ? (
            <button
              onClick={() => handleStart(maxFloorUnlocked)}
              className="bg-[#1a1510] hover:bg-[#28211a] border border-amber-500/40 p-3.5 rounded-sm text-left transition shadow-[0_0_20px_rgba(245,158,11,0.15)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-1.5 text-amber-400 font-sans font-bold text-[11px] uppercase tracking-wider">
                  <Play className="w-4 h-4 fill-amber-400" />
                  RESUME FLOOR {maxFloorUnlocked}
                </div>
                <p className="text-[10px] text-[#d2c8b0]/70 font-serif italic mt-1 leading-snug">
                  Jump to your deepest unlocked Sector {maxFloorUnlocked} floor.
                </p>
              </div>
            </button>
          ) : (
            <div className="bg-[#1a1510]/40 border border-[#d2c8b0]/10 p-3.5 rounded-sm text-left text-[10px] font-serif text-[#d2c8b0]/60 italic flex flex-col justify-center">
              <span>🎮 Classic 20-Floor Survival Mode: Complete quests & evade 20 distinct stalkers.</span>
            </div>
          )}
        </div>

        {/* Survival Rules & Mechanics Banner */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-[#1a1510]/60 border border-[#d2c8b0]/10 p-4 rounded-sm">
          <div className="space-y-1">
            <div className="text-[#d2c8b0] font-bold font-sans text-[11px] tracking-wider uppercase flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-amber-600" />
              Silent Stalkers
            </div>
            <p className="text-[11px] text-[#d2c8b0]/60 leading-relaxed font-serif">
              Monsters emit zero footsteps. Watch for shadow silhouettes and radio static spikes.
            </p>
          </div>
          <div className="space-y-1">
            <div className="text-red-600 font-bold font-sans text-[11px] tracking-wider uppercase flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-[#8b0000]" />
              Sanity & Darkness
            </div>
            <p className="text-[11px] text-[#d2c8b0]/60 leading-relaxed font-serif">
              Total darkness rapidly drains sanity. Below 30%, dark red claustrophobic fog engulfs vision.
            </p>
          </div>
          <div className="space-y-1">
            <div className="text-[#d2c8b0] font-bold font-sans text-[11px] tracking-wider uppercase flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Floor Rituals
            </div>
            <p className="text-[11px] text-[#d2c8b0]/60 leading-relaxed font-serif">
              Complete both required quests on each floor to energize the descent elevator gate.
            </p>
          </div>
        </div>

        {/* SUBTERRANEAN SIGNAL TELEMETRY FEEDBACK PANEL */}
        <div className="bg-[#0b0907] border border-[#d2c8b0]/15 p-4 rounded-sm space-y-3.5 relative">
          <div className="flex items-center justify-between border-b border-[#d2c8b0]/10 pb-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => { setActiveCommunityTab('contact'); horrorAudio.playGlassCrack(); }}
                className={`flex items-center gap-1.5 pb-2 border-b-2 text-[10px] font-bold font-sans tracking-wider uppercase transition ${
                  activeCommunityTab === 'contact'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-[#d2c8b0]/40 hover:text-[#d2c8b0]/80'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                COMMUNITY FEEDBACK & BLUEPRINTS
              </button>
              <button
                type="button"
                onClick={() => { setActiveCommunityTab('vote'); horrorAudio.playGlassCrack(); }}
                className={`flex items-center gap-1.5 pb-2 border-b-2 text-[10px] font-bold font-sans tracking-wider uppercase transition ${
                  activeCommunityTab === 'vote'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-[#d2c8b0]/40 hover:text-[#d2c8b0]/80'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                EXPANSION POLLS
              </button>
            </div>
            <span className="text-[8px] font-mono text-[#d2c8b0]/40 uppercase tracking-widest hidden sm:inline">
              Abyssal Mainframe Link Active
            </span>
          </div>

          {activeCommunityTab === 'contact' ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {/* Left Inputs */}
              <div className="md:col-span-3 space-y-2">
                <div className="relative">
                  <textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder={
                      feedbackCategory === 'custom_floor'
                        ? "Draft your custom floor design! Specify details like custom floor theme, unique floor mechanic, special wall patterns, static density, and items..."
                        : "Scream your suggestions, encounter bug logs, or horror advice into the void..."
                    }
                    disabled={feedbackStatus !== 'idle'}
                    className="w-full h-16 p-2 bg-[#120e0a] border border-[#d2c8b0]/20 rounded-sm text-xs font-serif italic text-[#d2c8b0] placeholder-[#d2c8b0]/30 focus:outline-none focus:border-amber-500/50 resize-none disabled:opacity-50"
                    maxLength={250}
                  />
                  <span className="absolute bottom-1 right-2 text-[8px] font-mono text-[#d2c8b0]/30">
                    {feedbackText.length}/250
                  </span>
                </div>

                {/* Category selector */}
                <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-mono">
                  <span className="text-[#d2c8b0]/40">CATEGORY:</span>
                  {(['bug', 'suggestion', 'horror', 'custom_floor', 'other'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFeedbackCategory(cat)}
                      disabled={feedbackStatus !== 'idle'}
                      className={`px-2 py-0.5 border rounded-xs uppercase tracking-wider transition ${
                        feedbackCategory === cat
                          ? 'bg-amber-950/60 border-amber-500/50 text-amber-400'
                          : 'bg-transparent border-[#d2c8b0]/10 text-[#d2c8b0]/40 hover:text-[#d2c8b0]'
                      }`}
                    >
                      {cat === 'bug'
                        ? '🐛 Bug'
                        : cat === 'suggestion'
                        ? '💡 Idea'
                        : cat === 'horror'
                        ? '💀 Dread'
                        : cat === 'custom_floor'
                        ? '🧱 Floor Design'
                        : '⚙️ Other'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Action / Status */}
              <div className="md:col-span-1 flex flex-col justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSubmitFeedback}
                  disabled={feedbackStatus !== 'idle' || !feedbackText.trim()}
                  className={`w-full py-2 rounded-sm border text-[10px] font-sans font-bold tracking-widest uppercase transition flex items-center justify-center gap-1.5 shrink-0 ${
                    feedbackStatus === 'idle' && feedbackText.trim()
                      ? 'bg-[#1a1510] hover:bg-[#28211a] border-amber-500/40 text-amber-200 cursor-pointer shadow-md'
                      : 'bg-[#120e0a] border-[#d2c8b0]/10 text-[#d2c8b0]/30 cursor-not-allowed'
                  }`}
                >
                  {feedbackStatus === 'idle' && (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Uplink</span>
                    </>
                  )}
                  {feedbackStatus === 'transmitting' && (
                    <span className="animate-pulse text-amber-400">TRANSMITTING...</span>
                  )}
                  {feedbackStatus === 'sent' && (
                    <span className="text-emerald-400 font-bold">SUCCESSFUL!</span>
                  )}
                </button>

                <div className="flex-1 bg-[#120e0a]/40 border border-[#d2c8b0]/5 rounded-sm p-1.5 overflow-hidden text-[8px] font-mono text-[#d2c8b0]/40">
                  <span className="block uppercase text-[7px] text-amber-500/60 font-bold mb-0.5">TELEMETRY ARCHIVE:</span>
                  {pastFeedback.length === 0 ? (
                    <span className="italic text-[8px]">No previous signals sent.</span>
                  ) : (
                    <div className="space-y-1 h-8 overflow-y-auto custom-scrollbar text-[8px]">
                      {pastFeedback.map((pf) => (
                        <div key={pf.id} className="truncate border-b border-[#d2c8b0]/5 pb-0.5 text-[8px]">
                          [{pf.timestamp}] <span className="text-amber-400 font-bold uppercase">{pf.category}</span>: "{pf.text}"
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Poll 1: Next Expansion Map */}
              <div className="bg-[#120e0a] border border-[#d2c8b0]/10 p-3 rounded-sm space-y-2.5">
                <h4 className="text-[10px] font-bold uppercase text-amber-400 font-sans tracking-wide flex justify-between items-center">
                  <span>🗺️ CHOOSE NEXT SECTOR ENVIROMENT</span>
                  <span className="text-[8px] text-[#d2c8b0]/50 lowercase">
                    {hasVoted['map'] ? 'vote registered' : '1 vote available'}
                  </span>
                </h4>
                <div className="space-y-2">
                  {[
                    { id: 'lab', label: '🔬 Shattered Sector Laboratories' },
                    { id: 'cathedral', label: '⛪ Corrupted Void Sanctuary' },
                    { id: 'mines', label: '🕳️ Abyssal Depths Mine shafts' },
                  ].map((option) => {
                    const optionVotes = votes[`map_${option.id}`] || 0;
                    const totalVotes = (votes.map_lab || 0) + (votes.map_cathedral || 0) + (votes.map_mines || 0);
                    const percent = totalVotes > 0 ? Math.round((optionVotes / totalVotes) * 100) : 0;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => handleVote('map', option.id)}
                        disabled={hasVoted['map']}
                        className={`w-full text-left relative overflow-hidden p-2 border rounded-sm transition flex flex-col justify-center ${
                          hasVoted['map']
                            ? 'bg-transparent border-[#d2c8b0]/10 text-[#d2c8b0]/70'
                            : 'bg-[#18130e] hover:bg-[#251d16] border-amber-500/20 text-[#d2c8b0] cursor-pointer'
                        }`}
                      >
                        {/* Vote Percent Bar background */}
                        <div
                          className="absolute left-0 top-0 bottom-0 bg-amber-500/5 transition-all duration-1000"
                          style={{ width: `${percent}%` }}
                        />
                        <div className="relative z-10 flex justify-between items-center w-full font-mono text-[9px] uppercase">
                          <span className="font-serif italic text-[10px] lowercase first-letter:uppercase">{option.label}</span>
                          <span className="font-sans font-bold text-amber-400">
                            {optionVotes} ({percent}%)
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Poll 2: Next Entity Encounter */}
              <div className="bg-[#120e0a] border border-[#d2c8b0]/10 p-3 rounded-sm space-y-2.5">
                <h4 className="text-[10px] font-bold uppercase text-amber-400 font-sans tracking-wide flex justify-between items-center">
                  <span>💀 DECREE THE NEXT STALKING ENTITY</span>
                  <span className="text-[8px] text-[#d2c8b0]/50 lowercase">
                    {hasVoted['entity'] ? 'vote registered' : '1 vote available'}
                  </span>
                </h4>
                <div className="space-y-2">
                  {[
                    { id: 'phasing', label: '👻 Phasing Quantum Specter' },
                    { id: 'chronos', label: '⏳ Chrono-Anomaly Time Demon' },
                    { id: 'liquid', label: '🧪 Sentient Biomass Sludge' },
                  ].map((option) => {
                    const optionVotes = votes[`entity_${option.id}`] || 0;
                    const totalVotes = (votes.entity_phasing || 0) + (votes.entity_chronos || 0) + (votes.entity_liquid || 0);
                    const percent = totalVotes > 0 ? Math.round((optionVotes / totalVotes) * 100) : 0;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => handleVote('entity', option.id)}
                        disabled={hasVoted['entity']}
                        className={`w-full text-left relative overflow-hidden p-2 border rounded-sm transition flex flex-col justify-center ${
                          hasVoted['entity']
                            ? 'bg-transparent border-[#d2c8b0]/10 text-[#d2c8b0]/70'
                            : 'bg-[#18130e] hover:bg-[#251d16] border-amber-500/20 text-[#d2c8b0] cursor-pointer'
                        }`}
                      >
                        {/* Vote Percent Bar background */}
                        <div
                          className="absolute left-0 top-0 bottom-0 bg-red-950/20 transition-all duration-1000"
                          style={{ width: `${percent}%` }}
                        />
                        <div className="relative z-10 flex justify-between items-center w-full font-mono text-[9px] uppercase">
                          <span className="font-serif italic text-[10px] lowercase first-letter:uppercase">{option.label}</span>
                          <span className="font-sans font-bold text-red-400">
                            {optionVotes} ({percent}%)
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Threat Assessment Level (Difficulty) */}
        <div className="space-y-2">
          <label className="text-[10px] uppercase font-sans tracking-[0.25em] text-[#d2c8b0]/50 font-semibold">Select Threat Assessment Level</label>
          <div className="grid grid-cols-3 gap-3">
            {(['Normal', 'Nightmare', 'Abyssal'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`py-3 px-3 rounded-sm border text-xs font-serif transition flex flex-col items-center gap-1 ${
                  difficulty === d
                    ? 'border-[#d2c8b0] bg-[#1a1510] text-[#d2c8b0] shadow-[0_0_15px_rgba(210,200,176,0.1)]'
                    : 'border-[#d2c8b0]/15 bg-[#1a1510]/40 text-[#d2c8b0]/50 hover:text-[#d2c8b0] hover:border-[#d2c8b0]/30'
                }`}
              >
                <span className="font-bold tracking-wider">{d}</span>
                <span className="text-[10px] text-[#d2c8b0]/40 font-sans">
                  {d === 'Normal' && 'Standard sanity & stalkers'}
                  {d === 'Nightmare' && '2x Faster darkness decay'}
                  {d === 'Abyssal' && '3x Stalkers & instant panic'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Floor Selector (1 to 20) */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs">
            <label className="text-[10px] uppercase font-sans tracking-[0.25em] text-[#d2c8b0]/50 font-semibold">Select Starting Sector</label>
            <span className="text-amber-500 font-mono text-xs font-bold">Floor {selectedFloor} / 20</span>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {Array.from({ length: 20 }, (_, i) => i + 1).map((fNum) => {
              const isUnlocked = fNum <= maxFloorUnlocked || fNum === 1;
              const isSelected = selectedFloor === fNum;

              return (
                <button
                  key={fNum}
                  disabled={!isUnlocked}
                  onClick={() => setSelectedFloor(fNum)}
                  className={`h-10 rounded-sm border font-mono text-xs transition ${
                    isSelected
                      ? 'border-[#d2c8b0] bg-[#1a1510] text-[#d2c8b0] font-bold shadow-[0_0_10px_rgba(210,200,176,0.2)]'
                      : isUnlocked
                      ? 'border-[#d2c8b0]/15 bg-[#1a1510]/60 text-[#d2c8b0]/70 hover:border-[#d2c8b0]/40'
                      : 'border-transparent bg-[#1a1510]/10 text-[#d2c8b0]/20 cursor-not-allowed'
                  }`}
                >
                  {fNum}
                </button>
              );
            })}
          </div>
        </div>

        {/* Settings Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-[#d2c8b0]/10 text-xs">
          {/* Sensitivity */}
          <div className="flex items-center gap-3 w-full sm:w-auto font-sans text-[11px] tracking-wider uppercase text-[#d2c8b0]/60">
            <span className="shrink-0">Sensitivity:</span>
            <input
              type="range"
              min="0.4"
              max="2.5"
              step="0.1"
              value={mouseSensitivity}
              onChange={(e) => onUpdateSensitivity(parseFloat(e.target.value))}
              className="accent-[#8b0000] w-32 cursor-pointer"
            />
            <span className="text-[#d2c8b0] font-mono">{mouseSensitivity.toFixed(1)}x</span>
          </div>

          {/* Audio Mute */}
          <button
            onClick={toggleMute}
            className="flex items-center gap-2 bg-[#1a1510] hover:bg-[#28211a] border border-[#d2c8b0]/20 px-3.5 py-1.5 rounded-sm text-[#d2c8b0] font-sans text-[11px] tracking-wider uppercase transition"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-[#8b0000]" /> : <Volume2 className="w-4 h-4 text-amber-500" />}
            <span>{isMuted ? 'Audio Muted' : 'Audio Active'}</span>
          </button>
        </div>

        {/* Start / Descent Button */}
        <button
          onClick={() => handleStart(selectedFloor)}
          className="w-full bg-[#8b0000] hover:bg-red-800 text-[#d2c8b0] font-sans font-bold text-sm md:text-base py-4 rounded-sm border border-red-900 shadow-[0_0_30px_rgba(139,0,0,0.5)] tracking-[0.25em] uppercase transition transform hover:scale-[1.005] active:scale-95"
        >
          START CLASSIC DESCENT AT FLOOR {selectedFloor}
        </button>
      </div>
    </div>
  );
};


import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles, Music, PartyPopper, Zap, Disc, Volume2, X, RefreshCw, Flame, Users, User, Swords, Award } from 'lucide-react';
import { MonsterType } from '../types';
import { createMonsterMesh } from '../game/MonsterMeshes';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface EntityDanceFloorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export type DanceMove = 'DISCO' | 'FLOSS' | 'ROBOT' | 'MOONWALK' | 'BREAKDANCE' | 'SPIN' | 'TWERK' | 'MACARENA' | 'VOGUE' | 'HEADBANG' | 'SHUFFLE' | 'GANGNAM';
export type MusicTrack = 'DISCO' | 'SYNTHWAVE' | 'TRAP';
export type DanceMode = 'CREW' | 'SOLO' | 'SHOWDOWN';

const DANCING_ENTITIES: Array<{ type: MonsterType; name: string; move: DanceMove; color: string }> = [
  { type: 'SILENT_LURKER', name: 'Entity 1: Hollow Stalker', move: 'FLOSS', color: '#38bdf8' },
  { type: 'OCULUS_CHASER', name: 'Eye-Gouger Revenant', move: 'DISCO', color: '#f43f5e' },
  { type: 'DREAD_LURKER', name: 'Dread Incubus', move: 'ROBOT', color: '#a855f7' },
  { type: 'NIGHTMARE_BANSHEE', name: 'Ember Banshee', move: 'BREAKDANCE', color: '#f97316' },
  { type: 'SIGHTLESS_SCREAMER', name: 'Void Phantom', move: 'MOONWALK', color: '#eab308' },
  { type: 'BLIND_STALKER', name: 'Gargoyle Sentinel', move: 'TWERK', color: '#a855f7' },
  { type: 'SHADE_OF_DARKNESS', name: 'Singularity Core', move: 'SPIN', color: '#38bdf8' },
  { type: 'CRAWLING_WRAITH', name: 'Arachnid Crawler', move: 'MACARENA', color: '#22c55e' },
  { type: 'MIRAGE_DOPPELGANGER', name: 'Prismatic Phantom', move: 'VOGUE', color: '#ec4899' },
  { type: 'WEEPING_EXECUTIONER', name: 'Porcelain Mannequin', move: 'HEADBANG', color: '#94a3b8' },
  { type: 'BLOOD_SIREN', name: 'Crimson Siren', move: 'SHUFFLE', color: '#ef4444' },
  { type: 'SOUL_REAPER', name: 'Lich Reaper', move: 'GANGNAM', color: '#6366f1' },
  { type: 'APEX_NIGHTMARE', name: 'Lord of the Abyss', move: 'DISCO', color: '#f59e0b' },
];

export const EntityDanceFloorModal: React.FC<EntityDanceFloorModalProps> = ({ isOpen, onClose }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeMove, setActiveMove] = useState<DanceMove>('DISCO');
  const [danceScore, setDanceScore] = useState<number>(0);
  const [comboCount, setComboCount] = useState<number>(1);

  const [activeTrack, setActiveTrack] = useState<MusicTrack>('DISCO');
  const [activeMode, setActiveMode] = useState<DanceMode>('CREW');
  const [soloIndex, setSoloIndex] = useState<number>(0);
  const [showdownA, setShowdownA] = useState<number>(0);
  const [showdownB, setShowdownB] = useState<number>(3);
  const [showdownWinner, setShowdownWinner] = useState<string | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const meshesRef = useRef<Map<string, THREE.Group>>(new Map());

  useEffect(() => {
    if (!isOpen || !canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 800;
    const height = containerRef.current.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#030308');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 50);
    if (activeMode === 'SOLO') {
      camera.position.set(0, 2.0, 4.5);
      camera.lookAt(0, 1.2, 0);
    } else if (activeMode === 'SHOWDOWN') {
      camera.position.set(0, 2.2, 5.5);
      camera.lookAt(0, 1.0, 0);
    } else {
      camera.position.set(0, 3.2, 7.5);
      camera.lookAt(0, 1.2, 0);
    }

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    // Disco Floor Grid
    const floorGeo = new THREE.PlaneGeometry(12, 12, 12, 12);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111122,
      roughness: 0.2,
      metalness: 0.8,
      wireframe: true,
      emissive: activeTrack === 'TRAP' ? 0x440011 : activeTrack === 'SYNTHWAVE' ? 0x003355 : 0x220044,
      emissiveIntensity: 0.6,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    scene.add(floorMesh);

    // Disco Ball
    const discoBallGeo = new THREE.SphereGeometry(0.8, 16, 16);
    const discoBallMat = new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      metalness: 1.0,
      roughness: 0.0,
      wireframe: true,
    });
    const discoBall = new THREE.Mesh(discoBallGeo, discoBallMat);
    discoBall.position.set(0, 4.5, 0);
    scene.add(discoBall);

    // Spotlights
    const spotRed = new THREE.SpotLight(0xff0055, 6, 20, Math.PI / 4, 0.5);
    spotRed.position.set(-3, 5, 2);
    scene.add(spotRed);

    const spotCyan = new THREE.SpotLight(0x00f0ff, 6, 20, Math.PI / 4, 0.5);
    spotCyan.position.set(3, 5, 2);
    scene.add(spotCyan);

    const spotYellow = new THREE.SpotLight(0xffe600, 6, 20, Math.PI / 4, 0.5);
    spotYellow.position.set(0, 5, -2);
    scene.add(spotYellow);

    horrorAudio.playDanceTrack(activeTrack);

    // Spawn Dancing Entities depending on mode
    meshesRef.current.clear();

    if (activeMode === 'SOLO') {
      const ent = DANCING_ENTITIES[soloIndex] || DANCING_ENTITIES[0];
      const mesh = createMonsterMesh(ent.type);
      mesh.position.set(0, 0, 0);
      mesh.scale.set(1.2, 1.2, 1.2);
      scene.add(mesh);
      meshesRef.current.set(ent.type, mesh);
    } else if (activeMode === 'SHOWDOWN') {
      const entA = DANCING_ENTITIES[showdownA] || DANCING_ENTITIES[0];
      const entB = DANCING_ENTITIES[showdownB] || DANCING_ENTITIES[1];

      const meshA = createMonsterMesh(entA.type);
      meshA.position.set(-1.8, 0, 0);
      meshA.rotation.y = Math.PI / 4;
      scene.add(meshA);
      meshesRef.current.set(entA.type, meshA);

      const meshB = createMonsterMesh(entB.type);
      meshB.position.set(1.8, 0, 0);
      meshB.rotation.y = -Math.PI / 4;
      scene.add(meshB);
      meshesRef.current.set(entB.type, meshB);
    } else {
      // FULL CREW
      DANCING_ENTITIES.forEach((ent, idx) => {
        const mesh = createMonsterMesh(ent.type);
        const isFrontRow = idx % 2 === 0;
        const angle = (Math.floor(idx / 2) / Math.ceil(DANCING_ENTITIES.length / 2)) * Math.PI - Math.PI / 2;
        const radius = isFrontRow ? 2.8 : 4.2;
        const posX = Math.sin(angle) * radius;
        const posZ = Math.cos(angle) * (radius * 0.5) - (isFrontRow ? 0.2 : 1.2);

        mesh.position.set(posX, 0, posZ);
        scene.add(mesh);
        meshesRef.current.set(ent.type, mesh);
      });
    }

    let animFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      discoBall.rotation.y = elapsedTime * 1.5;
      spotRed.position.x = Math.sin(elapsedTime * 3) * 4;
      spotCyan.position.z = Math.cos(elapsedTime * 2.5) * 4;

      meshesRef.current.forEach((group) => {
        const move = activeMove;

        if (move === 'FLOSS') {
          group.position.y = Math.abs(Math.sin(elapsedTime * 8)) * 0.15;
          group.rotation.y = Math.sin(elapsedTime * 5) * 0.4;
          group.rotation.z = Math.cos(elapsedTime * 5) * 0.15;
        } else if (move === 'DISCO') {
          group.position.y = Math.abs(Math.sin(elapsedTime * 6)) * 0.3;
          group.rotation.y = elapsedTime * 2;
        } else if (move === 'ROBOT') {
          group.position.y = Math.floor(Math.sin(elapsedTime * 6) * 4) * 0.05;
          group.rotation.y = Math.floor(Math.sin(elapsedTime * 4) * 3) * 0.3;
        } else if (move === 'MOONWALK') {
          group.position.z = Math.sin(elapsedTime * 2) * 1.5;
        } else if (move === 'BREAKDANCE') {
          group.rotation.z = elapsedTime * 4;
          group.position.y = 0.5 + Math.sin(elapsedTime * 6) * 0.3;
        } else if (move === 'SPIN') {
          group.rotation.y = elapsedTime * 6;
          group.position.y = Math.abs(Math.sin(elapsedTime * 8)) * 0.4;
        } else if (move === 'TWERK') {
          group.rotation.x = Math.sin(elapsedTime * 12) * 0.35;
          group.position.y = Math.abs(Math.sin(elapsedTime * 12)) * 0.2;
        } else if (move === 'MACARENA') {
          group.rotation.y = Math.floor(elapsedTime * 1.5) * (Math.PI / 2);
          group.position.y = Math.abs(Math.sin(elapsedTime * 6)) * 0.1;
        } else if (move === 'VOGUE') {
          group.rotation.z = Math.floor(Math.sin(elapsedTime * 4) * 2) * 0.25;
          group.position.y = 0.1;
        } else if (move === 'HEADBANG') {
          group.rotation.x = Math.sin(elapsedTime * 14) * 0.45;
          group.position.y = Math.abs(Math.sin(elapsedTime * 14)) * 0.15;
        } else if (move === 'SHUFFLE') {
          group.rotation.y = Math.sin(elapsedTime * 8) * 0.2;
          group.position.y = Math.abs(Math.sin(elapsedTime * 10)) * 0.25;
        } else if (move === 'GANGNAM') {
          group.position.y = Math.abs(Math.sin(elapsedTime * 8)) * 0.35;
          group.rotation.z = Math.sin(elapsedTime * 8) * 0.15;
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    // Start Dance Track with active entity instrument set
    const leadEntity = activeMode === 'SOLO'
      ? DANCING_ENTITIES[soloIndex]?.type
      : (activeMode === 'SHOWDOWN' ? DANCING_ENTITIES[showdownA]?.type : DANCING_ENTITIES[0]?.type);

    horrorAudio.playDanceTrack(activeTrack, leadEntity);

    return () => {
      cancelAnimationFrame(animFrameId);
      horrorAudio.stopFunkyDiscoMusic();
      renderer.dispose();
    };
  }, [isOpen, activeMove, activeTrack, activeMode, soloIndex, showdownA, showdownB]);

  if (!isOpen) return null;

  const handleExecuteDanceMove = (move: DanceMove) => {
    setActiveMove(move);
    horrorAudio.playItemInteract();
    setDanceScore((s) => s + 150 * comboCount);
    setComboCount((c) => Math.min(10, c + 1));
  };

  const handleTrackChange = (track: MusicTrack) => {
    setActiveTrack(track);
    const leadEntity = activeMode === 'SOLO'
      ? DANCING_ENTITIES[soloIndex]?.type
      : (activeMode === 'SHOWDOWN' ? DANCING_ENTITIES[showdownA]?.type : DANCING_ENTITIES[0]?.type);
    horrorAudio.playDanceTrack(track, leadEntity);
  };

  const handleJudgesVote = () => {
    const winnerIdx = Math.random() > 0.5 ? showdownA : showdownB;
    const winnerName = DANCING_ENTITIES[winnerIdx].name;
    setShowdownWinner(winnerName);
    horrorAudio.playItemInteract();
    setDanceScore((s) => s + 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#030308]/95 backdrop-blur-md flex items-center justify-center p-3 md:p-6 font-sans select-none overflow-hidden">
      <div className="relative w-full max-w-5xl bg-[#09090f] border-2 border-fuchsia-500/60 rounded-xl shadow-[0_0_80px_rgba(217,70,239,0.3)] flex flex-col max-h-[95vh] overflow-hidden">
        {/* HEADER BAR */}
        <div className="flex flex-wrap items-center justify-between bg-[#12091c] border-b border-fuchsia-500/40 p-3.5 md:p-5 gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-fuchsia-950 border border-fuchsia-500 text-fuchsia-400 animate-bounce">
              <PartyPopper className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-fuchsia-400 bg-fuchsia-950/80 px-2 py-0.5 rounded border border-fuchsia-500/40">
                  PARTY STAGE
                </span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/40">
                  {activeTrack} TRACK ACTIVE
                </span>
              </div>
              <h2 className="text-lg md:text-2xl font-black text-white tracking-wider uppercase mt-0.5 flex items-center gap-2">
                🕺 ENTITY DANCE FLOOR & SHOWDOWN
              </h2>
            </div>
          </div>

          {/* MODE SELECTOR */}
          <div className="flex items-center gap-1.5 bg-black/70 p-1.5 rounded-lg border border-fuchsia-500/30">
            <button
              onClick={() => { setActiveMode('CREW'); setShowdownWinner(null); }}
              className={`px-3 py-1.5 rounded text-xs font-bold uppercase flex items-center gap-1.5 transition cursor-pointer ${
                activeMode === 'CREW' ? 'bg-fuchsia-600 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> CREW RAVE
            </button>
            <button
              onClick={() => { setActiveMode('SOLO'); setShowdownWinner(null); }}
              className={`px-3 py-1.5 rounded text-xs font-bold uppercase flex items-center gap-1.5 transition cursor-pointer ${
                activeMode === 'SOLO' ? 'bg-cyan-600 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" /> SOLO SPOTLIGHT
            </button>
            <button
              onClick={() => { setActiveMode('SHOWDOWN'); setShowdownWinner(null); }}
              className={`px-3 py-1.5 rounded text-xs font-bold uppercase flex items-center gap-1.5 transition cursor-pointer ${
                activeMode === 'SHOWDOWN' ? 'bg-amber-600 text-white shadow animate-pulse' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" /> 1V1 SHOWDOWN
            </button>
          </div>

          {/* DANCE SCORE HUD */}
          <div className="hidden sm:flex items-center gap-4 bg-black/60 border border-fuchsia-500/30 p-2 px-4 rounded-lg">
            <div className="text-center">
              <span className="text-[9px] font-mono text-fuchsia-400 uppercase tracking-widest block">DANCE SCORE</span>
              <span className="text-lg font-mono font-black text-yellow-300">{danceScore} PTS</span>
            </div>
            <div className="text-center border-l border-fuchsia-500/30 pl-3">
              <span className="text-[9px] font-mono text-cyan-400 uppercase tracking-widest block">COMBO</span>
              <span className="text-lg font-mono font-black text-cyan-300">{comboCount}x</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white hover:border-red-500 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3D DANCE FLOOR CANVAS CONTAINER */}
        <div ref={containerRef} className="relative flex-1 min-h-[340px] bg-black overflow-hidden">
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* MODE SPECIFIC OVERLAYS */}
          {activeMode === 'SOLO' && (
            <div className="absolute top-4 left-4 bg-black/85 border border-cyan-500/60 p-2.5 rounded-lg backdrop-blur flex items-center gap-3">
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase">SOLO DANCER:</span>
              <select
                value={soloIndex}
                onChange={(e) => setSoloIndex(Number(e.target.value))}
                className="bg-zinc-900 border border-cyan-500/40 text-white text-xs rounded px-2.5 py-1 font-bold cursor-pointer focus:outline-none"
              >
                {DANCING_ENTITIES.map((ent, i) => (
                  <option key={i} value={i}>
                    {ent.name} ({ent.move})
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeMode === 'SHOWDOWN' && (
            <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-auto bg-black/85 border border-amber-500/60 p-2.5 rounded-lg backdrop-blur">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-red-400 uppercase">RED CORNER:</span>
                <select
                  value={showdownA}
                  onChange={(e) => setShowdownA(Number(e.target.value))}
                  className="bg-zinc-900 border border-red-500/40 text-white text-xs rounded px-2 py-1 font-bold cursor-pointer"
                >
                  {DANCING_ENTITIES.map((ent, i) => (
                    <option key={i} value={i}>{ent.name}</option>
                  ))}
                </select>
              </div>

              <div className="text-center">
                <span className="text-sm font-black text-amber-400 tracking-widest block">VS</span>
                <button
                  onClick={handleJudgesVote}
                  className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-black font-black text-xs tracking-wider uppercase transition shadow cursor-pointer mt-0.5"
                >
                  🏆 JUDGES VERDICT
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-blue-400 uppercase">BLUE CORNER:</span>
                <select
                  value={showdownB}
                  onChange={(e) => setShowdownB(Number(e.target.value))}
                  className="bg-zinc-900 border border-blue-500/40 text-white text-xs rounded px-2 py-1 font-bold cursor-pointer"
                >
                  {DANCING_ENTITIES.map((ent, i) => (
                    <option key={i} value={i}>{ent.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {showdownWinner && activeMode === 'SHOWDOWN' && (
            <div className="absolute inset-x-0 top-20 mx-auto w-max bg-amber-950/90 border-2 border-amber-400 p-3.5 rounded-xl shadow-[0_0_50px_rgba(245,158,11,0.8)] text-center animate-bounce">
              <span className="text-xs font-mono font-bold text-amber-300 uppercase block">👑 SHOWDOWN CHAMPION</span>
              <h3 className="text-lg font-black text-white uppercase mt-0.5">{showdownWinner}</h3>
            </div>
          )}
        </div>

        {/* CONTROLLER FOOTER */}
        <div className="bg-[#0e0a14] border-t border-fuchsia-500/40 p-3.5 md:p-5 space-y-3">
          {/* MUSIC TRACK SELECTOR */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-black/50 p-2 rounded-lg border border-fuchsia-500/20">
            <span className="text-xs font-mono font-bold text-fuchsia-300 uppercase tracking-widest flex items-center gap-2">
              <Music className="w-4 h-4 text-fuchsia-400" /> MUSIC TRACK:
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleTrackChange('DISCO')}
                className={`px-3 py-1 rounded text-xs font-bold uppercase transition cursor-pointer ${
                  activeTrack === 'DISCO' ? 'bg-fuchsia-600 text-white shadow' : 'bg-zinc-900 text-zinc-400 hover:text-white'
                }`}
              >
                🪩 FUNKY DISCO (124 BPM)
              </button>
              <button
                onClick={() => handleTrackChange('SYNTHWAVE')}
                className={`px-3 py-1 rounded text-xs font-bold uppercase transition cursor-pointer ${
                  activeTrack === 'SYNTHWAVE' ? 'bg-cyan-600 text-white shadow' : 'bg-zinc-900 text-zinc-400 hover:text-white'
                }`}
              >
                ⚡ CYBER SYNTHWAVE (118 BPM)
              </button>
              <button
                onClick={() => handleTrackChange('TRAP')}
                className={`px-3 py-1 rounded text-xs font-bold uppercase transition cursor-pointer ${
                  activeTrack === 'TRAP' ? 'bg-red-600 text-white shadow' : 'bg-zinc-900 text-zinc-400 hover:text-white'
                }`}
              >
                🔥 HORROR TRAP (140 BPM)
              </button>
            </div>
          </div>

          {/* DANCE MOVES GRID */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold text-fuchsia-300 uppercase tracking-widest flex items-center gap-2">
                <Disc className="w-3.5 h-3.5 text-fuchsia-400" /> CHOOSE DANCE MOVE:
              </span>
              <span className="text-xs font-mono text-amber-400 font-bold">
                ACTIVE MOVE: <span className="text-white uppercase">{activeMove}</span>
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {(['DISCO', 'FLOSS', 'ROBOT', 'MOONWALK', 'BREAKDANCE', 'SPIN', 'TWERK', 'MACARENA', 'VOGUE', 'HEADBANG', 'SHUFFLE', 'GANGNAM'] as DanceMove[]).map((move) => (
                <button
                  key={move}
                  onClick={() => handleExecuteDanceMove(move)}
                  className={`p-2 rounded font-mono font-bold text-xs uppercase tracking-wider transition border cursor-pointer ${
                    activeMove === move
                      ? 'bg-fuchsia-600 border-fuchsia-300 text-white shadow-[0_0_15px_rgba(217,70,239,0.8)] scale-105'
                      : 'bg-zinc-950/80 border-fuchsia-500/30 text-fuchsia-300 hover:bg-fuchsia-950/60 hover:border-fuchsia-400'
                  }`}
                >
                  {move}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

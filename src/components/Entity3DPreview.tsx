import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { MonsterType } from '../types';
import { createMonsterMesh } from '../game/MonsterMeshes';
import { horrorAudio } from '../audio/HorrorAudioEngine';
import { Zap, Skull, Volume2 } from 'lucide-react';

interface Entity3DPreviewProps {
  type: MonsterType;
  name: string;
}

export const Entity3DPreview: React.FC<Entity3DPreviewProps> = ({ type, name }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isJumpscaring, setIsJumpscaring] = useState<boolean>(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const monsterGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 300;
    const height = 200;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050508');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 20);
    camera.position.set(0, 1.3, 3.2);
    camera.lookAt(0, 1.2, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    // Ambient & Red Spotlight
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const redSpot = new THREE.SpotLight(0xff2222, 4, 10, Math.PI / 4, 0.5);
    redSpot.position.set(1.5, 3, 2);
    scene.add(redSpot);

    const cyanSpot = new THREE.SpotLight(0x0284c7, 3, 10, Math.PI / 4, 0.5);
    cyanSpot.position.set(-1.5, 1, 2);
    scene.add(cyanSpot);

    // Create 3D Monster Mesh
    const monsterMesh = createMonsterMesh(type);
    monsterMesh.position.set(0, 0, 0);
    scene.add(monsterMesh);
    monsterGroupRef.current = monsterMesh;

    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      if (monsterMesh && !isJumpscaring) {
        monsterMesh.rotation.y = Math.sin(elapsedTime * 0.8) * 0.4;
        monsterMesh.position.y = Math.sin(elapsedTime * 1.5) * 0.08;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
    };
  }, [type, isJumpscaring]);

  const handleTriggerJumpscare = () => {
    if (isJumpscaring) return;
    setIsJumpscaring(true);

    // Audio triggers
    horrorAudio.playGlassShatter();
    horrorAudio.playMonsterScreech();

    if (type.includes('BANSHEE') || type.includes('SCREAMER')) {
      horrorAudio.playEvilLaugh();
    } else {
      horrorAudio.playGiggle();
    }

    // Camera Lunge sequence
    if (cameraRef.current && monsterGroupRef.current) {
      let frame = 0;
      const interval = setInterval(() => {
        frame++;
        if (cameraRef.current && monsterGroupRef.current) {
          // Rapid lunge towards camera head
          cameraRef.current.position.z -= 0.18;
          cameraRef.current.position.x = (Math.random() - 0.5) * 0.15;
          cameraRef.current.position.y = 1.3 + (Math.random() - 0.5) * 0.15;
          monsterGroupRef.current.rotation.y += 0.2;
        }

        if (frame >= 14) {
          clearInterval(interval);
          setTimeout(() => {
            if (cameraRef.current) {
              cameraRef.current.position.set(0, 1.3, 3.2);
              cameraRef.current.lookAt(0, 1.2, 0);
            }
            setIsJumpscaring(false);
          }, 800);
        }
      }, 35);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-sans font-bold uppercase tracking-widest text-[#d2c8b0]/60 flex items-center gap-1.5">
          <Skull className="w-3.5 h-3.5 text-red-500" />
          3D Visual Inspection & Jumpscare Simulation
        </label>
        <span className="text-[9px] font-mono text-amber-400">Interactive 3D Model</span>
      </div>

      <div
        ref={containerRef}
        className="relative w-full h-[200px] bg-[#050508] border border-[#d2c8b0]/20 rounded-sm overflow-hidden group shadow-inner"
      >
        <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />

        {/* Jumpscare Impact Red Flash Overlay */}
        {isJumpscaring && (
          <div className="absolute inset-0 bg-red-600/40 mix-blend-hard-light animate-ping pointer-events-none" />
        )}

        {/* Screen Crack Glass SVG Overlay on Simulation */}
        {isJumpscaring && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-80" viewBox="0 0 100 100">
            <path d="M50 50 L10 10 M50 50 L90 20 M50 50 L80 85 M50 50 L15 75 M50 50 L50 5" stroke="#ffffff" strokeWidth="0.8" fill="none" />
            <circle cx="50" cy="50" r="15" stroke="#ffffff" strokeWidth="0.5" fill="none" strokeDasharray="2 1" />
          </svg>
        )}

        <div className="absolute bottom-2 left-2 text-[9px] font-mono text-[#d2c8b0]/50 bg-black/70 px-2 py-0.5 rounded border border-[#d2c8b0]/10">
          Model: {name}
        </div>
      </div>

      <button
        type="button"
        onClick={handleTriggerJumpscare}
        disabled={isJumpscaring}
        className={`w-full py-2 px-3 rounded-sm border font-sans text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-2 ${
          isJumpscaring
            ? 'bg-red-950/80 border-red-500 text-red-200 animate-pulse'
            : 'bg-[#1e130f] hover:bg-[#2e1c15] border-red-700/50 text-red-300 hover:text-red-100'
        }`}
      >
        <Volume2 className="w-4 h-4 text-red-400" />
        {isJumpscaring ? 'JUMPSCARE SIMULATING...' : 'TEST JUMPSCARE & SCREAM'}
        <Zap className="w-3.5 h-3.5 text-amber-400 ml-auto" />
      </button>
    </div>
  );
};

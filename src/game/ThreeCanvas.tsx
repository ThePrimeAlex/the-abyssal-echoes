import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GeneratedFloor } from './FloorGenerator';
import { InventoryItem, MonsterEntity, MonsterType, PlayerStats, MultiplayerConfig, BotIqLevel, InteractiveObject, Difficulty } from '../types';
import { horrorAudio } from '../audio/HorrorAudioEngine';
import { createMonsterMesh } from './MonsterMeshes';
import { Navigation, MousePointer, Footprints, Bot, Radio, Cpu, Shield, Zap, Brain } from 'lucide-react';
import { BinaryMatrixTexture, MatrixAlertMode } from './BinaryMatrixTexture';
import { BinaryMatrixHUDOverlay } from '../components/BinaryMatrixHUDOverlay';

interface ThreeCanvasProps {
  floor: GeneratedFloor;
  player: PlayerStats;
  inventory: InventoryItem[];
  equippedItem: InventoryItem | null;
  difficulty: Difficulty;
  multiplayerConfig?: MultiplayerConfig | null;
  onUpdatePlayer: (updater: (prev: PlayerStats) => PlayerStats) => void;
  onTriggerJumpscare: (monster: MonsterEntity) => void;
  onInteractObject: (objectId: string) => void;
  onUpdateMonsters: (monsters: MonsterEntity[]) => void;
  mouseSensitivity: number;
  gameActive: boolean;
  hudPopupsEnabled?: boolean;
}

// 3D Squadmate AI Bot Mesh Creator
function createBotMesh(iq: BotIqLevel, name: string): THREE.Group {
  const group = new THREE.Group();

  // Torso / Tactical Armor
  const torsoGeo = new THREE.BoxGeometry(0.5, 0.9, 0.35);
  const armorColor =
    iq === 'big_brain'
      ? '#4c1d95'
      : iq === 'smart'
      ? '#065f46'
      : iq === 'normal'
      ? '#1e3a8a'
      : '#78350f';
  const torsoMat = new THREE.MeshStandardMaterial({
    color: armorColor,
    roughness: 0.3,
    metalness: 0.7,
  });
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.position.y = 0.9;
  group.add(torso);

  // Helmet / Head
  const headGeo = new THREE.SphereGeometry(0.22, 16, 16);
  const headMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.55;
  group.add(head);

  // Glowing Visor
  const visorGeo = new THREE.BoxGeometry(0.24, 0.08, 0.12);
  const visorColor =
    iq === 'big_brain'
      ? '#c084fc'
      : iq === 'smart'
      ? '#34d399'
      : iq === 'normal'
      ? '#38bdf8'
      : '#fbbf24';
  const visorMat = new THREE.MeshBasicMaterial({ color: visorColor });
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 1.57, 0.16);
  group.add(visor);

  // Handheld Tactical Flashlight
  const flashlightGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.3, 8);
  const flashlightMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.9 });
  const flashlight = new THREE.Mesh(flashlightGeo, flashlightMat);
  flashlight.position.set(0.3, 0.8, 0.3);
  flashlight.rotation.x = Math.PI / 2;
  group.add(flashlight);

  // High-Lumen Lens
  const lensGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const lensMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.set(0.3, 0.8, 0.45);
  group.add(lens);

  // Shoulder Beacon Lamp
  const beaconGeo = new THREE.SphereGeometry(0.06, 8, 8);
  const beaconMat = new THREE.MeshBasicMaterial({ color: visorColor });
  const beacon = new THREE.Mesh(beaconGeo, beaconMat);
  beacon.position.set(-0.28, 1.25, 0.0);
  group.add(beacon);

  return group;
}

export const ThreeCanvas: React.FC<ThreeCanvasProps> = ({
  floor,
  player,
  inventory,
  equippedItem,
  difficulty,
  multiplayerConfig,
  onUpdatePlayer,
  onTriggerJumpscare,
  onInteractObject,
  onUpdateMonsters,
  mouseSensitivity,
  gameActive,
  hudPopupsEnabled = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glitchCanvasRef = useRef<HTMLCanvasElement>(null);

  // Objective guidance pointer state
  const [objectiveGuide, setObjectiveGuide] = useState<{
    label: string;
    distance: number;
    relAngle: number;
    isElevator: boolean;
  } | null>(null);

  // Three.js References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const flashlightRef = useRef<THREE.SpotLight | null>(null);
  const flashlightTargetRef = useRef<THREE.Object3D | null>(null);
  const auraMeshRef = useRef<THREE.Mesh | null>(null);
  const monstersMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const interactiveMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const objectiveArrowsGroupRef = useRef<THREE.Group | null>(null);
  const monsterContactMap = useRef<Map<string, number>>(new Map());
  const monsterFrozenDurationMap = useRef<Map<string, number>>(new Map());

  // AI Bot Companion Refs & Radio State
  const botMeshRef = useRef<THREE.Group | null>(null);
  const botSpotlightRef = useRef<THREE.SpotLight | null>(null);
  const botSpotlightTargetRef = useRef<THREE.Object3D | null>(null);
  const botPosRef = useRef<{ x: number; z: number; rotationY: number }>({
    x: floor.startX * 2 + 2.5,
    z: floor.startZ * 2 + 2.5,
    rotationY: 0,
  });
  const botSolveTimerRef = useRef<number>(0);
  const botCurrentPuzzleIdRef = useRef<string | null>(null);
  const lastBotRadioTimeRef = useRef<number>(0);

  // Creature Whisper System state & refs
  const lastSpatialWhisperTimeRef = useRef<number>(0);
  const [whisperCaption, setWhisperCaption] = useState<string | null>(null);

  const [botRadioMsg, setBotRadioMsg] = useState<{
    text: string;
    iq: string;
    name: string;
    type: 'puzzle' | 'ward' | 'status';
  } | null>(null);

  // Performance Light Pool & Instanced Geometry Refs
  const lightPositionsRef = useRef<Array<{ x: number; z: number }>>([]);
  const lightPoolRef = useRef<THREE.PointLight[]>([]);
  const localPlayerStatsRef = useRef<PlayerStats>(player);

  useEffect(() => {
    localPlayerStatsRef.current = { ...player };
  }, [player]);

  // Input states
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const isPointerLockedRef = useRef<boolean>(false);
  const lastUnlockTimeRef = useRef<number>(0);
  const pitchRef = useRef<number>(0); // vertical look angle
  const yawRef = useRef<number>(Math.PI); // horizontal look angle
  const lastTimeRef = useRef<number>(performance.now());
  const footstepDistanceRef = useRef<number>(0);
  const lastThrottledUpdateRef = useRef<number>(0);
  const performanceDegradedRef = useRef<boolean>(false);
  const consecutiveSlowFramesRef = useRef<number>(0);

  const safeRequestPointerLock = useCallback(() => {
    if (!canvasRef.current || document.pointerLockElement === canvasRef.current) return;

    const now = Date.now();
    const timeSinceUnlock = now - lastUnlockTimeRef.current;

    if (timeSinceUnlock < 1200) {
      const remainingDelay = 1200 - timeSinceUnlock;
      setTimeout(() => {
        if (canvasRef.current && document.pointerLockElement !== canvasRef.current) {
          try {
            const p = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
            if (p && typeof p.catch === 'function') {
              p.catch(() => {});
            }
          } catch {
            // Ignore pointer lock race conditions
          }
        }
      }, remainingDelay);
      return;
    }

    try {
      const p = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch {
      // Ignore pointer lock race conditions
    }
  }, []);

  // Mutable refs for high performance 60FPS loop
  const playerRef = useRef<PlayerStats>(player);
  playerRef.current = player;

  const monstersRef = useRef<MonsterEntity[]>(floor.monsters);
  monstersRef.current = floor.monsters;

  const onUpdatePlayerRef = useRef(onUpdatePlayer);
  onUpdatePlayerRef.current = onUpdatePlayer;

  const onUpdateMonstersRef = useRef(onUpdateMonsters);
  onUpdateMonstersRef.current = onUpdateMonsters;

  const onTriggerJumpscareRef = useRef(onTriggerJumpscare);
  onTriggerJumpscareRef.current = onTriggerJumpscare;

  const onInteractObjectRef = useRef(onInteractObject);
  onInteractObjectRef.current = onInteractObject;

  const mouseSensitivityRef = useRef(mouseSensitivity);
  mouseSensitivityRef.current = mouseSensitivity;

  // Interaction prompt ref
  const nearestInteractObjectRef = useRef<{ id: string; label: string; dist: number } | null>(null);

  // Safe Grace Period, Attack Cooldown & Warning Audio Timer Refs
  const graceTimerRef = useRef<number>(8.0);
  const lastWarningGrowlTimeRef = useRef<number>(0);
  const lastEerieAudioTimeRef = useRef<number>(0);
  const hazardCooldownRef = useRef<number>(0);
  const hasTriggeredElevatorRideRef = useRef<boolean>(false);
  const monsterAttackCooldownMap = useRef<Map<string, number>>(new Map());
  const monsterDetectionMap = useRef<Map<string, boolean>>(new Map());
  const monsterDoorBreakMap = useRef<Map<string, number>>(new Map());
  const screenCrackCountRef = useRef<number>(0);

  const matrixTextureRef = useRef<BinaryMatrixTexture | null>(null);
  if (!matrixTextureRef.current) {
    matrixTextureRef.current = new BinaryMatrixTexture(512, 512);
  }

  const [isPointerLocked, setIsPointerLocked] = useState<boolean>(false);
  const [hudAlertMode, setHudAlertMode] = useState<MatrixAlertMode>('green');

  // Initialize Three.js Scene (runs whenever floor reloads or changes)
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    // Reset contact, attack cooldowns, detection, input, health & orientation state
    monsterContactMap.current.clear();
    monsterAttackCooldownMap.current.clear();
    monsterDetectionMap.current.clear();
    screenCrackCountRef.current = 0;
    hasTriggeredElevatorRideRef.current = false;
    localPlayerStatsRef.current = {
      health: 100,
      sanity: 100,
      stress: 0,
      stamina: 100,
      flashlightOn: true,
      flashlightBattery: 100,
      lighterLit: false,
      lighterFuel: 100,
      inDarkness: false,
      isCrouching: false,
      isMoving: false,
      isSprinting: false,
      repelAuraActive: false,
      repelTimeRemaining: 0,
      x: floor.startX * 2 + 1.0,
      y: 0,
      z: floor.startZ * 2 + 1.0,
      rotationY: Math.PI,
    };
    graceTimerRef.current = 8.0;
    lastWarningGrowlTimeRef.current = 0;
    yawRef.current = Math.PI;
    pitchRef.current = 0;
    keysRef.current = {};
    isPointerLockedRef.current = false;
    setIsPointerLocked(false);

    const width = containerRef.current.clientWidth || window.innerWidth;
    const height = containerRef.current.clientHeight || window.innerHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0c10');
    scene.fog = new THREE.FogExp2('#0a0c10', 0.045);
    sceneRef.current = scene;

    // Camera - set to center of floor spawn cell
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 60);
    camera.position.set(floor.startX * 2 + 1.0, 1.6, floor.startZ * 2 + 1.0);
    cameraRef.current = camera;

    // Initialize PointLight pool (max 4 dynamic point lights)
    lightPoolRef.current = [];
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0xffeaad, 0, 7);
      pl.castShadow = false;
      pl.visible = false;
      scene.add(pl);
      lightPoolRef.current.push(pl);
    }

    // WebGL Renderer with performance optimizations
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: false, // Antialias off for high FPS
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0)); // Cap pixel ratio to 1.0 for lag-free performance
    renderer.shadowMap.enabled = false; // Disable heavy shadow maps for maximum FPS
    rendererRef.current = renderer;

    // Ambient light & Hemisphere light for deep, oppressive shadow atmosphere
    const ambientLight = new THREE.AmbientLight(
      new THREE.Color(floor.data.ambientLightColor),
      floor.data.ambientLightIntensity * 0.12 // Deeply dimmed to create extreme high-contrast shadows
    );
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x0e1118, 0x050508, 0.08); // Subtle cold ambient shadow fill
    scene.add(hemiLight);

    // Flashlight / Lantern attached to Camera
    const flashlight = new THREE.SpotLight(0xfff8eb, 6.5, 30, Math.PI / 3.0, 0.35, 1);
    flashlight.castShadow = false;
    flashlight.shadow.mapSize.width = 512;
    flashlight.shadow.mapSize.height = 512;
    flashlight.shadow.camera.near = 0.2;
    flashlight.shadow.camera.far = 26;

    const flashlightTarget = new THREE.Object3D();
    scene.add(flashlightTarget);
    flashlight.target = flashlightTarget;
    camera.add(flashlight);

    // Sacred Aura Ward Sphere
    const auraGeo = new THREE.SphereGeometry(3.5, 16, 16);
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0.15,
      wireframe: true,
    });
    const auraMesh = new THREE.Mesh(auraGeo, auraMat);
    auraMesh.visible = false;
    camera.add(auraMesh);
    auraMeshRef.current = auraMesh;

    scene.add(camera);

    flashlightRef.current = flashlight;
    flashlightTargetRef.current = flashlightTarget;

    // Build 3D Floor Geometry
    buildFloorGeometry(scene, floor);

    // Build Interactive Objects Geometry
    buildInteractiveObjects(scene, floor);

    // Build Monster Meshes
    buildMonsterMeshes(scene, floor.monsters);

    // Build AI Bot Squadmate 3D Mesh & Tactical Spotlight
    if (multiplayerConfig?.botConfig?.enabled) {
      const bCfg = multiplayerConfig.botConfig;
      const botGroup = createBotMesh(bCfg.iq, bCfg.name);
      const startX = floor.startX * 2 + 2.5;
      const startZ = floor.startZ * 2 + 2.5;
      botGroup.position.set(startX, 0, startZ);
      scene.add(botGroup);
      botMeshRef.current = botGroup;
      botPosRef.current = { x: startX, z: startZ, rotationY: 0 };

      const botSpotlight = new THREE.SpotLight(0x38bdf8, 6.0, 26, Math.PI / 3.2, 0.35, 1);
      const botSpotlightTarget = new THREE.Object3D();
      botSpotlightTarget.position.set(startX, 1.0, startZ + 5);
      scene.add(botSpotlightTarget);
      botSpotlight.target = botSpotlightTarget;
      botSpotlight.position.set(startX, 1.4, startZ);
      scene.add(botSpotlight);
      botSpotlightRef.current = botSpotlight;
      botSpotlightTargetRef.current = botSpotlightTarget;
    }

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth || window.innerWidth;
      const h = containerRef.current.clientHeight || window.innerHeight;

      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);

      if (glitchCanvasRef.current) {
        glitchCanvasRef.current.width = w;
        glitchCanvasRef.current.height = h;
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, [floor.id]);

  // Update Interactive Objects when object state updates without resetting camera or scene
  useEffect(() => {
    if (sceneRef.current) {
      buildInteractiveObjects(sceneRef.current, floor);
    }
  }, [floor.interactiveObjects]);

  // Build 3D World Geometry with InstancedMesh for extreme high FPS
  const buildFloorGeometry = (scene: THREE.Scene, floorData: GeneratedFloor) => {
    const size = floorData.size;

    const wallMatrices: THREE.Matrix4[] = [];
    const floorMatrices: THREE.Matrix4[] = [];
    const ceilingMatrices: THREE.Matrix4[] = [];
    const lightHolderMatrices: THREE.Matrix4[] = [];
    const pipeMatrices: THREE.Matrix4[] = [];
    const brokenFloorMatrices: THREE.Matrix4[] = [];
    const handprintMatrices: THREE.Matrix4[] = [];
    const ritualMatrices: THREE.Matrix4[] = [];
    const arrowMatrices: THREE.Matrix4[] = [];
    const lightPositions: Array<{ x: number; z: number }> = [];

    const dummy = new THREE.Object3D();

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const tile = floorData.grid[r][c];
        const posX = c * 2 + 1.0;
        const posZ = r * 2 + 1.0;

        if (tile.isWall) {
          dummy.position.set(posX, 1.5, posZ);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          wallMatrices.push(dummy.matrix.clone());

          // Place bloody handprints & ritual pattern decals on ~12% of wall faces
          const wallSeed = (c * 31 + r * 17) % 100;
          if (wallSeed < 12) {
            // Handprint Decal
            dummy.position.set(posX, 1.4, posZ + 1.01);
            dummy.rotation.set(0, 0, (wallSeed - 6) * 0.1);
            dummy.scale.set(0.6, 0.6, 0.6);
            dummy.updateMatrix();
            handprintMatrices.push(dummy.matrix.clone());
          } else if (wallSeed >= 88) {
            // Ritual Pattern Decal
            dummy.position.set(posX + 1.01, 1.5, posZ);
            dummy.rotation.set(0, Math.PI / 2, 0);
            dummy.scale.set(0.9, 0.9, 0.9);
            dummy.updateMatrix();
            ritualMatrices.push(dummy.matrix.clone());
          }

          // Directional Elevator Arrow Decals on walls leading towards elevator room
          if (
            (c >= size - 11 && r >= size - 6) ||
            (r === size - 3 && c >= size - 12) ||
            (c === size - 3 && r >= size - 12) ||
            (c + r) % 6 === 0
          ) {
            if ((c * 13 + r * 7) % 3 === 0) {
              dummy.position.set(posX, 1.6, posZ + 1.01);
              dummy.rotation.set(0, 0, 0);
              dummy.scale.set(1.0, 1.0, 1.0);
              dummy.updateMatrix();
              arrowMatrices.push(dummy.matrix.clone());
            }
          }
        } else {
          // Floor
          dummy.position.set(posX, 0, posZ);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          floorMatrices.push(dummy.matrix.clone());

          // Ceiling
          dummy.position.set(posX, 3, posZ);
          dummy.rotation.set(Math.PI / 2, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          ceilingMatrices.push(dummy.matrix.clone());

          if (tile.hasLight) {
            dummy.position.set(posX, 2.9, posZ);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            lightHolderMatrices.push(dummy.matrix.clone());
            lightPositions.push({ x: posX, z: posZ });
          }

          // Hazard Meshes
          if (tile.hazard === 'leaking_pipe') {
            dummy.position.set(posX, 2.6, posZ);
            dummy.rotation.set(0, 0, Math.PI / 2);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            pipeMatrices.push(dummy.matrix.clone());
          } else if (tile.hazard === 'broken_floor') {
            dummy.position.set(posX, 0.05, posZ);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            brokenFloorMatrices.push(dummy.matrix.clone());
          }
        }
      }
    }

    if (wallMatrices.length > 0) {
      const wallGeo = new THREE.BoxGeometry(2, 3, 2);
      const wallMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(floorData.data.wallColor),
        map: matrixTextureRef.current?.texture || null,
        roughness: 0.85,
        metalness: 0.15,
      });
      const wallMesh = new THREE.InstancedMesh(wallGeo, wallMat, wallMatrices.length);
      wallMatrices.forEach((mat, idx) => wallMesh.setMatrixAt(idx, mat));
      wallMesh.instanceMatrix.needsUpdate = true;
      scene.add(wallMesh);
    }

    if (floorMatrices.length > 0) {
      const floorGeo = new THREE.PlaneGeometry(2, 2);
      const floorMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(floorData.data.floorColor),
        roughness: 0.85,
        metalness: 0.15,
      });
      const floorInstanced = new THREE.InstancedMesh(floorGeo, floorMat, floorMatrices.length);
      floorMatrices.forEach((mat, idx) => floorInstanced.setMatrixAt(idx, mat));
      floorInstanced.instanceMatrix.needsUpdate = true;
      scene.add(floorInstanced);
    }

    if (ceilingMatrices.length > 0) {
      const ceilingGeo = new THREE.PlaneGeometry(2, 2);
      const ceilingMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#0a0a0e'),
        roughness: 0.95,
      });
      const ceilingInstanced = new THREE.InstancedMesh(ceilingGeo, ceilingMat, ceilingMatrices.length);
      ceilingMatrices.forEach((mat, idx) => ceilingInstanced.setMatrixAt(idx, mat));
      ceilingInstanced.instanceMatrix.needsUpdate = true;
      scene.add(ceilingInstanced);
    }

    if (lightHolderMatrices.length > 0) {
      const holderGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.2, 8);
      const holderMat = new THREE.MeshBasicMaterial({ color: '#ffeaad' });
      const holderInstanced = new THREE.InstancedMesh(holderGeo, holderMat, lightHolderMatrices.length);
      lightHolderMatrices.forEach((mat, idx) => holderInstanced.setMatrixAt(idx, mat));
      holderInstanced.instanceMatrix.needsUpdate = true;
      scene.add(holderInstanced);
    }

    if (pipeMatrices.length > 0) {
      const pipeGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.8, 8);
      const pipeMat = new THREE.MeshStandardMaterial({ color: '#3f4245', roughness: 0.3, metalness: 0.8 });
      const pipeInstanced = new THREE.InstancedMesh(pipeGeo, pipeMat, pipeMatrices.length);
      pipeMatrices.forEach((mat, idx) => pipeInstanced.setMatrixAt(idx, mat));
      pipeInstanced.instanceMatrix.needsUpdate = true;
      scene.add(pipeInstanced);
    }

    if (handprintMatrices.length > 0) {
      const hpGeo = new THREE.PlaneGeometry(0.8, 0.8);
      const hpCanvas = document.createElement('canvas');
      hpCanvas.width = 128;
      hpCanvas.height = 128;
      const hpCtx = hpCanvas.getContext('2d');
      if (hpCtx) {
        hpCtx.clearRect(0, 0, 128, 128);
        hpCtx.fillStyle = '#991b1b';
        hpCtx.beginPath();
        hpCtx.ellipse(64, 75, 20, 26, 0, 0, Math.PI * 2);
        hpCtx.fill();
        [
          { x: 44, y: 38, r: 5, h: 22 },
          { x: 56, y: 30, r: 6, h: 28 },
          { x: 68, y: 32, r: 6, h: 26 },
          { x: 80, y: 40, r: 5, h: 22 },
          { x: 32, y: 62, r: 5, h: 18 },
        ].forEach((f) => {
          hpCtx.beginPath();
          hpCtx.ellipse(f.x, f.y, f.r, f.h / 2, 0, 0, Math.PI * 2);
          hpCtx.fill();
        });
        hpCtx.fillStyle = '#450a0a';
        hpCtx.fillRect(52, 90, 4, 25);
        hpCtx.fillRect(66, 92, 5, 30);
      }
      const hpTex = new THREE.CanvasTexture(hpCanvas);
      hpTex.needsUpdate = true;
      const hpMat = new THREE.MeshStandardMaterial({
        map: hpTex,
        transparent: true,
        opacity: 0.9,
        roughness: 0.8,
      });
      const hpInstanced = new THREE.InstancedMesh(hpGeo, hpMat, handprintMatrices.length);
      handprintMatrices.forEach((mat, idx) => hpInstanced.setMatrixAt(idx, mat));
      hpInstanced.instanceMatrix.needsUpdate = true;
      scene.add(hpInstanced);
    }

    if (ritualMatrices.length > 0) {
      const ritGeo = new THREE.PlaneGeometry(1.2, 1.2);
      const ritCanvas = document.createElement('canvas');
      ritCanvas.width = 128;
      ritCanvas.height = 128;
      const ritCtx = ritCanvas.getContext('2d');
      if (ritCtx) {
        ritCtx.clearRect(0, 0, 128, 128);
        ritCtx.strokeStyle = '#dc2626';
        ritCtx.lineWidth = 4;
        ritCtx.beginPath();
        ritCtx.arc(64, 64, 52, 0, Math.PI * 2);
        ritCtx.stroke();
        ritCtx.beginPath();
        for (let i = 0; i < 5; i++) {
          const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
          const x = 64 + 48 * Math.cos(angle);
          const y = 64 + 48 * Math.sin(angle);
          if (i === 0) ritCtx.moveTo(x, y);
          else ritCtx.lineTo(x, y);
        }
        ritCtx.closePath();
        ritCtx.stroke();
      }
      const ritTex = new THREE.CanvasTexture(ritCanvas);
      ritTex.needsUpdate = true;
      const ritMat = new THREE.MeshStandardMaterial({
        map: ritTex,
        transparent: true,
        opacity: 0.85,
        emissive: new THREE.Color(0x991b1b),
        emissiveIntensity: 0.5,
      });
      const ritInstanced = new THREE.InstancedMesh(ritGeo, ritMat, ritualMatrices.length);
      ritualMatrices.forEach((mat, idx) => ritInstanced.setMatrixAt(idx, mat));
      ritInstanced.instanceMatrix.needsUpdate = true;
      scene.add(ritInstanced);
    }

    if (arrowMatrices.length > 0) {
      const arrGeo = new THREE.PlaneGeometry(1.2, 0.7);
      const arrCanvas = document.createElement('canvas');
      arrCanvas.width = 256;
      arrCanvas.height = 128;
      const arrCtx = arrCanvas.getContext('2d');
      if (arrCtx) {
        arrCtx.fillStyle = '#050505';
        arrCtx.fillRect(0, 0, 256, 128);
        arrCtx.strokeStyle = '#10b981';
        arrCtx.lineWidth = 6;
        arrCtx.strokeRect(4, 4, 248, 120);

        // Neon Arrow Graphic
        arrCtx.fillStyle = '#34d399';
        arrCtx.fillRect(16, 52, 110, 24);
        arrCtx.beginPath();
        arrCtx.moveTo(126, 28);
        arrCtx.lineTo(200, 64);
        arrCtx.lineTo(126, 100);
        arrCtx.closePath();
        arrCtx.fill();

        // Label
        arrCtx.fillStyle = '#10b981';
        arrCtx.font = 'bold 20px monospace';
        arrCtx.fillText('ELEVATOR 🛗', 16, 40);
      }
      const arrTex = new THREE.CanvasTexture(arrCanvas);
      arrTex.needsUpdate = true;
      const arrMat = new THREE.MeshStandardMaterial({
        map: arrTex,
        transparent: true,
        opacity: 0.95,
        emissive: new THREE.Color(0x10b981),
        emissiveIntensity: 0.9,
      });
      const arrInstanced = new THREE.InstancedMesh(arrGeo, arrMat, arrowMatrices.length);
      arrowMatrices.forEach((mat, idx) => arrInstanced.setMatrixAt(idx, mat));
      arrInstanced.instanceMatrix.needsUpdate = true;
      scene.add(arrInstanced);
    }

    if (brokenFloorMatrices.length > 0) {
      const brokenGeo = new THREE.BoxGeometry(1.4, 0.08, 1.4);
      const brokenMat = new THREE.MeshStandardMaterial({ color: '#1a0505', roughness: 0.95 });
      const brokenInstanced = new THREE.InstancedMesh(brokenGeo, brokenMat, brokenFloorMatrices.length);
      brokenFloorMatrices.forEach((mat, idx) => brokenInstanced.setMatrixAt(idx, mat));
      brokenInstanced.instanceMatrix.needsUpdate = true;
      scene.add(brokenInstanced);
    }

    lightPositionsRef.current = lightPositions;
  };

  // Build Interactive 3D Objects & 3D Guidance Beacons
  const buildInteractiveObjects = (scene: THREE.Scene, floorData: GeneratedFloor) => {
    interactiveMeshesRef.current.clear();

    if (objectiveArrowsGroupRef.current) {
      scene.remove(objectiveArrowsGroupRef.current);
    }
    const arrowsGroup = new THREE.Group();
    objectiveArrowsGroupRef.current = arrowsGroup;

    floorData.interactiveObjects.forEach((obj) => {
      const posX = obj.x * 2 + 1.0;
      const posZ = obj.z * 2 + 1.0;

      let mesh: THREE.Mesh;

      if (obj.type === 'elevator') {
        // High quality Elevator Descent Gate with dual hydraulic pillars, scanner pedestal & LED status light
        const group = new THREE.Group();

        // Main steel frame
        const frameGeo = new THREE.BoxGeometry(1.8, 2.8, 0.25);
        const frameMat = new THREE.MeshStandardMaterial({
          color: obj.interacted ? '#1b4d2e' : '#5c1d1d',
          metalness: 0.8,
          roughness: 0.3,
        });
        const frame = new THREE.Mesh(frameGeo, frameMat);
        frame.position.set(0, 1.4, 0);
        group.add(frame);

        // Double hydraulic pillars
        const pillarGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.8, 12);
        const pillarMat = new THREE.MeshStandardMaterial({ color: '#71717a', metalness: 0.9, roughness: 0.2 });
        const pL = new THREE.Mesh(pillarGeo, pillarMat);
        pL.position.set(-0.95, 1.4, 0.1);
        const pR = new THREE.Mesh(pillarGeo, pillarMat);
        pR.position.set(0.95, 1.4, 0.1);
        group.add(pL, pR);

        // Security keycard scanner pedestal on side
        const pedGeo = new THREE.BoxGeometry(0.35, 1.1, 0.35);
        const pedMat = new THREE.MeshStandardMaterial({ color: '#27272a', metalness: 0.7 });
        const ped = new THREE.Mesh(pedGeo, pedMat);
        ped.position.set(1.2, 0.55, 0.2);
        
        const scanScreenGeo = new THREE.PlaneGeometry(0.2, 0.2);
        const scanScreenMat = new THREE.MeshBasicMaterial({ color: obj.interacted ? '#10b981' : '#f43f5e' });
        const scanScreen = new THREE.Mesh(scanScreenGeo, scanScreenMat);
        scanScreen.position.set(1.2, 0.9, 0.38);
        group.add(ped, scanScreen);

        // Overhead status beacon light
        const light = new THREE.PointLight(obj.interacted ? 0x00ff00 : 0xff0000, 1.6, 6);
        light.position.set(posX, 2.7, posZ);
        scene.add(light);

        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = frame; // reference primary mesh for position/raycasting
      } else if (obj.type === 'fuse_box') {
        // Detailed Circuit Breaker Cabinet with open door & wire conduits
        const group = new THREE.Group();

        const boxGeo = new THREE.BoxGeometry(0.7, 0.9, 0.35);
        const boxMat = new THREE.MeshStandardMaterial({ color: '#3f3f46', metalness: 0.8, roughness: 0.4 });
        const mainBox = new THREE.Mesh(boxGeo, boxMat);
        mainBox.position.set(0, 1.2, 0);
        group.add(mainBox);

        // Colored Breakers
        const breakerColors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
        breakerColors.forEach((col, idx) => {
          const bGeo = new THREE.BoxGeometry(0.08, 0.2, 0.08);
          const bMat = new THREE.MeshBasicMaterial({ color: col });
          const bMesh = new THREE.Mesh(bGeo, bMat);
          bMesh.position.set(-0.2 + idx * 0.12, 1.2, 0.18);
          group.add(bMesh);
        });

        // Vertical conduit pipe
        const pipeGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8);
        const pipeMat = new THREE.MeshStandardMaterial({ color: '#71717a', metalness: 0.9 });
        const pipe = new THREE.Mesh(pipeGeo, pipeMat);
        pipe.position.set(0, 2.0, 0);
        group.add(pipe);

        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = mainBox;
      } else if (obj.type === 'steam_valve') {
        // Heavy industrial steam pipe junction with brass valve wheel
        const group = new THREE.Group();

        const pipeJunctionGeo = new THREE.CylinderGeometry(0.2, 0.2, 1.2, 10);
        const pipeMat = new THREE.MeshStandardMaterial({ color: '#52525b', metalness: 0.8, roughness: 0.3 });
        const pipeJunction = new THREE.Mesh(pipeJunctionGeo, pipeMat);
        pipeJunction.position.set(0, 0.6, 0);
        group.add(pipeJunction);

        const valveGeo = new THREE.TorusGeometry(0.35, 0.08, 8, 16);
        const valveMat = new THREE.MeshStandardMaterial({ color: '#b45309', metalness: 0.9, roughness: 0.2 });
        const valveWheel = new THREE.Mesh(valveGeo, valveMat);
        valveWheel.position.set(0, 1.2, 0.2);
        valveWheel.rotation.x = Math.PI / 4;
        group.add(valveWheel);

        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = pipeJunction;
      } else if (obj.type === 'altar') {
        // Tiered Obsidian Ritual Altar with floating incense brazier
        const group = new THREE.Group();

        const baseGeo = new THREE.CylinderGeometry(0.65, 0.8, 0.7, 8);
        const baseMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9 });
        const baseMesh = new THREE.Mesh(baseGeo, baseMat);
        baseMesh.position.set(0, 0.35, 0);
        group.add(baseMesh);

        const brazierGeo = new THREE.TorusGeometry(0.35, 0.06, 8, 16);
        const brazierMat = new THREE.MeshBasicMaterial({ color: '#c084fc' });
        const brazier = new THREE.Mesh(brazierGeo, brazierMat);
        brazier.position.set(0, 0.8, 0);
        brazier.rotation.x = Math.PI / 2;
        group.add(brazier);

        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = baseMesh;
      } else if (obj.type === 'note') {
        const geo = new THREE.PlaneGeometry(0.4, 0.5);
        const mat = new THREE.MeshBasicMaterial({ color: '#ffebcd', side: THREE.DoubleSide });
        mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(posX, 0.02, posZ);
        scene.add(mesh);
      } else if (obj.type === 'secret_wall') {
        // Cracked Illusion Wall (vanishes/lowers into floor when unsealed)
        const group = new THREE.Group();
        if (!obj.interacted) {
          const wallGeo = new THREE.BoxGeometry(2.0, 3.0, 2.0);
          const wallMat = new THREE.MeshStandardMaterial({
            color: '#2a221b',
            emissive: new THREE.Color('#38bdf8'),
            emissiveIntensity: 0.35,
            roughness: 0.8,
            metalness: 0.2,
          });
          mesh = new THREE.Mesh(wallGeo, wallMat);
          mesh.position.set(0, 1.5, 0);

          // Glowing Rune Cracks on Wall Face
          const runeGeo = new THREE.PlaneGeometry(1.6, 2.2);
          const runeMat = new THREE.MeshBasicMaterial({
            color: '#0284c7',
            transparent: true,
            opacity: 0.75,
            side: THREE.DoubleSide,
          });
          const runePlane = new THREE.Mesh(runeGeo, runeMat);
          runePlane.position.set(0, 1.5, 1.01);
          group.add(mesh, runePlane);
        } else {
          // Unsealed Archway Grate
          const archGeo = new THREE.BoxGeometry(2.0, 0.1, 2.0);
          const archMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.8 });
          mesh = new THREE.Mesh(archGeo, archMat);
          mesh.position.set(0, 0.05, 0);
          group.add(mesh);
        }
        group.position.set(posX, 0, posZ);
        scene.add(group);
      } else if (obj.type === 'secret_lever') {
        // Ancient Stone Rune Lever / Crystal Orb Pedestal Clue
        const group = new THREE.Group();
        const pedGeo = new THREE.CylinderGeometry(0.3, 0.45, 1.1, 8);
        const pedMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8, metalness: 0.4 });
        const ped = new THREE.Mesh(pedGeo, pedMat);
        ped.position.set(0, 0.55, 0);

        // Rotating Crystal Orb / Rune Clue
        const orbGeo = new THREE.OctahedronGeometry(0.22, 0);
        const orbMat = new THREE.MeshBasicMaterial({ color: obj.interacted ? '#22c55e' : '#38bdf8' });
        const orb = new THREE.Mesh(orbGeo, orbMat);
        orb.position.set(0, 1.35, 0);
        orb.name = 'rotating_orb';
        group.add(ped, orb);

        // Point light for clue visibility
        const leverLight = new THREE.PointLight(obj.interacted ? 0x22c55e : 0x0284c7, 1.2, 5);
        leverLight.position.set(0, 1.35, 0);
        group.add(leverLight);

        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = ped;
      } else if (obj.type === 'sanity_altar') {
        // Sacred Cyan Purification Fountain
        const group = new THREE.Group();
        const baseGeo = new THREE.CylinderGeometry(0.7, 0.85, 0.8, 12);
        const baseMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.8 });
        const baseMesh = new THREE.Mesh(baseGeo, baseMat);
        baseMesh.position.set(0, 0.4, 0);

        const liquidGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.1, 12);
        const liquidMat = new THREE.MeshBasicMaterial({ color: '#06b6d4', transparent: true, opacity: 0.85 });
        const liquid = new THREE.Mesh(liquidGeo, liquidMat);
        liquid.position.set(0, 0.82, 0);
        group.add(baseMesh, liquid);

        const altarLight = new THREE.PointLight(0x06b6d4, 1.8, 6);
        altarLight.position.set(0, 1.2, 0);
        group.add(altarLight);

        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = baseMesh;
      } else if (obj.type === 'weapon_chest') {
        // Reinforced Armory Weapon Chest
        const group = new THREE.Group();
        const chestGeo = new THREE.BoxGeometry(0.85, 0.55, 0.55);
        const chestMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.85, roughness: 0.3 });
        const chestMesh = new THREE.Mesh(chestGeo, chestMat);
        chestMesh.position.set(0, 0.28, 0);

        // Golden Trim & Rune Lock
        const trimGeo = new THREE.BoxGeometry(0.9, 0.1, 0.6);
        const trimMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.9, roughness: 0.2 });
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.set(0, 0.35, 0);
        group.add(chestMesh, trim);

        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = chestMesh;
      } else if (obj.type === 'door') {
        // High Quality Reinforced Wooden & Iron Door with Hinge Pivot
        const group = new THREE.Group();

        // Door Frame
        const frameMat = new THREE.MeshStandardMaterial({ color: '#27272a', metalness: 0.8, roughness: 0.4 });
        const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.7, 0.25), frameMat);
        leftPost.position.set(-0.92, 1.35, 0);
        const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.7, 0.25), frameMat);
        rightPost.position.set(0.92, 1.35, 0);
        const topPost = new THREE.Mesh(new THREE.BoxGeometry(1.99, 0.15, 0.25), frameMat);
        topPost.position.set(0, 2.62, 0);
        group.add(leftPost, rightPost, topPost);

        // Hinge Pivot Group (allows realistic door leaf swing)
        const pivot = new THREE.Group();
        pivot.position.set(-0.85, 0, 0); // Position pivot at left post edge

        const leafGeo = new THREE.BoxGeometry(1.7, 2.5, 0.12);
        const leafMat = new THREE.MeshStandardMaterial({
          color: obj.isLocked ? '#450a0a' : '#3f2d20',
          roughness: 0.8,
          metalness: 0.2,
        });
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(0.85, 1.25, 0); // Offset leaf relative to pivot

        // Brass Handle Knob
        const handleGeo = new THREE.SphereGeometry(0.08, 8, 8);
        const handleMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.9, roughness: 0.1 });
        const handle = new THREE.Mesh(handleGeo, handleMat);
        handle.position.set(1.5, 1.25, 0.1);
        leaf.add(handle);

        // Lock Status Light Indicator
        const lockLightGeo = new THREE.SphereGeometry(0.05, 8, 8);
        const lockLightMat = new THREE.MeshBasicMaterial({ color: obj.isLocked ? '#ef4444' : '#22c55e' });
        const lockLight = new THREE.Mesh(lockLightGeo, lockLightMat);
        lockLight.position.set(1.5, 1.45, 0.1);
        leaf.add(lockLight);

        pivot.add(leaf);
        pivot.rotation.y = obj.isOpen ? -Math.PI / 2 : 0;
        group.add(pivot);

        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = leaf;
      } else if (obj.type === 'locker') {
        // Metallic Hiding Locker
        const group = new THREE.Group();
        const lockerGeo = new THREE.BoxGeometry(0.9, 2.4, 0.8);
        const lockerMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.85, roughness: 0.3 });
        const lockerMesh = new THREE.Mesh(lockerGeo, lockerMat);
        lockerMesh.position.set(0, 1.2, 0);

        // Ventilation Slats
        const slatGeo = new THREE.BoxGeometry(0.6, 0.04, 0.02);
        const slatMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
        for (let s = 0; s < 5; s++) {
          const slat = new THREE.Mesh(slatGeo, slatMat);
          slat.position.set(0, 1.8 - s * 0.1, 0.41);
          group.add(slat);
        }

        group.add(lockerMesh);
        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = lockerMesh;
      } else if (obj.type === 'safe') {
        // Heavy Reinforced Floor Safe
        const group = new THREE.Group();
        const safeGeo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
        const safeMat = new THREE.MeshStandardMaterial({ color: '#09090b', metalness: 0.9, roughness: 0.2 });
        const safeMesh = new THREE.Mesh(safeGeo, safeMat);
        safeMesh.position.set(0, 0.4, 0);

        // Combination Lock Dial
        const dialGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12);
        const dialMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.9, roughness: 0.1 });
        const dial = new THREE.Mesh(dialGeo, dialMat);
        dial.rotation.x = Math.PI / 2;
        dial.position.set(0, 0.4, 0.42);
        group.add(safeMesh, dial);

        group.position.set(posX, 0, posZ);
        scene.add(group);
        mesh = safeMesh;
      } else if (obj.type === 'clutter') {
        // High Quality Atmospheric Corridor Clutter
        const group = new THREE.Group();

        if (obj.clutterType === 'chair') {
          // Overturned Rusted Chair
          const metalMat = new THREE.MeshStandardMaterial({ color: '#7a7a7a', roughness: 0.6, metalness: 0.8 });
          const seatGeo = new THREE.BoxGeometry(0.45, 0.05, 0.45);
          const seat = new THREE.Mesh(seatGeo, metalMat);
          seat.position.y = 0.45;
          group.add(seat);

          const backGeo = new THREE.BoxGeometry(0.45, 0.45, 0.05);
          const back = new THREE.Mesh(backGeo, metalMat);
          back.position.set(0, 0.7, -0.2);
          group.add(back);

          const legGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6);
          for (let dx of [-0.2, 0.2]) {
            for (let dz of [-0.2, 0.2]) {
              const leg = new THREE.Mesh(legGeo, metalMat);
              leg.position.set(dx, 0.225, dz);
              group.add(leg);
            }
          }

          // Tilt and spin to represent an overturned messy look
          group.rotation.set(Math.PI / 2.3, 0.2, Math.PI / 4);
          group.position.set(posX + 0.1, 0.1, posZ - 0.1);
        } else if (obj.clutterType === 'barrel') {
          // Rusted Metal Corrosion Barrel on its side
          const barrelMat = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.7, metalness: 0.7 });
          const cylGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.9, 12);
          const cyl = new THREE.Mesh(cylGeo, barrelMat);
          cyl.rotation.z = Math.PI / 2; // Lie horizontal
          cyl.position.y = 0.35;
          group.add(cyl);

          // Add heavy metal banding rings
          const bandGeo = new THREE.TorusGeometry(0.36, 0.015, 6, 12);
          const bandMat = new THREE.MeshStandardMaterial({ color: '#27272a', metalness: 0.9 });
          for (let yOff of [-0.25, 0.25]) {
            const band = new THREE.Mesh(bandGeo, bandMat);
            band.rotation.y = Math.PI / 2;
            band.position.set(yOff, 0.35, 0);
            group.add(band);
          }

          group.rotation.y = Math.random() * Math.PI;
          group.position.set(posX - 0.15, 0, posZ + 0.1);
        } else if (obj.clutterType === 'light') {
          // Flickering ceiling-mounted cage lamp
          const pipeGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6);
          const ironMat = new THREE.MeshStandardMaterial({ color: '#2d3748', metalness: 0.9 });
          const pipe = new THREE.Mesh(pipeGeo, ironMat);
          pipe.position.set(0, 2.8, 0);
          group.add(pipe);

          // Cage
          const cageGeo = new THREE.BoxGeometry(0.18, 0.22, 0.18);
          const cageMat = new THREE.MeshStandardMaterial({ color: '#4a5568', wireframe: true });
          const cage = new THREE.Mesh(cageGeo, cageMat);
          cage.position.set(0, 2.5, 0);
          group.add(cage);

          // Bulb
          const bulbGeo = new THREE.SphereGeometry(0.07, 8, 8);
          const bulbMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
          const bulb = new THREE.Mesh(bulbGeo, bulbMat);
          bulb.position.set(0, 2.5, 0);
          group.add(bulb);

          // Point Light
          const light = new THREE.PointLight(0xffdf80, 0.8, 5);
          light.position.set(posX, 2.4, posZ);
          scene.add(light);

          // Periodically flicker light
          if (Math.random() < 0.8) {
            setInterval(() => {
              light.intensity = Math.random() < 0.2 ? 0.15 : Math.random() * 0.7 + 0.4;
            }, 100 + Math.random() * 300);
          }

          group.position.set(posX, 0, posZ);
        } else {
          // Dented Metal Filing Cabinet
          const cabMat = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.5, metalness: 0.5 });
          const cabGeo = new THREE.BoxGeometry(0.55, 1.4, 0.55);
          const cabinet = new THREE.Mesh(cabGeo, cabMat);
          cabinet.position.y = 0.7;
          group.add(cabinet);

          // Drawer handles
          const handleGeo = new THREE.BoxGeometry(0.2, 0.03, 0.04);
          const handleMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 0.9 });
          for (let yOff of [0.3, 0.7, 1.1]) {
            const handle = new THREE.Mesh(handleGeo, handleMat);
            handle.position.set(0, yOff, 0.28);
            group.add(handle);
          }

          group.rotation.y = Math.random() * Math.PI;
          group.position.set(posX + 0.1, 0, posZ + 0.1);
        }

        scene.add(group);
        mesh = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial({ visible: false }));
        mesh.position.set(posX, 0, posZ);
      } else {
        // High-Quality Reinforced Supply Crate (Neat, clean, and organized)
        const crateGroup = new THREE.Group();
        const crateMat = new THREE.MeshStandardMaterial({ color: '#452b1e', roughness: 0.85, metalness: 0.1 });
        const crateMesh = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.55, 0.72), crateMat);
        crateMesh.position.y = 0.275;
        crateGroup.add(crateMesh);

        // Dark iron reinforcement corner brackets & banding
        const bandMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.85, roughness: 0.3 });
        const bandH = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.74), bandMat);
        bandH.position.y = 0.275;
        const rimTop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.04, 0.74), bandMat);
        rimTop.position.y = 0.53;
        crateGroup.add(bandH, rimTop);

        // Center supply latch indicator
        const latchMat = new THREE.MeshBasicMaterial({ color: obj.interacted ? '#64748b' : '#06b6d4' });
        const latch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), latchMat);
        latch.position.set(0, 0.32, 0.38);
        crateGroup.add(latch);

        crateGroup.position.set(posX, 0, posZ);
        scene.add(crateGroup);
        mesh = crateMesh;
      }

      // Add floating 3D objective guide beacon arrow
      if (!obj.interacted && obj.type !== 'note' && obj.type !== 'clutter') {
        const arrowGeo = new THREE.ConeGeometry(0.22, 0.45, 4);
        arrowGeo.rotateX(Math.PI); // Inverted cone pointing down towards target

        let arrowColor = '#f59e0b'; // Amber for active quest target
        if (obj.type === 'elevator') arrowColor = '#22c55e'; // Green for descent gate
        else if (obj.type === 'loot_crate') arrowColor = '#06b6d4'; // Cyan for supply crate

        const arrowMat = new THREE.MeshBasicMaterial({ color: arrowColor });
        const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
        const baseY = obj.type === 'elevator' ? 3.0 : 1.9;
        arrowMesh.position.set(posX, baseY, posZ);
        arrowMesh.userData = { baseY };
        arrowsGroup.add(arrowMesh);
      }

      mesh.castShadow = true;
      scene.add(mesh);
      interactiveMeshesRef.current.set(obj.id, mesh);
    });

    // Build Luminous Floor Path Guidance Arrows
    const startX = floorData.startX;
    const startZ = floorData.startZ;

    // Target spot: first uncompleted interactive object or elevator
    let targetObj = floorData.interactiveObjects.find((o) => !o.interacted && o.type !== 'note');
    if (!targetObj) {
      targetObj = floorData.interactiveObjects.find((o) => o.type === 'elevator');
    }

    if (targetObj) {
      const targetX = targetObj.x;
      const targetZ = targetObj.z;

      // Draw floor guidance chevrons along path steps
      const steps = 10;
      const arrowShapeMat = new THREE.MeshBasicMaterial({
        color: targetObj.type === 'elevator' ? '#22c55e' : '#f59e0b',
        transparent: true,
        opacity: 0.85,
      });

      for (let i = 1; i <= steps; i++) {
        const t = i / (steps + 1);
        const currX = startX + (targetX - startX) * t;
        const currZ = startZ + (targetZ - startZ) * t;

        // Snap to nearest floor tile center
        const tileX = Math.floor(currX) * 2 + 1.0;
        const tileZ = Math.floor(currZ) * 2 + 1.0;

        // Chevron arrow geometry
        const chevronGeo = new THREE.ConeGeometry(0.32, 0.65, 3);
        chevronGeo.rotateX(-Math.PI / 2);

        const chevronMesh = new THREE.Mesh(chevronGeo, arrowShapeMat);
        chevronMesh.position.set(tileX, 0.03, tileZ);

        // Orient arrow towards target
        const dx = targetX - startX;
        const dz = targetZ - startZ;
        const angle = Math.atan2(dx, dz);
        chevronMesh.rotation.y = angle;

        arrowsGroup.add(chevronMesh);
      }
    }

    scene.add(arrowsGroup);
  };

  // Build Procedural Creepy Nightmare Monsters with Unique Visual Archetypes
  const buildMonsterMeshes = (scene: THREE.Scene, monsters: MonsterEntity[]) => {
    monstersMeshesRef.current.forEach((group) => scene.remove(group));
    monstersMeshesRef.current.clear();

    monsters.forEach((m) => {
      const monsterGroup = createMonsterMesh(m.type);
      monsterGroup.position.set(m.x * 2 + 1.0, m.y, m.z * 2 + 1.0);

      // Save original Y positions for creepy twitch/jitter calculations
      monsterGroup.children.forEach((child) => {
        child.userData.originalY = child.position.y;
      });

      // Red Light source (PointLight) that casts glow on you and environment
      const auraLight = new THREE.PointLight('#ff2222', 4.0, 12.0, 1.2);
      auraLight.name = 'redAuraLight';
      auraLight.position.set(0, 1.2, 0);
      if (difficulty === 'Normal') {
        auraLight.visible = false;
      }
      monsterGroup.add(auraLight);

      // Red translucent glowing sphere aura
      const glowGeo = new THREE.SphereGeometry(1.2, 16, 16);
      const glowMat = new THREE.MeshBasicMaterial({
        color: '#ff0000',
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const glowMesh = new THREE.Mesh(glowGeo, glowMat);
      glowMesh.name = 'redAuraGlow';
      glowMesh.position.set(0, 1.0, 0);
      if (difficulty === 'Normal') {
        glowMesh.visible = false;
      }
      monsterGroup.add(glowMesh);

      // Red spinning floor-ring boundary aura
      const ringGeo = new THREE.RingGeometry(0.8, 1.1, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#ff0000',
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.name = 'redAuraRing';
      ringMesh.rotation.x = -Math.PI / 2; // Flat on ground
      ringMesh.position.set(0, 0.05, 0);
      if (difficulty === 'Normal') {
        ringMesh.visible = false;
      }
      monsterGroup.add(ringMesh);

      // Swirling Void Particles / Shadow embers
      const particleCount = 18;
      const particlesGroup = new THREE.Group();
      particlesGroup.name = 'voidParticles';
      const particleGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
      const colors = ['#050505', '#2a0808', '#251b4b', '#4c0519']; // Pitch black, blood crimson, dark shadow, violet
      
      for (let pIdx = 0; pIdx < particleCount; pIdx++) {
        const pMat = new THREE.MeshBasicMaterial({
          color: colors[pIdx % colors.length],
          transparent: true,
          opacity: 0.55 + Math.random() * 0.45,
          depthWrite: false,
        });
        const pMesh = new THREE.Mesh(particleGeo, pMat);
        const angle = Math.random() * Math.PI * 2;
        const radius = 0.25 + Math.random() * 0.55;
        pMesh.position.set(
          Math.cos(angle) * radius,
          Math.random() * 2.2,
          Math.sin(angle) * radius
        );
        pMesh.userData = {
          speedY: 0.35 + Math.random() * 0.45,
          speedRot: 1.2 + Math.random() * 2.2,
          radius: radius,
          angle: angle,
          baseHeight: pMesh.position.y,
          amplitude: 0.15 + Math.random() * 0.2
        };
        particlesGroup.add(pMesh);
      }
      monsterGroup.add(particlesGroup);

      monstersMeshesRef.current.set(m.id, monsterGroup);
      scene.add(monsterGroup);
    });
  };

  // Controls Handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;

      if (e.key === 'f' || e.key === 'F') {
        onUpdatePlayerRef.current((p) => {
          if (p.flashlightBattery <= 0) return p;
          const nextState = !p.flashlightOn;
          horrorAudio.playFlashlightClick();
          return { ...p, flashlightOn: nextState };
        });
      }

      if (e.key === 'e' || e.key === 'E') {
        if (nearestInteractObjectRef.current) {
          onInteractObjectRef.current(nearestInteractObjectRef.current.id);
        }
      }

      if (e.key === 'c' || e.key === 'C') {
        onUpdatePlayerRef.current((p) => ({ ...p, isCrouching: !p.isCrouching }));
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isPointerLockedRef.current && document.pointerLockElement !== canvasRef.current) return;

      const sensitivity = (mouseSensitivityRef.current || 1.0) * 0.0022;
      yawRef.current -= e.movementX * sensitivity;
      pitchRef.current -= e.movementY * sensitivity;

      pitchRef.current = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, pitchRef.current));
    };

    const handleCanvasClick = () => {
      if (!isPointerLockedRef.current && canvasRef.current) {
        safeRequestPointerLock();
        horrorAudio.init();
      }
    };

    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === canvasRef.current;
      isPointerLockedRef.current = locked;
      setIsPointerLocked(locked);
      if (!locked) {
        keysRef.current = {};
        lastUnlockTimeRef.current = Date.now();
      }
    };

    const handlePointerLockError = () => {
      lastUnlockTimeRef.current = Date.now();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('pointerlockerror', handlePointerLockError);

    const canvasElem = canvasRef.current;
    if (canvasElem) canvasElem.addEventListener('click', handleCanvasClick);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('pointerlockerror', handlePointerLockError);
      if (canvasElem) canvasElem.removeEventListener('click', handleCanvasClick);
    };
  }, []);

  // Main 60 FPS Game Render Loop
  useEffect(() => {
    if (!gameActive) return;

    let animationFrameId: number;

    const gameLoop = (time: number) => {
      const frameStart = performance.now();
      const delta = Math.min((time - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = time;

      if (graceTimerRef.current > 0) {
        graceTimerRef.current = Math.max(0, graceTimerRef.current - delta);
      }

      if (cameraRef.current && sceneRef.current && rendererRef.current) {
        const camera = cameraRef.current;
        const pCurrent = playerRef.current;

        // Dynamic Fog Controller based on Player's Sanity
        if (sceneRef.current && sceneRef.current.fog && sceneRef.current.fog instanceof THREE.FogExp2) {
          const sanityFactor = Math.max(0, Math.min(100, pCurrent.sanity)) / 100;
          // Fog gets thicker as sanity drops (ranging from 0.038 to 0.15)
          const targetDensity = 0.038 + (1 - sanityFactor) * 0.112;
          sceneRef.current.fog.density = THREE.MathUtils.lerp(sceneRef.current.fog.density, targetDensity, 2.0 * delta);
        }

        // 1. Camera Look Rotation (Arrow keys or IJKL support)
        if (keysRef.current['arrowleft'] || keysRef.current['j']) yawRef.current += 1.8 * delta;
        if (keysRef.current['arrowright'] || keysRef.current['l']) yawRef.current -= 1.8 * delta;
        if (keysRef.current['arrowup'] || keysRef.current['i']) pitchRef.current += 1.2 * delta;
        if (keysRef.current['arrowdown'] || keysRef.current['k']) pitchRef.current -= 1.2 * delta;
        pitchRef.current = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, pitchRef.current));

        const euler = new THREE.Euler(0, 0, 0, 'YXZ');
        euler.x = pitchRef.current;
        euler.y = yawRef.current;
        camera.quaternion.setFromEuler(euler);

        // 2. Movement WASD with smooth wall sliding
        const isMovingAttempt = !!(keysRef.current['w'] || keysRef.current['s'] || keysRef.current['a'] || keysRef.current['d']);
        const hasStamina = (localPlayerStatsRef.current.stamina ?? 100) > 2.0;
        const isSprinting = !!(keysRef.current['shift'] && !pCurrent.isCrouching && hasStamina && isMovingAttempt);
        const moveSpeed = (pCurrent.isCrouching ? 2.4 : isSprinting ? 6.5 : 4.2) * delta;
        const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawRef.current);
        const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawRef.current);

        let moveVector = new THREE.Vector3();
        if (keysRef.current['w']) moveVector.add(forward);
        if (keysRef.current['s']) moveVector.sub(forward);
        if (keysRef.current['d']) moveVector.add(right);
        if (keysRef.current['a']) moveVector.sub(right);

        let isMovingNow = false;
        if (moveVector.lengthSq() > 0) {
          moveVector.normalize().multiplyScalar(moveSpeed);
          isMovingNow = true;

          const pRadius = 0.28;

          const isTileSolid = (gx: number, gz: number) => {
            if (gx < 0 || gx >= floor.size || gz < 0 || gz >= floor.size) return true;
            if (floor.grid[gz][gx].isWall) return true;
            const secObj = floor.interactiveObjects.find((o) => o.type === 'secret_wall' && o.x === gx && o.z === gz);
            if (secObj && !secObj.interacted) return true;
            const closedDoor = floor.interactiveObjects.find((o) => o.type === 'door' && o.x === gx && o.z === gz && !o.isOpen);
            if (closedDoor) return true;
            return false;
          };

          // Try moving on X axis
          const nextPosX = camera.position.x + moveVector.x;
          const currentGridZ = Math.floor(camera.position.z / 2);
          const checkGridX = Math.floor((nextPosX + Math.sign(moveVector.x) * pRadius) / 2);

          if (!isTileSolid(checkGridX, currentGridZ)) {
            camera.position.x = nextPosX;
          }

          // Try moving on Z axis (allows sliding along walls smoothly)
          const nextPosZ = camera.position.z + moveVector.z;
          const currentGridX = Math.floor(camera.position.x / 2);
          const checkGridZ = Math.floor((nextPosZ + Math.sign(moveVector.z) * pRadius) / 2);

          if (!isTileSolid(currentGridX, checkGridZ)) {
            camera.position.z = nextPosZ;
          }

          // Dynamic Multi-Material Footsteps
          footstepDistanceRef.current += moveSpeed;
          const stepThreshold = pCurrent.isCrouching ? 1.8 : isSprinting ? 1.0 : 1.4;
          if (footstepDistanceRef.current >= stepThreshold) {
            footstepDistanceRef.current = 0;

            // Material Surface Detection based on Grid Tile
            const pGridX = Math.floor(camera.position.x / 2);
            const pGridZ = Math.floor(camera.position.z / 2);
            const currentTile = floor.grid[pGridZ]?.[pGridX];
            const currentSurface = currentTile?.surfaceType || floor.data.surfaceType || 'concrete';

            horrorAudio.playFootstep(currentSurface, isSprinting, pCurrent.isCrouching);
          }
        }

        const targetHeight = pCurrent.isCrouching ? 0.9 : 1.6;
        camera.position.y += (targetHeight - camera.position.y) * 10 * delta;

        // Stamina Engine (Depletion/Replenishment based on stress & movement type)
        let staminaChange = 0;
        if (isSprinting && isMovingNow) {
          staminaChange = -24 * delta; // Rapid sprint drain
        } else if (pCurrent.isCrouching) {
          if (isMovingNow) {
            staminaChange = -8 * delta; // Moderate crouch-walk drain
          } else {
            staminaChange = -4 * delta; // Slow static crouch drain
          }
        } else {
          // Standing still or walking normally replenishes stamina
          const stressFactor = Math.max(0.1, 1 - ((localPlayerStatsRef.current.stress || 0) / 100));
          const baseReplenish = isMovingNow ? 10.0 : 16.0;
          staminaChange = baseReplenish * stressFactor * delta;
        }

        const prevStamina = localPlayerStatsRef.current.stamina ?? 100;
        const nextStamina = Math.max(0, Math.min(100, prevStamina + staminaChange));
        localPlayerStatsRef.current.stamina = nextStamina;

        if (nextStamina < 30 && isMovingNow) {
          horrorAudio.playExhaustedGasp(nextStamina);
        }

        // 3. Procedural Flickering Flashlight Beam (Malfunctions near monsters)
        if (flashlightRef.current && flashlightTargetRef.current) {
          const isLit = pCurrent.flashlightOn && pCurrent.flashlightBattery > 0;
          flashlightRef.current.visible = isLit;

          const flashForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
          flashlightTargetRef.current.position.copy(camera.position).add(flashForward.multiplyScalar(5));

          if (isLit) {
            // Find proximity to nearest monster in 3D space
            let pNearestMonsterDist = 99;
            floor.monsters.forEach((m) => {
              const mMesh = monstersMeshesRef.current.get(m.id);
              if (mMesh) {
                const d = Math.hypot(camera.position.x - mMesh.position.x, camera.position.z - mMesh.position.z);
                if (d < pNearestMonsterDist) pNearestMonsterDist = d;
              }
            });

            let intensity = 3.2;
            if (pCurrent.stress > 50 || pCurrent.flashlightBattery < 20 || pNearestMonsterDist < 10.0) {
              const proximityFactor = pNearestMonsterDist < 10.0 ? (10.0 - pNearestMonsterDist) / 10.0 : 0;
              const flickerChance = 0.25 + proximityFactor * 0.65; // Massive flicker chance closer to entities
              const rate = 0.03 + proximityFactor * 0.12;

              if (Math.sin(time * rate) * Math.random() < flickerChance - 0.5 || Math.random() < 0.08) {
                // Dim down or black out completely
                intensity = Math.random() < 0.25 ? 0 : 0.1 + Math.random() * 1.8;
                if (Math.random() < 0.06) {
                  horrorAudio.playFlashlightFlicker();
                }
              }
            }
            flashlightRef.current.intensity = intensity;
          }
        }

        // Aura Ward Mesh Visibility
        if (auraMeshRef.current) {
          auraMeshRef.current.visible = pCurrent.repelAuraActive;
          if (pCurrent.repelAuraActive) {
            auraMeshRef.current.rotation.y += 2 * delta;
          }
        }

        // 2.5 AI BOT SQUADMATE COMPANION TICK (NAVIGATION, PUZZLE SOLVING & MONSTER WARDING)
        if (multiplayerConfig?.botConfig?.enabled && botMeshRef.current) {
          const bCfg = multiplayerConfig.botConfig;
          const botGroup = botMeshRef.current;
          const botPos = botPosRef.current;

          // A. Find target: Threatening Entity, Unsolved objective, or Player proximity
          let targetX = camera.position.x - Math.sin(yawRef.current) * 2.2;
          let targetZ = camera.position.z - Math.cos(yawRef.current) * 2.2;
          let targetObj: InteractiveObject | null = null;
          let activeThreatMonster: { name: string; x: number; z: number; distToPlayer: number } | null = null;

          // Check if any monster is threatening the player or bot within 15 meters
          floor.monsters.forEach((m) => {
            const mGroup = monstersMeshesRef.current.get(m.id);
            if (mGroup) {
              const mPlayerDist = Math.hypot(camera.position.x - mGroup.position.x, camera.position.z - mGroup.position.z);
              if (mPlayerDist < 15.0) {
                if (!activeThreatMonster || mPlayerDist < activeThreatMonster.distToPlayer) {
                  activeThreatMonster = {
                    name: m.name,
                    x: mGroup.position.x,
                    z: mGroup.position.z,
                    distToPlayer: mPlayerDist,
                  };
                }
              }
            }
          });

          // TACTICAL BODYGUARD INTERCEPT: Position bot between player and approaching monster!
          if (activeThreatMonster) {
            targetX = camera.position.x + (activeThreatMonster.x - camera.position.x) * 0.45;
            targetZ = camera.position.z + (activeThreatMonster.z - camera.position.z) * 0.45;
          } else {
            const unsolvedObj = floor.interactiveObjects.find(
              (o) => !o.interacted && (o.type === 'fuse_box' || o.type === 'steam_valve' || o.type === 'altar' || o.type === 'quest_target' || o.type === 'decode_radio' || o.type === 'fix_generator')
            );

            if (unsolvedObj) {
              const objX = unsolvedObj.x * 2 + 1.0;
              const objZ = unsolvedObj.z * 2 + 1.0;
              const distToObj = Math.hypot(camera.position.x - objX, camera.position.z - objZ);

              if (distToObj < 14.0 || bCfg.iq === 'smart' || bCfg.iq === 'big_brain') {
                targetX = objX;
                targetZ = objZ;
                targetObj = unsolvedObj;
              }
            }
          }

          // B. Movement & Steering
          const bDx = targetX - botPos.x;
          const bDz = targetZ - botPos.z;
          const bDist = Math.hypot(bDx, bDz);

          if (bDist > 0.8) {
            const targetYaw = Math.atan2(bDx, bDz);
            botPos.rotationY += (targetYaw - botPos.rotationY) * 5.0 * delta;

            const botSpeedMap: Record<BotIqLevel, number> = {
              dumb: 2.0,
              normal: 2.8,
              smart: 3.6,
              big_brain: 5.0,
            };
            const bSpeed = botSpeedMap[bCfg.iq] * delta;

            const nextBotX = botPos.x + Math.sin(botPos.rotationY) * bSpeed;
            const nextBotZ = botPos.z + Math.cos(botPos.rotationY) * bSpeed;

            const gX = Math.floor(nextBotX / 2);
            const gZ = Math.floor(nextBotZ / 2);

            if (
              gX >= 0 &&
              gX < floor.size &&
              gZ >= 0 &&
              gZ < floor.size &&
              !floor.grid[gZ][gX].isWall
            ) {
              botPos.x = nextBotX;
              botPos.z = nextBotZ;
            }
          }

          botGroup.position.set(botPos.x, 0, botPos.z);
          botGroup.rotation.y = botPos.rotationY;

          // Update Bot Spotlight
          if (botSpotlightRef.current && botSpotlightTargetRef.current) {
            botSpotlightRef.current.position.set(botPos.x, 1.4, botPos.z);
            botSpotlightTargetRef.current.position.set(
              botPos.x + Math.sin(botPos.rotationY) * 6,
              1.0,
              botPos.z + Math.cos(botPos.rotationY) * 6
            );
          }

          // C. Puzzle Auto-Solving
          if (
            targetObj &&
            Math.hypot(botPos.x - (targetObj.x * 2 + 1.0), botPos.z - (targetObj.z * 2 + 1.0)) < 2.5
          ) {
            if (botCurrentPuzzleIdRef.current !== targetObj.id) {
              botCurrentPuzzleIdRef.current = targetObj.id;
              botSolveTimerRef.current = 0;
            }

            botSolveTimerRef.current += delta;

            const timeToSolveMap: Record<BotIqLevel, number> = {
              dumb: 16.0,
              normal: 8.0,
              smart: 4.0,
              big_brain: 1.2,
            };
            const reqTime = timeToSolveMap[bCfg.iq];

            if (botSolveTimerRef.current >= reqTime) {
              botSolveTimerRef.current = 0;
              botCurrentPuzzleIdRef.current = null;
              onInteractObject(targetObj.id);
              horrorAudio.playItemInteract();

              setBotRadioMsg({
                text: `[SOLVED] ${targetObj.label} overridden successfully! Sector protocol unlocked.`,
                iq: bCfg.iq,
                name: bCfg.name,
                type: 'puzzle',
              });
              setTimeout(() => setBotRadioMsg(null), 6000);
            }
          }

          // D. Monster Detection & Warding Flashlight
          floor.monsters.forEach((m) => {
            const mGroup = monstersMeshesRef.current.get(m.id);
            if (mGroup) {
              const mDist = Math.hypot(botPos.x - mGroup.position.x, botPos.z - mGroup.position.z);
              if (mDist < 14.0) {
                // Focus bot spotlight beam on monster eyes
                if (botSpotlightTargetRef.current) {
                  botSpotlightTargetRef.current.position.set(
                    mGroup.position.x,
                    mGroup.position.y + 1.0,
                    mGroup.position.z
                  );
                }

                // Active Stun & Pushback Force: Smart/BigBrain bots push back monsters!
                if (mDist < 8.0 && (bCfg.iq === 'smart' || bCfg.iq === 'big_brain' || bCfg.iq === 'normal')) {
                  const pushX = (mGroup.position.x - botPos.x) / (mDist || 1);
                  const pushZ = (mGroup.position.z - botPos.z) / (mDist || 1);
                  mGroup.position.x += pushX * 0.04;
                  mGroup.position.z += pushZ * 0.04;
                }

                const now = Date.now();
                if (now - lastBotRadioTimeRef.current > 6000) {
                  lastBotRadioTimeRef.current = now;
                  const radioTexts: Record<BotIqLevel, string> = {
                    dumb: `AAAAH! ${m.name} is right there! Which way do we run?!`,
                    normal: `🛡️ Stalker ${m.name} spotted ${mDist.toFixed(1)}m away! Holding high-lumen light beam!`,
                    smart: `🛡️ INTERCEPTING ${m.name}! High-lumen UV beam deployed! Entity pushed back!`,
                    big_brain: `⚡ TACTICAL UV OVERDRIVE: ${m.name} blinded and stunned! Step behind me now!`,
                  };

                  setBotRadioMsg({
                    text: radioTexts[bCfg.iq],
                    iq: bCfg.iq,
                    name: bCfg.name,
                    type: 'ward',
                  });
                  setTimeout(() => setBotRadioMsg(null), 5000);
                }
              }
            }
          });
        }

        // 3. Pulse & Rotate Entity Red Auras and Lights (No X-Ray Wallhacks)
        monstersMeshesRef.current.forEach((mGroup) => {
          const auraGlow = mGroup.getObjectByName('redAuraGlow') as THREE.Mesh | undefined;
          const auraLight = mGroup.getObjectByName('redAuraLight') as THREE.PointLight | undefined;
          const auraRing = mGroup.getObjectByName('redAuraRing') as THREE.Mesh | undefined;

          if (auraGlow) {
            const pulse = 1.0 + Math.sin(time * 0.003) * 0.12;
            auraGlow.scale.set(pulse, pulse, pulse);
            if (Array.isArray(auraGlow.material)) {
              auraGlow.material.forEach((mat) => {
                mat.opacity = 0.12 + Math.sin(time * 0.003) * 0.05;
              });
            } else if (auraGlow.material) {
              auraGlow.material.opacity = 0.12 + Math.sin(time * 0.003) * 0.05;
            }
          }

          if (auraLight) {
            // Flicker intensity like raw demonic energy
            auraLight.intensity = 2.5 + Math.sin(time * 0.008) * 0.8 + (Math.random() * 0.25);
          }

          if (auraRing) {
            // Spin the floor containment ring slowly
            auraRing.rotation.z += 1.2 * delta;
            if (Array.isArray(auraRing.material)) {
              auraRing.material.forEach((mat) => {
                mat.opacity = 0.3 + Math.sin(time * 0.004) * 0.1;
              });
            } else if (auraRing.material) {
              auraRing.material.opacity = 0.3 + Math.sin(time * 0.004) * 0.1;
            }
          }

          // Animate shadow embers / void particles
          const particlesGroup = mGroup.getObjectByName('voidParticles') as THREE.Group | undefined;
          if (particlesGroup) {
            particlesGroup.children.forEach((pMesh) => {
              const ud = pMesh.userData;
              pMesh.position.y += ud.speedY * delta;
              ud.angle += ud.speedRot * delta;
              pMesh.position.x = Math.cos(ud.angle) * ud.radius;
              pMesh.position.z = Math.sin(ud.angle) * ud.radius;
              pMesh.position.x += Math.sin(time * 0.005 + ud.baseHeight) * ud.amplitude * delta;
              
              pMesh.rotation.x += ud.speedRot * delta;
              pMesh.rotation.y += ud.speedRot * 0.5 * delta;

              if (pMesh.position.y > 2.5) {
                pMesh.position.y = 0;
                const angle = Math.random() * Math.PI * 2;
                ud.radius = 0.25 + Math.random() * 0.55;
                pMesh.position.x = Math.cos(angle) * ud.radius;
                pMesh.position.z = Math.sin(angle) * ud.radius;
              }

              const scale = Math.max(0.1, 1.2 - (pMesh.position.y / 2.5));
              pMesh.scale.set(scale, scale, scale);
            });
          }

          // Reality Distortion / Twitching jitter
          const jitterChance = 0.14; // 14% chance per frame to twitch
          if (Math.random() < jitterChance) {
            const twitchX = (Math.random() - 0.5) * 0.06;
            const twitchY = (Math.random() - 0.5) * 0.06;
            const twitchZ = (Math.random() - 0.5) * 0.06;
            
            mGroup.children.forEach((child) => {
              if (
                child.name !== 'redAuraGlow' && 
                child.name !== 'redAuraLight' && 
                child.name !== 'redAuraRing' && 
                child.name !== 'voidParticles'
              ) {
                child.position.x += twitchX;
                child.position.y += twitchY;
                child.position.z += twitchZ;
                
                const scaleY = 1.0 + (Math.random() - 0.5) * 0.2;
                const scaleX = 1.0 + (Math.random() - 0.5) * 0.2;
                child.scale.set(scaleX, scaleY, scaleX);
              }
            });
          } else {
            // Smoothly return to normal positions and scales
            mGroup.children.forEach((child) => {
              if (
                child.name !== 'redAuraGlow' && 
                child.name !== 'redAuraLight' && 
                child.name !== 'redAuraRing' && 
                child.name !== 'voidParticles'
              ) {
                child.position.x = THREE.MathUtils.lerp(child.position.x, 0, 14 * delta);
                child.position.y = THREE.MathUtils.lerp(child.position.y, child.userData.originalY ?? child.position.y, 14 * delta);
                child.position.z = THREE.MathUtils.lerp(child.position.z, 0, 14 * delta);
                
                child.scale.x = THREE.MathUtils.lerp(child.scale.x, 1.0, 14 * delta);
                child.scale.y = THREE.MathUtils.lerp(child.scale.y, 1.0, 14 * delta);
                child.scale.z = THREE.MathUtils.lerp(child.scale.z, 1.0, 14 * delta);
              }
            });
          }
        });

        interactiveMeshesRef.current.forEach((mesh, id) => {
          if (mesh) {
            // Smooth Door Hinge Pivot Rotation Animation
            const doorObj = floor.interactiveObjects.find((o) => o.id === id && o.type === 'door');
            if (doorObj && mesh.parent) {
              const targetAngle = doorObj.isOpen ? -Math.PI / 2 : 0;
              mesh.parent.rotation.y = THREE.MathUtils.lerp(mesh.parent.rotation.y, targetAngle, 10 * delta);
            }
            // Ensure interactive meshes render with standard depth testing
            mesh.traverse((child) => {
              if (child instanceof THREE.Mesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                mats.forEach((mat) => {
                  mat.depthTest = true;
                });
              }
            });
          }
        });

        // 4. Darkness, Grace Period & Sanity Tile Calculations
        if (graceTimerRef.current > 0) {
          graceTimerRef.current = Math.max(0, graceTimerRef.current - delta);
        }
        const isGracePeriodActive = graceTimerRef.current > 0;

        const playerGridX = Math.floor((camera.position.x + 1) / 2);
        const playerGridZ = Math.floor((camera.position.z + 1) / 2);
        let inLightTile = false;

        if (
          playerGridZ >= 0 &&
          playerGridZ < floor.size &&
          playerGridX >= 0 &&
          playerGridX < floor.size
        ) {
          const currentTile = floor.grid[playerGridZ][playerGridX];
          inLightTile = currentTile.hasLight;

          // Auto-detect player standing inside grey elevator room -> close doors & ride to next floor
          if (currentTile.textureType === 'elevator' || (playerGridX >= floor.size - 3 && playerGridZ >= floor.size - 3)) {
            if (!hasTriggeredElevatorRideRef.current) {
              hasTriggeredElevatorRideRef.current = true;
              const elevatorObj = floor.interactiveObjects.find((o) => o.type === 'elevator');
              if (elevatorObj) {
                horrorAudio.playElevatorArrive();
                onInteractObjectRef.current(elevatorObj.id);
              }
            }
          }

          // Environmental Hazards Check (Leaking Pipe & Broken Floor)
          if (hazardCooldownRef.current > 0) {
            hazardCooldownRef.current = Math.max(0, hazardCooldownRef.current - delta);
          } else if (currentTile.hazard && currentTile.hazard !== 'none') {
            hazardCooldownRef.current = 1.6; // Cooldown between hazard damage triggers
            if (currentTile.hazard === 'leaking_pipe') {
              localPlayerStatsRef.current.health = Math.max(0, localPlayerStatsRef.current.health - 8);
              localPlayerStatsRef.current.stress = Math.min(100, localPlayerStatsRef.current.stress + 12);
              horrorAudio.playSlimeSquelch();
              camera.position.y -= 0.1;
            } else if (currentTile.hazard === 'broken_floor') {
              localPlayerStatsRef.current.health = Math.max(0, localPlayerStatsRef.current.health - 12);
              localPlayerStatsRef.current.stress = Math.min(100, localPlayerStatsRef.current.stress + 18);
              horrorAudio.playGlassCrack();
              camera.position.y -= 0.15;
            }
          }
        }

        // Random Eerie Atmosphere Audio (Laughs, Giggles, Inky Liquid Squelches)
        if (time - lastEerieAudioTimeRef.current > 9000 && Math.random() < 0.18) {
          lastEerieAudioTimeRef.current = time;
          const rAudio = Math.random();
          if (rAudio < 0.33) {
            horrorAudio.playEvilLaugh();
          } else if (rAudio < 0.66) {
            horrorAudio.playGiggle();
          } else {
            horrorAudio.playSlimeSquelch();
          }
        }

        const isLitByFlashlight = pCurrent.flashlightOn && pCurrent.flashlightBattery > 0;
        const isProtected = inLightTile || isLitByFlashlight;

        // Stealth Factor based on player posture & movement
        let stealthMultiplier = 1.0;
        if (pCurrent.isCrouching) {
          stealthMultiplier = 0.25; // Crouching gives high stealth (75% quieter/hidden)!
        } else if (!isMovingNow) {
          stealthMultiplier = 0.5; // Standing still
        } else if (isSprinting) {
          stealthMultiplier = 1.6; // Sprinting creates heavy noise
        }

        // Animate 3D Objective Guide Beacons
        if (objectiveArrowsGroupRef.current) {
          objectiveArrowsGroupRef.current.children.forEach((child, idx) => {
            const mesh = child as THREE.Mesh;
            if (mesh.userData && mesh.userData.baseY !== undefined) {
              mesh.rotation.y += 1.8 * delta;
              mesh.position.y = mesh.userData.baseY + Math.sin(time * 0.004 + idx) * 0.12;
            }
          });
        }

        // 5. Monster AI & Active Chase Updates
        let nearestMonsterDist = 99;
        let closestSpatialDist = 5.0; // 5 meter threshold for spatial whispers & breathing
        let closestSpatialPan = 0;
        let hasSpatialMonster = false;
        let closestSpatialType: MonsterType | null = null;
        let closestSpatialState: string | null = null;
        let closestSpatialOccluded = false;

        const cameraForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);

        let closestChasingMonster: { type: MonsterType; dist: number; state: string } | null = null;

        const updatedMonsters = floor.monsters.map((m) => {
          const monsterGroup = monstersMeshesRef.current.get(m.id);
          if (!monsterGroup) return m;

          const mX = monsterGroup.position.x / 2;
          const mZ = monsterGroup.position.z / 2;
          const pX = camera.position.x / 2;
          const pZ = camera.position.z / 2;

          const dist = Math.hypot(pX - mX, pZ - mZ);
          if (dist < nearestMonsterDist) nearestMonsterDist = dist;

          // Line of Sight (Raycast across grid tiles between player and monster)
          let hasLineOfSight = true;
          const steps = Math.max(1, Math.floor(dist));
          for (let s = 1; s < steps; s++) {
            const checkGridX = Math.floor(pX + (mX - pX) * (s / steps));
            const checkGridZ = Math.floor(pZ + (mZ - pZ) * (s / steps));
            if (
              checkGridX >= 0 && checkGridX < floor.size &&
              checkGridZ >= 0 && checkGridZ < floor.size &&
              floor.grid[checkGridZ]?.[checkGridX]?.isWall
            ) {
              hasLineOfSight = false;
              break;
            }
          }

          // Spatial Audio Distance & Panning Check (< 5m world distance)
          const worldDist = Math.hypot(camera.position.x - monsterGroup.position.x, camera.position.z - monsterGroup.position.z);
          if (worldDist <= 5.0 && worldDist < closestSpatialDist) {
            closestSpatialDist = worldDist;
            hasSpatialMonster = true;
            closestSpatialType = m.type;
            closestSpatialState = m.state;
            closestSpatialOccluded = !hasLineOfSight;

            const toMonsterVec = new THREE.Vector3(monsterGroup.position.x - camera.position.x, 0, monsterGroup.position.z - camera.position.z);
            if (worldDist > 0.001) toMonsterVec.divideScalar(worldDist);

            closestSpatialPan = Math.max(-1.0, Math.min(1.0, cameraRight.dot(toMonsterVec)));
          }

          const toMonsterVec = new THREE.Vector3(monsterGroup.position.x - camera.position.x, 0, monsterGroup.position.z - camera.position.z).normalize();
          const dotToMonster = cameraForward.dot(toMonsterVec);
          const isPlayerLookingAtMonster = dotToMonster > 0.35; // Generous view cone check

          // Light vs Darkness Detection
          const isPlayerInLight = pCurrent.flashlightOn || pCurrent.lighterLit || floor.data.theme !== 'blackout';
          const isMonsterIlluminated = hasLineOfSight && isPlayerLookingAtMonster && pCurrent.flashlightOn;

          let monsterSpeed = m.speed * delta;
          let moveDir = new THREE.Vector3(pX - mX, 0, pZ - mZ).normalize();
          let nextState: MonsterEntity['state'] = m.state || 'stalking';

          // Attack Cooldown Management
          let attackCd = monsterAttackCooldownMap.current.get(m.id) || 0;
          if (attackCd > 0) {
            attackCd = Math.max(0, attackCd - delta);
            monsterAttackCooldownMap.current.set(m.id, attackCd);
            monsterSpeed *= 0.25; // Slow down during attack recovery recoil
          }

          // DYNAMIC MULTI-ENTITY MECHANIC & SEARCH / PATROL ENGINE
          let difficultySpeedMult = 1.0;
          if (difficulty === 'Nightmare') difficultySpeedMult = 1.35;
          else if (difficulty === 'Abyssal') difficultySpeedMult = 1.65;

          const basePatrolSpeed = 0.9 * delta * (m.speed || 1.15) * difficultySpeedMult;
          const baseStalkSpeed = 1.9 * delta * (m.speed || 1.15) * difficultySpeedMult;
          const baseFrenzySpeed = 3.6 * delta * (m.speed || 1.15) * difficultySpeedMult;

          // 0. PATROL & SOUND SEARCH TARGET SETUP
          if (!m.patrolTarget) {
            let foundTile = false;
            for (let tr = 0; tr < 20 && !foundTile; tr++) {
              const rx = Math.floor(1 + Math.random() * (floor.size - 2));
              const rz = Math.floor(1 + Math.random() * (floor.size - 2));
              if (!floor.grid[rz]?.[rx]?.isWall) {
                m.patrolTarget = { x: rx, z: rz };
                foundTile = true;
              }
            }
          }

          // Hear player sprinting footstep noise within 22m radius -> Trigger SEARCH state
          if ((pCurrent.isSprinting && isMovingNow) && dist < 22.0 && m.state !== 'frenzy') {
            m.searchTarget = { x: Math.floor(pX), z: Math.floor(pZ) };
            m.searchTimer = 4.0;
            nextState = 'search';
          }

          // 1. SILENT LURKER / WEEPING EXECUTIONER / HOLLOW WARDEN (LOOK-TO-FREEZE / WEEPING ANGEL)
          const isWeepingType = m.type === 'SILENT_LURKER' || m.type === 'WEEPING_EXECUTIONER' || m.type === 'HOLLOW_WARDEN' || m.id === '1';
          
          if (isWeepingType && (isMonsterIlluminated || isPlayerLookingAtMonster)) {
            monsterSpeed = 0; // Frozen solid like a statue when looked at or lit!
            nextState = 'frozen';

            let curFrozen = (monsterFrozenDurationMap.current.get(m.id) || 0) + delta;
            monsterFrozenDurationMap.current.set(m.id, curFrozen);

            // Subtle vibration
            monsterGroup.position.x += (Math.random() - 0.5) * 0.02;
            monsterGroup.position.z += (Math.random() - 0.5) * 0.02;

            // Stunned & forced backward when held in flashlight beam
            if (curFrozen >= 1.8 && isPlayerLookingAtMonster && pCurrent.flashlightOn) {
              nextState = 'stunned';
              monsterSpeed = basePatrolSpeed * 0.8;
              moveDir.negate(); // Retreats backward into shadows continuously
              horrorAudio.playMonsterWarningGrowl();
            }
          } else {
            monsterFrozenDurationMap.current.set(m.id, 0);

            // Repel Ward aura check
            if (pCurrent.repelAuraActive && dist < 8.0) {
              monsterSpeed = basePatrolSpeed * 0.3;
              moveDir.negate();
              nextState = 'patrol';
            }
            // 2. BLIND STALKER / VOID CRAWLER (ACOUSTIC / HEARING MECHANIC)
            else if (m.type === 'BLIND_STALKER' || m.type === 'VOID_CRAWLER' || m.type === 'CRAWLING_WRAITH') {
              if (pCurrent.isCrouching || !isMovingNow) {
                if (m.state === 'search' && m.searchTarget && (m.searchTimer || 0) > 0) {
                  // Move towards noise search target
                  moveDir.set(m.searchTarget.x - mX, 0, m.searchTarget.z - mZ).normalize();
                  monsterSpeed = baseStalkSpeed * 0.9;
                  nextState = 'search';
                  m.searchTimer = (m.searchTimer || 4.0) - delta;
                  if (Math.hypot(m.searchTarget.x - mX, m.searchTarget.z - mZ) < 1.0) {
                    m.searchTimer = Math.max(0, m.searchTimer - delta * 2);
                  }
                } else {
                  // Patrol waypoints
                  nextState = 'patrol';
                  if (m.patrolTarget) {
                    moveDir.set(m.patrolTarget.x - mX, 0, m.patrolTarget.z - mZ).normalize();
                    monsterSpeed = basePatrolSpeed * 0.85;
                    if (Math.hypot(m.patrolTarget.x - mX, m.patrolTarget.z - mZ) < 1.0) {
                      delete m.patrolTarget;
                    }
                  }
                }
              } else {
                // Player is sprinting or walking: Monster hears footsteps and charges!
                monsterSpeed = isSprinting ? baseFrenzySpeed * 1.3 : baseStalkSpeed * 1.2;
                nextState = isSprinting ? 'frenzy' : 'stalking';
              }
            }
            // 3. DREAD LURKER / APEX NIGHTMARE (ELDRITCH SANITY DRAIN HAZARD)
            else if (m.type === 'DREAD_LURKER' || m.type === 'APEX_NIGHTMARE') {
              if (isPlayerLookingAtMonster && dist < 12.0) {
                // Looking directly at face drains sanity
                localPlayerStatsRef.current.sanity = Math.max(0, localPlayerStatsRef.current.sanity - 1.2 * delta);
              }

              if (isMonsterIlluminated) {
                monsterSpeed = basePatrolSpeed * 0.25; // Slowed by light beam
                nextState = 'stalking';
              } else if (hasLineOfSight && dist < 15.0) {
                monsterSpeed = baseStalkSpeed;
                nextState = 'stalking';
              } else if (m.state === 'search' && m.searchTarget && (m.searchTimer || 0) > 0) {
                moveDir.set(m.searchTarget.x - mX, 0, m.searchTarget.z - mZ).normalize();
                monsterSpeed = baseStalkSpeed;
                nextState = 'search';
                m.searchTimer = (m.searchTimer || 4.0) - delta;
              } else {
                monsterSpeed = basePatrolSpeed;
                nextState = 'patrol';
                if (m.patrolTarget) {
                  moveDir.set(m.patrolTarget.x - mX, 0, m.patrolTarget.z - mZ).normalize();
                  if (Math.hypot(m.patrolTarget.x - mX, m.patrolTarget.z - mZ) < 1.0) {
                    delete m.patrolTarget;
                  }
                }
              }
            }
            // 4. SIGHTLESS SCREAMER / BLOOD SIREN / NIGHTMARE BANSHEE (LIGHT-SHY PHANTOM)
            else if (m.type === 'SIGHTLESS_SCREAMER' || m.type === 'BLOOD_SIREN' || m.type === 'NIGHTMARE_BANSHEE') {
              if (isMonsterIlluminated && dist < 14.0) {
                monsterSpeed = baseFrenzySpeed * 1.1;
                nextState = 'frenzy';
              } else if (!pCurrent.flashlightOn && pCurrent.isCrouching) {
                monsterSpeed = basePatrolSpeed * 0.4;
                nextState = 'patrol';
              } else if (hasLineOfSight && dist < 12.0) {
                monsterSpeed = baseStalkSpeed;
                nextState = 'stalking';
              } else {
                monsterSpeed = basePatrolSpeed;
                nextState = 'patrol';
                if (m.patrolTarget) {
                  moveDir.set(m.patrolTarget.x - mX, 0, m.patrolTarget.z - mZ).normalize();
                  if (Math.hypot(m.patrolTarget.x - mX, m.patrolTarget.z - mZ) < 1.0) {
                    delete m.patrolTarget;
                  }
                }
              }
            }
            // 5. PHANTOM COLLECTOR / SOUL REAPER (SANITY HUNTER)
            else if (m.type === 'PHANTOM_COLLECTOR' || m.type === 'SOUL_REAPER') {
              if (pCurrent.sanity > 65) {
                monsterSpeed = basePatrolSpeed * 0.5;
                nextState = 'patrol';
                if (m.patrolTarget) {
                  moveDir.set(m.patrolTarget.x - mX, 0, m.patrolTarget.z - mZ).normalize();
                  if (Math.hypot(m.patrolTarget.x - mX, m.patrolTarget.z - mZ) < 1.0) {
                    delete m.patrolTarget;
                  }
                }
              } else {
                monsterSpeed = baseFrenzySpeed;
                nextState = 'frenzy';
              }
            }
            // 6. DEFAULT STALKER MECHANIC (PATROL / SEARCH / CHASE ROUTING)
            else {
              if (isMonsterIlluminated || (isPlayerInLight && dist < 10.0)) {
                monsterSpeed = baseFrenzySpeed;
                nextState = 'frenzy';
              } else if (hasLineOfSight && dist <= 20.0) {
                monsterSpeed = baseStalkSpeed;
                nextState = 'stalking';
              } else if (m.state === 'search' && m.searchTarget && (m.searchTimer || 0) > 0) {
                moveDir.set(m.searchTarget.x - mX, 0, m.searchTarget.z - mZ).normalize();
                monsterSpeed = baseStalkSpeed * 0.95;
                nextState = 'search';
                m.searchTimer = (m.searchTimer || 4.0) - delta;
                if (Math.hypot(m.searchTarget.x - mX, m.searchTarget.z - mZ) < 1.0) {
                  m.searchTimer = Math.max(0, m.searchTimer - delta * 2);
                }
              } else {
                monsterSpeed = basePatrolSpeed;
                nextState = 'patrol';
                if (m.patrolTarget) {
                  moveDir.set(m.patrolTarget.x - mX, 0, m.patrolTarget.z - mZ).normalize();
                  if (Math.hypot(m.patrolTarget.x - mX, m.patrolTarget.z - mZ) < 1.0) {
                    delete m.patrolTarget;
                  }
                }
              }
            }
          }

          // SPOT / DETECTION AUDIO & HEAD TURNING
          const isFrenzyNow = nextState === 'frenzy';
          const wasDetected = monsterDetectionMap.current.get(m.id) || false;
          if (isFrenzyNow && !wasDetected && graceTimerRef.current <= 0) {
            monsterDetectionMap.current.set(m.id, true);
            horrorAudio.playSpottedSnarl();
            if (nextState === 'frenzy') {
              horrorAudio.playMonsterRoar();
            }
          } else if (!isFrenzyNow) {
            monsterDetectionMap.current.set(m.id, false);
          }

          // Apply Movement with Corridor Wall-Sliding Collision & Creepy Animations
          if (monsterGroup.visible) {
            // Anti-clip & Map Boundary rescue check
            const currGridX = Math.floor(monsterGroup.position.x / 2);
            const currGridZ = Math.floor(monsterGroup.position.z / 2);

            if (
              currGridX < 1 || currGridX >= floor.size - 1 ||
              currGridZ < 1 || currGridZ >= floor.size - 1 ||
              floor.grid[currGridZ]?.[currGridX]?.isWall
            ) {
              // Smoothly push clipped monster to closest adjacent open floor tile
              let rescued = false;
              for (let radius = 1; radius < 5 && !rescued; radius++) {
                for (let dr = -radius; dr <= radius && !rescued; dr++) {
                  for (let dc = -radius; dc <= radius && !rescued; dc++) {
                    const nc = currGridX + dc;
                    const nr = currGridZ + dr;
                    if (
                      nr >= 1 && nr < floor.size - 1 &&
                      nc >= 1 && nc < floor.size - 1 &&
                      !floor.grid[nr]?.[nc]?.isWall
                    ) {
                      monsterGroup.position.x = nc * 2 + 1.0;
                      monsterGroup.position.z = nr * 2 + 1.0;
                      rescued = true;
                    }
                  }
                }
              }
            }

            if (monsterSpeed > 0) {
              const stepAmount = monsterSpeed * 2.2;
              const moveX = moveDir.x * stepAmount;
              const moveZ = moveDir.z * stepAmount;

              const nextWorldX = monsterGroup.position.x + moveX;
              const nextWorldZ = monsterGroup.position.z + moveZ;

              const targetGridX = Math.floor(nextWorldX / 2);
              const targetGridZ = Math.floor(nextWorldZ / 2);

              // Check closed door at target grid square
              const closedDoorAtTarget = floor.interactiveObjects.find(
                (o) => o.type === 'door' && o.x === targetGridX && o.z === targetGridZ && !o.isOpen
              );

              if (closedDoorAtTarget) {
                // Monster pauses at closed door, clawing and splintering wood for 2.2s before bursting through!
                monsterSpeed = 0;
                let breakTimer = (monsterDoorBreakMap.current.get(closedDoorAtTarget.id) || 0) + delta;
                monsterDoorBreakMap.current.set(closedDoorAtTarget.id, breakTimer);

                if (Math.random() < 0.12) horrorAudio.playGlassCrack();

                if (breakTimer >= 2.2) {
                  closedDoorAtTarget.isOpen = true;
                  closedDoorAtTarget.isLocked = false;
                  horrorAudio.playCreakyDoor();
                  horrorAudio.playMonsterRoar();
                  monsterDoorBreakMap.current.set(closedDoorAtTarget.id, 0);
                }
              } else if (
                targetGridX >= 1 && targetGridX < floor.size - 1 &&
                targetGridZ >= 1 && targetGridZ < floor.size - 1 &&
                !floor.grid[targetGridZ][targetGridX].isWall
              ) {
                monsterGroup.position.x = nextWorldX;
                monsterGroup.position.z = nextWorldZ;
              } else {
                const tryGridX = Math.floor(nextWorldX / 2);
                const safeCurrGridZ = Math.floor(monsterGroup.position.z / 2);
                if (tryGridX >= 1 && tryGridX < floor.size - 1 && safeCurrGridZ >= 1 && safeCurrGridZ < floor.size - 1 && !floor.grid[safeCurrGridZ]?.[tryGridX]?.isWall) {
                  monsterGroup.position.x = nextWorldX;
                }
                const tryGridZ = Math.floor(nextWorldZ / 2);
                const safeCurrGridX = Math.floor(monsterGroup.position.x / 2);
                if (tryGridZ >= 1 && tryGridZ < floor.size - 1 && safeCurrGridX >= 1 && safeCurrGridX < floor.size - 1 && !floor.grid[tryGridZ]?.[safeCurrGridX]?.isWall) {
                  monsterGroup.position.z = nextWorldZ;
                }
              }
            }

            // Head and Torso turn directly at player
            monsterGroup.lookAt(camera.position.x, monsterGroup.position.y, camera.position.z);

            // PROCEDURAL ARCHETYPE-SPECIFIC LOCOMOTION & WALKING STYLE ENGINE
            const animCycle = time * 0.012;
            const strideFreq = isFrenzyNow ? 4.2 : (nextState === 'stalking' ? 2.4 : 1.4);

            // Rework: Creepy unpredictable supernatural micro-twitching / phase shifts (Artistic & Organic)
            let glitchOffsetX = 0;
            let glitchOffsetZ = 0;
            let glitchRotY = 0;
            const isChasing = m.state === 'frenzy' || nextState === 'frenzy';
            if (Math.random() > (isChasing ? 0.94 : 0.982)) {
              glitchOffsetX = (Math.random() - 0.5) * (isChasing ? 0.48 : 0.22);
              glitchOffsetZ = (Math.random() - 0.5) * (isChasing ? 0.48 : 0.22);
              glitchRotY = (Math.random() - 0.5) * 0.5;
            }

            if (m.type === 'INK_SLUDGE' || m.type === 'ABYSSAL_STALKER') {
              // 1. SLUG / SLIME SLIDER: Flat floor creeping sludge lake with undulating pulse
              monsterGroup.position.y = 0.02 + Math.sin(animCycle * 1.8) * 0.03;
              // Reworked: Dramatic organic pulsating breath expansion
              const slugPulse = Math.sin(animCycle * 2.8) * 0.35;
              monsterGroup.scale.set(1.15 + slugPulse, 0.30 - slugPulse * 0.15, 1.15 - slugPulse);
              monsterGroup.rotation.z = Math.sin(animCycle * 1.4) * 0.18;

              monsterGroup.children.forEach((child, i) => {
                if (child instanceof THREE.Mesh) {
                  child.rotation.y += 0.04;
                  child.scale.x = 1.0 + Math.sin(animCycle * 3.5 + i) * 0.25;
                }
              });
            } else if (m.type === 'CRAWLING_WRAITH' || m.type === 'VOID_CRAWLER') {
              // 2. ARACHNID & VOID CRAWLER: Low-slung 8-leg predatory skittering gait
              // Reworked: Multi-joint leg snaps and rapid scuttling
              const crawlBob = Math.abs(Math.sin(animCycle * strideFreq * 2.2));
              monsterGroup.position.y = 0.05 + crawlBob * 0.20;
              monsterGroup.rotation.z = Math.sin(animCycle * strideFreq * 1.8) * 0.28;
              monsterGroup.rotation.x = 0.40 + Math.cos(animCycle * strideFreq) * 0.16;

              monsterGroup.children.forEach((child, i) => {
                if (child instanceof THREE.Mesh) {
                  const legPhase = i * 0.9;
                  // Snappy arachnid movement: sharp square-wave-like leg cycle
                  const swingSin = Math.sin(animCycle * strideFreq * 2.8 + legPhase);
                  child.rotation.z = (swingSin > 0 ? 1 : -1) * Math.pow(Math.abs(swingSin), 0.7) * 0.6;
                  child.rotation.x = Math.cos(animCycle * strideFreq * 2.2 + legPhase) * 0.45;
                }
              });
            } else if (m.type === 'BLIND_STALKER' || m.type === 'SILENT_LURKER' || m.type === 'OBSCURED_PHANTOM') {
              // 3. WALL CREEPER / HANDS ON WALL: Gaunt stalker leaning against masonry, scraping claws
              const mTileX = Math.floor(monsterGroup.position.x / 2);
              const mTileZ = Math.floor(monsterGroup.position.z / 2);

              const wallLeft = floor.grid[mTileZ]?.[mTileX - 1]?.isWall;
              const wallRight = floor.grid[mTileZ]?.[mTileX + 1]?.isWall;
              const isNearWall = wallLeft || wallRight;

              const footstepDrop = Math.abs(Math.sin(animCycle * strideFreq));
              monsterGroup.position.y = footstepDrop * 0.14;
              monsterGroup.rotation.x = 0.25 + Math.sin(animCycle * strideFreq * 0.5) * 0.06;

              if (isNearWall) {
                // Lean into the wall and drag gaunt clawed hand along surface
                monsterGroup.rotation.z = wallLeft ? -0.38 : 0.38;
                monsterGroup.children.forEach((child) => {
                  if (child instanceof THREE.Mesh && child.geometry instanceof THREE.CylinderGeometry) {
                    child.rotation.z = wallLeft ? -1.25 : 1.25; // Hand stretched onto wall
                    child.rotation.x = Math.sin(animCycle * 2.4) * 0.35; // Scraping motion
                  }
                });
              } else {
                monsterGroup.rotation.z = Math.sin(animCycle * strideFreq) * 0.18;
              }
            } else if (m.type === 'WEEPING_EXECUTIONER' || m.type === 'HOLLOW_WARDEN') {
              // 4. HEAVY EXECUTIONER & MANNEQUIN: Stiff, rigid, lumbering stone statue stride
              const heavyStepCycle = animCycle * strideFreq * 0.85;
              const heavyStep = Math.abs(Math.sin(heavyStepCycle));
              monsterGroup.position.y = heavyStep * 0.12;
              monsterGroup.rotation.x = 0.05;
              monsterGroup.rotation.z = Math.sin(heavyStepCycle) * 0.08;

              // Reworked: Lumbering heavy stomp screenshake when nearby!
              if (heavyStep > 0.92 && dist < 6.0) {
                // Camera shake effect during heavy stomps
                camera.position.x += (Math.random() - 0.5) * 0.03 * (6.0 - dist);
                camera.position.y += (Math.random() - 0.5) * 0.03 * (6.0 - dist);
              }

              monsterGroup.children.forEach((child, i) => {
                if (child.userData?.isHead) {
                  // Uncanny stair-step/quantized turns
                  child.rotation.y = Math.floor(Math.sin(animCycle * 1.8) * 3) * 0.18;
                } else if (child instanceof THREE.Mesh) {
                  const isLeft = i % 2 === 0;
                  child.rotation.x = (isLeft ? 0.24 : -0.24) * Math.sin(heavyStepCycle);
                }
              });
            } else if (m.type === 'PULSE_BANSHEE' || m.type === 'SIGHTLESS_SCREAMER' || m.type === 'BLOOD_SIREN' || m.type === 'NIGHTMARE_BANSHEE' || m.type === 'TORMENTED_MAIDEN') {
              // 5. ETHEREAL PHANTOM / BANSHEE: Serpentine floating wraith (Zero floor impact, smooth wavy float)
              const floatHeight = isFrenzyNow ? 0.70 : 0.50;
              // Reworked: Sinusoidal multi-axis float wave
              monsterGroup.position.y = floatHeight + Math.sin(animCycle * 2.2) * 0.28;
              monsterGroup.rotation.z = Math.sin(animCycle * 1.6) * 0.20;
              monsterGroup.rotation.x = 0.15 + Math.cos(animCycle * 1.8) * 0.12;

              monsterGroup.children.forEach((child, i) => {
                if (child.userData?.isHead) {
                  child.rotation.y = Math.sin(animCycle * 3.5) * 0.45;
                  // Head floats and detaches/bobs independently for spooky ethereal look
                  child.position.y = 2.45 + Math.sin(animCycle * 4.5) * 0.15;
                } else if (child instanceof THREE.Mesh) {
                  child.rotation.z += Math.sin(animCycle * 2.8 + i) * 0.05;
                }
              });
            } else {
              // 6. PREDATORY TALL STALKER (SILENT LURKER, DREAD INCUBUS, APEX NIGHTMARE)
              const footstepDrop = Math.abs(Math.sin(animCycle * strideFreq));
              monsterGroup.position.y = footstepDrop * 0.22;

              // Reworked: Stalker leans forward aggressively during high speeds
              const stalkLean = isFrenzyNow ? 0.42 : (nextState === 'stalking' ? 0.28 : 0.12);
              monsterGroup.rotation.x = stalkLean + Math.sin(animCycle * strideFreq * 0.5) * 0.08;

              const shoulderRoll = Math.sin(animCycle * strideFreq) * (isFrenzyNow ? 0.32 : 0.18);
              monsterGroup.rotation.z = shoulderRoll;

              // Spasmodic head twitches
              const twitchImpulse = Math.sin(animCycle * 5.8);
              if (twitchImpulse > 0.90) {
                monsterGroup.rotation.y += (Math.random() - 0.5) * 0.45;
                monsterGroup.rotation.x += (Math.random() - 0.5) * 0.28;
              }

              monsterGroup.children.forEach((child, i) => {
                if (child.userData?.isHead) {
                  child.rotation.z = Math.sin(animCycle * 1.8) * 0.20;
                } else if (child instanceof THREE.Mesh) {
                  const isLeft = i % 2 === 0;
                  const armPhase = isLeft ? 0 : Math.PI;

                  if (child.geometry instanceof THREE.CylinderGeometry || child.geometry instanceof THREE.BoxGeometry) {
                    const armSwing = Math.sin(animCycle * strideFreq + armPhase) * (isFrenzyNow ? 1.05 : 0.55);
                    child.rotation.x = armSwing + 0.40;
                    child.rotation.z = (isLeft ? 0.25 : -0.25) + Math.cos(animCycle * strideFreq * 0.5) * 0.15;
                  }
                }
              });

              if (isFrenzyNow) {
                const fPulse = 1.0 + Math.sin(animCycle * 6.5) * 0.15;
                monsterGroup.scale.set(fPulse, 1.05 + Math.cos(animCycle * 6.5) * 0.20, fPulse);
              } else {
                monsterGroup.scale.set(1, 1, 1);
              }
            }

            // Apply single-frame supernatural glitch offset for visual terror
            if (glitchOffsetX !== 0 || glitchOffsetZ !== 0) {
              monsterGroup.position.x += glitchOffsetX;
              monsterGroup.position.z += glitchOffsetZ;
              monsterGroup.rotation.y += glitchRotY;
            }

            monsterGroup.children.forEach((child) => {
              if (child instanceof THREE.Mesh && child.material && 'opacity' in child.material && child.material.transparent) {
                child.material.opacity = 0.65 + Math.sin(animCycle * 2.4) * 0.35;
              }
            });
          }

          // PHYSICAL ATTACK STRIKE & PRE-JUMPSCARE SCREEN CRACK MECHANIC (< 1.4m)
          if (dist < 1.4 && (nextState as MonsterEntity['state']) !== 'jumpscare' && monsterGroup.visible && graceTimerRef.current <= 0) {
            if (attackCd <= 0) {
              // Increment screen crack count (1st strike = crack 1, 2nd strike = crack 2, 3rd strike = shatter & full jumpscare!)
              screenCrackCountRef.current = (screenCrackCountRef.current || 0) + 1;
              const crackLvl = screenCrackCountRef.current;

              // Deal Heavy Strike Damage & Sanity Loss
              localPlayerStatsRef.current.health = Math.max(0, localPlayerStatsRef.current.health - 34);
              localPlayerStatsRef.current.sanity = Math.max(0, localPlayerStatsRef.current.sanity - 30);
              localPlayerStatsRef.current.stress = 100;
              localPlayerStatsRef.current.screenCrackCount = crackLvl;

              // Play Visceral Glass Crack and Strike Audio
              horrorAudio.playGlassCrack();
              horrorAudio.playMonsterStrike();

              // Camera Impulse Shake on Hit
              camera.position.x += (Math.random() - 0.5) * 0.3;
              camera.position.y += (Math.random() - 0.5) * 0.3;

              // Set Attack Cooldown (2.0s) so player isn't continuously glued
              monsterAttackCooldownMap.current.set(m.id, 2.0);

              // RECOIL KNOCKBACK: Push Monster Back 2.8 Meters so player CAN ESCAPE!
              const recoilX = monsterGroup.position.x - moveDir.x * 2.8;
              const recoilZ = monsterGroup.position.z - moveDir.z * 2.8;
              const rGridX = Math.floor(recoilX / 2);
              const rGridZ = Math.floor(recoilZ / 2);
              if (rGridX >= 0 && rGridX < floor.size && rGridZ >= 0 && rGridZ < floor.size && !floor.grid[rGridZ][rGridX].isWall) {
                monsterGroup.position.x = recoilX;
                monsterGroup.position.z = recoilZ;
              }

              // JUMPSCARE triggers if 3 cracks reached OR health reaches 0!
              if ((crackLvl >= 3 || localPlayerStatsRef.current.health <= 0) && m.state !== 'jumpscare') {
                nextState = 'jumpscare';
                horrorAudio.playGlassShatter();
                horrorAudio.playEvilLaugh();
                onTriggerJumpscareRef.current(m);
                horrorAudio.playJumpscareStinger();
              }
            }
          } else {
            // Reset contact timer when player escapes beyond 1.5m
            monsterContactMap.current.set(m.id, 0);
          }

          if (nextState === 'frenzy' || nextState === 'stalking') {
            if (!closestChasingMonster || dist < closestChasingMonster.dist) {
              closestChasingMonster = { type: m.type, dist, state: nextState };
            }
          }

          return {
            ...m,
            x: monsterGroup.position.x / 2,
            z: monsterGroup.position.z / 2,
            distanceToPlayer: dist,
            state: nextState,
          };
        });

        // High-frequency audio and telemetry updates are now safely deferred and throttled
        // inside the 5Hz physics and performance scheduling middleware below to eliminate UI lag!

        // 6. Check Interactive Objects Distance
        let closestObj: { id: string; label: string; dist: number } | null = null;
        interactiveMeshesRef.current.forEach((mesh, id) => {
          const obj = floor.interactiveObjects.find((o) => o.id === id);
          if (!obj || obj.interacted) return;

          const objX = (obj.x * 2) + 1.0;
          const objZ = (obj.z * 2) + 1.0;
          const dist = Math.hypot(camera.position.x - objX, camera.position.z - objZ);

          if (dist < 2.2 && (!closestObj || dist < closestObj.dist)) {
            closestObj = { id: obj.id, label: obj.label, dist };
          }
        });
        nearestInteractObjectRef.current = closestObj;

        // Dynamic PointLight assignment to 4 nearest light fixtures for 60+ FPS performance
        if (lightPositionsRef.current.length > 0 && lightPoolRef.current.length > 0) {
          const sorted = lightPositionsRef.current
            .map((pos) => ({
              ...pos,
              distSq: (camera.position.x - pos.x) ** 2 + (camera.position.z - pos.z) ** 2,
            }))
            .sort((a, b) => a.distSq - b.distSq);

          lightPoolRef.current.forEach((pl, idx) => {
            if (idx < sorted.length) {
              const pos = sorted[idx];
              pl.position.set(pos.x, 2.7, pos.z);
              
              // Eerie dynamic flickering
              let targetIntensity = 0.95;
              if (nearestMonsterDist < 8.0) {
                // Violent electromagnetic brownout near entity
                const proximityRatio = (8.0 - nearestMonsterDist) / 8.0;
                const flickerRate = time * (0.05 + proximityRatio * 0.15);
                const pulse = Math.sin(flickerRate) * Math.cos(flickerRate * 0.4);
                if (pulse > 0.05 || Math.random() < 0.28) {
                  targetIntensity = Math.random() < 0.12 ? 0 : 0.05 + Math.random() * 0.45;
                }
              } else {
                // Subtle ambient atmospheric voltage flickers
                if (Math.random() < 0.015) {
                  targetIntensity = 0.2 + Math.random() * 0.6;
                }
              }
              pl.intensity = targetIntensity;
              pl.visible = true;
            } else {
              pl.visible = false;
            }
          });
        }

        // Render WebGL
        if (rendererRef.current && sceneRef.current) {
          rendererRef.current.render(sceneRef.current, camera);
        }

        // Render Screen Glitch Post-process Overlay
        renderGlitchScreenOverlay(pCurrent.stress, pCurrent.sanity, nearestMonsterDist);

        // THROTTLED REACT STATE & AUDIO SCHEDULING (5Hz) TO PREVENT LAG & RE-RENDER FREEZES
        if (time - lastThrottledUpdateRef.current > 200) {
          const throttledDelta = (time - lastThrottledUpdateRef.current) / 1000;
          lastThrottledUpdateRef.current = time;

          // Throttling heavy background Audio graph updates to 5Hz to preserve CPU and memory bandwidth
          horrorAudio.updateEntityChaseAudio(closestChasingMonster, throttledDelta);
          horrorAudio.updateProceduralAmbientMusic(floor.data.floorNumber, nearestMonsterDist, throttledDelta);
          horrorAudio.updateMonsterProximity(nearestMonsterDist);
          horrorAudio.updateSpatialMonsterAudio(
            hasSpatialMonster ? closestSpatialDist : 99,
            closestSpatialPan,
            hasSpatialMonster ? closestSpatialOccluded : false
          );

          // Proximity Creature Whisper & Taunt System (< 5.0m check)
          if (hasSpatialMonster && closestSpatialDist <= 5.0) {
            const nowMs = Date.now();
            let aggression: 'low' | 'medium' | 'high' = 'low';
            if (
              closestSpatialState === 'chasing' ||
              closestSpatialState === 'frenzy' ||
              closestSpatialState === 'enraged' ||
              closestSpatialState === 'rushing'
            ) {
              aggression = 'high';
            } else if (closestSpatialState === 'search' || closestSpatialState === 'stalking') {
              aggression = 'medium';
            }

            // High aggression whispers repeat much faster
            let whisperInterval = 6500 + closestSpatialDist * 800; // Low
            if (aggression === 'medium') {
              whisperInterval = 3800 + closestSpatialDist * 500; // Med
            } else if (aggression === 'high') {
              whisperInterval = 1600 + closestSpatialDist * 250; // High
            }

            if (nowMs - lastSpatialWhisperTimeRef.current > whisperInterval) {
              lastSpatialWhisperTimeRef.current = nowMs;

              const targetVol = Math.min(
                0.8,
                Math.pow(Math.max(0, 1 - closestSpatialDist / 5.0), 1.1) * 0.72
              );

              // 1. Trigger spatial voice audio (muffled if occluded behind wall)
              horrorAudio.playCreatureTaunt(
                closestSpatialPan,
                targetVol,
                closestSpatialType || 'UNKNOWN',
                aggression,
                closestSpatialOccluded
              );

              // 2. Trigger on-screen subtitle caption
              if (closestSpatialType) {
                const phrase = getCreatureWhisperText(closestSpatialType);
                setWhisperCaption(phrase);
                setTimeout(() => {
                  setWhisperCaption((prev) => (prev === phrase ? null : prev));
                }, 3000);
              }
            }
          }

          // Early Warning Growl if monster gets close
          if (!isGracePeriodActive && nearestMonsterDist < 3.2 && (time - lastWarningGrowlTimeRef.current > 3800)) {
            lastWarningGrowlTimeRef.current = time;
            horrorAudio.playMonsterWarningGrowl();
          }

          const currentStats = localPlayerStatsRef.current;
          let sanityDifficultyMultiplier = 1.0;
          if (difficulty === 'Nightmare') sanityDifficultyMultiplier = 1.8;
          else if (difficulty === 'Abyssal') sanityDifficultyMultiplier = 2.6;

          let sanityDelta = 0;
          if (!isProtected) {
            sanityDelta = -0.22 * (1 + floor.data.darknessFactor) * sanityDifficultyMultiplier;
          } else {
            sanityDelta = 0.08;
          }

          let newBattery = currentStats.flashlightBattery;
          if (currentStats.flashlightOn && currentStats.flashlightBattery > 0) {
            newBattery = Math.max(0, currentStats.flashlightBattery - 0.01);
          }

          let newRepelTime = currentStats.repelTimeRemaining;
          let repelActive = currentStats.repelAuraActive;
          if (repelActive) {
            newRepelTime -= 0.2;
            if (newRepelTime <= 0) {
              repelActive = false;
              newRepelTime = 0;
            }
          }

          const newSanity = Math.max(0, Math.min(100, currentStats.sanity + sanityDelta));
          const stressVal = Math.max(0, Math.min(100, (100 - newSanity) * 0.85 + (15 - Math.min(15, nearestMonsterDist)) * 4));

          const updatedStats: PlayerStats = {
            ...currentStats,
            x: camera.position.x,
            z: camera.position.z,
            rotationY: yawRef.current,
            sanity: newSanity,
            stress: stressVal,
            flashlightBattery: newBattery,
            flashlightOn: newBattery > 0 ? currentStats.flashlightOn : false,
            inDarkness: !isProtected,
            isMoving: isMovingNow,
            isSprinting: isSprinting,
            repelAuraActive: repelActive,
            repelTimeRemaining: newRepelTime,
            gracePeriodRemaining: graceTimerRef.current,
            nearestMonsterDist: nearestMonsterDist,
          };

          localPlayerStatsRef.current = updatedStats;
          onUpdatePlayerRef.current(() => updatedStats);

          // Procedural Random Ambient Scary Sound Effects
          if (nearestMonsterDist < 6.0 && Math.random() < 0.08) {
            horrorAudio.playDistortedScream();
          } else if (nearestMonsterDist < 12.0 && Math.random() < 0.06) {
            horrorAudio.playEerieWhisper();
          } else if (newSanity < 35 && Math.random() < 0.04) {
            horrorAudio.playEvilLaugh();
          } else if (nearestMonsterDist < 5.0 && Math.random() < 0.09) {
            horrorAudio.playBinaryGlitchHorror();
          }

          // Compute 2D Compass Guidance Pointer towards active objective / elevator
          let targetObj: { x: number; z: number; label: string; isElevator: boolean } | null = null;
          const uncompletedQuestObj = floor.interactiveObjects.find((o) => !o.interacted && o.type !== 'loot_crate' && o.type !== 'note' && o.type !== 'elevator');

          if (uncompletedQuestObj) {
            targetObj = { x: uncompletedQuestObj.x * 2, z: uncompletedQuestObj.z * 2, label: uncompletedQuestObj.label, isElevator: false };
          } else {
            const elevObj = floor.interactiveObjects.find((o) => o.type === 'elevator');
            if (elevObj) {
              targetObj = { x: elevObj.x * 2, z: elevObj.z * 2, label: 'Descent Elevator Gate', isElevator: true };
            }
          }

          if (targetObj) {
            const dx = targetObj.x - camera.position.x;
            const dz = targetObj.z - camera.position.z;
            const dist = Math.hypot(dx, dz);

            const targetWorldAngle = Math.atan2(-dx, -dz);
            let rel = (targetWorldAngle - yawRef.current) % (2 * Math.PI);
            if (rel > Math.PI) rel -= 2 * Math.PI;
            if (rel < -Math.PI) rel += 2 * Math.PI;

            setObjectiveGuide({
              label: targetObj.label,
              distance: dist,
              relAngle: rel,
              isElevator: targetObj.isElevator,
            });
          } else {
            setObjectiveGuide(null);
          }

          onUpdateMonstersRef.current(updatedMonsters);
        }

        // Reactive Binary Matrix Threat Update
        let currentThreat: MatrixAlertMode = 'green';
        let closestDist = 999;
        let hasFrenzy = false;

        monstersRef.current.forEach((m) => {
          const dx = m.x * 2 + 1 - camera.position.x;
          const dz = m.z * 2 + 1 - camera.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < closestDist) closestDist = dist;
          if (m.state === 'frenzy' || m.state === 'jumpscare') hasFrenzy = true;
        });

        if (closestDist < 6.5 || hasFrenzy || localPlayerStatsRef.current.sanity < 35 || localPlayerStatsRef.current.health < 35) {
          currentThreat = 'red';
        } else if (closestDist < 15.0 || localPlayerStatsRef.current.flashlightBattery < 20 || localPlayerStatsRef.current.stress > 60) {
          currentThreat = 'yellow';
        }

        if (matrixTextureRef.current) {
          matrixTextureRef.current.update(currentThreat);
        }

        if (Math.random() < 0.12) {
          setHudAlertMode(currentThreat);
        }
      }

      // Performance Profiling Middleware
      const frameDuration = performance.now() - frameStart;
      if (frameDuration > 18.0) { // Frame took longer than 18ms (below 55 FPS)
        consecutiveSlowFramesRef.current += 1;
        if (consecutiveSlowFramesRef.current > 6) {
          performanceDegradedRef.current = true;
        }
      } else {
        consecutiveSlowFramesRef.current = Math.max(0, consecutiveSlowFramesRef.current - 1);
        if (consecutiveSlowFramesRef.current === 0) {
          performanceDegradedRef.current = false;
        }
      }

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameActive, floor.data.floorNumber]);

  // Fuzzy Glitch / Static Post-Process Overlay Renderer
  const renderGlitchScreenOverlay = (stress: number, sanity: number, nearestDist: number) => {
    const canvas = glitchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (stress < 20 && sanity > 80 && nearestDist > 10) return;

    // Draw grainy television static glitch lines
    const intensity = Math.min(1.0, (stress / 100) * 0.6 + ((100 - sanity) / 100) * 0.4);
    if (intensity > 0.1) {
      // Throttle density dynamically when performance degraded ref is active
      const numLines = Math.floor(intensity * (performanceDegradedRef.current ? 12 : 30));
      ctx.fillStyle = 'rgba(210, 200, 176, 0.08)';
      for (let i = 0; i < numLines; i++) {
        const y = Math.random() * canvas.height;
        const h = 1 + Math.random() * 3;
        ctx.fillRect(0, y, canvas.width, h);
      }
    }

    // High sanity drain red visual glitch flashes
    if (sanity < 30 && Math.random() < 0.12) {
      ctx.fillStyle = 'rgba(139, 0, 0, 0.15)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none bg-black">
      {/* 3D WebGL Canvas */}
      <canvas ref={canvasRef} className="w-full h-full block cursor-crosshair" />

      {/* Screen Glitch Overlay */}
      <canvas ref={glitchCanvasRef} className="absolute inset-0 pointer-events-none z-10 w-full h-full" />

      {/* Reactive Binary Matrix HUD Waterfalls */}
      <BinaryMatrixHUDOverlay alertMode={hudAlertMode} />

      {/* Objective Dynamic Guidance Compass Banner */}
      {objectiveGuide && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-[#050505]/90 border border-amber-500/50 px-4 py-2 rounded-full shadow-[0_0_25px_rgba(245,158,11,0.25)] flex items-center gap-3 backdrop-blur font-sans">
          <div
            className="w-7 h-7 rounded-full bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-400 shrink-0 transition-transform duration-75"
            style={{ transform: `rotate(${objectiveGuide.relAngle}rad)` }}
          >
            <Navigation className="w-4 h-4 fill-amber-400" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400/80 font-bold">
                {objectiveGuide.isElevator ? '🚀 DESCENT GATE' : '🎯 OBJECTIVE'}
              </span>
              <span className="text-[10px] font-mono text-amber-300 bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-500/30">
                {objectiveGuide.distance.toFixed(1)}m
              </span>
            </div>
            <span className="text-xs font-serif text-[#d2c8b0] font-semibold leading-tight max-w-[220px] md:max-w-xs truncate">
              {objectiveGuide.label}
            </span>
          </div>
        </div>
      )}

      {/* AI Bot Squadmate Radio Callout HUD Overlay */}
      {hudPopupsEnabled && botRadioMsg && (
        <div className="absolute top-16 left-6 z-30 bg-[#06080c]/95 border border-cyan-500/60 p-3 rounded-sm shadow-[0_0_25px_rgba(6,182,212,0.3)] max-w-sm font-sans backdrop-blur animate-fadeIn pointer-events-none">
          <div className="flex items-center justify-between border-b border-cyan-900/40 pb-1.5 mb-1.5">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300">
                SQUADMATE A.I. ({botRadioMsg.name} - {botRadioMsg.iq.toUpperCase()})
              </span>
            </div>
            <div className="flex items-center gap-1 text-[9px] font-mono text-emerald-400 bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-500/30">
              <Cpu className="w-3 h-3" /> LINK ACTIVE
            </div>
          </div>
          <p className="text-xs text-[#d2c8b0] font-mono leading-snug">
            {botRadioMsg.text}
          </p>
        </div>
      )}

      {/* SPATIAL PSYCHOLOGICAL CREATURE WHISPERS */}
      {whisperCaption && (
        <div className="absolute bottom-36 left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center font-serif tracking-widest animate-pulse max-w-lg select-none">
          <p className="bg-black/85 border border-red-950/60 px-5 py-2.5 rounded-sm italic shadow-[0_0_20px_rgba(139,0,0,0.3)] text-red-500 font-medium text-xs md:text-sm">
            &ldquo;{whisperCaption}&rdquo;
          </p>
        </div>
      )}

      {/* Interaction Prompt Floating Bar */}
      {nearestInteractObjectRef.current && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-[#050505]/90 border border-[#d2c8b0]/30 px-4 py-2 rounded-sm shadow-[0_0_20px_rgba(0,0,0,0.8)] flex items-center gap-2 animate-bounce">
          <span className="text-xs font-mono font-bold text-amber-500 bg-[#1a1510] px-2 py-0.5 border border-[#d2c8b0]/20 rounded-sm">
            [E]
          </span>
          <span className="text-xs font-serif text-[#d2c8b0] tracking-wider uppercase">
            {nearestInteractObjectRef.current.label}
          </span>
        </div>
      )}

      {/* Non-intrusive Mouse Pointer Lock Indicator Badge */}
      {!isPointerLocked && gameActive && (
        <div
          onClick={() => {
            if (canvasRef.current) {
              safeRequestPointerLock();
              window.focus();
              keysRef.current = {};
              horrorAudio.init();
            }
          }}
          className="absolute top-4 right-4 z-30 bg-[#0a0a0d]/90 hover:bg-[#1a1510] border border-amber-500/50 text-amber-300 font-mono text-[11px] px-3.5 py-2 rounded cursor-pointer backdrop-blur flex items-center gap-2 shadow-[0_0_20px_rgba(245,158,11,0.2)] animate-pulse select-none"
        >
          <MousePointer className="w-3.5 h-3.5 text-amber-400" />
          <span>Click screen to lock camera view</span>
        </div>
      )}
    </div>
  );
};

function getCreatureWhisperText(type: MonsterType): string {
  const linePool: Record<string, string[]> = {
    SILENT_LURKER: [
      "I am behind you...",
      "Do not look back...",
      "Your shadow is mine...",
      "Ssshh... be silent..."
    ],
    OCULUS_CHASER: [
      "I see your beating heart...",
      "Your eyes are so bright...",
      "Nowhere is safe from my gaze...",
      "I watch you crawl..."
    ],
    INK_SLUDGE: [
      "Drown in the dark...",
      "The floor is hungry...",
      "We all sink here...",
      "Let the sludge fill your lungs..."
    ],
    BLIND_STALKER: [
      "Your heartbeat is so loud...",
      "I can hear you breathe...",
      "Hold your breath...",
      "One step, and I strike..."
    ],
    SIGHTLESS_SCREAMER: [
      "Your silence will end in screams...",
      "Let me hear your throat tear...",
      "Your fear is music...",
      "The noise... make it stop!"
    ],
    SHADE_OF_DARKNESS: [
      "The light cannot save you...",
      "I am the void...",
      "Become the darkness...",
      "Your light is fading..."
    ],
    FROST_SPECIMEN: [
      "Freeze with me...",
      "Sub-zero silence...",
      "Your veins are turning to ice...",
      "Cold... so cold..."
    ],
    ROT_SHADOW: [
      "Rot and wither...",
      "Feed the decay...",
      "The vines will wrap your throat...",
      "Your skin will peel..."
    ],
    PHANTASM_BELL: [
      "The death knell rings...",
      "Time is up...",
      "Listen to the bell toll...",
      "Your funeral begins..."
    ],
    LAVA_GOLIATH: [
      "Burn in my embers...",
      "Ash and dust...",
      "I will melt your bones...",
      "Searing fire awaits..."
    ],
    CLOCKWORK_WATCHER: [
      "Tick, tock, tick, tock...",
      "Your seconds are numbered...",
      "Wound up in fear...",
      "The clock has stopped..."
    ],
    APEX_NIGHTMARE: [
      "Submit to the Apex...",
      "We control your mind...",
      "This is your final delusion...",
      "Eternal nightmares..."
    ]
  };

  const pool = linePool[type] || [
    "You cannot escape...",
    "We are everywhere...",
    "There is no way out...",
    "Run... before it's too late..."
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

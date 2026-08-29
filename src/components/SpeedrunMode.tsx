import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Play,
  RotateCcw,
  Home,
  Flame,
  AlertTriangle,
  ArrowRight,
  Eye,
  CheckCircle,
  Activity,
  Sparkles,
  Lock,
  DoorOpen,
  Compass,
  Skull
} from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';
import { createMonsterMesh } from '../game/MonsterMeshes';
import { MonsterType } from '../types';

export interface SpeedrunEntity {
  id: string;
  name: string;
  description: string;
  color: string;
}

const SPEEDRUN_ENTITIES: SpeedrunEntity[] = [
  { id: 'OCULUS_CHASER', name: 'The Dungeon Golem', description: 'A lumbering brick-red colossus with glowing core eyes.', color: '#ef4444' },
  { id: 'SILENT_LURKER', name: 'The Crypt Specter', description: 'A pale spectral phantom that glides silently through cold castle halls.', color: '#e2e8f0' },
  { id: 'SIGHTLESS_SCREAMER', name: 'The Red Executioner', description: 'A floating crimson-wrapped phantom that shrieks upon sight.', color: '#dc2626' },
  { id: 'CRAWLING_WRAITH', name: 'The Castle Gargoyle', description: 'A multi-limbed stone crawler that skitters along wet brick walls.', color: '#a855f7' },
];

interface SpeedrunModeProps {
  onReturnToMenu: () => void;
}

// Procedural functions to calculate continuous path curvature & downhill sloping
export function getHallwayX(z: number): number {
  if (z > -20) return 0;
  if (z <= -20 && z > -100) {
    const t = (z - (-20)) / -80; // 0 to 1
    return Math.sin(t * Math.PI) * -9.5; 
  }
  if (z <= -100 && z > -190) {
    const t = (z - (-100)) / -90; // 0 to 1
    return -9.5 + (t * 19.0); // winds from left (-9.5) to right (+9.5)
  }
  if (z <= -190 && z > -270) {
    const t = (z - (-190)) / -80; // 0 to 1
    return 9.5 - Math.sin(t * Math.PI) * 15.0; // tight loop bend
  }
  return 0; // return to center near exit
}

export function getHallwayY(z: number): number {
  if (z > -40) return 0;
  if (z <= -40 && z > -80) {
    // Slope down to Y = -6
    const t = (z - (-40)) / -40; // 0 to 1
    return t * -6.5;
  }
  if (z <= -80 && z > -130) return -6.5; // flat dungeon floor
  if (z <= -130 && z > -175) {
    // Second deep descent to Y = -13
    const t = (z - (-130)) / -45; // 0 to 1
    return -6.5 + (t * -6.5);
  }
  return -13.0; // deep crypt level
}

// Procedural textures for high-quality immersive look without downloads
function createBrickTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4c1e17'; // warm rustic dark red brick
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#120705';
  ctx.lineWidth = 6;

  const rows = 12;
  const cols = 6;
  const rowHeight = 512 / rows;
  const colWidth = 512 / cols;

  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowHeight);
    ctx.lineTo(512, r * rowHeight);
    ctx.stroke();

    if (r < rows) {
      const offset = (r % 2) * (colWidth / 2);
      for (let c = -1; c <= cols + 1; c++) {
        ctx.beginPath();
        ctx.moveTo(c * colWidth + offset, r * rowHeight);
        ctx.lineTo(c * colWidth + offset, (r + 1) * rowHeight);
        ctx.stroke();

        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(c * colWidth + offset + 6, r * rowHeight + 6, colWidth - 12, rowHeight - 12);
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(c * colWidth + offset + 2, r * rowHeight + 2, colWidth - 4, 3);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.5, 4);
  return texture;
}

function createFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181615'; // Dark slate grey flagstone
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#050404';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(0, 0, 128, 128);
  ctx.strokeRect(128, 128, 128, 128);

  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 300; i++) {
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 10);
  return texture;
}

function createOakWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#653112'; // Oak brown base
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = '#381602';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 30; i++) {
    ctx.beginPath();
    const startX = Math.random() * 256;
    ctx.moveTo(startX, 0);
    ctx.bezierCurveTo(
      startX + (Math.random() - 0.5) * 50, 120,
      startX + (Math.random() - 0.5) * 50, 380,
      startX + (Math.random() - 0.5) * 20, 512
    );
    ctx.stroke();
  }

  ctx.strokeStyle = '#220b01';
  ctx.lineWidth = 9;
  ctx.strokeRect(18, 18, 102, 222);
  ctx.strokeRect(136, 18, 102, 222);
  ctx.strokeRect(18, 262, 102, 232);
  ctx.strokeRect(136, 262, 102, 232);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(22, 22, 94, 214);
  ctx.fillRect(140, 22, 94, 214);
  ctx.fillRect(22, 266, 94, 224);
  ctx.fillRect(140, 266, 94, 224);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

export const SpeedrunMode: React.FC<SpeedrunModeProps> = ({ onReturnToMenu }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const jumpscareCanvasRef = useRef<HTMLCanvasElement>(null);

  // States
  const [selectedEntityId, setSelectedEntityId] = useState<string>('OCULUS_CHASER');
  const activeEntity = SPEEDRUN_ENTITIES.find((e) => e.id === selectedEntityId) || SPEEDRUN_ENTITIES[0];

  const [gameStatus, setGameStatus] = useState<'intro' | 'saferoom_start' | 'venturing' | 'pursuit' | 'saferoom_reached' | 'won' | 'caught'>('intro');
  const [currentSector, setCurrentSector] = useState<number>(1);
  const [hazardDistance, setHazardDistance] = useState<number>(30);
  const [monsterDistance, setMonsterDistance] = useState<number>(28);
  const [score, setScore] = useState<number>(0);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; color: string } | null>(null);
  const [stamina, setStamina] = useState<number>(100);
  const [heartbeatRate, setHeartbeatRate] = useState<number>(72);
  const [jumpscareType, setJumpscareType] = useState<'devourer' | 'tentacles' | 'spider' | 'pale_mask'>('devourer');

  // Interactive prompts
  const [doorPrompt, setDoorPrompt] = useState<{ id: number; dist: number } | null>(null);
  const [mantlePrompt, setMantlePrompt] = useState<boolean>(false);
  const [isCrouching, setIsCrouching] = useState<boolean>(false);
  const [isPitTrapped, setIsPitTrapped] = useState<boolean>(false);
  const [pitMashProgress, setPitMashProgress] = useState<number>(0);

  // Side room concealment state
  const [hidingStatus, setHidingStatus] = useState<'outside' | 'inside_room' | 'hidden_in_locker'>('outside');
  const [hidingLockerId, setHidingLockerId] = useState<number | null>(null);

  // Trap active timing states for rendering visual effects in HUD
  const [steamVenting, setSteamVenting] = useState<boolean>(false);
  const [spikesExtended, setSpikesExtended] = useState<boolean>(false);

  // Core gameplay Refs
  const isJumpingRef = useRef<boolean>(false);
  const jumpTimeRef = useRef<number>(0);
  const keysPressedRef = useRef<Set<string>>(new Set());

  const isCrouchingRef = useRef<boolean>(false);
  const isPitTrappedRef = useRef<boolean>(false);

  const playerPosRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 1.6, z: 5 });
  const monsterDistRef = useRef<number>(28);
  const gameActiveRef = useRef<boolean>(false);
  const gameStatusRef = useRef<string>('intro');
  const scoreRef = useRef<number>(0);
  const staminaRef = useRef<number>(100);
  const lastTimeRef = useRef<number>(0);

  const passedCheckpointsRef = useRef<Set<number>>(new Set());
  const stalkerStallTimerRef = useRef<number>(0);

  // Smooth crouch scaling camera height ref
  const crouchScaleRef = useRef<number>(1.0);

  // Immersive FPV Mouse look mouse tracking
  const yawRef = useRef<number>(0);
  const pitchRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const mouseLastRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Mantling sequence mechanics
  const isMantlingRef = useRef<boolean>(false);
  const mantleProgressRef = useRef<number>(0);
  const mantleStartPosRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 1.6, z: 0 });
  const mantleTargetZRef = useRef<number>(0);

  // THREE.js Scene Asset references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const monsterMeshRef = useRef<THREE.Group | null>(null);

  // Dynamic Traps elements references
  const steamPipesRef = useRef<{ z: number; lastBlast: number; mesh: THREE.Group; isVenting: boolean }[]>([]);
  const spikesRef = useRef<{ z: number; lastDeploy: number; group: THREE.Group; extended: boolean }[]>([]);

  // Interactive Assets
  const doorsRef = useRef<{
    id: number;
    group: THREE.Group;
    z: number;
    open: boolean;
    angle: number;
  }[]>([]);

  const crawlspacesRef = useRef<{ z: number; mesh: THREE.Group; passed: boolean }[]>([]);
  const pitsRef = useRef<{ z: number; mesh: THREE.Group; passed: boolean }[]>([]);
  const roofsRef = useRef<{ id: number; z: number; height: number; passed: boolean; mesh: THREE.Group }[]>([]);
  
  // Side Hiding Rooms
  const hideLockersRef = useRef<{ id: number; z: number; roomX: number; open: boolean; mesh: THREE.Group }[]>([]);

  // Reactive Organic Cobwebs & Hanging Animated Spiders
  const hangingSpidersRef = useRef<{
    group: THREE.Group;
    lineMesh: THREE.Mesh;
    spiderMesh: THREE.Group;
    legs: THREE.Mesh[];
    anchorX: number;
    anchorY: number;
    anchorZ: number;
    threadLength: number;
    baseY: number;
    swingPhase: number;
  }[]>([]);
  const reactiveWebsRef = useRef<{
    mesh: THREE.Mesh;
    initialRotZ: number;
    initialPosX: number;
    initialPosY: number;
    z: number;
  }[]>([]);

  // Start Crypt Run
  const handleStartRun = () => {
    horrorAudio.init();
    horrorAudio.playItemInteract();

    setGameStatus('saferoom_start');
    gameStatusRef.current = 'saferoom_start';
    setCurrentSector(1);
    setHazardDistance(30);
    setMonsterDistance(28);
    setScore(0);
    setStamina(100);
    setIsCrouching(false);
    isCrouchingRef.current = false;
    crouchScaleRef.current = 1.0;
    setIsPitTrapped(false);
    setHidingStatus('outside');
    setHidingLockerId(null);
    setMantlePrompt(false);

    // Initial direction straight down
    yawRef.current = 0;
    pitchRef.current = 0;

    setFeedbackMsg({ text: '🧱 CASTLE BRICK CORRIDORS • WINDING TURNS & DOWNWARD SLOPES AHEAD', color: 'text-amber-400 font-sans tracking-widest' });
    setTimeout(() => setFeedbackMsg(null), 3500);

    scoreRef.current = 0;
    staminaRef.current = 100;
    playerPosRef.current = { x: 0, y: 1.6, z: 5 };
    monsterDistRef.current = 28;
    passedCheckpointsRef.current.clear();
    stalkerStallTimerRef.current = 0;
    gameActiveRef.current = true;
    lastTimeRef.current = performance.now();
  };

  // Perform doors/cabinet bash action
  const handleInteractAction = () => {
    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;

    // Check adjacent doors
    const door = doorsRef.current.find(d => !d.open && Math.abs(d.z - pz) < 2.5);
    if (door) {
      door.open = true;
      horrorAudio.playCreakyDoor();
      scoreRef.current += 150;
      setScore(scoreRef.current);
      setFeedbackMsg({ text: '🚪 SMASHED OPEN OAK DOOR! +150 PTS', color: 'text-emerald-400 font-extrabold' });
      setTimeout(() => setFeedbackMsg(null), 1200);
      return;
    }

    // Check adjacent Locker hide triggers
    const locker = hideLockersRef.current.find(l => Math.abs(l.z - pz) < 2.0 && Math.abs(l.roomX - px) < 2.5);
    if (locker) {
      if (hidingStatus === 'hidden_in_locker') {
        // Exit locker
        setHidingStatus('inside_room');
        horrorAudio.playCreakyDoor();
        playerPosRef.current.x = locker.roomX; // step back onto room floor
        setFeedbackMsg({ text: '🚶 STEPPED OUT OF LOCKER', color: 'text-zinc-300' });
        setTimeout(() => setFeedbackMsg(null), 1200);
      } else {
        // Enter locker!
        setHidingStatus('hidden_in_locker');
        setHidingLockerId(locker.id);
        horrorAudio.playCreakyDoor();
        playerPosRef.current.x = locker.roomX + (locker.roomX > 0 ? 0.8 : -0.8); // slip inside
        
        // Stalker evasion check
        if (gameStatusRef.current === 'pursuit') {
          if (monsterDistRef.current > 10.0) {
            setFeedbackMsg({ text: '🤫 CONCEALED IN THE LOCKER... STALKER LOST SIGHT OF YOU!', color: 'text-cyan-400 font-bold animate-pulse' });
          } else {
            setFeedbackMsg({ text: '🚨 LOCKER DETECTED! IT SAW YOU HIDE!', color: 'text-red-500 font-black animate-ping' });
          }
          setTimeout(() => setFeedbackMsg(null), 3000);
        }
      }
    }
  };

  // Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameActiveRef.current) return;
      const key = e.key.toLowerCase();
      keysPressedRef.current.add(key);

      if (key === 'e' || key === 'f') {
        handleInteractAction();
      }

      if (key === 'c' || key === 'control') {
        // Toggle crouch sliding
        const next = !isCrouchingRef.current;
        isCrouchingRef.current = next;
        setIsCrouching(next);
        horrorAudio.playFootstep('concrete', true, next);
      }

      // Exit locker or mantle trigger
      if (key === ' ' || key === 'arrowup') {
        if (hidingStatus === 'hidden_in_locker') {
          // Exit on jump
          handleInteractAction();
          return;
        }

        if (isCrouchingRef.current) {
          isCrouchingRef.current = false;
          setIsCrouching(false);
          return;
        }

        // Space triggers Mantle if prompt active
        const pz = playerPosRef.current.z;
        const roof = roofsRef.current.find(r => pz > r.z && pz - r.z < 2.5);
        if (roof && !isMantlingRef.current && !isJumpingRef.current) {
          isMantlingRef.current = true;
          mantleProgressRef.current = 0;
          mantleStartPosRef.current = { ...playerPosRef.current };
          mantleTargetZRef.current = roof.z - 2.0; // cross over roof
          horrorAudio.playItemInteract();
          setFeedbackMsg({ text: '🧗 CLIMBING & MANTLING PLATFORM...', color: 'text-amber-400 font-bold' });
          setTimeout(() => setFeedbackMsg(null), 1200);
          return;
        }

        // Tap to break out of pit trap
        if (isPitTrapped) {
          setPitMashProgress((p) => {
            const next = p + 34; // 3 taps is enough to break out now!
            if (next >= 100) {
              isPitTrappedRef.current = false;
              setIsPitTrapped(false);
              
              // Push player forward across the pit
              const pz = playerPosRef.current.z;
              const closestPit = pitsRef.current.find(pit => Math.abs(pz - pit.z) < 2.5);
              if (closestPit) {
                closestPit.passed = true;
                playerPosRef.current.z = closestPit.z - 2.6; // step safely onto the far side!
              } else {
                playerPosRef.current.z -= 2.6;
              }
              
              horrorAudio.playItemInteract();
              setFeedbackMsg({ text: '⚡ HURLED OUT OF THE FIERY LAVA!', color: 'text-cyan-400 font-bold' });
              setTimeout(() => setFeedbackMsg(null), 1200);
              return 100;
            } else {
              horrorAudio.playFootstep('metal', true, true);
              return next;
            }
          });
          return;
        }

        if (!isJumpingRef.current && !isMantlingRef.current) {
          isJumpingRef.current = true;
          jumpTimeRef.current = 0;
          horrorAudio.playFootstep('concrete', true, false);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressedRef.current.delete(key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameStatus, isPitTrapped, hidingStatus]);

  // Immersive FPV Drag / Pointer lock mouse control setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (!gameActiveRef.current) return;
      isDraggingRef.current = true;
      mouseLastRef.current = { x: e.clientX, y: e.clientY };

      try {
        canvas.requestPointerLock();
      } catch (err) {
        // Fallback to drag is standard
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!gameActiveRef.current) return;

      let dx = 0;
      let dy = 0;

      if (document.pointerLockElement === canvas) {
        dx = e.movementX;
        dy = e.movementY;
      } else if (isDraggingRef.current) {
        dx = e.clientX - mouseLastRef.current.x;
        dy = e.clientY - mouseLastRef.current.y;
        mouseLastRef.current = { x: e.clientX, y: e.clientY };
      }

      const sensitivity = 0.003;
      yawRef.current -= dx * sensitivity;
      pitchRef.current -= dy * sensitivity;

      // Limit pitch to avoid head flips
      pitchRef.current = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, pitchRef.current));
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [gameStatus]);

  // Main THREE.js Engine and logic Loop
  useEffect(() => {
    if (!canvasRef.current || !mountRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0402); // warm charcoal brick dark tint
    scene.fog = new THREE.FogExp2(0x0a0402, 0.025); // misty atmospheric fog
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(85, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 100);
    camera.position.set(0, 1.6, 5);
    cameraRef.current = camera;
    scene.add(camera);

    // Flashlight Handheld model in FPV
    const flashlightGroup = new THREE.Group();
    const armGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.4, 8);
    const armMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.95 });
    const armMesh = new THREE.Mesh(armGeo, armMat);
    armMesh.rotation.x = Math.PI / 2;
    armMesh.position.set(0, -0.05, -0.2);
    flashlightGroup.add(armMesh);

    const rimGeo = new THREE.CylinderGeometry(0.048, 0.035, 0.06, 8);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9 });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.set(0, 0, -0.42);
    flashlightGroup.add(rimMesh);

    flashlightGroup.position.set(0.35, -0.3, -0.4);
    camera.add(flashlightGroup);

    // Warm high power spotlight
    const spotLight = new THREE.SpotLight(0xfff7e0, 7.5, 48, Math.PI / 4.2, 0.45, 1.1);
    spotLight.position.set(0, 0, 0);
    spotLight.target.position.set(0, 0, -10);
    flashlightGroup.add(spotLight);
    flashlightGroup.add(spotLight.target);

    // Base glowing ambient crypt lanterns
    const ambientLight = new THREE.AmbientLight(0x27170f, 0.95);
    scene.add(ambientLight);

    const renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    rendererRef.current = renderer;

    const brickMap = createBrickTexture();
    const floorMap = createFloorTexture();
    const woodMap = createOakWoodTexture();

    // Reset reactive refs
    hangingSpidersRef.current = [];
    reactiveWebsRef.current = [];

    // Helper: Create Articulated Creepy Hanging Spider
    const createSpiderAsset = () => {
      const group = new THREE.Group();

      // Hanging Silk thread
      const lineGeo = new THREE.CylinderGeometry(0.005, 0.005, 1.0, 4);
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
      const lineMesh = new THREE.Mesh(lineGeo, lineMat);
      lineMesh.position.y = -0.5;
      group.add(lineMesh);

      // Spider Body
      const spiderMesh = new THREE.Group();
      spiderMesh.position.y = -1.0;

      const spiderMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.6, metalness: 0.2 });
      const abdomenGeo = new THREE.SphereGeometry(0.12, 6, 6);
      const abdomen = new THREE.Mesh(abdomenGeo, spiderMat);
      abdomen.scale.set(0.9, 0.75, 1.25);
      spiderMesh.add(abdomen);

      const headGeo = new THREE.SphereGeometry(0.07, 6, 6);
      const head = new THREE.Mesh(headGeo, spiderMat);
      head.position.set(0, 0.02, 0.12);
      spiderMesh.add(head);

      // Glowing Red Eyes
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
      const eyeGeo = new THREE.SphereGeometry(0.016, 4, 4);
      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.03, 0.03, 0.16);
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.03, 0.03, 0.16);
      spiderMesh.add(eyeL, eyeR);

      // 8 Articulated Creepy Legs
      const legGeo = new THREE.CylinderGeometry(0.009, 0.006, 0.26, 4);
      const legMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
      const legs: THREE.Mesh[] = [];

      for (let side of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          const leg = new THREE.Mesh(legGeo, legMat);
          const spreadAngle = (k - 1.5) * 0.45;
          leg.position.set(side * 0.08, -0.02, 0.07 - k * 0.05);
          leg.rotation.z = side * (0.85 + k * 0.08);
          leg.rotation.y = side * spreadAngle;
          spiderMesh.add(leg);
          legs.push(leg);
        }
      }

      group.add(spiderMesh);
      return { group, lineMesh, spiderMesh, legs };
    };

    // Shared Floor & Wall Materials to reduce draw calls and eliminate lag
    const sharedFloorMat = new THREE.MeshStandardMaterial({
      map: floorMap,
      roughness: 0.72,
      metalness: 0.18,
    });
    const sharedCeilMat = new THREE.MeshStandardMaterial({ color: 0x110c09, roughness: 0.95 });
    const sharedWallMat = new THREE.MeshStandardMaterial({ map: brickMap, roughness: 0.88 });
    const sharedTorchMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 2.5 });

    // Group to hold all procedurally curved/downhill segments
    const hallwayGroup = new THREE.Group();
    scene.add(hallwayGroup);

    // Build Hallway sections from Z = 12 to Z = -960
    const segmentLength = 6;
    const totalSegments = 160;

    for (let i = 0; i < totalSegments; i++) {
      const segZ = 12 - i * segmentLength;
      const hX = getHallwayX(segZ);
      const hY = getHallwayY(segZ);

      // Pitch calculation for downhill slope slanting
      const nextSegY = getHallwayY(segZ - segmentLength);
      const dy = nextSegY - hY;
      const slopeAngleX = Math.atan2(dy, -segmentLength);

      // Slate floor mesh
      const floorGeo = new THREE.PlaneGeometry(8, segmentLength);
      const floorMesh = new THREE.Mesh(floorGeo, sharedFloorMat);
      floorMesh.rotation.x = -Math.PI / 2 + slopeAngleX;
      floorMesh.position.set(hX, hY, segZ - segmentLength / 2);
      floorMesh.name = `floor_${i}`;
      hallwayGroup.add(floorMesh);

      // Slate ceiling
      const ceilMesh = new THREE.Mesh(floorGeo, sharedCeilMat);
      ceilMesh.rotation.x = Math.PI / 2 + slopeAngleX;
      ceilMesh.position.set(hX, hY + 3.8, segZ - segmentLength / 2);
      hallwayGroup.add(ceilMesh);

      // Left Wall
      const wallGeo = new THREE.PlaneGeometry(segmentLength, 3.8);
      const leftWall = new THREE.Mesh(wallGeo, sharedWallMat);
      leftWall.rotation.y = Math.PI / 2;
      leftWall.rotation.x = slopeAngleX;
      leftWall.position.set(hX - 4.0, hY + 1.9, segZ - segmentLength / 2);
      hallwayGroup.add(leftWall);

      // Right Wall
      const rightWall = new THREE.Mesh(wallGeo, sharedWallMat);
      rightWall.rotation.y = -Math.PI / 2;
      rightWall.rotation.x = -slopeAngleX;
      rightWall.position.set(hX + 4.0, hY + 1.9, segZ - segmentLength / 2);
      hallwayGroup.add(rightWall);

      // Procedural Wall Infection & Corruption overlays based on active speedrun entity (Messy & Organic)
      if (i > 0) {
        const infectGroup = new THREE.Group();
        const sideOffset = 3.92;
        const wallCenterZ = segZ - segmentLength / 2;

        if (activeEntity.id === 'CRAWLING_WRAITH') {
          // --- MESSY REACTIVE COBWEBS & DANGLING SPIDERS (Gargoyle / Arachnid Infestation) ---
          const webMaterial = new THREE.MeshBasicMaterial({
            color: 0xf8fafc,
            transparent: true,
            opacity: 0.38,
            wireframe: true,
            side: THREE.DoubleSide,
          });

          // Asymmetric, jagged messy cobweb sheets across ceiling and wall corners
          const webGeoLeft = new THREE.PlaneGeometry(1.6 + Math.random() * 0.8, 1.8 + Math.random() * 0.8, 3, 3);
          const leftWeb = new THREE.Mesh(webGeoLeft, webMaterial);
          leftWeb.rotation.set(Math.PI / 3.8 + (Math.random() * 0.4 - 0.2), 0.3, Math.PI / 4.2 + (Math.random() * 0.3 - 0.15));
          leftWeb.position.set(hX - 3.7 + Math.random() * 0.4, hY + 3.1 - Math.random() * 0.3, wallCenterZ + (Math.random() * 2.4 - 1.2));
          infectGroup.add(leftWeb);
          reactiveWebsRef.current.push({
            mesh: leftWeb,
            initialRotZ: leftWeb.rotation.z,
            initialPosX: leftWeb.position.x,
            initialPosY: leftWeb.position.y,
            z: wallCenterZ,
          });

          const webGeoRight = new THREE.PlaneGeometry(1.5 + Math.random() * 0.8, 1.9 + Math.random() * 0.8, 3, 3);
          const rightWeb = new THREE.Mesh(webGeoRight, webMaterial);
          rightWeb.rotation.set(Math.PI / 3.8 + (Math.random() * 0.4 - 0.2), -0.3, -Math.PI / 4.2 + (Math.random() * 0.3 - 0.15));
          rightWeb.position.set(hX + 3.7 - Math.random() * 0.4, hY + 3.1 - Math.random() * 0.3, wallCenterZ + (Math.random() * 2.4 - 1.2));
          infectGroup.add(rightWeb);
          reactiveWebsRef.current.push({
            mesh: rightWeb,
            initialRotZ: rightWeb.rotation.z,
            initialPosX: rightWeb.position.x,
            initialPosY: rightWeb.position.y,
            z: wallCenterZ,
          });

          // Messy drooping cross-corridor ceiling web strands
          if (i % 2 === 0) {
            const ceilingWebGeo = new THREE.PlaneGeometry(3.5, 1.2, 2, 2);
            const ceilWeb = new THREE.Mesh(ceilingWebGeo, webMaterial);
            ceilWeb.rotation.set(Math.PI / 2 + 0.2, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.5);
            ceilWeb.position.set(hX + (Math.random() * 2 - 1), hY + 3.5, wallCenterZ);
            infectGroup.add(ceilWeb);
            reactiveWebsRef.current.push({
              mesh: ceilWeb,
              initialRotZ: ceilWeb.rotation.z,
              initialPosX: ceilWeb.position.x,
              initialPosY: ceilWeb.position.y,
              z: wallCenterZ,
            });
          }

          // Little Spiders Hanging on Cobwebs
          if (i % 2 === 1) {
            const spiderAsset = createSpiderAsset();
            const threadLen = 0.8 + Math.random() * 1.1;
            const spiderX = hX + (Math.random() * 5.0 - 2.5);
            const spiderY = hY + 3.8;
            const spiderZ = wallCenterZ + (Math.random() * 3.0 - 1.5);

            spiderAsset.group.position.set(spiderX, spiderY, spiderZ);
            spiderAsset.lineMesh.scale.y = threadLen;
            spiderAsset.lineMesh.position.y = -threadLen / 2;
            spiderAsset.spiderMesh.position.y = -threadLen;

            infectGroup.add(spiderAsset.group);

            hangingSpidersRef.current.push({
              group: spiderAsset.group,
              lineMesh: spiderAsset.lineMesh,
              spiderMesh: spiderAsset.spiderMesh,
              legs: spiderAsset.legs,
              anchorX: spiderX,
              anchorY: spiderY,
              anchorZ: spiderZ,
              threadLength: threadLen,
              baseY: -threadLen,
              swingPhase: Math.random() * Math.PI * 2,
            });
          }

          // Messy organic silken egg sacs & cocoons
          if (i % 4 === 1) {
            const cocoonGeo = new THREE.SphereGeometry(0.22, 6, 6);
            const cocoon = new THREE.Mesh(cocoonGeo, new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.9 }));
            cocoon.scale.set(0.7, 1.4, 0.7);
            cocoon.position.set(hX + (Math.random() * 4.6 - 2.3), hY + 3.2, wallCenterZ);
            infectGroup.add(cocoon);
          }
        } else if (activeEntity.id === 'SILENT_LURKER') {
          // --- MESSY NATURE / ANCIENT TWISTED ROOTS & OVERGROWN IVY (Crypt Specter) ---
          const barkMaterial = new THREE.MeshStandardMaterial({ color: 0x2e1a0f, roughness: 0.95 });
          const mossMaterial = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9, emissive: 0x166534, emissiveIntensity: 0.2 });

          // Chaotic, twisting roots bursting at irregular angles
          for (let side of [-1, 1]) {
            const rootCount = Math.floor(Math.random() * 3) + 1;
            for (let r = 0; r < rootCount; r++) {
              const rootGeo = new THREE.CylinderGeometry(0.06 + Math.random() * 0.05, 0.16 + Math.random() * 0.08, 2.5 + Math.random() * 1.5, 5);
              const root = new THREE.Mesh(rootGeo, barkMaterial);
              root.rotation.z = side * (0.2 + Math.random() * 0.45);
              root.rotation.x = Math.random() * 0.8 - 0.4;
              root.rotation.y = Math.random() * 0.6 - 0.3;
              root.position.set(hX + side * (sideOffset - 0.15 - Math.random() * 0.3), hY + 0.8 + Math.random() * 1.8, wallCenterZ + (Math.random() * 4 - 2));
              infectGroup.add(root);
            }
          }

          // Messy, sagging moss clusters & overgrown vine nodules
          if (i % 2 === 0) {
            const mossCount = Math.floor(Math.random() * 2) + 1;
            for (let m = 0; m < mossCount; m++) {
              const leavesGeo = new THREE.DodecahedronGeometry(0.35 + Math.random() * 0.25, 0);
              const mossMesh = new THREE.Mesh(leavesGeo, mossMaterial);
              mossMesh.position.set(hX + (Math.random() * 6 - 3), hY + 1.2 + Math.random() * 2.2, wallCenterZ + (Math.random() * 3 - 1.5));
              infectGroup.add(mossMesh);
            }
          }
        } else if (activeEntity.id === 'OCULUS_CHASER') {
          // --- MESSY DISINTEGRATING MAGMA & CRUMBLING BASALT CRUST (Golem) ---
          const magmaMaterial = new THREE.MeshStandardMaterial({
            color: 0xff3700,
            emissive: 0xff2200,
            emissiveIntensity: 3.5,
            roughness: 0.4,
          });
          const crustMaterial = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.98 });

          // Jagged, messy molten tears and lava stalactites
          for (let side of [-1, 1]) {
            const fissureGeo = new THREE.BoxGeometry(0.12, 1.6 + Math.random() * 1.2, 0.35 + Math.random() * 0.3);
            const fissure = new THREE.Mesh(fissureGeo, magmaMaterial);
            fissure.rotation.z = side * (0.15 + Math.random() * 0.4);
            fissure.rotation.x = Math.random() * 0.6 - 0.3;
            fissure.position.set(hX + side * (sideOffset - 0.12), hY + 1.4 + Math.random() * 1.2, wallCenterZ + (Math.random() * 3 - 1.5));
            infectGroup.add(fissure);

            // Broken volcanic basalt rock crusts
            const crustGeo = new THREE.DodecahedronGeometry(0.35 + Math.random() * 0.2, 0);
            const crust = new THREE.Mesh(crustGeo, crustMaterial);
            crust.position.set(hX + side * (sideOffset - 0.2), hY + 1.0 + Math.random() * 1.8, wallCenterZ + (Math.random() * 3.5 - 1.75));
            infectGroup.add(crust);
          }

          // Dripping molten slag stalactites from the ceiling
          if (i % 2 === 1) {
            const slagGeo = new THREE.ConeGeometry(0.1, 0.6 + Math.random() * 0.5, 4);
            slagGeo.rotateX(Math.PI);
            const slag = new THREE.Mesh(slagGeo, magmaMaterial);
            slag.position.set(hX + (Math.random() * 4 - 2), hY + 3.6, wallCenterZ);
            infectGroup.add(slag);
          }
        } else if (activeEntity.id === 'SIGHTLESS_SCREAMER') {
          // --- MESSY FLESHY CRIMSON SPORES & BLOODY VASCULAR VEINS (Executioner) ---
          const veinMaterial = new THREE.MeshStandardMaterial({
            color: 0x881337,
            emissive: 0x4c0519,
            emissiveIntensity: 1.5,
            roughness: 0.5,
          });
          const noduleMaterial = new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0xdc2626,
            emissiveIntensity: 2.8,
            roughness: 0.3,
          });

          // Chaotic, messy branching vascular lines
          for (let side of [-1, 1]) {
            const veinGeo = new THREE.CylinderGeometry(0.04, 0.06, 2.8 + Math.random() * 1.0, 5);
            const vein = new THREE.Mesh(veinGeo, veinMaterial);
            vein.rotation.z = side * (0.25 + Math.random() * 0.4);
            vein.rotation.x = Math.random() * 0.7 - 0.35;
            vein.position.set(hX + side * (sideOffset - 0.22), hY + 1.6 + Math.random() * 0.8, wallCenterZ + (Math.random() * 3.5 - 1.75));
            infectGroup.add(vein);

            // Throbbing, irregular gory flesh nodes
            const noduleGeo = new THREE.SphereGeometry(0.18 + Math.random() * 0.18, 6, 6);
            const nodule = new THREE.Mesh(noduleGeo, noduleMaterial);
            nodule.position.set(hX + side * (sideOffset - 0.18), hY + 0.6 + Math.random() * 2.2, wallCenterZ + (Math.random() * 3.5 - 1.75));
            infectGroup.add(nodule);
          }
        }

        hallwayGroup.add(infectGroup);
      }

      // Wall mounted warning torches (Emissive for low GPU cost, PointLight only every 16 segments to eliminate lag)
      if (i % 3 === 0) {
        const sideMultiplier = i % 2 === 0 ? -3.88 : 3.88;
        const torchGeo = new THREE.BoxGeometry(0.12, 0.35, 0.12);
        const torch = new THREE.Mesh(torchGeo, sharedTorchMat);
        torch.position.set(hX + sideMultiplier, hY + 2.1, segZ - segmentLength / 2);
        hallwayGroup.add(torch);

        // Highly optimized: Only place point light every 16 segments (approx 10 point lights total across the entire 160 segment hallway)
        if (i % 16 === 0) {
          const torchLight = new THREE.PointLight(0xd97706, 2.2, 18);
          torchLight.position.set(torch.position.x, torch.position.y, torch.position.z);
          hallwayGroup.add(torchLight);
        }
      }

      // Add minimal, tidy visual clutter
      if (i > 3 && i % 8 === 1) {
        const clutterGroup = new THREE.Group();
        const clutterX = hX + (Math.random() > 0.5 ? 2.8 : -2.8); // place strictly along edges
        const clutterZ = segZ - segmentLength / 2 + (Math.random() * 2.0 - 1.0);
        const cType = i % 2;

        if (cType === 0) {
          // Metal chair
          const metalMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.7, metalness: 0.8 });
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), metalMat);
          seat.position.y = 0.35;
          clutterGroup.add(seat);
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.04), metalMat);
          back.position.set(0, 0.55, -0.18);
          clutterGroup.add(back);
          clutterGroup.position.set(clutterX, hY + 0.1, clutterZ);
        } else {
          // Storage barrel
          const barrelMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9, metalness: 0.6 });
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.75, 10), barrelMat);
          barrel.position.y = 0.38;
          clutterGroup.add(barrel);
          clutterGroup.position.set(clutterX, hY, clutterZ);
        }

        hallwayGroup.add(clutterGroup);
      }
    }

    // Safe Room Archways (-150, -300, -450, -600, -750)
    const checkpoints = [-150, -300, -450, -600, -750];
    checkpoints.forEach((cpZ) => {
      const cpGroup = new THREE.Group();
      const hX = getHallwayX(cpZ);
      const hY = getHallwayY(cpZ);

      // Glowing jade monolith arch
      const cpGeo = new THREE.BoxGeometry(8, 3.8, 0.4);
      const cpMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, emissive: 0x059669, emissiveIntensity: 1.2 });
      const cpMesh = new THREE.Mesh(cpGeo, cpMat);
      cpMesh.position.set(hX, hY + 1.9, cpZ);
      cpGroup.add(cpMesh);

      const cpLight = new THREE.PointLight(0x10b981, 4.5, 16);
      cpLight.position.set(hX, hY + 3.2, cpZ + 1.5);
      cpGroup.add(cpLight);

      scene.add(cpGroup);
    });

    // Spawn Side Hiding Rooms (Connected side zones with hide lockers)
    hideLockersRef.current = [];
    const hidingRoomZLocs: number[] = [];
    for (let lz = -115; lz > -900; lz -= 145) {
      hidingRoomZLocs.push(lz + (Math.random() * 10 - 5));
    }
    hidingRoomZLocs.forEach((rz, idx) => {
      const hX = getHallwayX(rz);
      const hY = getHallwayY(rz);
      const sideDir = idx % 2 === 0 ? 1 : -1; // alternate left/right sides
      const roomCenterX = hX + sideDir * 5.5;

      const roomGroup = new THREE.Group();
      roomGroup.position.set(roomCenterX, hY, rz);

      // Floor slate for side chamber
      const rFloor = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ map: floorMap, roughness: 0.8 }));
      rFloor.rotation.x = -Math.PI / 2;
      rFloor.position.set(0, 0, 0);
      roomGroup.add(rFloor);

      // Ceil
      const rCeil = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ color: 0x110c09 }));
      rCeil.rotation.x = Math.PI / 2;
      rCeil.position.set(0, 3.8, 0);
      roomGroup.add(rCeil);

      // Room Walls
      const rWallMat = new THREE.MeshStandardMaterial({ map: brickMap, roughness: 0.9 });
      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.8), rWallMat);
      backWall.position.set(0, 1.9, -2.0);
      roomGroup.add(backWall);

      const farWall = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.8), rWallMat);
      farWall.rotation.y = -sideDir * Math.PI / 2;
      farWall.position.set(sideDir * 2.0, 1.9, 0);
      roomGroup.add(farWall);

      // Build 3D Locker cabinet
      const cabinetGroup = new THREE.Group();
      cabinetGroup.position.set(sideDir * 1.5, 0, 0);

      const boxMat = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.9 });
      const lockerBody = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.8, 1.2), boxMat);
      lockerBody.position.set(0, 1.4, 0);
      cabinetGroup.add(lockerBody);

      // Grated door vents
      const ventGeo = new THREE.BoxGeometry(0.05, 0.4, 0.6);
      const ventMat = new THREE.MeshStandardMaterial({ color: 0x1f1209, roughness: 0.95 });
      const vent = new THREE.Mesh(ventGeo, ventMat);
      vent.position.set(-sideDir * 0.41, 2.0, 0);
      cabinetGroup.add(vent);

      roomGroup.add(cabinetGroup);

      // Blue ambient marker light for lockers
      const marker = new THREE.PointLight(0x38bdf8, 2.0, 6);
      marker.position.set(0, 3.2, 0);
      roomGroup.add(marker);

      scene.add(roomGroup);

      // Open side hole in the main corridor wall to connect the room
      const mainSegmentIndex = Math.round(Math.abs(rz - 12) / segmentLength);
      
      hideLockersRef.current.push({
        id: idx,
        z: rz,
        roomX: roomCenterX,
        open: true,
        mesh: roomGroup
      });
    });

    // Build Heavy Oak wood doors
    doorsRef.current = [];
    const doorPositions: number[] = [];
    for (let dz = -30; dz > -900; dz -= 95) {
      // Prevent placing door directly on a checkpoint or locker
      const tooClose = [-150, -300, -450, -600, -750].some(cp => Math.abs(dz - cp) < 10) ||
                       hidingRoomZLocs.some(hr => Math.abs(dz - hr) < 8);
      if (!tooClose) {
        doorPositions.push(dz);
      } else {
        doorPositions.push(dz - 12);
      }
    }
    doorPositions.forEach((doorZ, idx) => {
      const hX = getHallwayX(doorZ);
      const hY = getHallwayY(doorZ);

      const doorGroup = new THREE.Group();
      doorGroup.position.set(hX, hY, doorZ);

      const frameMat = new THREE.MeshStandardMaterial({ color: 0x1f1107, roughness: 0.95 });
      const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 0.25), frameMat);
      leftPost.position.set(-1.8, 1.9, 0);
      const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 0.25), frameMat);
      rightPost.position.set(1.8, 1.9, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 0.25), frameMat);
      topBar.position.set(0, 3.7, 0);

      doorGroup.add(leftPost);
      doorGroup.add(rightPost);
      doorGroup.add(topBar);

      // Left door leaf panel
      const doorPanelGeo = new THREE.BoxGeometry(1.68, 3.5, 0.12);
      const doorPanelMat = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.85 });
      const leftDoorPanel = new THREE.Mesh(doorPanelGeo, doorPanelMat);

      const leftPivot = new THREE.Group();
      leftPivot.position.set(-1.68, 1.75, 0);
      leftDoorPanel.position.set(0.84, 0, 0);
      leftPivot.add(leftDoorPanel);
      doorGroup.add(leftPivot);

      // Right door leaf panel
      const rightDoorPanel = new THREE.Mesh(doorPanelGeo, doorPanelMat);
      const rightPivot = new THREE.Group();
      rightPivot.position.set(1.68, 1.75, 0);
      rightDoorPanel.position.set(-0.84, 0, 0);
      rightPivot.add(rightDoorPanel);
      doorGroup.add(rightPivot);

      // Iron lock detail
      const handleGeo = new THREE.SphereGeometry(0.08, 8, 8);
      const handleMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9 });
      const handleL = new THREE.Mesh(handleGeo, handleMat);
      handleL.position.set(1.4, 1.6, 0.1);
      leftDoorPanel.add(handleL);

      const handleR = new THREE.Mesh(handleGeo, handleMat);
      handleR.position.set(-1.4, 1.6, 0.1);
      rightDoorPanel.add(handleR);

      scene.add(doorGroup);

      doorsRef.current.push({
        id: idx,
        group: doorGroup,
        z: doorZ,
        open: false,
        angle: 0
      });
    });

    // Procedurally generate highly detailed trap arrays along the 900m path
    const crawlZPositions: number[] = [];
    const pitPositions: number[] = [];
    const roofPositions: number[] = [];
    const steamZPositions: number[] = [];
    const spikeZPositions: number[] = [];

    let currentZ = -45;
    let trapCycle = 0;
    while (currentZ > -890) {
      const trapType = (trapCycle + Math.floor(Math.random() * 2)) % 5;
      
      // Prevent overlapping checkpoints, lockers or heavy doors
      const nearCheckpoint = [-150, -300, -450, -600, -750].some(cp => Math.abs(currentZ - cp) < 14);
      const nearLocker = hidingRoomZLocs.some(hr => Math.abs(currentZ - hr) < 10);
      const nearDoor = doorPositions.some(dp => Math.abs(currentZ - dp) < 8);

      if (!nearCheckpoint && !nearLocker && !nearDoor) {
        if (trapType === 0) {
          crawlZPositions.push(currentZ);
        } else if (trapType === 1) {
          pitPositions.push(currentZ);
        } else if (trapType === 2) {
          roofPositions.push(currentZ);
        } else if (trapType === 3) {
          steamZPositions.push(currentZ);
        } else if (trapType === 4) {
          spikeZPositions.push(currentZ);
        }
      }

      currentZ -= (18 + Math.floor(Math.random() * 11));
      trapCycle++;
    }

    // Build low concrete crawlspaces arches
    crawlspacesRef.current = [];
    crawlZPositions.forEach((cz) => {
      const hX = getHallwayX(cz);
      const hY = getHallwayY(cz);

      const crawlGroup = new THREE.Group();
      crawlGroup.position.set(hX, hY, cz);

      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 });
      const archBlock = new THREE.Mesh(new THREE.BoxGeometry(8, 2.7, 1.5), stoneMat);
      archBlock.position.set(0, 2.45, 0); // leaves bottom open at Y = 1.1 down to 0
      crawlGroup.add(archBlock);

      const warningStripe = new THREE.Mesh(
        new THREE.BoxGeometry(5.0, 0.15, 1.6),
        new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0xa16207, emissiveIntensity: 0.8 })
      );
      warningStripe.position.set(0, 1.2, 0);
      crawlGroup.add(warningStripe);

      scene.add(crawlGroup);

      crawlspacesRef.current.push({ z: cz, mesh: crawlGroup, passed: false });
    });

    // Build lava pit gaps requiring spacebar run jumps
    pitsRef.current = [];
    pitPositions.forEach((pzLoc) => {
      const hX = getHallwayX(pzLoc);
      const hY = getHallwayY(pzLoc);

      const pitGroup = new THREE.Group();
      pitGroup.position.set(hX, hY, pzLoc);

      // Red glowing lava plane
      const lavaGeo = new THREE.PlaneGeometry(8, 3.8);
      const lavaMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xea580c,
        emissiveIntensity: 4.5,
        roughness: 0.1
      });
      const lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
      lavaMesh.rotation.x = -Math.PI / 2;
      lavaMesh.position.set(0, -0.8, 0);
      pitGroup.add(lavaMesh);

      const lavaLight = new THREE.PointLight(0xea580c, 4.0, 12);
      lavaLight.position.set(0, -0.2, 0);
      pitGroup.add(lavaLight);

      scene.add(pitGroup);

      // Hide floor boards locally to expose gap
      const segIndex = Math.round(Math.abs(pzLoc - 12) / segmentLength);
      const floorMesh = scene.getObjectByName(`floor_${segIndex}`) as THREE.Mesh | undefined;
      if (floorMesh) floorMesh.visible = false;
      const floorMesh2 = scene.getObjectByName(`floor_${segIndex + 1}`) as THREE.Mesh | undefined;
      if (floorMesh2) floorMesh2.visible = false;

      pitsRef.current.push({ z: pzLoc, mesh: pitGroup, passed: false });
    });

    // Build scaffold platform roofs to climb/mantle over
    roofsRef.current = [];
    roofPositions.forEach((rz, idx) => {
      const hX = getHallwayX(rz);
      const hY = getHallwayY(rz);

      const roofGroup = new THREE.Group();
      roofGroup.position.set(hX, hY, rz);

      // Heavy wood scaffolding structure
      const platGeo = new THREE.BoxGeometry(6.6, 1.4, 3.4);
      const platMat = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.9 });
      const platform = new THREE.Mesh(platGeo, platMat);
      platform.position.set(0, 0.7, 0);
      roofGroup.add(platform);

      // Corner pillars
      const pillMat = new THREE.MeshStandardMaterial({ color: 0x1a0b02, roughness: 0.95 });
      const pillGeo = new THREE.BoxGeometry(0.3, 1.4, 0.3);
      for (let xOffset of [-3.1, 3.1]) {
        for (let zOffset of [-1.5, 1.5]) {
          const pill = new THREE.Mesh(pillGeo, pillMat);
          pill.position.set(xOffset, 0.7, zOffset);
          roofGroup.add(pill);
        }
      }

      // Wooden ladder rungs
      const rungMat = new THREE.MeshStandardMaterial({ color: 0x451a03 });
      const rungGeo = new THREE.BoxGeometry(2.0, 0.08, 0.25);
      for (let step = 0; step < 4; step++) {
        const rung = new THREE.Mesh(rungGeo, rungMat);
        rung.position.set(0, step * 0.35 + 0.1, 1.8);
        roofGroup.add(rung);
      }

      scene.add(roofGroup);

      roofsRef.current.push({
        id: idx,
        z: rz,
        height: 1.4,
        passed: false,
        mesh: roofGroup
      });
    });

    // Build Timed Ceiling Steam Pipe Vent Blast traps
    steamPipesRef.current = [];
    steamZPositions.forEach((sz) => {
      const hX = getHallwayX(sz);
      const hY = getHallwayY(sz);

      const pipeGroup = new THREE.Group();
      pipeGroup.position.set(hX, hY + 3.4, sz);

      // Heavy iron pipe mesh across ceiling
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.8, roughness: 0.25 });
      const pipeCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 8.0, 12), ironMat);
      pipeCyl.rotation.z = Math.PI / 2;
      pipeGroup.add(pipeCyl);

      // Vent nozzles
      const nozzleGeo = new THREE.CylinderGeometry(0.08, 0.14, 0.3, 8);
      const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9 });
      for (let nx of [-1.5, 0, 1.5]) {
        const nozzle = new THREE.Mesh(nozzleGeo, nozzleMat);
        nozzle.position.set(nx, -0.2, 0);
        pipeGroup.add(nozzle);
      }

      // Glowing heat warning marker
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 2.0 }));
      marker.position.set(3.0, 0, 0.1);
      pipeGroup.add(marker);

      scene.add(pipeGroup);

      steamPipesRef.current.push({
        z: sz,
        lastBlast: 0,
        mesh: pipeGroup,
        isVenting: false
      });
    });

    // Build Ground Retracting Spike Traps
    spikesRef.current = [];
    spikeZPositions.forEach((sz) => {
      const hX = getHallwayX(sz);
      const hY = getHallwayY(sz);

      const spikeGroup = new THREE.Group();
      spikeGroup.position.set(hX, hY, sz);

      // Iron warning ground grill plates
      const grillGeo = new THREE.BoxGeometry(6.5, 0.1, 1.8);
      const grillMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 });
      const grill = new THREE.Mesh(grillGeo, grillMat);
      grill.position.set(0, 0.05, 0);
      spikeGroup.add(grill);

      // Spike metal needles group (drawn inside box initially)
      const needlesSubGroup = new THREE.Group();
      const needleGeo = new THREE.CylinderGeometry(0.01, 0.04, 0.8, 4);
      const needleMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.1 });
      
      for (let sx = -2.8; sx <= 2.8; sx += 0.8) {
        for (let sz2 = -0.6; sz2 <= 0.6; sz2 += 0.4) {
          const needle = new THREE.Mesh(needleGeo, needleMat);
          needle.position.set(sx, 0.4, sz2);
          needlesSubGroup.add(needle);
        }
      }
      needlesSubGroup.position.y = -0.8; // hidden below ground initially
      spikeGroup.add(needlesSubGroup);

      // Red heat light
      const dangerLight = new THREE.PointLight(0xef4444, 0.0, 6);
      dangerLight.position.set(0, 0.2, 0);
      spikeGroup.add(dangerLight);

      scene.add(spikeGroup);

      spikesRef.current.push({
        z: sz,
        lastDeploy: 0,
        group: spikeGroup,
        extended: false
      });
    });

    // Spawn pursuer entity behind
    const monsterGroup = createMonsterMesh(activeEntity.id as MonsterType);
    monsterGroup.position.set(0, 0, 30);
    scene.add(monsterGroup);
    monsterMeshRef.current = monsterGroup;

    // Handle Resize
    const handleResize = () => {
      if (!mountRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Frame loops
    let animId: number;
    let headBobT = 0;

    const runLoop = () => {
      animId = requestAnimationFrame(runLoop);

      if (gameActiveRef.current) {
        const now = performance.now();
        const delta = Math.min((now - lastTimeRef.current) / 1000, 0.1);
        lastTimeRef.current = now;

        // Manage Timed Steam Pipe Traps
        steamPipesRef.current.forEach((pipe) => {
          // Blasts steam for 1.8s every 3.5s cycle
          const cycleTime = (now % 3500) / 1000;
          const ventingNow = cycleTime < 1.8;
          pipe.isVenting = ventingNow;

          // Visual glowing indication
          const indicatorSphere = pipe.mesh.children[4] as THREE.Mesh | undefined;
          if (indicatorSphere) {
            (indicatorSphere.material as THREE.MeshStandardMaterial).emissiveIntensity = ventingNow ? 4.0 : 0.2;
          }
        });

        // Manage Timed Spikes Retracting
        spikesRef.current.forEach((trap) => {
          // Extracted spikes for 1.5s every 3.0s cycle
          const cycleTime = (now % 3000) / 1000;
          const extendNow = cycleTime < 1.5;
          trap.extended = extendNow;

          const needles = trap.group.children[1] as THREE.Group | undefined;
          const light = trap.group.children[2] as THREE.PointLight | undefined;
          
          if (needles) {
            // Smoothly slide needles up/down
            const targetY = extendNow ? 0.0 : -0.8;
            needles.position.y += (targetY - needles.position.y) * 12 * delta;
          }
          if (light) {
            light.intensity = extendNow ? 3.0 : 0.0;
          }
        });

        // Check overall timing to render indicator effects
        setSteamVenting(steamPipesRef.current.some(p => p.isVenting));
        setSpikesExtended(spikesRef.current.some(s => s.extended));

        // Player WASD and Sprint speed logic
        const isW = keysPressedRef.current.has('w');
        const isS = keysPressedRef.current.has('s');
        const isA = keysPressedRef.current.has('a');
        const isD = keysPressedRef.current.has('d');
        const isShift = keysPressedRef.current.has('shift');

        let baseSpeed = 14.5; // Walk faster to stay ahead!
        if (isCrouchingRef.current) {
          baseSpeed = 7.5; // Crawl much quicker
        } else if (isShift && staminaRef.current > 8) {
          baseSpeed = 23.0; // Responsive high speed sprint
          staminaRef.current = Math.max(0, staminaRef.current - delta * 18); // less exhausting
          setStamina(Math.round(staminaRef.current));
        } else {
          staminaRef.current = Math.min(100, staminaRef.current + delta * 24); // faster recovery
          setStamina(Math.round(staminaRef.current));
        }

        if (isPitTrappedRef.current || hidingStatus === 'hidden_in_locker') {
          baseSpeed = 0; // cannot run if trapped or hiding
        }

        // Apply first person camera FPV keyboard direction vector relative to yaw angle!
        let vx = 0;
        let vz = 0;

        if (isW) {
          vx -= Math.sin(yawRef.current) * baseSpeed * delta;
          vz -= Math.cos(yawRef.current) * baseSpeed * delta;
        }
        if (isS) {
          vx += Math.sin(yawRef.current) * (baseSpeed * 0.75) * delta;
          vz += Math.cos(yawRef.current) * (baseSpeed * 0.75) * delta;
        }
        if (isA) {
          vx -= Math.cos(yawRef.current) * (baseSpeed * 0.8) * delta;
          vz += Math.sin(yawRef.current) * (baseSpeed * 0.8) * delta;
        }
        if (isD) {
          vx += Math.cos(yawRef.current) * (baseSpeed * 0.8) * delta;
          vz -= Math.sin(yawRef.current) * (baseSpeed * 0.8) * delta;
        }

        let nextX = playerPosRef.current.x + vx;
        let nextZ = playerPosRef.current.z + vz;

        // Keep player aligned with the continuous curving path boundaries
        const pathCenter = getHallwayX(nextZ);
        
        // Define if player is currently in a branch hiding room
        const currentHidingRoom = hideLockersRef.current.find(room => Math.abs(nextZ - room.z) < 2.5);
        
        let movementAllowed = true;

        if (currentHidingRoom) {
          // Allow horizontal extension towards hiding room side chamber
          const sideDir = currentHidingRoom.roomX > pathCenter ? 1 : -1;
          if (sideDir === 1) {
            nextX = Math.max(pathCenter - 3.0, Math.min(currentHidingRoom.roomX + 1.2, nextX));
          } else {
            nextX = Math.max(currentHidingRoom.roomX - 1.2, Math.min(pathCenter + 3.0, nextX));
          }

          // Transition Hiding state
          const inSideRoom = Math.abs(nextX - currentHidingRoom.roomX) < 1.8;
          if (inSideRoom && hidingStatus === 'outside') {
            setHidingStatus('inside_room');
          } else if (!inSideRoom && hidingStatus === 'inside_room') {
            setHidingStatus('outside');
          }
        } else {
          // Normal corridor horizontal bounds (-3.0 to +3.0) from curving path center
          nextX = Math.max(pathCenter - 3.0, Math.min(pathCenter + 3.0, nextX));
        }

        // Collision Check 1: Oak door frames blocked path
        doorsRef.current.forEach((door) => {
          if (!door.open) {
            if (playerPosRef.current.z > door.z && nextZ <= door.z + 0.5) {
              movementAllowed = false;
              playerPosRef.current.z = door.z + 0.5; // push player back
              setDoorPrompt({ id: door.id, dist: Math.round(playerPosRef.current.z - door.z) });
            }
          }
        });

        // Collision Check 2: Low crawlspace stone archways
        crawlspacesRef.current.forEach((space) => {
          if (Math.abs(nextZ - space.z) < 1.1) {
            if (!isCrouchingRef.current) {
              movementAllowed = false;
              playerPosRef.current.z = space.z + 1.2; // push back
              setFeedbackMsg({
                text: '⚠️ CLEARANCE BLOCKED! CROUCH [C] TO SLIDE UNDER HEAVY STONE VAULTS!',
                color: 'text-amber-500 font-extrabold animate-pulse'
              });
              setTimeout(() => setFeedbackMsg(null), 1500);
            } else if (!space.passed) {
              space.passed = true;
              scoreRef.current += 130;
              setScore(scoreRef.current);
              setFeedbackMsg({ text: '⚡ CROUCH-SLID UNDER HEAVY VAULT ARCH! +130 PTS', color: 'text-emerald-400 font-bold' });
              setTimeout(() => setFeedbackMsg(null), 1200);
            }
          }
        });

        // Collision Check 3: Lava Gaps requiring Run-Jumping
        pitsRef.current.forEach((pit) => {
          if (Math.abs(nextZ - pit.z) < 1.8 && !isJumpingRef.current && !pit.passed) {
            if (!isPitTrappedRef.current) {
              isPitTrappedRef.current = true;
              setIsPitTrapped(true);
              setPitMashProgress(0);
              monsterDistRef.current = Math.max(4.0, monsterDistRef.current - 4.0); // More forgiving penalty
              horrorAudio.playJumpscareStinger();
              setFeedbackMsg({
                text: '🚨 FELL IN LAVA PIT! MASH [SPACE] KEY 3 TIMES TO ESCAPE!',
                color: 'text-red-500 font-black animate-bounce'
              });
              setTimeout(() => setFeedbackMsg(null), 2500);
            }
          } else if (Math.abs(nextZ - pit.z) < 1.0 && isJumpingRef.current) {
            pit.passed = true;
            scoreRef.current += 200;
            setScore(scoreRef.current);
            setFeedbackMsg({ text: '🔥 PERFECT JUMP CLEARED THE LAVA PIT! +200 PTS', color: 'text-amber-400 font-extrabold' });
            setTimeout(() => setFeedbackMsg(null), 1200);
          }
        });

        // Collision Check 4: Ceiling steam pipe burst
        steamPipesRef.current.forEach((pipe) => {
          if (Math.abs(nextZ - pipe.z) < 1.0 && pipe.isVenting) {
            // scorched by high-heat steam columns!
            monsterDistRef.current = Math.max(3.0, monsterDistRef.current - 1.8); // smaller distance drop
            staminaRef.current = Math.max(0, staminaRef.current - 20); // smaller stamina drop
            setFeedbackMsg({ text: '💨 STEAM VENT BURST! STAMINA DEPLETED SLIGHTLY!', color: 'text-red-400 font-bold animate-pulse' });
            setTimeout(() => setFeedbackMsg(null), 1500);
          }
        });

        // Collision Check 5: Retracted Spike trap ground hazard
        spikesRef.current.forEach((trap) => {
          if (Math.abs(nextZ - trap.z) < 0.9 && trap.extended) {
            // stabbed by ground iron spikes!
            monsterDistRef.current = Math.max(3.0, monsterDistRef.current - 2.2);
            staminaRef.current = Math.max(0, staminaRef.current - 25);
            setFeedbackMsg({ text: '🩸 PIERCED BY FLOOR SPIKES! ESCAPE CAPABLE PENALTY!', color: 'text-red-500 font-bold animate-pulse' });
            setTimeout(() => setFeedbackMsg(null), 1500);
          }
        });

        // Check if platform roof ahead for mantling prompts
        const adjacentRoof = roofsRef.current.find(r => playerPosRef.current.z > r.z && playerPosRef.current.z - r.z < 2.5);
        if (adjacentRoof) {
          setMantlePrompt(true);
        } else {
          setMantlePrompt(false);
        }

        if (movementAllowed && !isMantlingRef.current) {
          playerPosRef.current.x = nextX;
          playerPosRef.current.z = nextZ;
          setDoorPrompt(null);
        }

        const px = playerPosRef.current.x;
        const pz = playerPosRef.current.z;

        // Transition: Safe room outlet to venture tunnels
        if (gameStatusRef.current === 'saferoom_start' && pz <= 0) {
          setGameStatus('venturing');
          gameStatusRef.current = 'venturing';
          setFeedbackMsg({ text: '⚡ ESCAPED SANCTUARY • SPEEDRUN TUNNELS COMMENCE', color: 'text-amber-400' });
          setTimeout(() => setFeedbackMsg(null), 2000);
        }

        // Trigger active stalker pursuit at Z <= -30
        if (gameStatusRef.current === 'venturing') {
          const distToHazard = Math.max(0, Math.ceil(-30 - pz));
          setHazardDistance(distToHazard);

          if (pz <= -30) {
            setGameStatus('pursuit');
            gameStatusRef.current = 'pursuit';
            monsterDistRef.current = 28;
            horrorAudio.playMonsterRoar();
            horrorAudio.playDistortedScream();

            setFeedbackMsg({
              text: `🚨 ALERT! ${activeEntity.name.toUpperCase()} HAS ACQUIRED TRACKING! SPRINT TO OUTLET!`,
              color: 'text-red-500 animate-pulse font-black'
            });
            setTimeout(() => setFeedbackMsg(null), 3800);
          }
        }

        // Active chase loop
        if (gameStatusRef.current === 'pursuit') {
          // Check for Safe Room Sanctuaries (-150, -300, -450, -600, -750)
          const checkpoints = [-150, -300, -450, -600, -750];
          checkpoints.forEach((cp) => {
            if (Math.abs(pz - cp) < 6.0 && !passedCheckpointsRef.current.has(cp)) {
              passedCheckpointsRef.current.add(cp);
              
              // Full restoration of sprint capacity
              staminaRef.current = 100;
              setStamina(100);
              monsterDistRef.current = 28;
              setMonsterDistance(28);
              stalkerStallTimerRef.current = 6.0; // 6 seconds of absolute safety!
              
              horrorAudio.playItemInteract();
              setFeedbackMsg({
                text: '🟢 SAFE ZONE REACHED! STAMINA RECHARGED & PURSUER STALLED!',
                color: 'text-green-400 font-black animate-pulse border-2 border-green-500 bg-black/80 px-4 py-2 rounded'
              });
              setTimeout(() => setFeedbackMsg(null), 4000);
            }
          });

          // Decelerate stalker stall timer
          if (stalkerStallTimerRef.current > 0) {
            stalkerStallTimerRef.current = Math.max(0, stalkerStallTimerRef.current - delta);
            monsterDistRef.current = 28;
            setMonsterDistance(28);
          }

          const speedFactor = 1.0 + (Math.abs(pz) * 0.0008);

          if (hidingStatus === 'hidden_in_locker') {
            // Evasion: Stalker walks past searching
            monsterDistRef.current += delta * 6.5; // Stalker moves further away past player
            setMonsterDistance(Math.round(monsterDistRef.current));

            if (monsterDistRef.current > 38.0) {
              // Reset monster to 24m ahead so player can safely exit and keep running
              monsterDistRef.current = 24.0;
              setHidingStatus('outside');
              setFeedbackMsg({ text: '👀 STALKER PASSES BY FOR NOW! EXIT LOCKER AND GO!', color: 'text-emerald-400 font-bold' });
              setTimeout(() => setFeedbackMsg(null), 3500);
            }
          } else {
            // Standard stalker catch rate
            const catchRate = (isCrouchingRef.current ? 0.12 : isPitTrappedRef.current ? 1.4 : 0.72) * speedFactor;
            monsterDistRef.current -= catchRate * delta;
            setMonsterDistance(Math.max(0, parseFloat(monsterDistRef.current.toFixed(1))));

            // BPM calculations
            const proximity = Math.max(0, 1.0 - (monsterDistRef.current / 28.0));
            const targetBPM = Math.round(72 + proximity * 115);
            setHeartbeatRate(targetBPM);

            if (vz < 0) {
              scoreRef.current += Math.round(Math.abs(vz) * 9);
              setScore(scoreRef.current);
            }

            // Lose condition
            if (monsterDistRef.current <= 0) {
              gameActiveRef.current = false;
              setGameStatus('caught');
              gameStatusRef.current = 'caught';
              const types: ('devourer' | 'tentacles' | 'spider' | 'pale_mask')[] = ['devourer', 'tentacles', 'spider', 'pale_mask'];
              const chosen = types[Math.floor(Math.random() * types.length)];
              setJumpscareType(chosen);
              triggerJumpscareAnimation(chosen);
            }
          }
        }

        // Victory outlet boundary
        if (pz <= -900) {
          gameActiveRef.current = false;
          setGameStatus('won');
          gameStatusRef.current = 'won';
          horrorAudio.playElevatorArrive();
        }

        // Dynamic jump calculations
        let jumpYOffset = 0;
        if (isJumpingRef.current) {
          jumpTimeRef.current += delta;
          const duration = 0.65;
          const progress = jumpTimeRef.current / duration;
          if (progress >= 1.0) {
            isJumpingRef.current = false;
          } else {
            jumpYOffset = Math.sin(progress * Math.PI) * 1.5;
          }
        }

        // Smooth climbing mantling sequence over roofs
        if (isMantlingRef.current) {
          mantleProgressRef.current += delta * 2.2; // ~0.45s climb duration
          if (mantleProgressRef.current >= 1.0) {
            isMantlingRef.current = false;
            // Place safely on platform top
            playerPosRef.current.y = getHallwayY(mantleTargetZRef.current) + 1.4;
            playerPosRef.current.z = mantleTargetZRef.current;
            playerPosRef.current.x = getHallwayX(mantleTargetZRef.current);
          } else {
            const t = mantleProgressRef.current;
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const startY = getHallwayY(mantleStartPosRef.current.z);
            const targetY = getHallwayY(mantleTargetZRef.current) + 1.4;

            playerPosRef.current.y = THREE.MathUtils.lerp(startY, targetY, ease);
            playerPosRef.current.z = THREE.MathUtils.lerp(mantleStartPosRef.current.z, mantleTargetZRef.current, ease);
            playerPosRef.current.x = THREE.MathUtils.lerp(mantleStartPosRef.current.x, getHallwayX(mantleTargetZRef.current), ease);
          }
        }

        // Continuous interpolation of camera heights during crouch toggle (Super Smooth requested)
        const targetCrouchScale = isCrouchingRef.current ? 0.45 : 1.0;
        crouchScaleRef.current = THREE.MathUtils.lerp(crouchScaleRef.current, targetCrouchScale, delta * 8.0);
        
        // Base standing height is 1.6m above current floor level
        const floorY = getHallwayY(pz);
        const cameraHeightOffset = 1.6 * crouchScaleRef.current;

        let headBobY = 0;
        if (isW || isS || isA || isD) {
          const speedMult = isShift ? 18 : isCrouchingRef.current ? 8 : 12;
          const amp = isShift ? 0.12 : isCrouchingRef.current ? 0.04 : 0.07;
          headBobT += delta * speedMult;
          headBobY = Math.sin(headBobT) * amp;
          camera.rotation.z = Math.cos(headBobT * 0.5) * amp * 0.2;
        } else {
          camera.rotation.z = 0;
        }

        // Apply smooth camera positioning on downhill sloped Y coordinates
        camera.position.x += (px - camera.position.x) * 0.22;
        camera.position.y += ((floorY + cameraHeightOffset + jumpYOffset + headBobY) - camera.position.y) * 0.22;
        camera.position.z = pz;

        // Apply drag first-person orientation rotations!
        camera.rotation.order = 'YXZ';
        camera.rotation.y = yawRef.current;
        camera.rotation.x = pitchRef.current;

        // Sync Handheld flashlight model with natural lag offset
        flashlightGroup.position.x = 0.35 + Math.sin(headBobT) * 0.015;
        flashlightGroup.position.y = -0.3 + headBobY * 0.22;

        // Oak door swinging
        doorsRef.current.forEach((door) => {
          if (door.open && door.angle > -Math.PI / 1.8) {
            door.angle -= delta * 4.2;
            door.group.children[3].rotation.y = door.angle; // Swing left panel
            door.group.children[4].rotation.y = -door.angle; // Swing right panel
          }
        });

        // Update Pursuer creature trailing behind on the curving downhill pathway
        if (monsterMeshRef.current) {
          const monsterZ = pz + monsterDistRef.current;
          const monsterX = getHallwayX(monsterZ);
          const monsterY = getHallwayY(monsterZ) + 1.0; // slight hover

          monsterMeshRef.current.position.set(monsterX, monsterY, monsterZ);
          monsterMeshRef.current.position.y += Math.sin(performance.now() * 0.008) * 0.1;
          
          // Face the monster towards the player's current position
          monsterMeshRef.current.lookAt(px, floorY + 1.0, pz);
        }

        // Animate Hanging Spiders on Cobwebs
        hangingSpidersRef.current.forEach((spider) => {
          const distZ = Math.abs(spider.anchorZ - pz);
          if (distZ < 15) {
            // Leg twitches and crawly movements
            spider.legs.forEach((leg, idx) => {
              leg.rotation.z = (idx < 4 ? 1 : -1) * (0.85 + Math.sin(now * 0.018 + idx * 1.2) * 0.25);
              leg.rotation.x = Math.sin(now * 0.012 + idx) * 0.2;
            });

            // React dynamically to sprinting speed and player proximity
            if (distZ < 4.0 && isShift) {
              spider.swingPhase += delta * 14.0;
              const swingAmp = Math.exp(-distZ * 0.5) * 0.45;
              spider.spiderMesh.rotation.z = Math.sin(spider.swingPhase) * swingAmp;
              spider.spiderMesh.rotation.x = Math.cos(spider.swingPhase * 0.8) * swingAmp * 0.6;
            } else {
              const bob = Math.sin(now * 0.003 + spider.swingPhase) * 0.12;
              spider.spiderMesh.position.y = spider.baseY + bob;
              spider.lineMesh.scale.y = Math.max(0.2, spider.threadLength - bob);
              spider.lineMesh.position.y = -spider.lineMesh.scale.y / 2;
            }
          }
        });

        // Animate Reactive Ragged Cobwebs (Flutter & shudder with air turbulence)
        reactiveWebsRef.current.forEach((web) => {
          const distZ = Math.abs(web.z - pz);
          if (distZ < 7.0) {
            const windStrength = isShift ? 0.08 : 0.025;
            const flutter = Math.sin(now * 0.02 + web.z) * windStrength;
            web.mesh.rotation.z = web.initialRotZ + flutter;
            web.mesh.position.x = web.initialPosX + Math.cos(now * 0.015 + web.z) * (flutter * 0.5);
          } else {
            web.mesh.rotation.z = web.initialRotZ;
            web.mesh.position.x = web.initialPosX;
          }
        });

        // Procedural Speedrun Beatbox & High-Energy Drums Soundtrack
        horrorAudio.updateSpeedrunProceduralMusic(
          gameStatusRef.current as any,
          playerPosRef.current.z,
          monsterDistRef.current,
          delta
        );
      }

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    runLoop();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [selectedEntityId]);

  // Caught Jumpscare canvas visuals
  const triggerJumpscareAnimation = (type: 'devourer' | 'tentacles' | 'spider' | 'pale_mask') => {
    horrorAudio.playJumpscareStinger();
    horrorAudio.playMonsterRoar();

    const canvas = jumpscareCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    const draw = () => {
      frame++;
      ctx.fillStyle = '#080201';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const shakeX = (Math.random() - 0.5) * 60;
      const shakeY = (Math.random() - 0.5) * 60;

      ctx.save();
      ctx.translate(canvas.width / 2 + shakeX, canvas.height / 2 + shakeY);

      if (type === 'devourer') {
        const scale = Math.min(4.5, 0.4 + frame * 0.18);
        ctx.scale(scale, scale);

        ctx.fillStyle = '#140303';
        ctx.beginPath();
        ctx.arc(0, 0, 75, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ff1111';
        ctx.beginPath();
        ctx.arc(0, 0, 48, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 14; i++) {
          const angle = (i / 14) * Math.PI * 2;
          ctx.save();
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.moveTo(-10, 48);
          ctx.lineTo(10, 48);
          ctx.lineTo(0, 18);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-80, -30, 24, 0, Math.PI * 2);
        ctx.arc(80, -30, 24, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(-80, -30, 11, 0, Math.PI * 2);
        ctx.arc(80, -30, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(-95, 80 + Math.sin(frame * 0.35) * 20);
        ctx.bezierCurveTo(-50, 135, 50, 135, 95, 80 + Math.sin(frame * 0.35) * 20);
        ctx.stroke();
      }

      ctx.restore();

      if (frame < 55) {
        requestAnimationFrame(draw);
      }
    };
    draw();
  };

  return (
    <div className="relative w-full h-screen bg-[#070403] flex items-center justify-center overflow-hidden font-sans">
      
      {/* AMBIENT BACKGROUND GLOW */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(40,12,6,0.25)_0%,#000000_100%)] pointer-events-none" />

      {/* 3D CANVAS */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full z-0 cursor-crosshair">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* DRAG INSTRUCTION HUD (Shows up momentarily during play) */}
      {(gameStatus === 'saferoom_start' || gameStatus === 'venturing' || gameStatus === 'pursuit') && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-10 bg-black/85 border border-[#d2c8b0]/20 px-4 py-2 rounded text-[10px] text-amber-500 font-mono tracking-widest text-center animate-pulse pointer-events-none uppercase">
          🖱️ Click and drag mouse / look around to steer and navigate turns!
        </div>
      )}

      {/* CHASE BLOOD RED SCREEN FILTERS */}
      {gameStatus === 'pursuit' && (
        <div 
          className="absolute inset-0 pointer-events-none z-10 border-[14px] transition-all duration-300"
          style={{
            boxShadow: `inset 0 0 ${130 + Math.sin(Date.now() / 110) * 60}px rgba(220,38,38,${0.38 + (1.0 - Math.min(1.0, monsterDistance / 28.0)) * 0.58})`,
            borderColor: `rgba(220, 38, 38, ${0.12 + (1.0 - Math.min(1.0, monsterDistance / 28.0)) * 0.28})`
          }}
        />
      )}

      {/* ACTIVE PLAYING HUD PANEL */}
      {(gameStatus === 'saferoom_start' || gameStatus === 'venturing' || gameStatus === 'pursuit') && (
        <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6 select-none">
          
          {/* Top Panel Status Widgets */}
          <div className="flex justify-between items-center bg-black/95 border border-amber-950/40 p-4 rounded backdrop-blur z-10 shadow-2xl pointer-events-auto">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 bg-red-600 rounded-full animate-ping" />
              <div>
                <span className="text-[10px] font-mono tracking-widest text-zinc-500 block uppercase">SECTOR ESCAPE</span>
                <span className="text-sm font-sans font-black text-amber-400 uppercase">SPEEDRUN DEPTH: {Math.max(0, Math.round(-playerPosRef.current.z))}m</span>
              </div>
            </div>

            <div className="flex items-center gap-6">
              {/* Score widget */}
              <div className="text-right">
                <span className="text-[10px] uppercase font-sans tracking-widest text-zinc-500 block">SCORE</span>
                <span className="text-sm font-black text-zinc-200">{score} PTS</span>
              </div>

              {/* Hiding Indicator */}
              {hidingStatus !== 'outside' && (
                <div className="text-right border-l border-zinc-800 pl-5">
                  <span className="text-[10px] uppercase font-sans tracking-widest text-sky-400 block font-bold animate-pulse">CONCEALMENT</span>
                  <span className="text-xs font-bold text-sky-200 uppercase">
                    {hidingStatus === 'hidden_in_locker' ? '🔒 INSIDE LOCKER (HIDDEN)' : '🚪 IN ROOM'}
                  </span>
                </div>
              )}

              {/* Crouching heights */}
              <div className="text-right border-l border-zinc-800 pl-5">
                <span className="text-[10px] uppercase font-sans tracking-widest text-zinc-500 block">FPV HEIGHT</span>
                <span className={`text-sm font-bold ${isCrouching ? 'text-cyan-400 font-black animate-pulse' : 'text-zinc-400'}`}>
                  {isCrouching ? '0.7m (CROUCH)' : '1.6m (STAND)'}
                </span>
              </div>

              {/* Stamina widget */}
              <div className="text-right border-l border-zinc-800 pl-5">
                <span className="text-[10px] uppercase font-sans tracking-widest text-zinc-500 block">STAMINA</span>
                <div className="w-20 bg-zinc-950 border border-zinc-800 h-2.5 rounded-full overflow-hidden mt-1 relative">
                  <div className="h-full bg-emerald-500 transition-all duration-100" style={{ width: `${stamina}%` }} />
                </div>
              </div>

              {/* Timed trap alerts */}
              {(steamVenting || spikesExtended) && (
                <div className="text-right border-l border-zinc-800 pl-5 flex items-center gap-1.5 animate-pulse">
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  <span className="text-[10px] uppercase font-mono tracking-widest text-red-500 font-bold">TRAP ACTIVE</span>
                </div>
              )}

              {/* Proximity BPMS */}
              <div className="text-right border-l border-zinc-800 pl-5 flex items-center gap-2">
                <div>
                  <span className="text-[10px] uppercase font-sans tracking-widest text-zinc-500 block">HEARTBEAT</span>
                  <span className={`text-sm font-bold ${heartbeatRate > 120 ? 'text-red-500 font-extrabold animate-pulse' : 'text-amber-500'}`}>
                    {heartbeatRate} BPM
                  </span>
                </div>
                <Activity className={`w-4 h-4 ${heartbeatRate > 120 ? 'text-red-500 animate-ping' : 'text-amber-500/60'}`} />
              </div>

              {/* Pursuit gaps */}
              {gameStatus === 'pursuit' && hidingStatus === 'outside' && (
                <div className="text-right border-l border-zinc-800 pl-5">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-red-400 block font-bold">GAP</span>
                  <span className={`text-base font-black ${monsterDistance < 8 ? 'text-red-500 animate-ping' : 'text-amber-400'}`}>
                    {monsterDistance}m BEHIND
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Prompt overlays and alerts */}
          <div className="flex flex-col items-center gap-3 my-auto">
            
            {/* Mantling Platform climb prompts */}
            {mantlePrompt && !isMantlingRef.current && (
              <div className="bg-[#1c1209]/95 border-2 border-amber-500/80 text-amber-200 px-6 py-4 rounded text-center backdrop-blur shadow-2xl pointer-events-auto animate-bounce max-w-xs">
                <div className="text-xs font-bold font-mono tracking-widest uppercase mb-1 flex items-center justify-center gap-1.5">
                  🧗 SCAFFOLD PLATFORM
                </div>
                <p className="text-[10px] text-zinc-400 mb-2">
                  High timber blocking the floor! Climb and mantle over the roof gap.
                </p>
                <div className="text-xs font-black bg-amber-950 border border-amber-600 py-1 rounded text-amber-400">
                  PRESS [SPACE] TO MANTLE OVER
                </div>
              </div>
            )}

            {/* Cabinet interaction prompts */}
            {doorPrompt && (
              <div className="bg-[#1c0f08]/95 border-2 border-amber-600/70 text-amber-200 px-6 py-4 rounded text-center backdrop-blur shadow-2xl pointer-events-auto animate-pulse max-w-sm">
                <div className="text-sm font-bold font-mono tracking-widest uppercase mb-1 flex items-center justify-center gap-2">
                  🚪 LOCKED OAK TIMBER DOOR
                </div>
                <p className="text-[11px] text-zinc-400 mb-3">
                  This door is closed shut! Kick it down instantly to keep sprinting.
                </p>
                <button
                  onClick={handleInteractAction}
                  className="bg-amber-800 hover:bg-amber-700 border border-amber-500 text-white px-5 py-2 rounded text-xs font-black uppercase tracking-widest transition"
                >
                  BASH DOOR [E]
                </button>
              </div>
            )}

            {/* Check hiding lockers prompts */}
            {hidingStatus !== 'hidden_in_locker' && hideLockersRef.current.some(l => Math.abs(l.z - playerPosRef.current.z) < 2.0 && Math.abs(l.roomX - playerPosRef.current.x) < 2.5) && (
              <div className="bg-[#091e2c]/95 border-2 border-sky-600 text-sky-200 px-6 py-3 rounded text-center backdrop-blur shadow-2xl pointer-events-auto animate-pulse max-w-xs">
                <div className="text-xs font-bold uppercase tracking-widest mb-1">
                  🔒 LOCKER CABINET
                </div>
                <button
                  onClick={handleInteractAction}
                  className="w-full bg-sky-800 hover:bg-sky-700 text-white py-1.5 rounded text-[10px] font-black uppercase tracking-widest transition"
                >
                  HIDE IN LOCKER [E]
                </button>
              </div>
            )}

            {/* Escape pit breakout mashing */}
            {isPitTrapped && (
              <div className="bg-[#1e0707]/95 border-2 border-red-600 p-6 rounded text-center backdrop-blur shadow-2xl pointer-events-auto max-w-md animate-bounce">
                <div className="text-red-500 font-black text-xl tracking-wider uppercase mb-1">
                  🚨 FALLEN IN THE FIERY PIT!
                </div>
                <p className="text-[10px] text-zinc-400 mb-3">
                  Trapped in deep lava fissure! Rapidly tap SPACEBAR or click button to scale the climb breakout!
                </p>
                
                <button
                  onClick={() => {
                    setPitMashProgress((p) => {
                      const next = p + 25; // 4 clicks to escape
                      if (next >= 100) {
                        isPitTrappedRef.current = false;
                        setIsPitTrapped(false);

                        // Push player forward across the pit
                        const pz = playerPosRef.current.z;
                        const closestPit = pitsRef.current.find(pit => Math.abs(pz - pit.z) < 2.5);
                        if (closestPit) {
                          closestPit.passed = true;
                          playerPosRef.current.z = closestPit.z - 2.6; // step safely onto the far side!
                        } else {
                          playerPosRef.current.z -= 2.6;
                        }

                        horrorAudio.playItemInteract();
                        setFeedbackMsg({ text: '⚡ HURLED OUT OF THE PIT!', color: 'text-cyan-400 font-bold' });
                        setTimeout(() => setFeedbackMsg(null), 1200);
                        return 100;
                      } else {
                        horrorAudio.playFootstep('metal', true, true);
                        return next;
                      }
                    });
                  }}
                  className="bg-red-800 hover:bg-red-700 text-white px-5 py-2 rounded text-[10px] font-black uppercase tracking-widest shadow-lg mb-2"
                >
                  CLIMB ESCAPE ({pitMashProgress}%)
                </button>

                <div className="w-full h-2.5 bg-zinc-950 border border-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-red-600 to-amber-500 transition-all duration-100" style={{ width: `${pitMashProgress}%` }} />
                </div>
              </div>
            )}

            {/* Scrolling notification text alerts */}
            {feedbackMsg && (
              <div className={`text-xs md:text-sm font-black font-mono uppercase tracking-widest bg-black/95 border border-current px-5 py-2 rounded shadow-2xl animate-pulse ${feedbackMsg.color}`}>
                {feedbackMsg.text}
              </div>
            )}

            {/* Low clearance reminder */}
            {gameStatus === 'venturing' && hazardDistance > 0 && (
              <div className="bg-black/90 border border-amber-500/20 px-4 py-1.5 rounded text-[10px] text-zinc-400 font-mono tracking-widest uppercase">
                HAZARDS TIMED GAUNTLET STARTS IN: {hazardDistance}m
              </div>
            )}
          </div>

          {/* Bottom Interactive Control Panel */}
          <div className="flex flex-col items-center gap-2 pointer-events-auto">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => {
                  const next = !isCrouchingRef.current;
                  isCrouchingRef.current = next;
                  setIsCrouching(next);
                }}
                className={`border-2 px-5 py-2 rounded font-sans font-black text-[10px] uppercase tracking-widest flex items-center gap-1.5 transition ${
                  isCrouching
                    ? 'bg-cyan-950 border-cyan-400 text-cyan-200 shadow-[0_0_15px_rgba(34,211,238,0.4)]'
                    : 'bg-zinc-950 hover:bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                [C / CROUCH]
              </button>

              <button
                onClick={handleInteractAction}
                className="bg-amber-950 hover:bg-amber-900 border-2 border-amber-600 text-amber-200 px-5 py-2 rounded font-sans font-black text-[10px] uppercase tracking-widest shadow-md transition"
              >
                [E / BASH or CABINET]
              </button>
            </div>

            <div className="bg-[#050302]/95 border border-amber-950/30 px-5 py-2 rounded flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              <div className="flex items-center gap-1">
                <kbd className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-amber-400">WASD</kbd>
                <span>Move</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1">
                <kbd className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-emerald-400">SHIFT</kbd>
                <span>Sprint</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1">
                <kbd className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-cyan-400">SPACE</kbd>
                <span>Jump / Mantle</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1">
                <kbd className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-sky-400">DRAG MOUSE</kbd>
                <span>Steer Look</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INTRO MAIN MENU MODAL */}
      {gameStatus === 'intro' && (
        <div className="relative z-20 w-full max-w-xl bg-black/95 border border-amber-950/40 p-6 md:p-8 rounded shadow-[0_0_50px_rgba(0,0,0,0.95)] backdrop-blur space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl md:text-3xl font-black font-sans tracking-widest text-amber-500 uppercase flex items-center justify-center gap-2">
              <Flame className="w-8 h-8 text-amber-500 animate-pulse" />
              DUNGEON SPEEDRUN MODE
            </h1>
            <p className="text-xs text-zinc-400 font-serif max-w-md mx-auto leading-relaxed">
              Sprinting through sloped winding crypt tunnels, climbing over scaffold roofs, sliding under cement arches, and utilizing side rooms to hide from the stalker!
            </p>
          </div>

          <div className="space-y-3">
            <div className="text-[10px] font-sans font-bold uppercase tracking-widest text-zinc-500">
              SELECT YOUR ENEMY STALKER:
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {SPEEDRUN_ENTITIES.map((ent) => (
                <button
                  key={ent.id}
                  onClick={() => setSelectedEntityId(ent.id)}
                  className={`p-3.5 rounded border text-left transition ${
                    selectedEntityId === ent.id
                      ? 'bg-amber-950/40 border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                      : 'bg-zinc-950/80 hover:bg-zinc-900 border-zinc-900'
                  }`}
                >
                  <Eye className="w-4 h-4 text-amber-500 mb-1" />
                  <div className="text-xs font-black text-zinc-300">{ent.name}</div>
                  <div className="text-[10px] text-zinc-500 font-serif mt-0.5 leading-snug">{ent.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-zinc-900">
            <button
              onClick={onReturnToMenu}
              className="bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 px-4 py-2.5 rounded font-sans font-bold text-xs uppercase tracking-widest flex items-center gap-2 transition"
            >
              <Home className="w-4 h-4" />
              MAIN MENU
            </button>

            <button
              onClick={handleStartRun}
              className="bg-amber-600 hover:bg-amber-500 border border-amber-400 text-white px-6 py-2.5 rounded font-sans font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-[0_0_20px_rgba(245,158,11,0.3)] transition"
            >
              <Play className="w-4 h-4 fill-current" />
              SPAWN IN TUNNELS
            </button>
          </div>
        </div>
      )}

      {/* CAUGHT JUMPSCARE MODAL */}
      {gameStatus === 'caught' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black">
          <canvas ref={jumpscareCanvasRef} width={800} height={600} className="w-full max-w-2xl h-auto block" />
          <div className="absolute bottom-12 z-40 flex items-center gap-4">
            <button
              onClick={handleStartRun}
              className="bg-red-950 hover:bg-red-900 border border-red-600 text-red-200 px-6 py-3 rounded font-sans font-bold text-xs uppercase tracking-widest flex items-center gap-2 shadow-2xl transition"
            >
              <RotateCcw className="w-4 h-4" />
              RETRY ESCAPE
            </button>
            <button
              onClick={onReturnToMenu}
              className="bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 px-6 py-3 rounded font-sans font-bold text-xs uppercase tracking-widest flex items-center gap-2 transition"
            >
              <Home className="w-4 h-4" />
              MAIN MENU
            </button>
          </div>
        </div>
      )}

      {/* WON MODAL */}
      {gameStatus === 'won' && (
        <div className="relative z-20 w-full max-w-md bg-black/95 border-2 border-emerald-500 p-6 md:p-8 rounded text-center space-y-6 shadow-[0_0_60px_rgba(16,185,129,0.4)] backdrop-blur">
          <div className="inline-flex items-center gap-2 bg-emerald-950 border border-emerald-500 px-4 py-1.5 rounded text-xs font-mono text-emerald-400 font-bold uppercase tracking-widest">
            🏆 CRYPT EXIT ESCAPED!
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed font-serif">
            You successfully steered through winding sloped corridors, climbed scaffold roofs, slides under heavy archways, timed ceiling steam pipe leaks, and evaded {activeEntity.name}!
          </p>
          <div className="text-2xl font-mono text-amber-400 font-black">FINAL SCORE: {score} PTS</div>
          <button
            onClick={onReturnToMenu}
            className="w-full bg-emerald-800 hover:bg-emerald-700 border border-emerald-500 text-white py-3 rounded font-sans font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition shadow-lg"
          >
            <Home className="w-4 h-4" />
            RETURN TO MAIN MENU
          </button>
        </div>
      )}
    </div>
  );
};

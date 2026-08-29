import React, { useState, useEffect, useRef } from 'react';
import { X, Zap, Radio, AlertTriangle, ShieldCheck, Terminal, Cpu, RefreshCw, Activity, Grid } from 'lucide-react';
import { Quest, InteractiveObject, InventoryItem } from '../types';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface QuestPuzzleModalProps {
  isOpen: boolean;
  quest: Quest | null;
  interactiveObject: InteractiveObject | null;
  inventory?: InventoryItem[];
  onClose: () => void;
  onSolvePuzzle: (questId?: string, objectId?: string) => void;
}

// Wire Maze Tile Definition (Rotatable Electrical Conduit)
interface ConduitTile {
  type: 'straight' | 'corner' | 't_junction' | 'cross';
  rotation: number; // 0, 90, 180, 270 degrees
}

export const QuestPuzzleModal: React.FC<QuestPuzzleModalProps> = ({
  isOpen,
  quest,
  interactiveObject,
  inventory = [],
  onClose,
  onSolvePuzzle,
}) => {
  const hasCyberDeck = inventory.some((i) => i.type === 'cyber_deck');
  const requiredItem = quest?.itemRequired;
  const hasRequiredItem = requiredItem ? inventory.some((i) => i.type === requiredItem) : true;

  const objType = interactiveObject?.type || 'fuse_box';
  const puzzleType =
    objType === 'fuse_box' || objType === 'quest_target'
      ? 'MATCH_WIRES'
      : objType === 'steam_valve' || objType === 'altar'
      ? 'WIRE_MAZE'
      : objType === 'decode_radio' || objType === 'fix_generator'
      ? 'FREQUENCY_SYNTHESIZER'
      : 'MEMORY_SEQUENCE';

  const [solved, setSolved] = useState(false);

  // --- PUZZLE 1: MATCH THE WIRES STATE ---
  const WIRE_HARNESS = useRef([
    { id: 'red', name: 'Alpha Red Phase', color: '#ef4444' },
    { id: 'blue', name: 'Beta Blue Grid', color: '#3b82f6' },
    { id: 'green', name: 'Gamma Green Conduit', color: '#22c55e' },
    { id: 'yellow', name: 'Delta Yellow Phase', color: '#eab308' },
    { id: 'purple', name: 'Epsilon Purple Bus', color: '#a855f7' },
  ]).current;

  // Scrambled socket positions
  const SOCKET_ORDER = useRef(['blue', 'purple', 'red', 'yellow', 'green']).current;
  const [wireConnections, setWireConnections] = useState<{ [plugId: string]: string }>({});
  const [selectedPlug, setSelectedPlug] = useState<string | null>(null);

  // --- PUZZLE 2: WIRE MAZE (4x4 CIRCUIT CONDUIT GRID) STATE ---
  const INITIAL_GRID = useRef<ConduitTile[][]>([
    [{ type: 'corner', rotation: 90 }, { type: 'straight', rotation: 0 }, { type: 't_junction', rotation: 90 }, { type: 'corner', rotation: 180 }],
    [{ type: 'straight', rotation: 90 }, { type: 'corner', rotation: 270 }, { type: 'straight', rotation: 0 }, { type: 'straight', rotation: 90 }],
    [{ type: 't_junction', rotation: 180 }, { type: 'straight', rotation: 90 }, { type: 'corner', rotation: 0 }, { type: 't_junction', rotation: 270 }],
    [{ type: 'corner', rotation: 0 }, { type: 'straight', rotation: 0 }, { type: 'straight', rotation: 90 }, { type: 'corner', rotation: 270 }],
  ]).current;

  const [conduitGrid, setConduitGrid] = useState<ConduitTile[][]>(
    INITIAL_GRID.map((row) => row.map((tile) => ({ ...tile })))
  );
  const [poweredTiles, setPoweredTiles] = useState<boolean[][]>([
    [false, false, false, false],
    [false, false, false, false],
    [false, false, false, false],
    [false, false, false, false],
  ]);

  // --- PUZZLE 3: FREQUENCY SYNTHESIZER STATE ---
  const [frequency, setFrequency] = useState(88.0);
  const [phaseOffset, setPhaseOffset] = useState(45);
  const [amplitude, setAmplitude] = useState(40);
  const synthCanvasRef = useRef<HTMLCanvasElement>(null);

  // --- PUZZLE 4: EMERGENCY MEMORY SEQUENCE HACK STATE ---
  const [memorySequence, setMemorySequence] = useState<number[]>([]);
  const [playerInput, setPlayerInput] = useState<number[]>([]);
  const [activeFlashingNode, setActiveFlashingNode] = useState<number | null>(null);
  const [isPlayingSequence, setIsPlayingSequence] = useState(false);
  const [sequenceFailed, setSequenceFailed] = useState(false);

  // Reset state on open
  useEffect(() => {
    setSolved(false);
    setWireConnections({});
    setSelectedPlug(null);
    setConduitGrid(
      INITIAL_GRID.map((row) =>
        row.map((tile) => ({ ...tile, rotation: (Math.floor(Math.random() * 4) * 90) % 360 }))
      )
    );
    setFrequency(88.0);
    setPhaseOffset(45);
    setAmplitude(40);
    setMemorySequence([]);
    setPlayerInput([]);
    setActiveFlashingNode(null);
    setIsPlayingSequence(false);
    setSequenceFailed(false);
  }, [isOpen, interactiveObject?.id, INITIAL_GRID]);

  // Trigger Success Utility
  const triggerSuccess = () => {
    setSolved(true);
    horrorAudio.playPuzzleSolvedChime();
    horrorAudio.playCreakyDoor();
    setTimeout(() => {
      onSolvePuzzle(quest?.id, interactiveObject?.id);
      onClose();
    }, 1200);
  };

  // --- HANDLERS FOR PUZZLE 1: MATCH THE WIRES ---
  const handleSelectPlug = (plugId: string) => {
    if (solved) return;
    horrorAudio.playGlassCrack();
    setSelectedPlug(plugId);
  };

  const handleConnectSocket = (socketId: string) => {
    if (solved || !selectedPlug) return;
    horrorAudio.playGlassCrack();

    const newConnections = { ...wireConnections, [selectedPlug]: socketId };
    setWireConnections(newConnections);
    setSelectedPlug(null);

    // Check if all 5 matched correctly
    if (Object.keys(newConnections).length === 5) {
      const allCorrect = WIRE_HARNESS.every((w) => newConnections[w.id] === w.id);
      if (allCorrect) {
        triggerSuccess();
      } else {
        horrorAudio.playPuzzleFailedBuzz();
      }
    }
  };

  const handleResetWires = () => {
    if (solved) return;
    setWireConnections({});
    setSelectedPlug(null);
  };

  // --- HANDLERS FOR PUZZLE 2: WIRE MAZE (ROTATABLE CONDUITS) ---
  // Calculates electrical current flow across the 4x4 conduit grid
  useEffect(() => {
    if (puzzleType !== 'WIRE_MAZE' || solved) return;

    // Helper: Tile ports (Top, Right, Bottom, Left) based on type & rotation
    const getPorts = (tile: ConduitTile): [boolean, boolean, boolean, boolean] => {
      let base: [boolean, boolean, boolean, boolean] = [false, false, false, false];
      if (tile.type === 'straight') base = [true, false, true, false]; // Top & Bottom
      else if (tile.type === 'corner') base = [true, true, false, false]; // Top & Right
      else if (tile.type === 't_junction') base = [true, true, false, true]; // Top, Right, Left
      else if (tile.type === 'cross') base = [true, true, true, true]; // All 4

      const shift = (tile.rotation / 90) % 4;
      return [
        base[(4 - shift) % 4],
        base[(5 - shift) % 4],
        base[(6 - shift) % 4],
        base[(7 - shift) % 4],
      ];
    };

    // BFS power traversal starting at (0,0) with Top power IN
    const powered: boolean[][] = Array.from({ length: 4 }, () => [false, false, false, false]);
    const queue: [number, number][] = [];

    const startPorts = getPorts(conduitGrid[0][0]);
    if (startPorts[0] || startPorts[3] || startPorts[1] || startPorts[2]) {
      powered[0][0] = true;
      queue.push([0, 0]);
    }

    const directions = [
      [-1, 0, 0, 2], // Up (my Top port connects to neighbor's Bottom port)
      [0, 1, 1, 3],  // Right (my Right port connects to neighbor's Left port)
      [1, 0, 2, 0],  // Down (my Bottom port connects to neighbor's Top port)
      [0, -1, 3, 1], // Left (my Left port connects to neighbor's Right port)
    ];

    while (queue.length > 0) {
      const [r, c] = queue.shift()!;
      const myPorts = getPorts(conduitGrid[r][c]);

      for (const [dr, dc, myPortIdx, neighborPortIdx] of directions) {
        const nr = r + dr;
        const nc = c + dc;

        if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4 && !powered[nr][nc]) {
          if (myPorts[myPortIdx]) {
            const neighborPorts = getPorts(conduitGrid[nr][nc]);
            if (neighborPorts[neighborPortIdx]) {
              powered[nr][nc] = true;
              queue.push([nr, nc]);
            }
          }
        }
      }
    }

    setPoweredTiles(powered);

    // Check if bottom-right lock core (3,3) is powered
    if (powered[3][3]) {
      triggerSuccess();
    }
  }, [conduitGrid, puzzleType, solved]);

  const handleRotateConduit = (r: number, c: number) => {
    if (solved) return;
    horrorAudio.playGlassCrack();

    setConduitGrid((prev) => {
      const next = prev.map((row) => row.map((tile) => ({ ...tile })));
      next[r][c].rotation = (next[r][c].rotation + 90) % 360;
      return next;
    });
  };

  // --- HANDLERS FOR PUZZLE 3: FREQUENCY SYNTHESIZER ---
  useEffect(() => {
    if (puzzleType !== 'FREQUENCY_SYNTHESIZER' || solved) return;
    const canvas = synthCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const renderWave = () => {
      t += 0.06;
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid background
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 20) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 20) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }

      // Target Ghost Signal Wave (Golden Pulsing Target: Freq 104.2, Phase 180, Amp 80)
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < canvas.width; x++) {
        const targetY = canvas.height / 2 + Math.sin(x * 0.052 + (180 * Math.PI) / 180 + t) * 38;
        if (x === 0) ctx.moveTo(x, targetY);
        else ctx.lineTo(x, targetY);
      }
      ctx.stroke();

      // Player Wave
      const freqDelta = Math.abs(frequency - 104.2);
      const phaseDelta = Math.abs(phaseOffset - 180);
      const ampDelta = Math.abs(amplitude - 80);
      const isLocked = freqDelta < 2.0 && phaseDelta < 30 && ampDelta < 20;

      ctx.strokeStyle = isLocked ? '#10b981' : '#38bdf8';
      ctx.lineWidth = isLocked ? 3.5 : 2;
      ctx.beginPath();

      const waveFreq = 0.01 + frequency * 0.0004;
      const wavePhase = (phaseOffset * Math.PI) / 180;
      const waveAmp = (amplitude / 100) * 45;

      for (let x = 0; x < canvas.width; x++) {
        const playerY = canvas.height / 2 + Math.sin(x * waveFreq * 4 + wavePhase + t) * waveAmp;
        if (x === 0) ctx.moveTo(x, playerY);
        else ctx.lineTo(x, playerY);
      }
      ctx.stroke();

      if (isLocked && !solved) {
        triggerSuccess();
      }

      animId = requestAnimationFrame(renderWave);
    };

    renderWave();
    return () => cancelAnimationFrame(animId);
  }, [frequency, phaseOffset, amplitude, puzzleType, solved]);

  // --- HANDLERS FOR PUZZLE 4: EMERGENCY MEMORY SEQUENCE HACK ---
  const handleStartSequence = () => {
    if (solved || isPlayingSequence) return;

    // Generate 4 random sequence node IDs (0 to 8) for smoother gameplay
    const newSeq = Array.from({ length: 4 }, () => Math.floor(Math.random() * 9));
    setMemorySequence(newSeq);
    setPlayerInput([]);
    setSequenceFailed(false);
    setIsPlayingSequence(true);

    // Playback flashing sequence at snappy 380ms speed
    newSeq.forEach((nodeIdx, step) => {
      setTimeout(() => {
        setActiveFlashingNode(nodeIdx);
        horrorAudio.playBinaryGlitchHorror();

        setTimeout(() => {
          setActiveFlashingNode(null);
          if (step === newSeq.length - 1) {
            setIsPlayingSequence(false);
          }
        }, 320);
      }, (step + 1) * 450);
    });
  };

  const handleNodeClick = (nodeIdx: number) => {
    if (solved || isPlayingSequence || memorySequence.length === 0) return;
    horrorAudio.playGlassCrack();

    const nextInput = [...playerInput, nodeIdx];
    setPlayerInput(nextInput);

    const stepIdx = nextInput.length - 1;
    if (nextInput[stepIdx] !== memorySequence[stepIdx]) {
      // Mistake!
      setSequenceFailed(true);
      horrorAudio.playPuzzleFailedBuzz();
      setTimeout(() => {
        setPlayerInput([]);
        setSequenceFailed(false);
      }, 1000);
      return;
    }

    // Correct node!
    if (nextInput.length === memorySequence.length) {
      triggerSuccess();
    }
  };

  if (!isOpen || (!quest && !interactiveObject)) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/95 backdrop-blur-md p-4 select-none font-serif text-[#d2c8b0]">
      <div className="max-w-2xl w-full bg-[#0a0807] border border-[#d2c8b0]/25 rounded-sm p-6 shadow-[0_0_100px_rgba(0,0,0,0.95)] relative space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d2c8b0]/15 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <h2 className="text-base font-bold text-[#d2c8b0] uppercase tracking-[0.2em] font-sans">
                {quest?.title || interactiveObject?.label || 'Subterranean Lock Terminal'}
              </h2>
            </div>
            <p className="text-xs text-[#d2c8b0]/60 mt-1 font-serif">
              {quest?.description || 'Solve the physical terminal mechanism to override clearance access.'}
            </p>

            {/* Item Requirement or Cyber Deck Status */}
            {requiredItem && (
              <div className="mt-2 flex items-center gap-2">
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase ${
                  hasRequiredItem ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300' : 'bg-red-950/80 border-red-500 text-red-300'
                }`}>
                  {hasRequiredItem ? `✓ REQUIRED ITEM READY: ${requiredItem.toUpperCase()}` : `⚠️ MISSING ITEM: ${requiredItem.toUpperCase()} (Search Supply Crates)`}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {hasCyberDeck && !solved && (
              <button
                onClick={() => {
                  horrorAudio.playGlassShatter();
                  triggerSuccess();
                }}
                className="bg-cyan-950 hover:bg-cyan-900 border border-cyan-400 text-cyan-200 px-3 py-1.5 rounded text-xs font-mono font-bold flex items-center gap-1.5 shadow-[0_0_15px_rgba(34,211,238,0.3)] animate-pulse"
              >
                <Terminal className="w-4 h-4 text-cyan-400" />
                CYBER DECK OVERRIDE
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-sm bg-[#1a1510] text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:bg-[#28211a] border border-[#d2c8b0]/15 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PUZZLE CONTENT CONTAINER */}
        <div className="bg-[#030202] border border-[#d2c8b0]/15 p-6 rounded-sm min-h-[350px] flex flex-col justify-center relative overflow-hidden shadow-[inset_0_0_40px_rgba(0,0,0,0.95)]">
          {/* Missing Required Item Overlay */}
          {!hasRequiredItem && !solved && (
            <div className="absolute inset-0 bg-[#070504]/98 z-30 flex flex-col items-center justify-center p-8 text-center space-y-5 animate-fade-in border border-red-500/40 shadow-[inset_0_0_60px_rgba(239,68,68,0.1)]">
              <div className="w-16 h-16 rounded-full bg-red-950/40 border border-red-500/40 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.2)]">
                <AlertTriangle className="w-8 h-8 text-red-500 animate-pulse" />
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-sans font-bold text-red-500 uppercase tracking-[0.25em]">
                  PERIPHERAL INTERFACE SHIELDED
                </h3>
                <p className="text-xs text-[#d2c8b0]/70 max-w-md font-serif italic leading-relaxed">
                  Terminal bypass circuitry requires physical insertion of a <span className="text-amber-400 font-bold uppercase font-sans px-1.5 py-0.5 bg-amber-950/40 border border-amber-500/30 rounded">[{requiredItem?.replace('_', ' ')}]</span> to initiate connection sequence. 
                </p>
              </div>
              <div className="text-[10px] text-red-400/50 font-mono tracking-wider uppercase border border-red-900/30 bg-red-950/20 px-4 py-1.5 rounded">
                SCANDATA: Search sector loot crates for correct interface key
              </div>
            </div>
          )}

          {solved && (
            <div className="absolute inset-0 bg-emerald-950/95 z-30 flex flex-col items-center justify-center space-y-3 animate-fade-in border-2 border-emerald-500/80 shadow-[inset_0_0_60px_rgba(16,185,129,0.2)]">
              <div className="w-16 h-16 rounded-full bg-emerald-950 border border-emerald-500 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <ShieldCheck className="w-9 h-9 text-emerald-400 animate-bounce" />
              </div>
              <div className="text-center space-y-1">
                <h3 className="text-lg font-bold font-sans text-emerald-200 uppercase tracking-widest">
                  SYSTEM OVERRIDE COMPLETE
                </h3>
                <p className="text-xs text-emerald-400/80 font-mono">Terminal Unlocked • Access Clearance Granted</p>
              </div>
            </div>
          )}

          {/* --- 1. MATCH THE WIRES PUZZLE --- */}
          {puzzleType === 'MATCH_WIRES' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-amber-400 font-bold bg-amber-950/40 border border-amber-500/20 px-3 py-1.5 rounded-sm uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500 animate-pulse" />
                  Connect Matching Color Terminal Plugs
                </span>
                <button
                  onClick={handleResetWires}
                  className="px-3 py-1.5 bg-[#120e0a] hover:bg-[#1a1510] border border-[#d2c8b0]/20 rounded-sm text-[10px] text-[#d2c8b0]/80 flex items-center gap-1.5 transition active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset Wires
                </button>
              </div>

              {/* Wire Connector Board UI */}
              <div className="grid grid-cols-2 gap-10 items-center px-4 relative py-2 bg-[#080605] border border-[#d2c8b0]/10 rounded p-4">
                {/* Visual copper line divider in background */}
                <div className="absolute top-0 bottom-0 left-1/2 w-px bg-gradient-to-b from-[#d2c8b0]/5 via-[#d2c8b0]/15 to-[#d2c8b0]/5 -translate-x-1/2 hidden md:block" />

                {/* Left Plugs */}
                <div className="space-y-3 z-10">
                  <div className="flex items-center gap-1.5 border-b border-[#d2c8b0]/10 pb-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <h4 className="text-[10px] font-sans uppercase tracking-[0.15em] text-[#d2c8b0]/50">Alpha Source Plugs</h4>
                  </div>
                  {WIRE_HARNESS.map((w) => {
                    const isSelected = selectedPlug === w.id;
                    const connectedSocket = wireConnections[w.id];

                    return (
                      <button
                        key={w.id}
                        onClick={() => handleSelectPlug(w.id)}
                        className={`w-full p-3 rounded-sm border text-xs font-mono flex items-center justify-between transition-all duration-150 ${
                          isSelected
                            ? 'border-amber-400 bg-amber-950/60 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.4)] scale-102 translate-x-1'
                            : connectedSocket
                            ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                            : 'border-[#d2c8b0]/15 bg-[#120e0a] text-[#d2c8b0]/80 hover:border-[#d2c8b0]/35 hover:bg-[#18130f]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span 
                            className={`w-3 h-3 rounded-full border border-black/50 transition-all ${
                              isSelected ? 'animate-ping scale-110' : ''
                            }`} 
                            style={{ 
                              backgroundColor: w.color,
                              boxShadow: `0 0 10px ${w.color}` 
                            }} 
                          />
                          <span className="font-semibold tracking-wide">{w.name}</span>
                        </div>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider ${
                          connectedSocket ? 'bg-emerald-950/60 text-emerald-400' : isSelected ? 'bg-amber-950/60 text-amber-400 animate-pulse' : 'bg-zinc-950 text-zinc-500'
                        }`}>
                          {connectedSocket ? `➔ ${connectedSocket.toUpperCase()}` : isSelected ? 'READY' : 'SELECT'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Right Sockets */}
                <div className="space-y-3 z-10">
                  <div className="flex items-center gap-1.5 border-b border-[#d2c8b0]/10 pb-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                    <h4 className="text-[10px] font-sans uppercase tracking-[0.15em] text-[#d2c8b0]/50">Beta Target Terminals</h4>
                  </div>
                  {SOCKET_ORDER.map((sId) => {
                    const matchedPlug = Object.keys(wireConnections).find((k) => wireConnections[k] === sId);
                    const socketColor = WIRE_HARNESS.find((w) => w.id === sId)?.color || '#fff';

                    return (
                      <button
                        key={sId}
                        onClick={() => handleConnectSocket(sId)}
                        className={`w-full p-3 rounded-sm border text-xs font-mono flex items-center justify-between transition-all duration-150 ${
                          matchedPlug
                            ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                            : selectedPlug
                            ? 'border-amber-500/50 bg-amber-950/20 text-amber-300 hover:scale-102 hover:-translate-x-1 hover:border-amber-400'
                            : 'border-[#d2c8b0]/15 bg-[#120e0a] text-[#d2c8b0]/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span 
                            className="w-3 h-3 rounded-full border border-black/40" 
                            style={{ 
                              backgroundColor: matchedPlug ? socketColor : '#0f0c0a',
                              boxShadow: matchedPlug ? `0 0 10px ${socketColor}` : 'none' 
                            }} 
                          />
                          <span className="uppercase tracking-wide font-medium">{sId} Terminal</span>
                        </div>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider ${
                          matchedPlug ? 'bg-emerald-950/60 text-emerald-400' : selectedPlug ? 'bg-amber-950/60 text-amber-400 animate-pulse' : 'bg-zinc-950 text-zinc-600'
                        }`}>
                          {matchedPlug ? 'COUPLED' : selectedPlug ? 'CONNECT' : 'VACANT'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* --- 2. WIRE MAZE (ROTATABLE CIRCUIT CONDUITS) PUZZLE --- */}
          {puzzleType === 'WIRE_MAZE' && (
            <div className="space-y-5">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-cyan-400 font-bold flex items-center gap-2 bg-cyan-950/40 border border-cyan-500/20 px-3 py-1.5 rounded-sm">
                  <Grid className="w-4 h-4 text-cyan-400 animate-pulse" />
                  Align Circuit Conduits: Power IN ➔ Lock Core OUT
                </span>
                <span className={`font-bold px-2 py-0.5 rounded-sm text-[10px] border tracking-wider uppercase ${
                  poweredTiles[3][3] ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'bg-cyan-950/40 border-cyan-500/20 text-cyan-300 animate-pulse'
                }`}>
                  {poweredTiles[3][3] ? 'CIRCUIT CLOSED' : 'ROUTING ENERGIZED'}
                </span>
              </div>

              {/* 4x4 Heavy-Duty Insulated Conduit Grid */}
              <div className="grid grid-cols-4 gap-3 max-w-sm mx-auto p-4 bg-[#0a0706] border border-[#d2c8b0]/25 rounded shadow-[0_0_30px_rgba(0,0,0,0.8)] relative">
                {conduitGrid.map((row, r) =>
                  row.map((tile, c) => {
                    const isStart = r === 0 && c === 0;
                    const isEnd = r === 3 && c === 3;
                    const isPowered = poweredTiles[r][c];

                    return (
                      <button
                        key={`${r}-${c}`}
                        onClick={() => handleRotateConduit(r, c)}
                        className={`h-16 rounded-sm border flex items-center justify-center transition-all duration-150 hover:scale-[1.04] relative ${
                          isPowered
                            ? 'bg-gradient-to-br from-[#102a3a] to-[#04121a] border-cyan-400 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.45),inset_0_0_10px_rgba(6,182,212,0.2)]'
                            : 'bg-gradient-to-br from-[#15100c] to-[#0a0705] border-[#d2c8b0]/15 text-[#d2c8b0]/40 hover:border-cyan-500/40 hover:shadow-[inset_0_0_8px_rgba(6,182,212,0.1)]'
                        }`}
                      >
                        {isStart && (
                          <span className="absolute top-1 left-1 text-[8px] font-mono bg-emerald-950 border border-emerald-500 text-emerald-300 px-1 rounded-sm uppercase tracking-wider font-extrabold z-20 shadow">
                            IN
                          </span>
                        )}
                        {isEnd && (
                          <span className="absolute bottom-1 right-1 text-[8px] font-mono bg-amber-950 border border-amber-500 text-amber-300 px-1 rounded-sm uppercase tracking-wider font-extrabold z-20 shadow">
                            OUT
                          </span>
                        )}

                        {/* Metallic Center Contact Port Rivet */}
                        <div className={`absolute w-3.5 h-3.5 rounded-full z-10 flex items-center justify-center shadow border ${
                          isPowered 
                            ? 'bg-gradient-to-r from-cyan-300 to-cyan-500 border-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.8)]' 
                            : 'bg-gradient-to-r from-amber-600 to-amber-800 border-amber-500/30'
                        }`} />

                        {/* Visual Conduit Tracks */}
                        <div
                          className="w-full h-full flex items-center justify-center transition-transform duration-200"
                          style={{ transform: `rotate(${tile.rotation}deg)` }}
                        >
                          {tile.type === 'straight' && (
                            <div className={`w-2.5 h-full rounded ${
                              isPowered 
                                ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.7)]' 
                                : 'bg-[#d2c8b0]/25'
                            }`} />
                          )}
                          {tile.type === 'corner' && (
                            <div className="relative w-full h-full">
                              <div className={`absolute top-0 left-[26px] w-2.5 h-[34px] rounded-b ${
                                isPowered 
                                  ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.7)]' 
                                  : 'bg-[#d2c8b0]/25'
                              }`} />
                              <div className={`absolute top-[26px] left-[26px] w-[34px] h-2.5 rounded-l ${
                                isPowered 
                                  ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.7)]' 
                                  : 'bg-[#d2c8b0]/25'
                              }`} />
                            </div>
                          )}
                          {tile.type === 't_junction' && (
                            <div className="relative w-full h-full">
                              <div className={`absolute top-0 left-[26px] w-2.5 h-full rounded ${
                                isPowered 
                                  ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.7)]' 
                                  : 'bg-[#d2c8b0]/25'
                              }`} />
                              <div className={`absolute top-[26px] left-[26px] w-[34px] h-2.5 rounded-l ${
                                isPowered 
                                  ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.7)]' 
                                  : 'bg-[#d2c8b0]/25'
                              }`} />
                            </div>
                          )}
                          {tile.type === 'cross' && (
                            <div className="relative w-full h-full flex items-center justify-center">
                              <div className={`absolute w-2.5 h-full rounded ${
                                isPowered 
                                  ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.7)]' 
                                  : 'bg-[#d2c8b0]/25'
                              }`} />
                              <div className={`absolute h-2.5 w-full rounded ${
                                isPowered 
                                  ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.7)]' 
                                  : 'bg-[#d2c8b0]/25'
                              }`} />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* --- 3. FREQUENCY SYNTHESIZER PUZZLE --- */}
          {puzzleType === 'FREQUENCY_SYNTHESIZER' && (
            <div className="space-y-4 font-mono">
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5 bg-emerald-950/40 border border-emerald-500/20 px-3 py-1.5 rounded-sm">
                  <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
                  SUBTERRANEAN SIGNAL EQUALIZER
                </span>
                <button
                  onClick={() => {
                    setFrequency(104.2);
                    setPhaseOffset(180);
                    setAmplitude(80);
                  }}
                  className="px-3 py-1 bg-amber-950/80 hover:bg-amber-900 border border-amber-500/50 text-amber-200 text-[10px] rounded font-bold transition flex items-center gap-1 shadow-[0_0_10px_rgba(245,158,11,0.15)] active:scale-95"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400" /> AUTO-ALIGN SIGNAL
                </button>
              </div>

              {/* CRT Glass Oscilloscope Housing */}
              <div className="relative border-2 border-[#d2c8b0]/20 rounded overflow-hidden shadow-[0_0_20px_rgba(16,185,129,0.05),inset_0_0_30px_rgba(0,0,0,0.95)] bg-[#030604]">
                {/* Scanner Beam Overlay Grid */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#10b981]/5 to-transparent pointer-events-none animate-pulse h-1/2 w-full z-10" />
                <canvas ref={synthCanvasRef} width={500} height={120} className="w-full h-28 opacity-90 rounded relative" />
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%),_linear-gradient(90deg,_rgba(255,0,0,0.06),_rgba(0,255,0,0.02),_rgba(0,0,255,0.06))] bg-[size:100%_4px,_6px_100%] pointer-events-none" />
              </div>

              {/* Industrial Board Sliders & Tuning Dials */}
              <div className="grid grid-cols-3 gap-4 pt-2 text-xs bg-[#080605] border border-[#d2c8b0]/15 rounded p-3">
                <div className="space-y-2">
                  <div className="flex justify-between border-b border-[#d2c8b0]/10 pb-1">
                    <span className="text-[#d2c8b0]/60 text-[10px] uppercase">Frequency</span>
                    <span className="text-emerald-400 font-extrabold">{frequency.toFixed(1)} Hz</span>
                  </div>
                  <input
                    type="range"
                    min="80.0"
                    max="120.0"
                    step="0.2"
                    value={frequency}
                    onChange={(e) => setFrequency(parseFloat(e.target.value))}
                    className="w-full accent-emerald-500 h-1.5 bg-[#120e0a] border border-[#d2c8b0]/15 rounded-full appearance-none cursor-pointer focus:outline-none"
                  />
                  <div className="flex justify-between gap-1.5">
                    <button onClick={() => setFrequency((f) => Math.max(80, f - 1))} className="flex-1 py-1 bg-[#15100c] hover:bg-[#1a1510] border border-[#d2c8b0]/15 rounded text-[10px] text-[#d2c8b0]/80 font-bold active:scale-95">-1</button>
                    <button onClick={() => setFrequency((f) => Math.min(120, f + 1))} className="flex-1 py-1 bg-[#15100c] hover:bg-[#1a1510] border border-[#d2c8b0]/15 rounded text-[10px] text-[#d2c8b0]/80 font-bold active:scale-95">+1</button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between border-b border-[#d2c8b0]/10 pb-1">
                    <span className="text-[#d2c8b0]/60 text-[10px] uppercase">Phase Offset</span>
                    <span className="text-cyan-400 font-extrabold">{phaseOffset}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="5"
                    value={phaseOffset}
                    onChange={(e) => setPhaseOffset(parseInt(e.target.value, 10))}
                    className="w-full accent-cyan-500 h-1.5 bg-[#120e0a] border border-[#d2c8b0]/15 rounded-full appearance-none cursor-pointer focus:outline-none"
                  />
                  <div className="flex justify-between gap-1.5">
                    <button onClick={() => setPhaseOffset((p) => Math.max(0, p - 15))} className="flex-1 py-1 bg-[#15100c] hover:bg-[#1a1510] border border-[#d2c8b0]/15 rounded text-[10px] text-[#d2c8b0]/80 font-bold active:scale-95">-15°</button>
                    <button onClick={() => setPhaseOffset((p) => Math.min(360, p + 15))} className="flex-1 py-1 bg-[#15100c] hover:bg-[#1a1510] border border-[#d2c8b0]/15 rounded text-[10px] text-[#d2c8b0]/80 font-bold active:scale-95">+15°</button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between border-b border-[#d2c8b0]/10 pb-1">
                    <span className="text-[#d2c8b0]/60 text-[10px] uppercase">Amplitude</span>
                    <span className="text-amber-400 font-extrabold">{amplitude}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="2"
                    value={amplitude}
                    onChange={(e) => setAmplitude(parseInt(e.target.value, 10))}
                    className="w-full accent-amber-500 h-1.5 bg-[#120e0a] border border-[#d2c8b0]/15 rounded-full appearance-none cursor-pointer focus:outline-none"
                  />
                  <div className="flex justify-between gap-1.5">
                    <button onClick={() => setAmplitude((a) => Math.max(10, a - 5))} className="flex-1 py-1 bg-[#15100c] hover:bg-[#1a1510] border border-[#d2c8b0]/15 rounded text-[10px] text-[#d2c8b0]/80 font-bold active:scale-95">-5%</button>
                    <button onClick={() => setAmplitude((a) => Math.min(100, a + 5))} className="flex-1 py-1 bg-[#15100c] hover:bg-[#1a1510] border border-[#d2c8b0]/15 rounded text-[10px] text-[#d2c8b0]/80 font-bold active:scale-95">+5%</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* --- 4. EMERGENCY MEMORY SEQUENCE HACK PUZZLE --- */}
          {puzzleType === 'MEMORY_SEQUENCE' && (
            <div className="space-y-5 font-mono">
              <div className="flex justify-between items-center bg-[#0a0706] border border-[#d2c8b0]/20 p-3 rounded">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-amber-500 animate-pulse" />
                  <span className="text-xs uppercase font-extrabold tracking-wider text-[#d2c8b0]">
                    Emergency Memory Core Sector
                  </span>
                </div>
                <button
                  onClick={handleStartSequence}
                  disabled={isPlayingSequence}
                  className="bg-amber-950/80 hover:bg-amber-900 border border-amber-500/60 text-amber-200 px-4 py-1.5 rounded text-xs font-bold transition-all disabled:opacity-50 disabled:scale-100 hover:scale-103 active:scale-97 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
                >
                  {isPlayingSequence ? 'SEQUENCING...' : 'PLAY RECOVERY STREAM'}
                </button>
              </div>

              {/* 3x3 Industrial Retro Node Matrix Panel */}
              <div className="grid grid-cols-3 gap-3.5 max-w-xs mx-auto p-3 bg-[#080504] border border-[#d2c8b0]/15 rounded shadow-[0_0_25px_rgba(0,0,0,0.8)] relative">
                {/* Aesthetic status LED dots */}
                <div className="absolute -top-1 left-2 w-1 h-1 rounded-full bg-red-500 shadow-[0_0_4px_red]" />
                <div className="absolute -top-1 left-4 w-1 h-1 rounded-full bg-emerald-500 shadow-[0_0_4px_emerald]" />
                
                {Array.from({ length: 9 }).map((_, idx) => {
                  const isFlashing = activeFlashingNode === idx;
                  const isSelected = playerInput.includes(idx);

                  return (
                    <button
                      key={idx}
                      onClick={() => handleNodeClick(idx)}
                      disabled={isPlayingSequence || memorySequence.length === 0}
                      className={`h-16 rounded border text-[11px] font-extrabold transition-all duration-150 flex flex-col items-center justify-center relative select-none ${
                        sequenceFailed
                          ? 'bg-gradient-to-br from-red-950 to-red-900 border-red-500 text-red-100 animate-pulse shadow-[0_0_20px_red]'
                          : isFlashing
                          ? 'bg-gradient-to-br from-amber-300 to-amber-500 border-amber-300 text-black scale-105 shadow-[0_0_25px_rgba(251,191,36,0.95)]'
                          : isSelected
                          ? 'bg-gradient-to-br from-emerald-950 to-emerald-900 border-emerald-500 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                          : 'bg-gradient-to-br from-[#1c140e] to-[#0d0a08] border-[#d2c8b0]/15 text-[#d2c8b0]/75 hover:text-amber-400 hover:border-amber-500/40 hover:scale-[1.02]'
                      }`}
                    >
                      {/* Grid numbering and address labels */}
                      <span className="text-[7px] text-[#d2c8b0]/30 absolute top-1.5 left-2 font-mono">REG-0{idx+1}</span>
                      <span className="font-sans font-bold uppercase tracking-wider pt-2">NODE {idx + 1}</span>
                      
                      {/* Custom active status marker */}
                      <div className={`w-1 h-1 rounded-full mt-1.5 ${
                        isSelected ? 'bg-emerald-400 shadow-[0_0_4px_#34d399]' : isFlashing ? 'bg-black' : 'bg-transparent'
                      }`} />
                    </button>
                  );
                })}
              </div>

              <div className="text-center text-xs text-[#d2c8b0]/60 font-serif italic border-t border-[#d2c8b0]/10 pt-2">
                {memorySequence.length === 0
                  ? 'Initiate the memory core sequence to begin node recovery'
                  : isPlayingSequence
                  ? 'Scanning system memory nodes... please observe'
                  : `Input terminal sequence pattern: Step ${playerInput.length} of ${memorySequence.length}`}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center border-t border-[#d2c8b0]/15 pt-4 text-xs font-sans tracking-wider uppercase text-[#d2c8b0]/50">
          <span>Complete terminal puzzle mechanism to unlock clearance</span>
          <button
            onClick={onClose}
            className="bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0] px-4 py-2 rounded-sm border border-[#d2c8b0]/20 transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

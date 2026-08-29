import React, { useState } from 'react';
import { MultiplayerConfig, MultiplayerMode, BotIqLevel } from '../types';
import { Users, Shield, Radio, Flame, Sparkles, Check, Copy, X, Bot, Cpu, Zap, Brain } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface MultiplayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartMultiplayer: (config: MultiplayerConfig) => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  isOpen,
  onClose,
  onStartMultiplayer,
}) => {
  const [mode, setMode] = useState<MultiplayerMode>('local_split');
  const [playerCount, setPlayerCount] = useState<number>(2);
  const [roomCode, setRoomCode] = useState<string>('ABYS-' + Math.floor(1000 + Math.random() * 9000));
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  
  // AI Bot Squadmate Settings
  const [botEnabled, setBotEnabled] = useState<boolean>(true);
  const [botIq, setBotIq] = useState<BotIqLevel>('smart');
  const [botName, setBotName] = useState<string>('Bot Unit-07');

  const [connectedPlayers, setConnectedPlayers] = useState<string[]>([
    'Player 1 (Host)',
    'Player 2 (Ready)',
  ]);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setIsCopied(true);
    horrorAudio.playItemPickup();
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleModeChange = (newMode: MultiplayerMode) => {
    setMode(newMode);
    horrorAudio.playItemInteract();
  };

  const handlePlayerCountChange = (count: number) => {
    setPlayerCount(count);
    horrorAudio.playItemInteract();
    const newPlayers = Array.from({ length: count }, (_, i) =>
      i === 0 ? 'Player 1 (Host)' : `Player ${i + 1} (Ready)`
    );
    setConnectedPlayers(newPlayers);
  };

  const handleLaunch = () => {
    horrorAudio.playElevatorArrive();
    onStartMultiplayer({
      mode,
      playerCount,
      roomCode: mode === 'lan_room' ? roomCode : undefined,
      isHost: true,
      botConfig: botEnabled
        ? {
            enabled: true,
            iq: botIq,
            name: botName || 'Bot Unit-07',
          }
        : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/95 backdrop-blur-md p-4 select-none font-serif text-[#d2c8b0]">
      <div className="max-w-2xl w-full bg-[#080605] border border-amber-500/30 rounded-sm p-6 md:p-8 shadow-[0_0_90px_rgba(245,158,11,0.15)] relative space-y-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d2c8b0]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Users className="w-6 h-6 text-amber-500 animate-pulse" />
            <div>
              <h2 className="text-base font-bold font-sans tracking-[0.2em] uppercase text-[#d2c8b0]">
                CO-OP MULTIPLAYER LOBBY (2 - 4 PLAYERS)
              </h2>
              <p className="text-[11px] text-[#d2c8b0]/60 font-serif italic">
                Team up to survive subterranean sectors with expanded maps & 2 active stalkers!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              horrorAudio.playNoteOpen();
              onClose();
            }}
            className="p-1.5 rounded-sm bg-[#1a1510] text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:bg-[#28211a] border border-[#d2c8b0]/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="space-y-2">
          <label className="text-[10px] uppercase font-sans tracking-[0.25em] text-[#d2c8b0]/50 font-semibold">
            Select Multiplayer Connection Mode
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleModeChange('local_split')}
              className={`p-4 rounded-sm border text-left transition flex flex-col justify-between ${
                mode === 'local_split'
                  ? 'bg-[#1e1710] border-amber-500 text-[#d2c8b0] shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                  : 'bg-[#100d0a] border-[#d2c8b0]/15 text-[#d2c8b0]/50 hover:text-[#d2c8b0]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-amber-400 font-sans font-bold text-xs uppercase tracking-wider">
                  <span>LOCAL 2-PLAYER SPLIT-SCREEN</span>
                  <span className="text-[9px] font-mono bg-amber-500/20 px-1.5 py-0.5 rounded">2P LOCAL</span>
                </div>
                <p className="text-[11px] text-[#d2c8b0]/70 font-serif italic mt-1 leading-snug">
                  Play together on 1 screen! P1 uses WASD, P2 uses Arrow Keys & I/O/P.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('lan_room')}
              className={`p-4 rounded-sm border text-left transition flex flex-col justify-between ${
                mode === 'lan_room'
                  ? 'bg-[#1e1710] border-amber-500 text-[#d2c8b0] shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                  : 'bg-[#100d0a] border-[#d2c8b0]/15 text-[#d2c8b0]/50 hover:text-[#d2c8b0]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-amber-400 font-sans font-bold text-xs uppercase tracking-wider">
                  <span>LAN / ROOM CODE (2-4P)</span>
                  <span className="text-[9px] font-mono bg-amber-500/20 px-1.5 py-0.5 rounded">2-4P ONLINE</span>
                </div>
                <p className="text-[11px] text-[#d2c8b0]/70 font-serif italic mt-1 leading-snug">
                  Host or join a room code to explore expanded maps with up to 4 players!
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Player Count Selection */}
        <div className="space-y-2">
          <label className="text-[10px] uppercase font-sans tracking-[0.25em] text-[#d2c8b0]/50 font-semibold">
            Player Squad Size
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[2, 3, 4].map((count) => (
              <button
                type="button"
                key={count}
                onClick={() => handlePlayerCountChange(count)}
                className={`py-3 px-3 rounded-sm border font-sans text-xs font-bold transition flex items-center justify-center gap-2 ${
                  playerCount === count
                    ? 'bg-[#1a1510] border-amber-500 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                    : 'bg-[#100d0a] border-[#d2c8b0]/15 text-[#d2c8b0]/40 hover:text-[#d2c8b0]'
                }`}
              >
                <Users className="w-4 h-4" />
                {count} PLAYERS
              </button>
            ))}
          </div>
        </div>

        {/* AI Bot Squadmate Teammate Selector */}
        <div className="bg-[#120f0d] border border-cyan-500/30 p-4 rounded-sm space-y-3 shadow-[0_0_20px_rgba(6,182,212,0.1)]">
          <div className="flex items-center justify-between border-b border-cyan-900/40 pb-2.5">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-cyan-400 animate-pulse" />
              <div>
                <h3 className="text-xs font-bold font-sans tracking-wider uppercase text-cyan-300">
                  A.I. BOT SQUADMATE COMPANION
                </h3>
                <p className="text-[10px] text-[#d2c8b0]/60 font-serif italic">
                  An automated synthetic survivor that solves puzzles & wards away stalkers!
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setBotEnabled(!botEnabled);
                horrorAudio.playItemInteract();
              }}
              className={`px-3 py-1 rounded-xs font-mono font-bold text-xs uppercase border transition ${
                botEnabled
                  ? 'bg-cyan-950 text-cyan-200 border-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                  : 'bg-black/60 text-[#d2c8b0]/40 border-gray-800'
              }`}
            >
              {botEnabled ? 'BOT ACTIVE' : 'BOT DISABLED'}
            </button>
          </div>

          {botEnabled && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="text-[10px] uppercase font-sans tracking-[0.2em] text-cyan-400/80 font-bold block mb-1.5">
                  Select A.I. Bot Intelligence Level (IQ):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'dumb', label: 'DUMB', iq: 'IQ 65', color: 'border-amber-600/60 text-amber-300', desc: 'Slow & panics' },
                    { id: 'normal', label: 'NORMAL', iq: 'IQ 100', color: 'border-sky-500/60 text-sky-300', desc: 'Standard support' },
                    { id: 'smart', label: 'SMART', iq: 'IQ 140', color: 'border-emerald-500/60 text-emerald-300', desc: 'Fast puzzles & warding' },
                    { id: 'big_brain', label: 'BIG BRAIN', iq: 'IQ 200+', color: 'border-purple-500/60 text-purple-300', desc: 'Instant puzzle solver' },
                  ].map((lvl) => (
                    <button
                      type="button"
                      key={lvl.id}
                      onClick={() => {
                        setBotIq(lvl.id as BotIqLevel);
                        horrorAudio.playItemInteract();
                      }}
                      className={`p-2.5 rounded-sm border text-left transition flex flex-col justify-between ${
                        botIq === lvl.id
                          ? `bg-cyan-950/80 ${lvl.color} shadow-[0_0_15px_rgba(6,182,212,0.25)] ring-1 ring-cyan-400`
                          : 'bg-[#0a0807] border-[#d2c8b0]/15 text-[#d2c8b0]/50 hover:text-[#d2c8b0]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono font-bold text-[11px]">
                        <span>{lvl.label}</span>
                        <span className="text-[9px] bg-cyan-900/60 px-1 rounded">{lvl.iq}</span>
                      </div>
                      <span className="text-[9px] font-serif italic text-[#d2c8b0]/70 mt-1">
                        {lvl.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <span className="text-[10px] font-mono uppercase text-[#d2c8b0]/50">Bot Radio Calltag:</span>
                <input
                  type="text"
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  className="bg-[#080605] border border-cyan-800/50 rounded-sm px-2.5 py-1 text-xs font-mono text-cyan-200 focus:outline-none focus:border-cyan-400 flex-1 max-w-[200px]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Room Code & Lobby Info (for LAN / Online Mode) */}
        {mode === 'lan_room' && (
          <div className="bg-[#120d09] border border-amber-500/20 p-4 rounded-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#d2c8b0]/10 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#d2c8b0]/50">Lobby Room Code:</span>
                <div className="text-xl font-mono font-bold text-amber-400 tracking-widest flex items-center gap-2">
                  {roomCode}
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="p-1 rounded bg-[#1f1710] hover:bg-[#2e2218] border border-amber-500/30 text-amber-300 text-xs transition flex items-center gap-1"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-mono uppercase text-emerald-400 flex items-center gap-1 justify-end">
                  <Radio className="w-3 h-3 animate-ping" />
                  Room Active
                </span>
                <span className="text-[11px] font-mono text-[#d2c8b0]/60">
                  {connectedPlayers.length} / {playerCount} Ready
                </span>
              </div>
            </div>

            {/* Connected Player Slots */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-sans tracking-[0.2em] text-[#d2c8b0]/40">
                Squad Roster:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {connectedPlayers.map((pName, idx) => (
                  <div
                    key={idx}
                    className="bg-[#1b140d] border border-amber-500/30 p-2.5 rounded-sm flex items-center justify-between text-xs"
                  >
                    <span className="font-bold text-[#d2c8b0] flex items-center gap-1.5 font-sans">
                      <Shield className="w-3.5 h-3.5 text-amber-500" />
                      {pName}
                    </span>
                    <span className="text-[9px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded">
                      READY
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Join Existing Room Option */}
            <div className="pt-2 border-t border-[#d2c8b0]/10 flex items-center gap-2">
              <input
                type="text"
                placeholder="Enter 8-Digit Room Code (e.g. ABYS-4092)..."
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                className="bg-[#080605] border border-[#d2c8b0]/20 rounded-sm px-3 py-1.5 text-xs font-mono text-[#d2c8b0] focus:outline-none focus:border-amber-500 flex-1"
              />
              <button
                type="button"
                onClick={() => {
                  if (joinCodeInput) {
                    setRoomCode(joinCodeInput);
                    horrorAudio.playItemPickup();
                  }
                }}
                className="bg-[#1f1710] hover:bg-[#2e2218] border border-amber-500/40 text-amber-300 font-sans font-bold text-xs uppercase py-1.5 px-4 rounded-sm transition"
              >
                Join
              </button>
            </div>
          </div>
        )}

        {/* Balancing & Map Feature Callout */}
        <div className="bg-[#180b0b] border border-red-900/40 p-3.5 rounded-sm text-xs space-y-1">
          <div className="text-red-400 font-bold font-sans text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-red-500 animate-pulse" />
            Co-Op Balancing & Stalker Danger:
          </div>
          <p className="text-[#d2c8b0]/80 font-serif italic text-[11px] leading-relaxed">
            In multiplayer mode, floor grid dimensions expand to <span className="text-amber-400 font-mono">32x32</span> and <span className="text-red-400 font-bold">2 Stalkers</span> actively hunt the map to maintain intense co-op horror challenge!
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-2 border-t border-[#d2c8b0]/10">
          <button
            type="button"
            onClick={() => {
              horrorAudio.playNoteOpen();
              onClose();
            }}
            className="bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0]/70 font-sans font-semibold text-xs tracking-[0.2em] uppercase py-2.5 px-5 rounded-sm border border-[#d2c8b0]/15 transition"
          >
            Back
          </button>

          <button
            type="button"
            onClick={handleLaunch}
            className="bg-gradient-to-r from-amber-700 to-red-800 hover:from-amber-600 hover:to-red-700 text-[#d2c8b0] font-sans font-bold text-xs tracking-[0.2em] uppercase py-3 px-8 rounded-sm border border-amber-400/50 shadow-[0_0_25px_rgba(245,158,11,0.3)] transition flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            START MULTIPLAYER DESCENT
          </button>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { InventoryItem, PlayerStats, Quest } from '../types';
import {
  AlertTriangle,
  Battery,
  BatteryCharging,
  Eye,
  Flame,
  Home,
  Key,
  Lightbulb,
  Pause,
  Radio,
  Shield,
  Zap,
} from 'lucide-react';

interface HUDProps {
  player: PlayerStats;
  floorNumber: number;
  floorName: string;
  quests: Quest[];
  inventory: InventoryItem[];
  equippedItem: InventoryItem | null;
  survivalTimeRemaining?: number;
  elevatorUnlocked?: boolean;
  coins?: number;
  unlockedRecordCount?: number;
  onEquipSlot: (index: number) => void;
  onOpenInventory: () => void;
  onToggleFlashlight: () => void;
  onOpenBestiary: () => void;
  onOpenMemoryJournal?: () => void;
  onOpenPauseMenu?: () => void;
  onReturnToMenu?: () => void;
  hudPopupsEnabled?: boolean;
}

export const HUD: React.FC<HUDProps> = ({
  player,
  floorNumber,
  floorName,
  quests,
  inventory,
  equippedItem,
  survivalTimeRemaining = 60,
  elevatorUnlocked = false,
  coins = 0,
  unlockedRecordCount = 0,
  onEquipSlot,
  onOpenInventory,
  onToggleFlashlight,
  onOpenBestiary,
  onOpenMemoryJournal,
  onOpenPauseMenu,
  onReturnToMenu,
  hudPopupsEnabled = true,
}) => {
  // Dynamic minimalist thresholds
  const isStressCritical = player.stress > 50;
  const isSanityCritical = player.sanity < 50;
  const isStaminaLow = (player.stamina ?? 100) < 50;
  const isBatteryLow = player.flashlightBattery < 40;
  const isLanternOn = player.flashlightOn;

  // Sanity Color
  let sanityColor = 'bg-[#8b0000] shadow-[0_0_12px_rgba(139,0,0,0.6)]';
  if (player.sanity < 30) sanityColor = 'bg-[#8b0000] animate-pulse shadow-[0_0_16px_rgba(220,38,38,0.9)]';
  else if (player.sanity < 60) sanityColor = 'bg-amber-700';

  // Stress gauge color
  let stressColor = 'text-[#d2c8b0]/60';
  if (player.stress > 70) stressColor = 'text-red-600 animate-pulse font-bold';
  else if (player.stress > 40) stressColor = 'text-amber-500';

  // Dynamic CSS Vignette Overlay calculations (sanity < 30%)
  const showVignette = player.sanity < 30;
  const vignetteFactor = showVignette ? (30 - player.sanity) / 30 : 0;
  const vignetteOpacity = 0.4 + vignetteFactor * 0.55;

  return (
    <>
      {showVignette && (
        <div
          className="fixed inset-0 pointer-events-none z-20 transition-opacity duration-500 animate-pulse"
          style={{
            background: `radial-gradient(circle at center, transparent 35%, rgba(5, 2, 2, ${vignetteOpacity}) 70%, rgba(30, 0, 0, ${vignetteOpacity + 0.2}) 100%)`,
          }}
        />
      )}

      {/* X-RAY THERMAL VISOR BANNER */}
      {/* REPEL AURA WARD EFFECT BANNER */}
      {player.repelAuraActive && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none bg-amber-950/90 border border-amber-500/50 px-4 py-1.5 rounded-sm shadow-[0_0_20px_rgba(217,119,6,0.6)] flex items-center gap-2 animate-pulse">
          <Shield className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-sans font-bold tracking-[0.2em] uppercase text-amber-200">
            Sacred Ward Repelling Stalkers ({Math.ceil(player.repelTimeRemaining)}s)
          </span>
        </div>
      )}

      {/* SAFE GRACE PERIOD SETTLING BANNER */}
      {player.gracePeriodRemaining !== undefined && player.gracePeriodRemaining > 0 && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none bg-emerald-950/95 border border-emerald-500/60 px-5 py-2 rounded-sm shadow-[0_0_25px_rgba(16,185,129,0.5)] flex items-center gap-2.5">
          <Shield className="w-4 h-4 text-emerald-400 animate-pulse" />
          <div className="flex flex-col">
            <span className="text-xs font-sans font-bold tracking-[0.2em] uppercase text-emerald-200">
              🛡️ SAFE ZONE / GRACE PERIOD ({Math.ceil(player.gracePeriodRemaining)}s)
            </span>
            <span className="text-[10px] text-emerald-300/80 font-sans">
              Monsters remain dormant. Orient yourself, check objectives & prepare flashlight!
            </span>
          </div>
        </div>
      )}

      {/* ATTACK / CHASE CONTACT WARNING BANNER */}
      {player.health < 80 && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-40 pointer-events-none bg-red-950/90 border border-red-600 px-4 py-1.5 rounded-sm shadow-[0_0_25px_rgba(220,38,38,0.8)] flex items-center gap-2 animate-pulse">
          <Zap className="w-4 h-4 text-red-500 animate-spin" />
          <span className="text-xs font-sans font-bold tracking-[0.2em] uppercase text-red-300">
            ⚠️ ENTITY ATTACKING! SPRINT [SHIFT] OR USE SACRED CROSS!
          </span>
        </div>
      )}

      {/* SCREEN CRACK & PRE-JUMPSCARE LENS OVERLAY */}
      {(player.screenCrackCount ?? 0) > 0 && (
        <div className="fixed inset-0 pointer-events-none z-30 flex items-center justify-center overflow-hidden">
          {/* Red impact vignette glow */}
          <div className="absolute inset-0 bg-red-950/25 border-8 border-red-800/50 animate-pulse" />

          {/* SVG Spiderweb Glass Cracks */}
          <svg className="absolute inset-0 w-full h-full text-white/80 opacity-90 filter drop-shadow-[0_0_10px_rgba(255,255,255,0.9)]" viewBox="0 0 1000 1000" preserveAspectRatio="none">
            {/* Primary Impact Crack 1 */}
            <path d="M 500 500 L 420 380 L 310 320 M 500 500 L 610 390 L 750 310 M 500 500 L 520 660 L 590 820 M 500 500 L 380 580 L 220 690" stroke="rgba(255,255,255,0.95)" strokeWidth="3.5" fill="none" />
            <path d="M 420 380 L 460 280 M 610 390 L 680 430 M 380 580 L 310 620 M 520 660 L 450 720" stroke="rgba(220,235,255,0.8)" strokeWidth="2" fill="none" />

            {/* Secondary Web Crack 2 */}
            {(player.screenCrackCount ?? 0) >= 2 && (
              <>
                <path d="M 500 500 L 220 180 M 500 500 L 820 820 M 500 500 L 850 150 M 500 500 L 120 850" stroke="rgba(255,255,255,0.95)" strokeWidth="4.5" fill="none" />
                <path d="M 350 350 Q 500 320 650 350 M 650 350 Q 680 500 650 650 M 650 650 Q 500 680 350 650 M 350 650 Q 320 500 350 350" stroke="rgba(255,180,180,0.85)" strokeWidth="2.5" fill="none" strokeDasharray="8,5" />
                {/* Blood dripping down cracks */}
                <path d="M 500 500 Q 505 580 500 720 M 420 380 Q 425 450 422 580 M 610 390 Q 615 480 610 620" stroke="rgba(180,0,0,0.9)" strokeWidth="3.5" fill="none" />
              </>
            )}
          </svg>

          {/* Screen Crack Warning Text */}
          <div className="absolute top-12 left-1/2 -translate-x-1/2 bg-red-950/90 border border-red-500 px-4 py-1 rounded shadow-[0_0_20px_rgba(239,68,68,0.8)] font-mono text-xs text-red-200 font-bold tracking-widest uppercase animate-bounce">
            ⚠️ VISOR LENS CRACKED ({player.screenCrackCount}/3) - ENTITY STRIKE!
          </div>
        </div>
      )}

      <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 md:p-8 select-none font-serif text-[#d2c8b0]">
        {/* Top Bar: Floor Info, Health, Survival Timer, Coins & Objectives */}
        <div className="flex justify-between items-start gap-4">
          {/* Left: Health, Sanity & Status Meters */}
          <div className="bg-[#050505]/90 border border-[#d2c8b0]/15 rounded-sm p-4 backdrop-blur shadow-[0_0_30px_rgba(0,0,0,0.9)] space-y-3 w-64 md:w-72">
            {/* Floor Badge & Journal / Bestiary Buttons */}
            <div className="flex items-center justify-between border-b border-[#d2c8b0]/10 pb-2">
              <span className="text-xs font-bold text-[#d2c8b0] bg-[#1a1510] border border-[#d2c8b0]/20 px-2 py-0.5 rounded-sm tracking-wider">
                FLOOR {floorNumber} <span className="text-[10px] opacity-40 font-light">/ 20</span>
              </span>
              <div className="flex items-center gap-1.5 pointer-events-auto">
                {onOpenMemoryJournal && (
                  <button
                    onClick={onOpenMemoryJournal}
                    className="bg-[#1a1510] hover:bg-[#28211a] border border-amber-500/40 text-amber-300 text-[10px] font-sans font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider transition flex items-center gap-1"
                  >
                    🧠 Journal ({unlockedRecordCount})
                  </button>
                )}
                <button
                  onClick={onOpenBestiary}
                  className="bg-[#1a1510] hover:bg-[#28211a] border border-[#d2c8b0]/20 text-[#d2c8b0]/80 text-[10px] font-sans font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider transition"
                >
                  [B] Stalkers
                </button>
              </div>
            </div>
            <div className="text-xs font-serif text-[#d2c8b0]/80 truncate">{floorName}</div>

            {/* Health Meter */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="flex items-center gap-1.5 text-[#d2c8b0]/70 font-sans text-[10px] tracking-[0.2em] uppercase">
                  <Shield className="w-3.5 h-3.5 text-red-500" />
                  Physical Vitality
                </span>
                <span className={`font-mono text-xs ${player.health < 40 ? 'text-red-500 font-bold animate-pulse' : 'text-[#d2c8b0]'}`}>
                  {Math.round(player.health)}%
                </span>
              </div>
              <div className="w-full bg-[#1a1510] h-1.5 border border-[#d2c8b0]/10 relative overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-800 to-red-600 transition-all duration-300"
                  style={{ width: `${player.health}%` }}
                />
              </div>
            </div>

            {/* Sanity Meter */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="flex items-center gap-1.5 text-[#d2c8b0]/70 font-sans text-[10px] tracking-[0.2em] uppercase">
                  <Eye className="w-3.5 h-3.5 text-[#d2c8b0]/80" />
                  Sanity Meter
                </span>
                <span className={`font-mono text-xs ${player.sanity < 30 ? 'text-red-500 font-bold' : 'text-[#d2c8b0]'}`}>
                  {Math.round(player.sanity)}%
                </span>
              </div>
              <div className="w-full bg-[#1a1510] h-1.5 border border-[#d2c8b0]/10 relative overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${sanityColor}`}
                  style={{ width: `${player.sanity}%` }}
                />
              </div>
              {player.inDarkness && (
                <div className="text-[9px] font-mono tracking-widest text-red-600/90 mt-1.5 flex items-center gap-1 animate-pulse uppercase">
                  <span>⚠️ Pitch Darkness Exposure</span>
                </div>
              )}
            </div>

            {/* Stress Meter - Minimalist Mode Reveal */}
            {(isStressCritical || isSanityCritical) && (
              <div className="transition-all duration-300">
                <div className="flex justify-between text-xs mb-1">
                  <span className="flex items-center gap-1.5 text-[#d2c8b0]/70 font-sans text-[10px] tracking-[0.2em] uppercase">
                    <Zap className="w-3.5 h-3.5 text-amber-600/80 animate-pulse" />
                    Stress Level
                  </span>
                  <span className={`font-mono text-xs ${stressColor}`}>{Math.round(player.stress)}%</span>
                </div>
                <div className="w-full bg-[#1a1510] h-1 border border-[#d2c8b0]/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-800 to-[#8b0000] transition-all duration-300"
                    style={{ width: `${player.stress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Stamina / Energy Meter - Minimalist Mode Reveal */}
            {(isStaminaLow || isStressCritical) && (
              <div className="transition-all duration-300">
                <div className="flex justify-between text-xs mb-1">
                  <span className="flex items-center gap-1.5 text-[#d2c8b0]/70 font-sans text-[10px] tracking-[0.2em] uppercase">
                    <Flame className="w-3.5 h-3.5 text-emerald-500" />
                    Stamina / Energy
                  </span>
                  <span className={`font-mono text-xs ${(player.stamina ?? 100) < 30 ? 'text-red-500 font-bold animate-pulse' : 'text-[#d2c8b0]'}`}>
                    {Math.round(player.stamina ?? 100)}%
                  </span>
                </div>
                <div className="w-full bg-[#1a1510] h-1.5 border border-[#d2c8b0]/10 relative overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-800 to-emerald-500 transition-all duration-100"
                    style={{ width: `${player.stamina ?? 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Flashlight Battery & Control - Minimalist Mode Reveal */}
            {(isBatteryLow || isLanternOn || isStressCritical || isSanityCritical) ? (
              <div className="flex items-center justify-between text-xs pt-1 border-t border-[#d2c8b0]/10 font-sans transition-all duration-300">
                <button
                  onClick={onToggleFlashlight}
                  className="pointer-events-auto flex items-center gap-1.5 text-[11px] text-[#d2c8b0]/80 hover:text-[#d2c8b0] bg-[#1a1510] hover:bg-[#28211a] px-2.5 py-1 border border-[#d2c8b0]/15 transition"
                >
                  <Lightbulb className={`w-3.5 h-3.5 ${player.flashlightOn ? 'text-amber-300 animate-pulse' : 'text-[#d2c8b0]/30'}`} />
                  <span className="tracking-wider">[F] Lantern</span>
                </button>
                <div className="flex items-center gap-1 text-[#d2c8b0]/80 font-mono text-xs">
                  <Battery className={`w-3.5 h-3.5 ${isBatteryLow ? 'text-red-500 animate-bounce' : 'text-amber-500/80'}`} />
                  <span>{Math.round(player.flashlightBattery)}%</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-[#d2c8b0]/5 text-[#d2c8b0]/40 font-mono">
                <span>[F] Lantern Standby</span>
                <span>🔋 Fully Charged</span>
              </div>
            )}
          </div>

          {/* Center: SURVIVAL COUNTDOWN TIMER & COINS WALLET */}
          <div className="flex flex-col items-center gap-2">
            <div
              className="px-5 py-2.5 rounded-sm border backdrop-blur shadow-2xl flex items-center gap-3 font-mono transition-all duration-300 bg-emerald-950/95 border-emerald-500/80 shadow-[0_0_30px_rgba(16,185,129,0.7)] animate-pulse"
            >
              <div className="text-xl">🛗</div>
              <div className="flex flex-col items-center">
                <span className="text-[9px] font-mono tracking-widest text-emerald-300/80 uppercase">
                  STATUS: ELEVATOR OPEN & UNLOCKED
                </span>
                <span className="text-sm md:text-base font-black font-mono tracking-wider text-emerald-300">
                  HEAD DOWN LONG CORRIDOR TO GREY ELEVATOR ROOM
                </span>
              </div>
            </div>

            {/* Coins Balance Indicator */}
            <div className="bg-[#0a0a0d]/90 border border-amber-500/40 px-3 py-1 rounded-sm backdrop-blur flex items-center gap-2 text-xs font-mono text-amber-300">
              <span className="text-yellow-400">🪙</span>
              <span className="font-bold tracking-wider">{coins} SALVAGE COINS</span>
            </div>
          </div>

          {/* Right: Pause & Main Menu + Floor Objectives Checklist */}
          <div className="flex flex-col items-end gap-3">
            {/* Main Menu & Pause Quick Action Buttons */}
            <div className="pointer-events-auto flex gap-2">
              {onOpenPauseMenu && (
                <button
                  onClick={onOpenPauseMenu}
                  className="bg-[#050505]/90 hover:bg-[#1a1510] border border-[#d2c8b0]/20 text-[#d2c8b0] text-xs font-sans font-bold px-3 py-2 rounded-sm backdrop-blur flex items-center gap-1.5 transition shadow-lg"
                >
                  <Pause className="w-3.5 h-3.5 text-amber-500" />
                  <span>[ESC] Pause</span>
                </button>
              )}
              {onReturnToMenu && (
                <button
                  onClick={onReturnToMenu}
                  className="bg-[#050505]/90 hover:bg-[#1a1510] border border-[#d2c8b0]/20 text-[#d2c8b0] text-xs font-sans font-bold px-3 py-2 rounded-sm backdrop-blur flex items-center gap-1.5 transition shadow-lg"
                >
                  <Home className="w-3.5 h-3.5 text-amber-500" />
                  <span>Main Menu</span>
                </button>
              )}
            </div>

            {/* Floor Objectives Checklist */}
            <div className="bg-[#050505]/90 border border-[#d2c8b0]/15 rounded-sm p-4 backdrop-blur shadow-[0_0_30px_rgba(0,0,0,0.9)] w-64 md:w-80">
              <div className="border-l-2 border-[#8b0000]/80 pl-3 mb-3">
                <h3 className="text-[10px] tracking-[0.3em] uppercase opacity-60 text-amber-400 font-sans font-bold">Optional Directives</h3>
                <span className="text-[10px] font-mono text-emerald-400/80">Complete for Bonus Coins (Elevator Always Open)</span>
              </div>

              <div className="space-y-2.5">
                {quests.map((q) => (
                  <div
                    key={q.id}
                    className={`p-2.5 border text-xs transition font-serif ${
                      q.completed
                        ? 'bg-[#1a1510]/50 border-[#d2c8b0]/20 text-[#d2c8b0]/40 line-through'
                        : 'bg-[#1a1510]/80 border-[#d2c8b0]/15 text-[#d2c8b0]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${q.completed ? 'bg-[#d2c8b0]/20' : 'bg-[#8b0000]'}`} />
                      <div>
                        <div className="font-semibold text-sm leading-snug">{q.title}</div>
                        <div className="text-[10px] text-[#d2c8b0]/50 mt-0.5 leading-tight">{q.description}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Center Reticle / Crosshair */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
          <div className="w-1.5 h-1.5 bg-[#d2c8b0]/30 rounded-full blur-[0.5px]" />
        </div>

        {/* Bottom Bar: Inventory Hotbar & Quick Controls */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Inventory Hotbar (Slots 1 to 6) */}
          <div className="flex items-center gap-2.5 bg-[#050505]/90 border border-[#d2c8b0]/15 p-2 rounded-sm backdrop-blur shadow-[0_0_30px_rgba(0,0,0,0.9)] pointer-events-auto">
            {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
              const item = inventory[slotIdx];
              const isEquipped = equippedItem && item && equippedItem.id === item.id;

              return (
                <button
                  key={slotIdx}
                  onClick={() => onEquipSlot(slotIdx)}
                  className={`w-12 h-12 md:w-14 md:h-14 border flex flex-col items-center justify-center relative transition ${
                    isEquipped
                      ? 'border-[#d2c8b0] bg-[#1a1510] text-[#d2c8b0] shadow-[0_0_15px_rgba(210,200,176,0.15)]'
                      : item
                      ? 'border-[#d2c8b0]/20 bg-[#1a1510]/80 text-[#d2c8b0]/70 hover:border-[#d2c8b0]/40'
                      : 'border-[#d2c8b0]/5 bg-[#1a1510]/20 text-[#d2c8b0]/20'
                  }`}
                >
                  <span className="absolute top-1 left-1.5 text-[9px] font-mono text-[#d2c8b0]/40">
                    {slotIdx + 1}
                  </span>

                  {item ? (
                    <>
                      <div className="text-lg">
                        {item.type === 'flashlight' && <Lightbulb className="w-5 h-5 text-amber-300" />}
                        {item.type === 'battery' && <BatteryCharging className="w-5 h-5 text-amber-500" />}
                        {item.type === 'lighter' && <Flame className="w-5 h-5 text-orange-600" />}
                        {item.type === 'sanity_pills' && <Zap className="w-5 h-5 text-[#d2c8b0]" />}
                        {item.type === 'motion_tracker' && <Radio className="w-5 h-5 text-amber-400" />}
                        {item.type === 'xray_goggles' && <Eye className="w-5 h-5 text-emerald-400" />}
                        {item.type === 'keycard' && <Key className="w-5 h-5 text-stone-400" />}
                        {item.type === 'sacred_cross' && <Shield className="w-5 h-5 text-amber-200" />}
                        {item.type === 'incense' && <Flame className="w-5 h-5 text-amber-600" />}
                      </div>
                      {item.quantity > 1 && (
                        <span className="absolute bottom-1 right-1 text-[9px] font-mono font-bold text-[#d2c8b0]/80">
                          x{item.quantity}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-[9px] font-mono text-[#d2c8b0]/20">--</span>
                  )}
                </button>
              );
            })}

            <div className="flex gap-2 ml-2">
              <button
                onClick={onOpenInventory}
                className="text-xs font-sans tracking-wider bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0] px-3.5 py-2 border border-[#d2c8b0]/20 transition"
              >
                [TAB] Kit
              </button>
              <button
                onClick={onOpenBestiary}
                className="text-xs font-sans tracking-wider bg-[#1a1510] hover:bg-[#28211a] text-amber-400 px-3 py-2 border border-amber-500/30 transition flex items-center gap-1.5"
              >
                [B] Entity Log
              </button>
            </div>
          </div>

          {/* Quick Controls Cheat Sheet & Dynamic Stealth Badge */}
          <div className="flex flex-col items-end gap-1.5">
            {/* Dynamic Stealth Badge */}
            {player.isCrouching ? (
              <div className="bg-emerald-950/90 border border-emerald-500/60 text-emerald-300 text-[10px] font-sans font-bold px-3 py-1 rounded-sm flex items-center gap-1.5 animate-pulse shadow-[0_0_12px_rgba(16,185,129,0.4)]">
                <span>🥷 CROUCHING (STEALTH ACTIVE - 0.4x MONSTER DETECTION)</span>
              </div>
            ) : player.isSprinting ? (
              <div className="bg-amber-950/90 border border-amber-500/60 text-amber-300 text-[10px] font-sans font-bold px-3 py-1 rounded-sm flex items-center gap-1.5 shadow-[0_0_12px_rgba(217,119,6,0.4)]">
                <span>⚡ SPRINTING (HEAVY NOISE - 1.8x DETECT RADIUS)</span>
              </div>
            ) : null}

            <div className="hidden lg:flex items-center gap-3 text-[10px] font-sans tracking-widest uppercase text-[#d2c8b0]/40 bg-[#050505]/90 border border-[#d2c8b0]/15 px-4 py-2 rounded-sm backdrop-blur">
              <span><strong className="text-[#d2c8b0]/80">WASD / JIKL</strong> Move</span>
              <span>•</span>
              <span><strong className="text-[#d2c8b0]/80">Shift</strong> Sprint</span>
              <span>•</span>
              <span><strong className="text-[#d2c8b0]/80">E</strong> Inspect</span>
              <span>•</span>
              <span><strong className="text-[#d2c8b0]/80">F</strong> Flashlight</span>
              <span>•</span>
              <span><strong className="text-[#d2c8b0]/80">C</strong> Stealth</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

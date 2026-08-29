import React from 'react';
import { RotateCcw, Play, Home, Settings, MousePointer, Shield, ShieldAlert } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface PauseMenuProps {
  floorNumber: number;
  isOpen: boolean;
  onResume: () => void;
  onRestartFloor: () => void;
  onReturnToMenu: () => void;
  mouseSensitivity: number;
  onUpdateSensitivity: (val: number) => void;
  hudPopupsEnabled: boolean;
  onToggleHUDPopups: (val: boolean) => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  floorNumber,
  isOpen,
  onResume,
  onRestartFloor,
  onReturnToMenu,
  mouseSensitivity,
  onUpdateSensitivity,
  hudPopupsEnabled,
  onToggleHUDPopups,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/90 backdrop-blur-md p-4 font-serif text-[#d2c8b0] select-none">
      <div className="max-w-md w-full bg-[#050505] border border-[#d2c8b0]/20 rounded-sm p-6 md:p-8 shadow-[0_0_80px_rgba(0,0,0,0.95)] space-y-6">
        {/* Header */}
        <div className="text-center border-b border-[#d2c8b0]/15 pb-4">
          <span className="text-[10px] font-sans text-[#8b0000] font-bold uppercase tracking-[0.3em] bg-[#1a1510] px-3 py-1 rounded-sm border border-[#d2c8b0]/15">
            SIMULATION SUSPENDED
          </span>
          <h2 className="text-lg md:text-xl font-bold mt-3 font-serif tracking-widest text-[#d2c8b0]">SECTOR {floorNumber} SANCTUARY</h2>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 font-sans text-xs tracking-wider uppercase">
          <button
            onClick={onResume}
            className="w-full bg-[#8b0000] hover:bg-red-800 text-[#d2c8b0] font-bold py-3.5 rounded-sm flex items-center justify-center gap-2 shadow-md transition border border-red-500/30"
          >
            <Play className="w-4 h-4 fill-current text-amber-300" />
            <span>Lock Camera & Resume Descent</span>
          </button>

          <button
            onClick={onRestartFloor}
            className="w-full bg-[#1a1510] hover:bg-[#28211a] border border-[#d2c8b0]/20 text-[#d2c8b0] font-semibold py-3 rounded-sm flex items-center justify-center gap-2 transition"
          >
            <RotateCcw className="w-4 h-4 text-amber-500" />
            Re-initiate Floor {floorNumber}
          </button>

          <button
            onClick={onReturnToMenu}
            className="w-full bg-[#1a1510] hover:bg-[#28211a] border border-[#d2c8b0]/15 text-[#d2c8b0]/60 hover:text-[#d2c8b0] font-semibold py-3 rounded-sm flex items-center justify-center gap-2 transition"
          >
            <Home className="w-4 h-4" />
            Abort to Terminal
          </button>
        </div>

        {/* Controls Guide Section */}
        <div className="bg-[#1a1510]/80 border border-amber-500/20 p-3.5 rounded-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider font-sans border-b border-amber-500/10 pb-1.5">
            <MousePointer className="w-3.5 h-3.5 text-amber-400" />
            <span>Camera & Movement Protocol</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] font-mono text-[#d2c8b0]/80">
            <div><strong className="text-amber-300">[WASD / Arrows]</strong> Move</div>
            <div><strong className="text-amber-300">[Shift]</strong> Sprint</div>
            <div><strong className="text-amber-300">[C]</strong> Stealth Crouch</div>
            <div><strong className="text-amber-300">[F]</strong> Toggle Lantern</div>
            <div><strong className="text-amber-300">[E]</strong> Inspect / Interact</div>
            <div><strong className="text-amber-300">[ESC]</strong> Pause / Unpause</div>
          </div>
        </div>

        {/* Sensitivity Adjustment */}
        <div className="pt-2 border-t border-[#d2c8b0]/15 space-y-2">
          <div className="flex justify-between items-center text-xs font-sans uppercase tracking-wider text-[#d2c8b0]/60">
            <span className="font-bold flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-[#d2c8b0]/40" /> Optical Sensitivity
            </span>
            <span className="text-amber-500 font-mono font-bold">{mouseSensitivity.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.4"
            max="2.5"
            step="0.1"
            value={mouseSensitivity}
            onChange={(e) => onUpdateSensitivity(parseFloat(e.target.value))}
            className="w-full accent-[#8b0000] cursor-pointer"
          />
        </div>

        {/* HUD Warning Popups Toggle */}
        <button
          type="button"
          onClick={() => {
            horrorAudio.playItemInteract();
            onToggleHUDPopups(!hudPopupsEnabled);
          }}
          className="w-full p-2.5 rounded-sm border bg-[#0d0a08] border-[#d2c8b0]/10 flex items-center justify-between hover:border-amber-500/50 transition text-xs"
        >
          <div className="text-left pr-2">
            <div className="font-sans font-bold text-[#d2c8b0] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              HUD Warnings & AI Alerts
            </div>
            <div className="text-[10px] text-[#d2c8b0]/50 italic mt-0.5">Toggle threat warning panels & AI radio overlays</div>
          </div>
          <div className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ease-in-out shrink-0 ${hudPopupsEnabled ? 'bg-amber-500' : 'bg-stone-800'}`}>
            <div className={`w-4 h-4 rounded-full bg-black shadow-md transform duration-200 ease-in-out ${hudPopupsEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
          </div>
        </button>
      </div>
    </div>
  );
};

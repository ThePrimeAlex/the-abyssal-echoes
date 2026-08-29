import React, { useState } from 'react';
import { Volume2, VolumeX, Sliders, Check, X, ShieldAlert, Sparkles } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  mouseSensitivity: number;
  onUpdateSensitivity: (val: number) => void;
  hudPopupsEnabled: boolean;
  onToggleHUDPopups: (val: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  mouseSensitivity,
  onUpdateSensitivity,
  hudPopupsEnabled,
  onToggleHUDPopups,
}) => {
  const [audioConfig, setAudioConfig] = useState(horrorAudio.getAudioConfig());

  if (!isOpen) return null;

  const handleToggle = (key: keyof typeof audioConfig) => {
    const updated = { ...audioConfig, [key]: !audioConfig[key] };
    setAudioConfig(updated);
    horrorAudio.setAudioConfig(updated);
    horrorAudio.playItemInteract();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/95 backdrop-blur-md p-4 select-none font-serif text-[#d2c8b0]">
      <div className="max-w-md w-full bg-[#080605] border border-amber-500/30 rounded-sm p-6 md:p-8 shadow-[0_0_80px_rgba(245,158,11,0.15)] relative space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d2c8b0]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold font-sans tracking-[0.2em] uppercase text-[#d2c8b0]">
              AUDIO & CONTROL SETTINGS
            </h2>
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

        {/* Mouse Sensitivity Slider */}
        <div className="space-y-2 bg-[#120d09] border border-[#d2c8b0]/10 p-3.5 rounded-sm">
          <div className="flex justify-between text-xs font-sans uppercase font-semibold">
            <span className="text-[#d2c8b0]">Look Sensitivity:</span>
            <span className="text-amber-400 font-mono">{mouseSensitivity.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.2"
            max="3.0"
            step="0.1"
            value={mouseSensitivity}
            onChange={(e) => onUpdateSensitivity(parseFloat(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
          <p className="text-[10px] text-[#d2c8b0]/50 italic">
            Adjusts camera rotation speed in 3D exploration mode.
          </p>
        </div>

        {/* HUD Warning Popups Toggle */}
        <button
          type="button"
          onClick={() => {
            horrorAudio.playItemInteract();
            onToggleHUDPopups(!hudPopupsEnabled);
          }}
          className="w-full p-2.5 rounded-sm border bg-[#120d09] border-[#d2c8b0]/15 flex items-center justify-between hover:border-amber-500/50 transition text-xs"
        >
          <div className="text-left pr-2">
            <div className="font-sans font-bold text-[#d2c8b0] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              HUD Advisory Banners & AI Alerts
            </div>
            <div className="text-[10px] text-[#d2c8b0]/50 italic mt-0.5">Hides proximity threat boxes and bot squadmate popups for maximum immersion</div>
          </div>
          <div className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ease-in-out shrink-0 ${hudPopupsEnabled ? 'bg-amber-500' : 'bg-stone-800'}`}>
            <div className={`w-4 h-4 rounded-full bg-black shadow-md transform duration-200 ease-in-out ${hudPopupsEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
          </div>
        </button>

        {/* Granular Audio Channels Toggles */}
        <div className="space-y-3">
          <label className="text-[10px] uppercase font-sans tracking-[0.25em] text-[#d2c8b0]/50 font-semibold flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-amber-400" />
            Granular Horror Sound Effects Controls
          </label>

          <div className="space-y-2 text-xs">
            <button
              type="button"
              onClick={() => handleToggle('jumpscares')}
              className="w-full p-2.5 rounded-sm border bg-[#120d09] border-[#d2c8b0]/15 flex items-center justify-between hover:border-amber-500/50 transition"
            >
              <div className="text-left">
                <div className="font-sans font-bold text-[#d2c8b0]">Jumpscare Screams & Stingers</div>
                <div className="text-[10px] text-[#d2c8b0]/50 italic">High-pitched tritone screeches on attack</div>
              </div>
              <div className={`w-5 h-5 rounded border flex items-center justify-center ${audioConfig.jumpscares ? 'bg-amber-500 border-amber-400 text-black' : 'border-[#d2c8b0]/30'}`}>
                {audioConfig.jumpscares && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleToggle('entityVoices')}
              className="w-full p-2.5 rounded-sm border bg-[#120d09] border-[#d2c8b0]/15 flex items-center justify-between hover:border-amber-500/50 transition"
            >
              <div className="text-left">
                <div className="font-sans font-bold text-[#d2c8b0]">Entity Voices & Sinister Laughs</div>
                <div className="text-[10px] text-[#d2c8b0]/50 italic">Eerie giggles & echoing stalker laughs</div>
              </div>
              <div className={`w-5 h-5 rounded border flex items-center justify-center ${audioConfig.entityVoices ? 'bg-amber-500 border-amber-400 text-black' : 'border-[#d2c8b0]/30'}`}>
                {audioConfig.entityVoices && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleToggle('glassCracks')}
              className="w-full p-2.5 rounded-sm border bg-[#120d09] border-[#d2c8b0]/15 flex items-center justify-between hover:border-amber-500/50 transition"
            >
              <div className="text-left">
                <div className="font-sans font-bold text-[#d2c8b0]">Glass Shatter & Pipe Hazards</div>
                <div className="text-[10px] text-[#d2c8b0]/50 italic">Sharp glass snaps and leaking steam squelches</div>
              </div>
              <div className={`w-5 h-5 rounded border flex items-center justify-center ${audioConfig.glassCracks ? 'bg-amber-500 border-amber-400 text-black' : 'border-[#d2c8b0]/30'}`}>
                {audioConfig.glassCracks && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleToggle('footsteps')}
              className="w-full p-2.5 rounded-sm border bg-[#120d09] border-[#d2c8b0]/15 flex items-center justify-between hover:border-amber-500/50 transition"
            >
              <div className="text-left">
                <div className="font-sans font-bold text-[#d2c8b0]">Player Footstep Sounds</div>
                <div className="text-[10px] text-[#d2c8b0]/50 italic">Material-specific footsteps (concrete, metal, carpet)</div>
              </div>
              <div className={`w-5 h-5 rounded border flex items-center justify-center ${audioConfig.footsteps ? 'bg-amber-500 border-amber-400 text-black' : 'border-[#d2c8b0]/30'}`}>
                {audioConfig.footsteps && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleToggle('drone')}
              className="w-full p-2.5 rounded-sm border bg-[#120d09] border-[#d2c8b0]/15 flex items-center justify-between hover:border-amber-500/50 transition"
            >
              <div className="text-left">
                <div className="font-sans font-bold text-[#d2c8b0]">Ambient Dark Drone</div>
                <div className="text-[10px] text-[#d2c8b0]/50 italic">Deep binaural sub-bass room tone atmosphere</div>
              </div>
              <div className={`w-5 h-5 rounded border flex items-center justify-center ${audioConfig.drone ? 'bg-amber-500 border-amber-400 text-black' : 'border-[#d2c8b0]/30'}`}>
                {audioConfig.drone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>
            </button>
          </div>
        </div>

        {/* Save & Close */}
        <div className="pt-2 border-t border-[#d2c8b0]/10">
          <button
            type="button"
            onClick={() => {
              horrorAudio.playNoteOpen();
              onClose();
            }}
            className="w-full bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0] font-sans font-bold text-xs tracking-[0.2em] uppercase py-3 rounded-sm border border-amber-500/30 transition"
          >
            CONFIRM & SAVE SETTINGS
          </button>
        </div>
      </div>
    </div>
  );
};

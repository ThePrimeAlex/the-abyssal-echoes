import React from 'react';
import { BookOpen, X } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface NoteModalProps {
  isOpen: boolean;
  title: string;
  text: string;
  onClose: () => void;
}

export const NoteModal: React.FC<NoteModalProps> = ({ isOpen, title, text, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed top-6 right-6 z-40 max-w-sm w-full pointer-events-none select-none font-serif text-[#d2c8b0] animate-fade-in">
      <div className="bg-[#0a0806]/90 border border-amber-500/30 rounded p-4 shadow-[0_0_30px_rgba(0,0,0,0.85)] relative space-y-3 pointer-events-auto backdrop-blur-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d2c8b0]/15 pb-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-amber-500" />
            <h3 className="text-xs font-bold font-sans tracking-[0.15em] uppercase text-amber-200 truncate max-w-[200px]">
              {title || 'Bloodstained Note'}
            </h3>
          </div>
          <button
            onClick={() => {
              horrorAudio.playNoteOpen();
              onClose();
            }}
            className="p-1 rounded-sm bg-[#1a1510] text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:bg-[#28211a] border border-[#d2c8b0]/15 transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Note Body Content */}
        <div className="bg-[#120e0a]/80 border border-[#d2c8b0]/10 p-4 rounded-sm text-xs leading-relaxed font-serif text-[#d2c8b0]/90 whitespace-pre-line italic shadow-inner max-h-[250px] overflow-y-auto custom-scrollbar">
          "{text}"
        </div>

        {/* Interactive Helper Text */}
        <div className="flex justify-between items-center text-[9px] font-mono text-zinc-500 uppercase tracking-widest pt-1">
          <span>HUD TRANSCRIPTION</span>
          <span>PRESS ESC TO CLOSE</span>
        </div>
      </div>
    </div>
  );
};

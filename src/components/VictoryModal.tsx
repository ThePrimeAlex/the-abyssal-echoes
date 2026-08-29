import React from 'react';
import { Trophy, RotateCcw, Award } from 'lucide-react';

interface VictoryModalProps {
  isOpen: boolean;
  onRestartGame: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({ isOpen, onRestartGame }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/95 backdrop-blur-xl p-4 font-serif text-[#d2c8b0] select-none">
      <div className="max-w-lg w-full bg-[#050505] border border-[#d2c8b0]/30 rounded-sm p-8 shadow-[0_0_100px_rgba(210,200,176,0.15)] text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-20 h-20 bg-[#1a1510] border border-amber-600/80 rounded-sm flex items-center justify-center shadow-[0_0_40px_rgba(217,119,6,0.3)]">
            <Trophy className="w-10 h-10 text-amber-500" />
          </div>
        </div>

        <div>
          <span className="text-[10px] font-sans text-amber-500 font-bold uppercase tracking-[0.3em] bg-[#1a1510] border border-[#d2c8b0]/20 px-3 py-1 rounded-sm">
            SUBTERRANEAN ASCENSION COMPLETED
          </span>
          <h1 className="text-3xl md:text-4xl font-bold font-serif text-[#d2c8b0] uppercase tracking-[0.2em] mt-3">
            THE ABYSS CONQUERED
          </h1>
          <p className="text-xs text-[#d2c8b0]/60 mt-2 font-serif italic leading-relaxed">
            You successfully traversed all 20 floors of silent stalkers, endured complete darkness, and escaped the Ground Zero subterranean core.
          </p>
        </div>

        <div className="bg-[#1a1510]/80 border border-[#d2c8b0]/15 p-4 rounded-sm text-xs space-y-2 text-left font-sans tracking-wider uppercase">
          <div className="flex justify-between border-b border-[#d2c8b0]/10 pb-2">
            <span className="text-[#d2c8b0]/50 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              Sectors Cleared
            </span>
            <span className="text-[#d2c8b0] font-bold">20 / 20 Complete</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#d2c8b0]/50">Rituals Executed:</span>
            <span className="text-[#d2c8b0] font-bold">40 Directives</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#d2c8b0]/50">Survival Designation:</span>
            <span className="text-amber-500 font-bold">Shadow Master</span>
          </div>
        </div>

        <button
          onClick={onRestartGame}
          className="w-full bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0] font-sans font-bold text-xs tracking-[0.2em] uppercase py-4 rounded-sm border border-[#d2c8b0]/30 shadow-md flex items-center justify-center gap-2 transition"
        >
          <RotateCcw className="w-4 h-4 text-amber-500" />
          Re-enter Subterranean Nightmare
        </button>
      </div>
    </div>
  );
};

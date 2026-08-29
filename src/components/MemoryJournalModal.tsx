import React, { useState } from 'react';
import { BookOpen, Brain, Sparkles, X, FileText, Lock } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

export interface LoreEntry {
  id: string;
  floorNumber: number;
  title: string;
  text: string;
  type: 'log' | 'echo';
}

interface MemoryJournalModalProps {
  isOpen: boolean;
  unlockedEntries: LoreEntry[];
  currentFloor: number;
  onClose: () => void;
}

export const MemoryJournalModal: React.FC<MemoryJournalModalProps> = ({
  isOpen,
  unlockedEntries,
  currentFloor,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'logs' | 'echoes'>('all');
  const [selectedEntry, setSelectedEntry] = useState<LoreEntry | null>(unlockedEntries[0] || null);

  if (!isOpen) return null;

  const totalEntriesCount = 40; // 20 floors * 2 entries
  const unlockedCount = unlockedEntries.length;
  const clarityPercent = Math.min(100, Math.round((unlockedCount / totalEntriesCount) * 100));

  const filteredEntries = unlockedEntries.filter((e) => {
    if (activeTab === 'logs') return e.type === 'log';
    if (activeTab === 'echoes') return e.type === 'echo';
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/92 backdrop-blur-md p-4 font-serif text-[#d2c8b0] select-none">
      <div className="max-w-3xl w-full bg-[#0a0806] border border-[#d2c8b0]/30 rounded-sm p-6 shadow-[0_0_90px_rgba(0,0,0,0.95)] flex flex-col h-[85vh] relative space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d2c8b0]/20 pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <Brain className="w-5 h-5 text-amber-500 animate-pulse" />
            <div>
              <h2 className="text-base font-bold font-sans tracking-[0.2em] uppercase text-[#d2c8b0]">
                Psychological Memory Journal & Research Archive
              </h2>
              <div className="text-[10px] font-mono text-[#d2c8b0]/60 mt-0.5">
                Dr. Edward Vance • Subject 774 • Facility Clearance Level {currentFloor}/20
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              horrorAudio.playNoteOpen();
              onClose();
            }}
            className="p-2 rounded-sm bg-[#1a1510] text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:bg-[#28211a] border border-[#d2c8b0]/20 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Memory Clarity Progress Gauge */}
        <div className="bg-[#120e0a] border border-[#d2c8b0]/15 p-3 rounded-sm flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-sans font-bold tracking-wider uppercase text-[#d2c8b0]">
              Facility Memory Clarity:
            </span>
          </div>
          <div className="flex-1 max-w-xs bg-[#1a1510] h-2 rounded-full overflow-hidden border border-[#d2c8b0]/20">
            <div
              className="h-full bg-gradient-to-r from-amber-700 via-amber-500 to-emerald-400 transition-all duration-500"
              style={{ width: `${clarityPercent}%` }}
            />
          </div>
          <span className="font-mono text-xs font-bold text-amber-400">
            {unlockedCount} / {totalEntriesCount} Records ({clarityPercent}%)
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 shrink-0 border-b border-[#d2c8b0]/10 pb-2">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 text-xs font-sans font-bold uppercase tracking-wider rounded-sm transition ${
              activeTab === 'all'
                ? 'bg-[#1a1510] text-amber-400 border border-amber-500/40'
                : 'text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:bg-[#120e0a]'
            }`}
          >
            All Recovered Records ({unlockedEntries.length})
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-3 py-1.5 text-xs font-sans font-bold uppercase tracking-wider rounded-sm transition ${
              activeTab === 'logs'
                ? 'bg-[#1a1510] text-amber-400 border border-amber-500/40'
                : 'text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:bg-[#120e0a]'
            }`}
          >
            Research Logs
          </button>
          <button
            onClick={() => setActiveTab('echoes')}
            className={`px-3 py-1.5 text-xs font-sans font-bold uppercase tracking-wider rounded-sm transition ${
              activeTab === 'echoes'
                ? 'bg-[#1a1510] text-amber-400 border border-amber-500/40'
                : 'text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:bg-[#120e0a]'
            }`}
          >
            🧠 Memory Echoes
          </button>
        </div>

        {/* Main Content split view */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 min-h-0">
          {/* Left List Column */}
          <div className="md:col-span-1 bg-[#0d0a07] border border-[#d2c8b0]/15 rounded-sm p-2 overflow-y-auto space-y-1.5 custom-scrollbar">
            {filteredEntries.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#d2c8b0]/40 font-sans italic flex flex-col items-center gap-2">
                <Lock className="w-5 h-5 text-[#d2c8b0]/30" />
                No records recovered yet. Explore rooms and inspect journal notes or memory echo artifacts.
              </div>
            ) : (
              filteredEntries.map((entry) => {
                const isSelected = selectedEntry && selectedEntry.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    onClick={() => {
                      horrorAudio.playNoteOpen();
                      setSelectedEntry(entry);
                    }}
                    className={`w-full text-left p-2.5 rounded-sm border transition flex flex-col gap-1 ${
                      isSelected
                        ? 'bg-[#1a1510] border-amber-500/60 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                        : 'bg-[#120e0a]/80 border-[#d2c8b0]/10 text-[#d2c8b0]/80 hover:border-[#d2c8b0]/30 hover:bg-[#18130d]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {entry.type === 'echo' ? (
                        <Brain className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      )}
                      <span className="text-xs font-bold font-sans truncate">{entry.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-[#d2c8b0]/40">Floor {entry.floorNumber} Entry</span>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Reading Column */}
          <div className="md:col-span-2 bg-[#120e0a] border border-[#d2c8b0]/20 rounded-sm p-5 overflow-y-auto flex flex-col space-y-4 shadow-inner">
            {selectedEntry ? (
              <>
                <div className="border-b border-[#d2c8b0]/15 pb-2">
                  <div className="flex items-center gap-2 text-amber-400 text-xs font-mono uppercase tracking-wider mb-1">
                    <BookOpen className="w-4 h-4" />
                    <span>
                      {selectedEntry.type === 'echo' ? '🧠 Transcendent Memory Echo' : 'Facility Research Log'} • Floor{' '}
                      {selectedEntry.floorNumber}
                    </span>
                  </div>
                  <h3 className="text-base font-bold font-sans text-[#d2c8b0]">{selectedEntry.title}</h3>
                </div>

                <div className="text-xs leading-relaxed font-serif text-[#d2c8b0]/90 whitespace-pre-line italic bg-[#0a0806]/60 p-4 border border-[#d2c8b0]/10 rounded-sm shadow-inner">
                  "{selectedEntry.text}"
                </div>

                <div className="mt-auto pt-2 border-t border-[#d2c8b0]/10 text-[10px] font-mono text-emerald-400/90 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Clarity Benefit Active: +15% Sanity Restored & Stalker Awareness Enhanced</span>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#d2c8b0]/40 space-y-2">
                <Brain className="w-8 h-8 text-[#d2c8b0]/20" />
                <p>Select a recovered record from the left column to read its transcript.</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-[#d2c8b0]/15 flex justify-end shrink-0">
          <button
            onClick={() => {
              horrorAudio.playNoteOpen();
              onClose();
            }}
            className="bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0] font-sans font-bold text-xs tracking-[0.2em] uppercase px-6 py-2.5 rounded-sm border border-[#d2c8b0]/20 transition"
          >
            Close Journal & Resume Mission
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Sparkles, CheckCircle2, X, ChevronDown, ChevronUp, History } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface UpdateLogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface VersionUpdate {
  version: string;
  tag: string;
  date: string;
  title: string;
  badgeColor: string;
  highlights: string[];
}

export const UpdateLogModal: React.FC<UpdateLogModalProps> = ({ isOpen, onClose }) => {
  const [expandedVersion, setExpandedVersion] = useState<string | null>('v2.8');

  if (!isOpen) return null;

  const updates: VersionUpdate[] = [
    {
      version: 'v2.8',
      tag: 'CURRENT RELEASE',
      date: 'August 2026',
      title: 'Intelligent Patrol Routes, Search AI, Creepy Locomotion & Ambient Music Engine',
      badgeColor: 'bg-[#8b0000] text-red-100 border-red-500/60 shadow-[0_0_15px_rgba(220,38,38,0.3)]',
      highlights: [
        'Intelligent Patrol AI System: Stalker entities follow procedural waypoint routes between rooms rather than mindlessly hovering in place.',
        'Sprinting Noise & Sound Search State: Sprinting footsteps or lock-breaking noises trigger a dedicated SEARCH state where monsters travel directly to the sound location to investigate.',
        'Procedural Locomotion Styles: Custom animations for Wall Creepers (hands scraping against corridor walls), Floor Crawlers (low arachnid skittering), and Slime Sliders (undulating floor sludge trails).',
        'Procedural Ambient Music System: Dynamic sub-bass drones and threat stings modulate based on current floor threat level and entity proximity.',
        'Floor Purpose & Replayability: Objective tracking, Memory Journal lore logs, and level completion stars.',
      ],
    },
    {
      version: 'v2.7',
      tag: 'PREVIOUS RELEASE',
      date: 'July 2026',
      title: '22 Subterranean Floors, Entity-Specific Jumpscares & Jumpscare Index',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      highlights: [
        'Floor Progression Expanded to 22 Floors: Ascend through Floor 21 (Void Abyss Sanctum - Oblivion) and Floor 22 (The Ultimate Resonance Core - Eternity Final Boss).',
        '22 Unique Entity-Specific Jumpscares: Every single stalker entity features a custom procedural 60FPS canvas jumpscare animation, unique color palettes, and distinct horror stingers.',
        'Dedicated Jumpscare Index Modal: Inspect all 22 entity jumpscare profiles, threat ratings, visual effects, and test-preview jumpscare animations directly from the lobby menu!',
        'Updated Bestiary Codex: All 22 stalker entities now accurately mapped across Floors 1 to 22 with complete countermeasures and strengths.',
        'High-Fidelity Horror Entity Models: Remastered 3D geometry for Oculus Chaser, Ink Sludge Leviathan, Blind Stalker, Sightless Screamer, Shade of Darkness, Pulse Banshee, Mirage Doppelganger, Phantom Collector, Hollow Warden, Weeping Executioner, Blood Siren, Void Crawler, Obscured Phantom, Tormented Maiden, Soul Reaper, Shadow Mirror, Abyssal Stalker, Dread Lurker, Nightmare Banshee, and Apex Nightmare.',
      ],
    },
    {
      version: 'v2.6',
      tag: 'PREVIOUS RELEASE',
      date: 'July 2026',
      title: 'Secret Rooms, Binary Ciphers & High-Fidelity 3D Entity Visual Remaster',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      highlights: [
        'High-Fidelity 3D Entity Models: Complete visual overhaul featuring gaunt skeletal jaws, glowing emissive eyes, point lights, and 6-tendled organic back appendages.',
        'Secret Rooms & Illusion Walls: Inspect concrete masonry to discover hidden armory rooms, secret supply crates, and binary cipher terminals.',
        'Binary Matrix Cipher Puzzles: Decrypt 8-bit hex registers (0xB5 / 0xB3) to disengage illusion wall locks and unseal secret passages.',
        'Speedrun Pursuit Mode Overhaul: Manual 3D movement controls, Green Sanctuary Safe Rooms, and active Apex Pursuers.',
        'Sub-Entity Hazards: Dark Sticky Ink Lakes bog down movement; Wall-Hole Claw Lurkers spring from broken masonry breaches.',
        'Scary Synthesizer Audio Engine: Added Distorted FM Screams, Friction Stone Creaks, 8-Bit Digital Corruption Glitches, and Ancient Chord Chimes.',
      ],
    },
    {
      version: 'v2.5',
      tag: 'PREVIOUS RELEASE',
      date: 'July 2026',
      title: 'X-Ray Visor, Terminal Puzzles & Visceral Audio Overhaul',
      badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
      highlights: [
        'X-Ray Thermal Visor Goggles added: Press [X] to detect stalker thermal outlines through concrete walls.',
        'Interactive Terminal Puzzles: Fuse circuit breaker wiring, oscilloscope signal tuning, keypad lock codes & steam valves.',
        'Visceral Audio Engine Overhaul: Multi-layer sub-bass rumble, metallic scraped transients, and multi-vocal dark whispers replacing corny synths.',
        'Visceral First-Person Jumpscares: Chromatic glitch aberration, screen camera shake, and lunging grotesque entity silhouettes.',
        'Removal of instant damage tiles (pipes & floor cracks) for cleaner tactical stealth gameplay.',
      ],
    },
    {
      version: 'v2.4',
      tag: 'FEATURE UPDATE',
      date: 'June 2026',
      title: '3D Entity Bestiary & Item Codex',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      highlights: [
        'Interactive 3D Entity Inspector: Inspect all 8 stalker models in full 3D rotation from the main lobby menu.',
        'Item Index Codex: Detailed stats, spawn locations, and strategic usage tips for all subterranean gear.',
        'Granular Audio Settings: Toggle individual sound channels (jumpscares, entity voices, static, footsteps).',
        'Entity Aggression Progression: Escalating stalker AI curve across Floors 1 to 20.',
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/95 backdrop-blur-md p-4 select-none font-serif text-[#d2c8b0]">
      <div className="max-w-2xl w-full bg-[#080605] border border-amber-500/30 rounded-sm p-6 md:p-8 shadow-[0_0_90px_rgba(245,158,11,0.15)] relative space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d2c8b0]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <History className="w-6 h-6 text-amber-500 animate-pulse" />
            <div>
              <h2 className="text-base font-bold font-sans tracking-[0.2em] uppercase text-[#d2c8b0]">
                SUBTERRANEAN RELEASE HISTORY (JUNE 2026 – AUGUST 2026)
              </h2>
              <p className="text-[11px] text-[#d2c8b0]/60 font-serif italic">
                Complete Changelog & Milestone Archives from Beta v0.1 to Present Release (v2.5)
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

        {/* Timeline Version Cards */}
        <div className="space-y-3 text-xs leading-relaxed">
          {updates.map((item) => {
            const isExpanded = expandedVersion === item.version;

            return (
              <div
                key={item.version}
                className={`border rounded-sm transition overflow-hidden ${
                  isExpanded
                    ? 'bg-[#120d09] border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.1)]'
                    : 'bg-[#120d09]/60 border-[#d2c8b0]/15 hover:border-[#d2c8b0]/30'
                }`}
              >
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => setExpandedVersion(isExpanded ? null : item.version)}
                  className="w-full p-3.5 flex items-center justify-between text-left font-sans transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-amber-400 text-sm tracking-wider">
                      {item.version}
                    </span>
                    <span className="text-[#d2c8b0] font-bold text-xs uppercase tracking-wide">
                      {item.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${item.badgeColor}`}>
                      {item.tag}
                    </span>
                    <span className="text-[10px] text-[#d2c8b0]/40 font-mono hidden sm:inline">
                      {item.date}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-amber-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#d2c8b0]/50" />
                    )}
                  </div>
                </button>

                {/* Accordion Body */}
                {isExpanded && (
                  <div className="p-4 pt-1 border-t border-[#d2c8b0]/10 font-serif space-y-2">
                    <ul className="space-y-1.5 text-[#d2c8b0]/80">
                      {item.highlights.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Close Button */}
        <div className="pt-2 border-t border-[#d2c8b0]/10">
          <button
            type="button"
            onClick={() => {
              horrorAudio.playNoteOpen();
              onClose();
            }}
            className="w-full bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0] font-sans font-bold text-xs tracking-[0.2em] uppercase py-3 rounded-sm border border-[#d2c8b0]/20 transition"
          >
            Close Update Log
          </button>
        </div>
      </div>
    </div>
  );
};


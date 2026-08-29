import React, { useState } from 'react';
import { Skull, X, Play, ShieldAlert, Sparkles, AlertTriangle, Eye, Flame, Zap } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';
import { getEntityJumpscareStyle, JumpscareStyle } from './JumpscareOverlay';

interface JumpscareIndexModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPreviewJumpscare?: (monsterType: string, monsterName: string) => void;
}

export interface JumpscareEntry {
  type: string;
  name: string;
  floor: number;
  style: JumpscareStyle;
  styleLabel: string;
  audioStinger: string;
  threatLevel: 'Low' | 'Medium' | 'High' | 'Extremely High' | 'Lethal' | 'Apex';
  description: string;
  visualEffect: string;
}

export const JUMPSCARE_INDEX: JumpscareEntry[] = [
  {
    type: 'SILENT_LURKER',
    name: 'The Hollow Stalker',
    floor: 1,
    style: 'pale_mask',
    styleLabel: 'Weeping Porcelain Mask',
    audioStinger: 'Creepy whispers & high-pitched glass shatter',
    threatLevel: 'Medium',
    description: 'Slips silently out of shadow doorways before lunging with a pale porcelain face weeping crimson tears.',
    visualEffect: 'Screen shakes violently as a cracked mask scales 3.8x with bleeding eye sockets.',
  },
  {
    type: 'OCULUS_CHASER',
    name: 'The Eye-Gouger Revenant',
    floor: 2,
    style: 'oculus_eye',
    styleLabel: 'Writhing Oculus Tendrils',
    audioStinger: 'Sub-bass thrum & shrieking demonic roar',
    threatLevel: 'High',
    description: 'Giant single eyeball socket bursting with 16 razor tendrils that wrap around camera lens.',
    visualEffect: 'Pulsating red sclera with 16 writhing tendrils extending across camera space.',
  },
  {
    type: 'INK_SLUDGE',
    name: 'Abyssal Sludge Leviathan',
    floor: 3,
    style: 'ink_drown',
    styleLabel: 'Abyssal Ink Drown',
    audioStinger: 'Gurgling drowning water & viscous splash',
    threatLevel: 'High',
    description: 'Engulfs player in viscous pitch-black entity sludge with reaching slimy claws.',
    visualEffect: 'Dark ink floods screen with green glowing sludge eyes and drowning bubble particles.',
  },
  {
    type: 'BLIND_STALKER',
    name: 'Obsidian Spiked Gargoyle',
    floor: 4,
    style: 'gargoyle_crush',
    styleLabel: 'Gargoyle Stone Crush',
    audioStinger: 'Crushing stone impact & glass shatter',
    threatLevel: 'High',
    description: 'Massive heavy stone gargoyle hands reaching out to crush the camera viewport.',
    visualEffect: 'Spiked gargoyle horns and glowing yellow eyes smashing into view.',
  },
  {
    type: 'SIGHTLESS_SCREAMER',
    name: 'Screaming Void Phantom',
    floor: 5,
    style: 'screamer_vortex',
    styleLabel: 'Screamer Sonic Vortex',
    audioStinger: 'Piercing 120dB ultrasonic shriek',
    threatLevel: 'Extremely High',
    description: 'Distorted jaw opening to 180 degrees emitting red sonic shockwave rings.',
    visualEffect: 'Crimson sonic shockwave rings expanding outwards with high-frequency jitter.',
  },
  {
    type: 'SHADE_OF_DARKNESS',
    name: 'Singularity Anomaly',
    floor: 6,
    style: 'void_orb',
    styleLabel: 'Gravity Hole Void Arc',
    audioStinger: 'Imploding black hole vacuum hum & lightning snap',
    threatLevel: 'Extremely High',
    description: 'Black hole gravity well sucking dark energy inward with violet lightning arcs.',
    visualEffect: 'Central obsidian orb with electric violet arcs striking outward.',
  },
  {
    type: 'PULSE_BANSHEE',
    name: 'EMP Cyber Banshee',
    floor: 7,
    style: 'cyan_glitch',
    styleLabel: 'Cyan Matrix EMP Pulse',
    audioStinger: 'High-voltage electric discharge & glitch hum',
    threatLevel: 'Extremely High',
    description: 'High-frequency electric EMP discharge blinding player HUD elements.',
    visualEffect: 'Hyper-flashing cyan matrix corrupt text with high-voltage screen noise.',
  },
  {
    type: 'CRAWLING_WRAITH',
    name: 'Six-Legged Nightmare Crawler',
    floor: 8,
    style: 'spider_swarm',
    styleLabel: 'Arachnid Skitter Swarm',
    audioStinger: 'Visceral skittering footsteps & chattering mandibles',
    threatLevel: 'Extremely High',
    description: 'Multi-legged arachnid skittering rapidly directly onto camera lens with green fangs.',
    visualEffect: 'Lime-green fangs with 8 twitching arachnid legs wrapping around viewport.',
  },
  {
    type: 'MIRAGE_DOPPELGANGER',
    name: 'Shattered Mirror Doppelganger',
    floor: 9,
    style: 'mirror_split',
    styleLabel: 'Tripled Mirror Reflection',
    audioStinger: 'Fractured glass echo & reversed voice',
    threatLevel: 'Extremely High',
    description: 'Splits player perspective into 3 mirrored clone reflections before striking.',
    visualEffect: 'Tripled blue mirror clone silhouettes distorting perspective.',
  },
  {
    type: 'PHANTOM_COLLECTOR',
    name: 'Cage-Lantern Warden',
    floor: 10,
    style: 'lantern_reaper',
    styleLabel: 'Indigo Spectral Lantern',
    audioStinger: 'Chime bells & ethereal ghostly wail',
    threatLevel: 'Lethal',
    description: 'Cloaked skeletal warden opening an indigo lantern bursting with indigo spectral fire.',
    visualEffect: 'Glowing indigo flame orb pulsating with floating skeletal hands.',
  },
  {
    type: 'HOLLOW_WARDEN',
    name: 'Infernal Furnace Executioner',
    floor: 11,
    style: 'furnace_ember',
    styleLabel: 'Furnace Ember Core',
    audioStinger: 'Roaring industrial furnace & clanking iron chains',
    threatLevel: 'Lethal',
    description: 'Hollow ribcage bursting open to incinerate view with molten red embers.',
    visualEffect: 'Glowing orange furnace grate with burning molten embers flying toward screen.',
  },
  {
    type: 'WEEPING_EXECUTIONER',
    name: 'Weeping Porcelain Reaper',
    floor: 12,
    style: 'scythe_guillotine',
    styleLabel: 'Executioner Blood Scythe',
    audioStinger: 'Whistling blade swing & flesh impact',
    threatLevel: 'Lethal',
    description: 'Towering executioner bringing down a blood-soaked scythe vertically across view.',
    visualEffect: 'Massive red scythe arc slicing vertically with blood spray.',
  },
  {
    type: 'BLOOD_SIREN',
    name: 'Razor-Horned Blood Siren',
    floor: 13,
    style: 'blood_burst',
    styleLabel: 'Scarlet Blood Explosion',
    audioStinger: 'Eerie siren & crimson burst',
    threatLevel: 'Lethal',
    description: 'Explodes into a scarlet blood mist shroud drowning screen in crimson.',
    visualEffect: 'Screen drenched in deep crimson blood splatters with pulsing red background.',
  },
  {
    type: 'VOID_CRAWLER',
    name: 'Eldritch Void Centipede',
    floor: 14,
    style: 'void_pounce',
    styleLabel: 'Ceiling Void Pounce',
    audioStinger: 'Heavy drop impact & claw tearing',
    threatLevel: 'Lethal',
    description: 'Pounces directly from dark ceiling above with obsidian pincers and purple eyes.',
    visualEffect: 'Pitch-black shadow pouncing down with glowing violet eye sockets.',
  },
  {
    type: 'OBSCURED_PHANTOM',
    name: 'Eclipse Shadow Spectre',
    floor: 15,
    style: 'camo_glitch',
    styleLabel: 'Active Camo Shimmer',
    audioStinger: 'Radio static crescendo & sudden roar',
    threatLevel: 'Lethal',
    description: 'Invisibility camouflage shimmers into a hyper-detailed dark demon silhouette.',
    visualEffect: 'Fuchsia active camouflage shimmer flickering rapidly into view.',
  },
  {
    type: 'TORMENTED_MAIDEN',
    name: 'Chain-Bound Tormented Wraith',
    floor: 16,
    style: 'maiden_wail',
    styleLabel: 'Tormented Maiden Wail',
    audioStinger: 'Distorted wailing scream & chain rattle',
    threatLevel: 'Lethal',
    description: 'Floating spirit in burial rags wailing in agony with ethereal floating chains.',
    visualEffect: 'Glowing pink maiden silhouette shrieking with floating spectral chains.',
  },
  {
    type: 'SOUL_REAPER',
    name: 'Frost-Scythe Soul Archon',
    floor: 17,
    style: 'frost_reaper',
    styleLabel: 'Abyssal Frost Scythe',
    audioStinger: 'Freezing ice crack & soul drain chime',
    threatLevel: 'Lethal',
    description: 'Spreads freezing blue frost across lens as skeletal reaper harvests soul.',
    visualEffect: 'Ice blue frost spreading across screen glass with cold blue reaper orb.',
  },
  {
    type: 'SHADOW_MIRROR',
    name: 'Obsidian Mirror Shadow',
    floor: 18,
    style: 'mirror_shatter',
    styleLabel: 'Shadow Glass Shatter',
    audioStinger: 'Catastrophic glass mirror shatter',
    threatLevel: 'Lethal',
    description: 'Reflects player dark mirror image before shattering screen into 100 glass shards.',
    visualEffect: 'Sky blue fractured glass radial lines shattering across viewport.',
  },
  {
    type: 'ABYSSAL_STALKER',
    name: 'Bioluminescent Abyssal Horror',
    floor: 19,
    style: 'deep_angler',
    styleLabel: 'Deep Sea Angler Lure',
    audioStinger: 'Deep underwater roar & needle bite',
    threatLevel: 'Apex',
    description: 'Serpentine deep-sea angler leviathan flashing green lure bulb before snapping needle jaws.',
    visualEffect: 'Deep teal scaled head with flashing emerald green lure bulb and needle teeth.',
  },
  {
    type: 'DREAD_LURKER',
    name: 'Dread Horned Incubus',
    floor: 20,
    style: 'horned_maul',
    styleLabel: 'Horned Beast Maul',
    audioStinger: 'Heavy monster roar & barricade smash',
    threatLevel: 'Apex',
    description: 'Colossal horned shadow beast thrashing screen with amber eyes and spiked pauldrons.',
    visualEffect: 'Amber horned skull thrashing forward with spiked shoulder pauldrons.',
  },
  {
    type: 'NIGHTMARE_BANSHEE',
    name: 'Hellfire Ember Demon',
    floor: 21,
    style: 'hellfire_banshee',
    styleLabel: 'Dual Hellfire Flame Rings',
    audioStinger: 'Infernal fire roar & shrieking souls',
    threatLevel: 'Apex',
    description: 'Crimson burning ember demon shrieking within dual spinning fiery flame rings.',
    visualEffect: 'Spinning dual orange/red fire rings incinerating screen.',
  },
  {
    type: 'APEX_NIGHTMARE',
    name: 'The Apex Eldritch Overseer',
    floor: 22,
    style: 'apex_void_core',
    styleLabel: 'Apex Void Core Obliteration',
    audioStinger: 'Cataclysmic void energy blast & evil laugh',
    threatLevel: 'Apex',
    description: 'The ultimate boss jumpscare combining 3 orbiting void eyes, dark crown, and blood lightning.',
    visualEffect: 'Triple orbiting rose void eyes with dark crown and red void lightning blast.',
  },
  {
    type: 'THROWN_INTO_VOID',
    name: 'Void Thrower',
    floor: 23,
    style: 'throw_void',
    styleLabel: 'Thrown into the Void',
    audioStinger: 'Heavy thud, neck snap, woosh',
    threatLevel: 'Apex',
    description: 'Throws a body aside, snaps its head toward you, grabs the camera, and throws you into the dark void.',
    visualEffect: 'Entity animation of throwing, snapping head, grabbing camera, spinning and shrinking into blackness.',
  },
  {
    type: 'FLICKER_PURSUER',
    name: 'Flicker Pursuer',
    floor: 24,
    style: 'flicker_pursuit',
    styleLabel: 'Flicker Pursuit',
    audioStinger: 'Flickering electricity, sudden loud scream',
    threatLevel: 'High',
    description: 'Appears far down a blank hallway. The lights flicker on and off as it rapidly approaches before jumpscaring you.',
    visualEffect: 'Hallway with flickering lights; monster gets closer and jitters during flickers before a massive lunge.',
  },
  {
    type: 'WEEPING_ANGEL_LIGHTS',
    name: 'The Approaching Shadow',
    floor: 25,
    style: 'weeping_angel_lights',
    styleLabel: 'Approaching Shadow',
    audioStinger: 'Light switch clicks, heavy footsteps, bass drop',
    threatLevel: 'High',
    description: 'The lights turn off and on. Each time the lights turn on, it is closer. When it disappears, the next light turn-on is the jumpscare.',
    visualEffect: 'Hallway lights turning off/on. Monster scale/position changes incrementally while lights are off, ending in a jumpscare.',
  },
  {
    type: 'FROST_SPECIMEN',
    name: 'Cryogenic Specimen-8X',
    floor: 23,
    style: 'spectral_skull',
    styleLabel: 'Spectral Cryo-Skull',
    audioStinger: 'Crackling ice freezing, glass shattering, frost whisper',
    threatLevel: 'High',
    description: 'A frozen sub-zero specimen breaking out of deep cryogenic slumber with jagged ice spikes.',
    visualEffect: 'Translucent turquoise-blue glowing skull with freezing breath and ice-shattering overlay effects.',
  },
  {
    type: 'ROT_SHADOW',
    name: 'The Overgrown Choker',
    floor: 24,
    style: 'shadow_tendrils',
    styleLabel: 'Overgrown Shadow Tendrils',
    audioStinger: 'Ripping vines, deep organic wood cracking, wet snap',
    threatLevel: 'High',
    description: 'Parasitic decay vines breaking through floorboards and wrapping aggressively around your face.',
    visualEffect: 'Dozens of fast writhing green and black tendrils growing and squeezing screen with bright emerald eyes.',
  },
  {
    type: 'PHANTASM_BELL',
    name: 'Ethereal Bell Cathedral Wraith',
    floor: 25,
    style: 'abyssal_reaper',
    styleLabel: 'Phantasmagoric Abyssal Reaper',
    audioStinger: 'Distant tolling cathedral bells, ghostly choir vocal, scythe slice',
    threatLevel: 'Lethal',
    description: 'Summoned by unearthly bells, this floating skeletal reaper delivers swift, reality-bending scythe cuts.',
    visualEffect: 'Cloaked skeletal phantom lunging with giant horizontal purple blade slashes that shred the camera display.',
  },
  {
    type: 'LAVA_GOLIATH',
    name: 'Thermal core Fire Giant',
    floor: 26,
    style: 'flesh_maw',
    styleLabel: 'Concentric Lava Maw',
    audioStinger: 'Volcanic magma bubbles, explosive steam blast, roaring furnace',
    threatLevel: 'Lethal',
    description: 'A towering sulfur titan with nested, spinning rows of searing-hot stone fangs.',
    visualEffect: 'Gigantic dark molten mouth with dual concentric ring fangs rotating in opposite directions on a fiery background.',
  },
  {
    type: 'CLOCKWORK_WATCHER',
    name: 'Ticking Brass Automaton',
    floor: 27,
    style: 'static_glitch_entity',
    styleLabel: 'Ticking Static Watcher',
    audioStinger: 'Rhythmic mechanical ticks, high-frequency radar static beep',
    threatLevel: 'Lethal',
    description: 'A haunted mechanical puppet constructed of ancient copper, steel gears, and analog screens.',
    visualEffect: 'CRT monitor frame showing high-speed electronic glitches, blue matrix grid lines, and bright red targeting reticles.',
  },
];

export const JumpscareIndexModal: React.FC<JumpscareIndexModalProps> = ({
  isOpen,
  onClose,
  onPreviewJumpscare,
}) => {
  const [selectedEntry, setSelectedEntry] = useState<JumpscareEntry>(JUMPSCARE_INDEX[0]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md font-sans text-[#d2c8b0] select-none">
      <div className="relative w-full max-w-4xl bg-[#090807] border border-red-900/60 rounded-sm shadow-[0_0_60px_rgba(185,28,28,0.25)] overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-5 border-b border-red-950 bg-[#120f0d]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-950/80 border border-red-800/60 rounded-sm flex items-center justify-center shadow-[0_0_15px_rgba(220,38,38,0.3)]">
              <Skull className="w-5 h-5 text-red-500 animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold font-mono tracking-widest text-red-500 uppercase">
                JUMPSCARE INDEX (25 ENTITIES)
              </h2>
              <p className="text-xs text-[#d2c8b0]/60 font-serif italic">
                Archive of subterranean stalker jumpscare profiles, visual effects & preview simulations.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              horrorAudio.playButtonClick();
              onClose();
            }}
            className="p-2 text-[#d2c8b0]/60 hover:text-red-400 hover:bg-red-950/40 rounded-sm transition border border-transparent hover:border-red-900/40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Layout */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          
          {/* Left Column: Entity List */}
          <div className="md:col-span-5 border-r border-red-950/80 bg-[#0c0a08] overflow-y-auto p-3 space-y-1.5 custom-scrollbar max-h-[300px] md:max-h-none">
            {JUMPSCARE_INDEX.map((entry) => {
              const isSelected = selectedEntry.type === entry.type;
              return (
                <button
                  key={entry.type}
                  onClick={() => {
                    horrorAudio.playButtonClick();
                    setSelectedEntry(entry);
                  }}
                  className={`w-full text-left p-2.5 rounded-sm border transition flex items-center justify-between ${
                    isSelected
                      ? 'bg-red-950/60 border-red-600/80 text-red-200 shadow-[0_0_15px_rgba(220,38,38,0.2)]'
                      : 'bg-[#14100d]/60 hover:bg-[#1c1713] border-red-950/40 text-[#d2c8b0]/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-black/60 border border-red-900/40 text-amber-400 rounded-xs">
                      F{entry.floor}
                    </span>
                    <span className="text-xs font-bold font-sans tracking-wide truncate">
                      {entry.name}
                    </span>
                  </div>

                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-red-950/80 text-red-400 border border-red-900/40 rounded-xs">
                    {entry.threatLevel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Column: Selected Entry Detail */}
          <div className="md:col-span-7 p-5 bg-[#090807] overflow-y-auto space-y-5 flex flex-col justify-between">
            
            <div className="space-y-4">
              {/* Header Badge */}
              <div className="flex items-center justify-between border-b border-red-950 pb-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-red-500/80">
                    Floor {selectedEntry.floor} Entity Profile
                  </div>
                  <h3 className="text-2xl font-black font-mono tracking-wider text-red-400 uppercase">
                    {selectedEntry.name}
                  </h3>
                </div>

                <div className="text-right">
                  <span className="inline-block text-xs font-mono font-bold uppercase px-3 py-1 bg-red-950 border border-red-700 text-red-300 rounded-sm">
                    Threat: {selectedEntry.threatLevel}
                  </span>
                </div>
              </div>

              {/* Jumpscare Profile Cards */}
              <div className="grid grid-cols-1 gap-3 text-xs">
                
                <div className="bg-[#120f0d] border border-red-950/80 p-3 rounded-sm space-y-1">
                  <div className="flex items-center gap-2 text-amber-400 font-mono font-bold uppercase text-[11px]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Jumpscare Profile Category
                  </div>
                  <p className="text-[#d2c8b0] font-sans font-medium text-sm">
                    {selectedEntry.styleLabel}
                  </p>
                </div>

                <div className="bg-[#120f0d] border border-red-950/80 p-3 rounded-sm space-y-1">
                  <div className="flex items-center gap-2 text-rose-400 font-mono font-bold uppercase text-[11px]">
                    <Zap className="w-3.5 h-3.5" />
                    Audio Cue & Stinger
                  </div>
                  <p className="text-[#d2c8b0]/90 font-mono text-xs">
                    {selectedEntry.audioStinger}
                  </p>
                </div>

                <div className="bg-[#120f0d] border border-red-950/80 p-3 rounded-sm space-y-1">
                  <div className="flex items-center gap-2 text-red-400 font-mono font-bold uppercase text-[11px]">
                    <Eye className="w-3.5 h-3.5" />
                    Visual Canvas Effect
                  </div>
                  <p className="text-[#d2c8b0]/80 font-serif italic leading-relaxed">
                    {selectedEntry.visualEffect}
                  </p>
                </div>

                <div className="bg-[#120f0d] border border-red-950/80 p-3 rounded-sm space-y-1">
                  <div className="flex items-center gap-2 text-sky-400 font-mono font-bold uppercase text-[11px]">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Entity Attack Lore
                  </div>
                  <p className="text-[#d2c8b0]/80 leading-relaxed font-sans">
                    {selectedEntry.description}
                  </p>
                </div>

              </div>
            </div>

            {/* Preview Simulation Button */}
            {onPreviewJumpscare && (
              <div className="pt-3 border-t border-red-950">
                <button
                  onClick={() => {
                    horrorAudio.playButtonClick();
                    onPreviewJumpscare(selectedEntry.type, selectedEntry.name);
                  }}
                  className="w-full bg-red-900 hover:bg-red-800 text-red-100 font-mono font-bold text-xs uppercase tracking-widest py-3 px-4 rounded-sm border border-red-600 shadow-[0_0_20px_rgba(220,38,38,0.4)] flex items-center justify-center gap-2 transition"
                >
                  <Play className="w-4 h-4 text-amber-300 fill-amber-300" />
                  Test Preview Jumpscare ({selectedEntry.name})
                </button>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};

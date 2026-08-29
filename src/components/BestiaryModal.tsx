import React, { useState } from 'react';
import { MonsterType } from '../types';
import { BookOpen, ShieldAlert, Zap, Eye, X, ChevronRight, Skull } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';
import { Entity3DPreview } from './Entity3DPreview';

interface BestiaryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface EntityInfo {
  type: MonsterType;
  name: string;
  floor: number;
  threatLevel: 'Low' | 'Medium' | 'High' | 'Extremely High' | 'Lethal' | 'Apex';
  appearance: string;
  behavior: string;
  strengths: string[];
  weaknesses: string[];
  countermeasure: string;
  iconColor: string;
  floorBadgeColor: string;
}

const ENTITIES_LOG: EntityInfo[] = [
  {
    type: 'OCULUS_CHASER',
    name: 'Oculus Chaser',
    floor: 1,
    threatLevel: 'Apex',
    appearance: 'Grotesque stalker with a giant central staring Oculus Eye face, razor fang jaw frame, and 6 writhing fiery red back tentacles.',
    behavior: 'Relentlessly pursues players down corridors. Locks its central optic beam onto survivors and accelerates during panic.',
    strengths: ['High pursuit acceleration', 'Fiery back tentacles sweep hallway corners', 'Emits intense red panic illumination'],
    weaknesses: ['Double-Barreled Shotgun blasts recoil it back +8 meters', 'Temporarily stunned by EMP grenades'],
    countermeasure: 'Equip the Shotgun or Flare Gun to blast it back, then break line-of-sight around 90-degree corridor bends.',
    iconColor: 'text-red-500',
    floorBadgeColor: 'bg-red-950/80 border-red-500/50 text-red-300',
  },
  {
    type: 'INK_SLUDGE',
    name: 'Ink Sludge Leviathan',
    floor: 2,
    threatLevel: 'High',
    appearance: 'Liquid pitch-black pool lake with 5 rising sludge Leviathan tendrils and glowing purple eye orbs.',
    behavior: 'Coalesces in dark corridor floor sections. Creates sticky inky sludge that severely bogs down player movement speed.',
    strengths: ['Bogs down player sprint speed by 60%', 'Spawns sub-entity claw tendrils from floor breaches'],
    weaknesses: ['Dissipates when hit with Shotgun blasts or Magnesium Flares', 'Bypassed by jumping over pools [Space]'],
    countermeasure: 'Press [SPACE] to jump over sticky ink pools or blast them with the shotgun before stepping in.',
    iconColor: 'text-purple-400',
    floorBadgeColor: 'bg-purple-950/80 border-purple-500/50 text-purple-300',
  },
  {
    type: 'SILENT_LURKER',
    name: 'Silent Lurker',
    floor: 1,
    threatLevel: 'Low',
    appearance: 'Tall, multi-eyed shadow silhouette that glides without making footstep audio.',
    behavior: 'Stalks silently behind you. Gradually accelerates when you turn your back.',
    strengths: ['Emits zero footstep audio', 'Accelerates out of player line of sight', 'Drains sanity in darkness'],
    weaknesses: ['Freezes completely when stared at directly with a lit flashlight beam', 'Cannot cross Sacred Aura Ward'],
    countermeasure: 'Turn around and shine your lantern beam directly into its glowing eyes to freeze it in place.',
    iconColor: 'text-cyan-400',
    floorBadgeColor: 'bg-cyan-950/80 border-cyan-500/50 text-cyan-300',
  },
  {
    type: 'BLIND_STALKER',
    name: 'Blind Stalker',
    floor: 2,
    threatLevel: 'Medium',
    appearance: 'Hunched, stone-like statue with hollow ear cavities and cyan glowing eyes.',
    behavior: 'Completely blind statue. Remains stationary until it detects movement noise, then bursts into a chase!',
    strengths: ['Extremely fast burst chase speed', 'Unfazed by direct flashlight beams'],
    weaknesses: ['100% blind! Cannot detect players crouching [C] or standing completely still', 'Bypassed with stealth'],
    countermeasure: 'Press [C] to crouch-walk silently or stop moving completely whenever it is nearby.',
    iconColor: 'text-emerald-400',
    floorBadgeColor: 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300',
  },
  {
    type: 'SIGHTLESS_SCREAMER',
    name: 'Sightless Screamer',
    floor: 3,
    threatLevel: 'High',
    appearance: 'Fiery, ghost-like apparition that floats through unlit sectors.',
    behavior: 'Slow-stalks in pitch blackness. If hit by flashlight light, it emits an ear-splitting screech and enters an enraged frenzy!',
    strengths: ['Enraged hyper-chase speed when illuminated', 'Screech causes intense screen distortion and stress spikes'],
    weaknesses: ['Pacified in complete darkness or when player lantern is toggled OFF [F]', 'Slow and docile without light'],
    countermeasure: 'Press [F] to turn off your flashlight beam immediately if you spot its glowing eyes.',
    iconColor: 'text-amber-400',
    floorBadgeColor: 'bg-amber-950/80 border-amber-500/50 text-amber-300',
  },
  {
    type: 'SHADE_OF_DARKNESS',
    name: 'Shade of Darkness',
    floor: 4,
    threatLevel: 'High',
    appearance: 'Amorphous void entity that coalesces inside unlit corners and shadows.',
    behavior: 'Thrives in pitch darkness. Gains 2x speed and high opacity in dark sectors.',
    strengths: ['High speed and high damage drain in pitch black rooms', 'Resistant to basic light fixtures'],
    weaknesses: ['Instantly repelled by Sacred Silver Crosses or Incense warding', 'Retreats near active circuit lights'],
    countermeasure: 'Equip and use Sacred Crosses / Incense from your kit to invoke a 6-second repelling holy aura.',
    iconColor: 'text-purple-400',
    floorBadgeColor: 'bg-purple-950/80 border-purple-500/50 text-purple-300',
  },
  {
    type: 'PULSE_BANSHEE',
    name: 'Pulse Banshee',
    floor: 5,
    threatLevel: 'High',
    appearance: 'Ethereal floating maiden wrapped in crackling electromagnetic distortion.',
    behavior: 'Emits periodic electromagnetic pulses that flicker your flashlight and drain battery.',
    strengths: ['Periodically disables flashlight beam', 'High floating movement speed'],
    weaknesses: ['Distortion field reveals its exact position before it strikes', 'Vulnerable to Incense wards'],
    countermeasure: 'Keep your lighter lit [Key L] when flashlight flickers to maintain visibility.',
    iconColor: 'text-teal-400',
    floorBadgeColor: 'bg-teal-950/80 border-teal-500/50 text-teal-300',
  },
  {
    type: 'CRAWLING_WRAITH',
    name: 'Crawling Wraith',
    floor: 6,
    threatLevel: 'High',
    appearance: 'Unnatural multi-jointed spider form skittering rapidly along floorboards.',
    behavior: 'Skitters under doorframes and vents. Low profile makes it hard to detect in shadows.',
    strengths: ['Extremely low profile hard to spot', 'Fast skittering movement rate'],
    weaknesses: ['Glows faint green under direct lantern beam', 'Slowed down by lighted tiles'],
    countermeasure: 'Aim flashlight beam down toward floor level to detect and freeze its skittering approach.',
    iconColor: 'text-lime-400',
    floorBadgeColor: 'bg-lime-950/80 border-lime-500/50 text-lime-300',
  },
  {
    type: 'MIRAGE_DOPPELGANGER',
    name: 'Mirage Doppelganger',
    floor: 7,
    threatLevel: 'High',
    appearance: 'Twisted mirror reflection that mimics player form and creates phantom decoys.',
    behavior: 'Creates hallucinated phantom copies in hallways to confuse player escape routes.',
    strengths: ['Creates confusing phantom clones', 'Accelerates rapidly during panic'],
    weaknesses: ['Real entity casts a distinct shadow under light', 'Phantoms dissipate upon touch'],
    countermeasure: 'Focus light on shadows to distinguish the true doppelganger from illusion clones.',
    iconColor: 'text-sky-400',
    floorBadgeColor: 'bg-sky-950/80 border-sky-500/50 text-sky-300',
  },
  {
    type: 'PHANTOM_COLLECTOR',
    name: 'Phantom Collector',
    floor: 8,
    threatLevel: 'High',
    appearance: 'Tall cloaked skeletal warden carrying glowing key fragments and talismans.',
    behavior: 'Guards key objectives and exit doors. Becomes active when player picks up floor keys.',
    strengths: ['Knows exact location of floor keys', 'High physical damage on melee strike'],
    weaknesses: ['Moves slowly before key is picked up', 'Loses track if player crouches in rooms'],
    countermeasure: 'Plan your escape path before collecting floor key fragments.',
    iconColor: 'text-indigo-400',
    floorBadgeColor: 'bg-indigo-950/80 border-indigo-500/50 text-indigo-300',
  },
  {
    type: 'HOLLOW_WARDEN',
    name: 'Hollow Warden',
    floor: 9,
    threatLevel: 'Extremely High',
    appearance: 'Armored gargoyle shadow with hollow ribcage and burning crimson embers.',
    behavior: 'Relentless hallway patrol entity. Charges rapidly if it gets direct line of sight.',
    strengths: ['High defense armor', 'Devastating charge attack speed'],
    weaknesses: ['Cannot turn sharply around narrow corridor corners', 'Stunned by flashlights'],
    countermeasure: 'Dodge around sharp 90-degree corners to break its high-speed charge momentum.',
    iconColor: 'text-yellow-400',
    floorBadgeColor: 'bg-yellow-950/80 border-yellow-500/50 text-yellow-300',
  },
  {
    type: 'WEEPING_EXECUTIONER',
    floor: 10,
    name: 'Weeping Executioner',
    threatLevel: 'Extremely High',
    appearance: 'Towering executioner with blood-stained scythe and iron execution hood.',
    behavior: 'Emits distant weeping sounds. Freezes when looked at, but strikes with lethal power if reached.',
    strengths: ['Very high attack strike damage', 'Heavy intimidation stress aura'],
    weaknesses: ['Maintains static freeze state while under direct player eye contact'],
    countermeasure: 'Keep line of sight locked onto it while slowly backing away to safety.',
    iconColor: 'text-orange-400',
    floorBadgeColor: 'bg-orange-950/80 border-orange-500/50 text-orange-300',
  },
  {
    type: 'BLOOD_SIREN',
    floor: 11,
    name: 'Blood Siren',
    threatLevel: 'Extremely High',
    appearance: 'Scarlet glowing phantom shrouded in bloody mist and ringing distress tones.',
    behavior: 'Lures players with fake distress calls. Direct flashlight beams cause blood frenzy.',
    strengths: ['Lures player towards ambush zones', 'High blood frenzy speed'],
    weaknesses: ['Blood mist glows bright scarlet in dark corridors giving early warning'],
    countermeasure: 'Avoid running towards unknown audio sounds in dark sectors.',
    iconColor: 'text-rose-400',
    floorBadgeColor: 'bg-rose-950/80 border-rose-500/50 text-rose-300',
  },
  {
    type: 'VOID_CRAWLER',
    floor: 12,
    name: 'Void Crawler',
    threatLevel: 'Extremely High',
    appearance: 'Pitch-black shadowy arachnid creature with obsidian pincers and void eyes.',
    behavior: 'Crawls silently along ceilings and walls before pouncing on running players.',
    strengths: ['Wall and ceiling traversal capability', 'Ambush strike capability'],
    weaknesses: ['Crouching stealth completely bypasses its pounce detection radius'],
    countermeasure: 'Crouch-walk [C] whenever entering high ceiling chambers.',
    iconColor: 'text-violet-400',
    floorBadgeColor: 'bg-violet-950/80 border-violet-500/50 text-violet-300',
  },
  {
    type: 'OBSCURED_PHANTOM',
    floor: 13,
    name: 'Obscured Phantom',
    threatLevel: 'Lethal',
    appearance: 'Semi-transparent camouflaged shade that distorts light around its form.',
    behavior: 'Invisibly stalks corridors until within 5 meters, where its silhouette manifests.',
    strengths: ['Active optical camouflage invisibility', 'Rapid stealth closing speed'],
    weaknesses: ['Distorts static noise in radio audio as it gets close'],
    countermeasure: 'Listen closely to static noise intensity on your audio radar.',
    iconColor: 'text-fuchsia-400',
    floorBadgeColor: 'bg-fuchsia-950/80 border-fuchsia-500/50 text-fuchsia-300',
  },
  {
    type: 'TORMENTED_MAIDEN',
    floor: 14,
    name: 'Tormented Maiden',
    threatLevel: 'Lethal',
    appearance: 'Floating wailing spirit in tattered burial rags with glowing hollow sockets.',
    behavior: 'Rapidly drains sanity within an 8-meter radius while wailing in agony.',
    strengths: ['Area-of-effect sanity drain field', 'Fast floating pursuit speed'],
    weaknesses: ['Repelled immediately by Sacred Silver Crosses or lit Incense'],
    countermeasure: 'Activate Incense or Crosses to purge the area-of-effect aura field.',
    iconColor: 'text-pink-400',
    floorBadgeColor: 'bg-pink-950/80 border-pink-500/50 text-pink-300',
  },
  {
    type: 'SOUL_REAPER',
    floor: 15,
    name: 'Soul Reaper',
    threatLevel: 'Lethal',
    appearance: 'Skeletal grim reaper holding a ethereal scythe that radiates cold frost.',
    behavior: 'Relentless stalker entity that becomes faster as player health drops lower.',
    strengths: ['Increases speed as player receives damage', 'High melee execution power'],
    weaknesses: ['Slow when player is at full 100% health'],
    countermeasure: 'Use Medkits and Bandages immediately to maintain high health state.',
    iconColor: 'text-red-500',
    floorBadgeColor: 'bg-red-950/80 border-red-500/50 text-red-300',
  },
  {
    type: 'SHADOW_MIRROR',
    floor: 16,
    name: 'Shadow Mirror',
    threatLevel: 'Lethal',
    appearance: 'Glass-like dark reflection that teleports between mirror surfaces and shadows.',
    behavior: 'Teleports into unlit rooms ahead of the player to cut off escape routes.',
    strengths: ['Corridor shadow teleportation capability', 'Flanking tactics'],
    weaknesses: ['Cannot manifest inside rooms illuminated by active electric lighting'],
    countermeasure: 'Repair electrical junction boxes to keep key sectors illuminated.',
    iconColor: 'text-cyan-300',
    floorBadgeColor: 'bg-cyan-950/80 border-cyan-400/50 text-cyan-200',
  },
  {
    type: 'ABYSSAL_STALKER',
    floor: 19,
    name: 'Abyssal Stalker',
    threatLevel: 'Apex',
    appearance: 'Massive deep-sea angler leviathan with dark teal scaled torso, needle teeth, and glowing green lure bulb.',
    behavior: 'Apex subterranean predator. Stalks through deep floor sectors with ruthless precision.',
    strengths: ['Lethal physical damage', 'Extremely high tracking range'],
    weaknesses: ['Flashlight beams temporarily stun its eye sockets for 3 seconds'],
    countermeasure: 'Pulse flashlight beams to stun it while retreating to exit elevators.',
    iconColor: 'text-emerald-400',
    floorBadgeColor: 'bg-emerald-950/90 border-emerald-600/70 text-emerald-200',
  },
  {
    type: 'DREAD_LURKER',
    floor: 20,
    name: 'Dread Lurker',
    threatLevel: 'Apex',
    appearance: 'Colossal horned shadow beast with glowing amber eyes and spiked shoulder pauldrons.',
    behavior: 'Destroys wooden barricades and pursues sprinting players without mercy.',
    strengths: ['Destroys door barricades', 'Relentless pursuit AI'],
    weaknesses: ['Slow turn radius in narrow crossway intersections'],
    countermeasure: 'Utilize tight zigzag maze corridors to outmaneuver its large frame.',
    iconColor: 'text-amber-500',
    floorBadgeColor: 'bg-amber-950/90 border-amber-600/70 text-amber-200',
  },
  {
    type: 'NIGHTMARE_BANSHEE',
    floor: 21,
    name: 'Nightmare Banshee',
    threatLevel: 'Apex',
    appearance: 'Crimson burning ember demon surrounded by dual spinning fiery flame rings.',
    behavior: 'Shrieks continuously while hunting, causing screen tremors and disorientation.',
    strengths: ['Causes intense screen shake and disorientation', 'Frenzy speed'],
    weaknesses: ['Vulnerable to Sacred Aura Ward repelling fields'],
    countermeasure: 'Deploy Holy Crosses to create a safe zone during its shrieking frenzy.',
    iconColor: 'text-orange-500',
    floorBadgeColor: 'bg-orange-950/90 border-orange-600/70 text-orange-200',
  },
  {
    type: 'APEX_NIGHTMARE',
    floor: 22,
    name: 'Apex Nightmare (Floor 22 Final Boss)',
    threatLevel: 'Apex',
    appearance: 'The ultimate manifestation of subterranean dark energy with 3 orbiting eye-orbs and dark spiked crown.',
    behavior: 'The final boss entity of Floor 22. Combines all nightmare traits into one entity!',
    strengths: ['Maximum chase speed', 'Extremely high damage output', 'Immune to basic light'],
    weaknesses: ['Double-Barreled Shotgun blasts recoil it back +10 meters', 'Sacred Relics and active exit portal warding'],
    countermeasure: 'Collect all sacred floor seals, blast it back with the Shotgun, and reach the final descent gate to seal the breach forever!',
    iconColor: 'text-rose-400 drop-shadow-[0_0_15px_#f43f5e]',
    floorBadgeColor: 'bg-rose-950/90 border-rose-500/80 text-rose-200',
  },
];

export const BestiaryModal: React.FC<BestiaryModalProps> = ({ isOpen, onClose }) => {
  const [selectedEntity, setSelectedEntity] = useState<EntityInfo>(ENTITIES_LOG[0]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/95 backdrop-blur-md p-4 select-none font-serif text-[#d2c8b0]">
      <div className="max-w-3xl w-full bg-[#080605] border border-[#d2c8b0]/25 rounded-sm p-6 md:p-8 shadow-[0_0_90px_rgba(0,0,0,0.95)] relative space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d2c8b0]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-500" />
            <div>
              <h2 className="text-base font-bold font-sans tracking-[0.2em] uppercase text-[#d2c8b0]">
                ENTITY FIELD GUIDE & THREAT LOG
              </h2>
              <p className="text-[11px] text-[#d2c8b0]/50 font-serif italic">
                Subterranean threat analysis, behavioral patterns, strengths, and survival countermeasures.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              horrorAudio.playNoteOpen();
              onClose();
            }}
            className="p-1.5 rounded-sm bg-[#1a1510] text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:bg-[#28211a] border border-[#d2c8b0]/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Layout: Sidebar Entity Tabs & Detail View */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Entity Selector Tabs */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-sans tracking-[0.25em] text-[#d2c8b0]/40 font-semibold">
              Identified Entities
            </label>
            <div className="space-y-2 max-h-[62vh] overflow-y-auto pr-1 custom-scrollbar">
              {ENTITIES_LOG.map((entity) => {
                const isSelected = selectedEntity.type === entity.type;

                return (
                  <button
                    key={entity.type}
                    onClick={() => {
                      horrorAudio.playItemInteract();
                      setSelectedEntity(entity);
                    }}
                    className={`w-full p-2.5 rounded-sm border text-left transition flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#1a1510] border-[#d2c8b0] text-[#d2c8b0] shadow-[0_0_15px_rgba(210,200,176,0.1)]'
                        : 'bg-[#120e0a] border-[#d2c8b0]/15 text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:border-[#d2c8b0]/30'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Skull className={`w-4 h-4 shrink-0 ${entity.iconColor}`} />
                      <div>
                        <div className="text-xs font-bold font-sans tracking-wider uppercase flex items-center gap-1.5">
                          {entity.name}
                          <span className={`text-[8px] font-mono px-1 py-0.2 rounded border ${entity.floorBadgeColor}`}>
                            F{entity.floor}
                          </span>
                        </div>
                        <div className="text-[9px] font-mono opacity-50">{entity.threatLevel} Threat</div>
                      </div>
                    </div>
                    <ChevronRight className={`w-4 h-4 shrink-0 transition ${isSelected ? 'text-amber-500 translate-x-0.5' : 'opacity-30'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Entity Detailed File */}
          <div className="md:col-span-2 bg-[#0d0a07] border border-[#d2c8b0]/15 p-5 rounded-sm space-y-4">
            {/* Title & Badge */}
            <div className="flex items-center justify-between border-b border-[#d2c8b0]/10 pb-3">
              <div>
                <h3 className="text-lg font-bold font-sans tracking-wider uppercase text-[#d2c8b0] flex items-center gap-2">
                  <Skull className={`w-5 h-5 ${selectedEntity.iconColor}`} />
                  {selectedEntity.name}
                </h3>
                <span className="text-[10px] font-mono text-[#d2c8b0]/50 uppercase tracking-widest">
                  Class: Shadow Entity • Type: {selectedEntity.type}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm border ${selectedEntity.floorBadgeColor}`}>
                  Floor {selectedEntity.floor}
                </span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-[#8b0000]/20 border border-[#8b0000]/60 text-red-400 px-2.5 py-0.5 rounded-sm">
                  {selectedEntity.threatLevel}
                </span>
              </div>
            </div>

            {/* 3D Model Inspection & Jumpscare Simulator */}
            <Entity3DPreview key={selectedEntity.type} type={selectedEntity.type} name={selectedEntity.name} />

            {/* Appearance & Behavior */}
            <div className="space-y-2 text-xs leading-relaxed font-serif">
              <div>
                <span className="font-bold text-[#d2c8b0] font-sans text-[11px] uppercase tracking-wider block mb-0.5">
                  Visual Appearance:
                </span>
                <p className="text-[#d2c8b0]/70 italic bg-[#15100b] p-2.5 rounded-sm border border-[#d2c8b0]/10">
                  "{selectedEntity.appearance}"
                </p>
              </div>
              <div>
                <span className="font-bold text-[#d2c8b0] font-sans text-[11px] uppercase tracking-wider block mb-0.5">
                  Behavior & Chase Style:
                </span>
                <p className="text-[#d2c8b0]/80 bg-[#15100b] p-2.5 rounded-sm border border-[#d2c8b0]/10">
                  {selectedEntity.behavior}
                </p>
              </div>
            </div>

            {/* Strengths & Weaknesses Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              {/* Strengths */}
              <div className="bg-[#180b0b] border border-red-900/40 p-3 rounded-sm space-y-1.5">
                <div className="text-red-400 font-bold font-sans text-[10px] uppercase tracking-widest flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                  Entity Strengths
                </div>
                <ul className="space-y-1 text-[11px] text-[#d2c8b0]/70 list-disc list-inside font-serif">
                  {selectedEntity.strengths.map((str, idx) => (
                    <li key={idx}>{str}</li>
                  ))}
                </ul>
              </div>

              {/* Weaknesses */}
              <div className="bg-[#0b1812] border border-emerald-900/40 p-3 rounded-sm space-y-1.5">
                <div className="text-emerald-400 font-bold font-sans text-[10px] uppercase tracking-widest flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  Known Weaknesses
                </div>
                <ul className="space-y-1 text-[11px] text-[#d2c8b0]/70 list-disc list-inside font-serif">
                  {selectedEntity.weaknesses.map((wk, idx) => (
                    <li key={idx}>{wk}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Recommended Countermeasure */}
            <div className="bg-[#1a1510] border border-amber-500/30 p-3 rounded-sm text-xs space-y-1">
              <span className="text-amber-400 font-bold font-sans text-[10px] uppercase tracking-widest flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                Optimal Survival Countermeasure
              </span>
              <p className="text-[#d2c8b0]/90 font-serif italic text-[11px] leading-relaxed">
                {selectedEntity.countermeasure}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-2 border-t border-[#d2c8b0]/10">
          <button
            onClick={() => {
              horrorAudio.playNoteOpen();
              onClose();
            }}
            className="bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0] font-sans font-semibold text-xs tracking-[0.2em] uppercase py-2.5 px-6 rounded-sm border border-[#d2c8b0]/20 transition"
          >
            Close Field Guide
          </button>
        </div>
      </div>
    </div>
  );
};

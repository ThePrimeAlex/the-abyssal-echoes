import React, { useState } from 'react';
import { Package, Flashlight, Battery, Heart, Shield, Flame, Key, Radio, Sparkles, X, ChevronRight, Eye, Crosshair, Cpu, Zap, Activity, ShieldAlert, Sun, Terminal } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface ItemIndexModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ItemEntry {
  id: string;
  name: string;
  category: 'EQUIPMENT' | 'CONSUMABLE' | 'SACRED' | 'KEY_TOOL';
  icon: React.ReactNode;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Legendary';
  description: string;
  usageTip: string;
}

export const ItemIndexModal: React.FC<ItemIndexModalProps> = ({ isOpen, onClose }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  if (!isOpen) return null;

  const items: ItemEntry[] = [
    {
      id: 'binary_decoder',
      name: 'Binary Cipher Key Analyzer',
      category: 'KEY_TOOL',
      icon: <Terminal className="w-5 h-5 text-emerald-400" />,
      rarity: 'Legendary',
      description: '8-Bit subterranean frequency analyzer used to decrypt binary matrix hex registers (0xB5 / 0xB3) on secret wall panels.',
      usageTip: 'Inspect illusory walls or secret masonry breaches to decrypt register bitmasks and reveal hidden armory vaults.',
    },
    {
      id: 'shotgun_ammo',
      name: '12-Gauge Shell Box',
      category: 'CONSUMABLE',
      icon: <Crosshair className="w-5 h-5 text-amber-500" />,
      rarity: 'Rare',
      description: 'Heavy lead pellet box containing 4 extra blast rounds for the Double-Barreled Shotgun.',
      usageTip: 'Collects automatically into shotgun ammo reserve when looting secret armory crates or safe room lockers.',
    },
    {
      id: 'sanctuary_talisman',
      name: 'Emerald Sanctuary Seal',
      category: 'SACRED',
      icon: <Sparkles className="w-5 h-5 text-emerald-400" />,
      rarity: 'Rare',
      description: 'Ancient glowing emerald talisman radiating a protective holy sanctuary field.',
      usageTip: 'Guarantees absolute safety inside Green Safe Rooms and repels all stalker entities on adjacent corridor tiles.',
    },
    {
      id: 'shotgun',
      name: 'Double-Barreled Shotgun',
      category: 'EQUIPMENT',
      icon: <Crosshair className="w-5 h-5 text-red-500" />,
      rarity: 'Legendary',
      description: 'Heavy 12-gauge subterranean break-action shotgun. Blasts dark entities with concentrated kinetic lead shells.',
      usageTip: 'Aim carefully and press [MOUSE CLICK / USE] when a monster approaches! Stuns and freezes the entity for 10 FULL SECONDS!',
    },
    {
      id: 'cyber_deck',
      name: 'Hacking Computer (Cyber Deck)',
      category: 'KEY_TOOL',
      icon: <Terminal className="w-5 h-5 text-cyan-400" />,
      rarity: 'Legendary',
      description: 'Portable military decryption terminal with automated bypass algorithm exploits.',
      usageTip: 'Use in inventory or near any floor terminal / fuse box. INSTANTLY hacks and completes the active floor objective and unlocks gates!',
    },
    {
      id: 'flare_gun',
      name: 'Emergency Flare Gun',
      category: 'EQUIPMENT',
      icon: <Flame className="w-5 h-5 text-orange-500" />,
      rarity: 'Rare',
      description: 'High-intensity magnesium flare launcher emitting 2,000 lumens of blinding red light.',
      usageTip: 'Fires a blazing flare down corridors. Burns away dark shadow entities and illuminates blackout sectors for 15s.',
    },
    {
      id: 'thermal_visor',
      name: 'Thermal Motion Goggles',
      category: 'EQUIPMENT',
      icon: <Eye className="w-5 h-5 text-[#38bdf8]" />,
      rarity: 'Rare',
      description: 'Military infrared goggles tracking heat signatures and shadow cold spots through solid walls.',
      usageTip: 'Equip to see glowing heat signatures of stalkers and loot crates through concrete walls.',
    },
    {
      id: 'adrenaline_shot',
      name: 'Adrenaline Auto-Injector',
      category: 'CONSUMABLE',
      icon: <Activity className="w-5 h-5 text-emerald-400" />,
      rarity: 'Uncommon',
      description: 'Epinephrine auto-injector designed for high-stress tactical extractions.',
      usageTip: 'Instantly restores +30 Health and boosts sprint movement speed by +100% for 12 seconds.',
    },
    {
      id: 'emp_grenade',
      name: 'EMP Stun Shockwave Grenade',
      category: 'CONSUMABLE',
      icon: <Zap className="w-5 h-5 text-yellow-400" />,
      rarity: 'Rare',
      description: 'Electromagnetic frequency pulse charge that short-circuits entity energy fields.',
      usageTip: 'Throw to trigger a blinding electromagnetic pulse that freezes all monsters on the floor for 6 seconds.',
    },
    {
      id: 'uv_flashlight',
      name: 'UV Light-Beam Cannon',
      category: 'EQUIPMENT',
      icon: <Sun className="w-5 h-5 text-purple-400" />,
      rarity: 'Uncommon',
      description: 'Ultra-violet spectrum lamp that burns spectral ghosts and reveals hidden blood runes on walls.',
      usageTip: 'Burns floating banshees and reveals hidden terminal passcodes on concrete walls.',
    },
    {
      id: 'motion_radar',
      name: 'Portable Motion Scanner',
      category: 'EQUIPMENT',
      icon: <Radio className="w-5 h-5 text-green-400" />,
      rarity: 'Uncommon',
      description: 'Acoustic motion radar sweeping a 20-meter perimeter around the survivor.',
      usageTip: 'Beeps with increasing frequency and display distance indicators when stalkers get close.',
    },
    {
      id: 'tactical_armor',
      name: 'Heavy Kevlar Vest',
      category: 'EQUIPMENT',
      icon: <ShieldAlert className="w-5 h-5 text-amber-400" />,
      rarity: 'Rare',
      description: 'Reinforced tactical body armor with carbon steel trauma plates.',
      usageTip: 'Absorbs 2 direct physical monster strikes before breaking, preventing instant death.',
    },
    {
      id: 'electro_taser',
      name: 'High-Voltage Electro-Taser',
      category: 'EQUIPMENT',
      icon: <Zap className="w-5 h-5 text-blue-400" />,
      rarity: 'Uncommon',
      description: 'Close-quarters stun baton delivering 50,000 volts of arc electricity.',
      usageTip: 'Knocks back approaching stalkers 4 meters and interrupts their chase sequence.',
    },
    {
      id: 'flashlight',
      name: 'High-Lumen Flashlight',
      category: 'EQUIPMENT',
      icon: <Flashlight className="w-5 h-5 text-amber-400" />,
      rarity: 'Common',
      description: 'Standard issue brass battery-powered flashlight. Emits a 60-degree light cone into pitch darkness.',
      usageTip: 'Press [F] to toggle. Beware: sightless screamers react violently to active light beams!',
    },
    {
      id: 'battery',
      name: 'Li-Ion Battery Cell',
      category: 'CONSUMABLE',
      icon: <Battery className="w-5 h-5 text-cyan-400" />,
      rarity: 'Common',
      description: 'Rechargeable power unit found inside crate lockers across subterranean corridors.',
      usageTip: 'Restores +35% battery charge to active lantern or flashlight.',
    },
    {
      id: 'medkit',
      name: 'Field Trauma Medkit',
      category: 'CONSUMABLE',
      icon: <Heart className="w-5 h-5 text-red-400" />,
      rarity: 'Uncommon',
      description: 'Emergency surgical kit containing gauze, antiseptic wipes, and adrenaline stimulants.',
      usageTip: 'Instantly restores +45 Health and stabilizes bleeding tremors.',
    },
    {
      id: 'sacred_cross',
      name: 'Sacred Silver Cross',
      category: 'SACRED',
      icon: <Shield className="w-5 h-5 text-emerald-400" />,
      rarity: 'Rare',
      description: 'Consecrated holy relic. Inscribes a protective aura barrier around the survivor.',
      usageTip: 'Hold or activate to unleash a 6-second holy flash repelling shadow stalkers and curing sanity loss.',
    },
    {
      id: 'incense',
      name: 'Purification Incense',
      category: 'SACRED',
      icon: <Flame className="w-5 h-5 text-purple-400" />,
      rarity: 'Rare',
      description: 'Fragrant resin stick that purges dark fog and pacifies nearby banshee screams.',
      usageTip: 'Ignite in narrow hallways to blind pursuing entities for 8 seconds.',
    },
    {
      id: 'master_keycard',
      name: 'Security Sector Keycard',
      category: 'KEY_TOOL',
      icon: <Key className="w-5 h-5 text-yellow-400" />,
      rarity: 'Legendary',
      description: 'Encrypted magnetic key card granting access to elevator control panels.',
      usageTip: 'Required on every floor to unlock the elevator exit staircase.',
    },
    {
      id: 'radio_scanner',
      name: 'EMF Signal Radar',
      category: 'EQUIPMENT',
      icon: <Radio className="w-5 h-5 text-emerald-300" />,
      rarity: 'Uncommon',
      description: 'Portable electromagnetic frequency monitor that chirps louder when stalkers approach.',
      usageTip: 'Listen to frequency static to gauge monster distance through concrete walls.',
    },
    {
      id: 'xray_goggles',
      name: 'X-Ray Thermal Visor Goggles',
      category: 'EQUIPMENT',
      icon: <Eye className="w-5 h-5 text-emerald-400" />,
      rarity: 'Rare',
      description: 'High-tech subterranean thermal visor emitting sonar pulses that reveal silhouettes through solid walls.',
      usageTip: 'Press [X] while in inventory or equipped to toggle X-Ray Vision. Highlights stalkers, keycards, and quest objectives!',
    },
  ];

  const filteredItems =
    selectedCategory === 'ALL'
      ? items
      : items.filter((item) => item.category === selectedCategory);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/95 backdrop-blur-md p-4 select-none font-serif text-[#d2c8b0]">
      <div className="max-w-3xl w-full bg-[#080605] border border-amber-500/30 rounded-sm p-6 md:p-8 shadow-[0_0_90px_rgba(245,158,11,0.15)] relative space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d2c8b0]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Package className="w-6 h-6 text-amber-500 animate-pulse" />
            <div>
              <h2 className="text-base font-bold font-sans tracking-[0.2em] uppercase text-[#d2c8b0]">
                SUBTERRANEAN ITEM & EQUIPMENT INDEX
              </h2>
              <p className="text-[11px] text-[#d2c8b0]/60 font-serif italic">
                Database of gear, consumables, sacred relics & elevator clearance keycards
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

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 text-xs font-sans font-bold uppercase tracking-wider">
          {['ALL', 'EQUIPMENT', 'CONSUMABLE', 'SACRED', 'KEY_TOOL'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                horrorAudio.playItemInteract();
              }}
              className={`px-3 py-1.5 rounded-sm border transition ${
                selectedCategory === cat
                  ? 'bg-[#1a1510] border-amber-500 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                  : 'bg-[#100d0a] border-[#d2c8b0]/15 text-[#d2c8b0]/40 hover:text-[#d2c8b0]'
              }`}
            >
              {cat.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Item Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-[#120d09] border border-[#d2c8b0]/15 hover:border-amber-500/50 p-4 rounded-sm space-y-2 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-[#1f1710] border border-amber-500/30 rounded">
                      {item.icon}
                    </div>
                    <span className="font-sans font-bold text-xs uppercase text-[#d2c8b0]">
                      {item.name}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-mono px-2 py-0.5 rounded uppercase border ${
                      item.rarity === 'Legendary'
                        ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                        : item.rarity === 'Rare'
                        ? 'bg-purple-950 text-purple-300 border-purple-500/50'
                        : item.rarity === 'Uncommon'
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                        : 'bg-stone-900 text-stone-300 border-stone-600/50'
                    }`}
                  >
                    {item.rarity}
                  </span>
                </div>

                <p className="text-[11px] text-[#d2c8b0]/80 font-serif italic mt-2.5 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="pt-2 border-t border-[#d2c8b0]/10 text-[10px] font-sans text-amber-400/90 flex items-start gap-1">
                <ChevronRight className="w-3 h-3 shrink-0 mt-0.5 text-amber-500" />
                <span>{item.usageTip}</span>
              </div>
            </div>
          ))}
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
            Close Item Index
          </button>
        </div>
      </div>
    </div>
  );
};

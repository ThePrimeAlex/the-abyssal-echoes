import React from 'react';
import { InventoryItem, EquipmentState } from '../types';
import {
  BatteryCharging,
  Eye,
  Flame,
  Key,
  Lightbulb,
  Radio,
  Shield,
  X,
  Zap,
  Crosshair,
  Terminal,
  Activity,
  ShieldAlert,
  Sun,
  Heart,
  Trash2,
} from 'lucide-react';

interface InventoryModalProps {
  inventory: InventoryItem[];
  equippedLight: InventoryItem | null;
  equippedTool: InventoryItem | null;
  equippedWard: InventoryItem | null;
  isOpen: boolean;
  onClose: () => void;
  onUseItem: (item: InventoryItem) => void;
  onEquipItem: (item: InventoryItem) => void;
  onDiscardItem: (item: InventoryItem) => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  inventory,
  equippedLight,
  equippedTool,
  equippedWard,
  isOpen,
  onClose,
  onUseItem,
  onEquipItem,
  onDiscardItem,
}) => {
  if (!isOpen) return null;

  const MAX_SLOTS = 8;
  const isFull = inventory.length >= MAX_SLOTS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/90 backdrop-blur-md p-4 select-none font-serif text-[#d2c8b0]">
      <div className="max-w-2xl w-full bg-[#050505] border border-[#d2c8b0]/20 rounded-sm p-6 shadow-[0_0_80px_rgba(0,0,0,0.95)] relative space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d2c8b0]/15 pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#d2c8b0] uppercase tracking-[0.2em] font-sans flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#8b0000] animate-pulse" />
              Tactical Inventory & Active Gear
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-[#d2c8b0]/60 font-mono uppercase tracking-wider">
                Backpack Capacity:
              </span>
              <span
                className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                  isFull
                    ? 'bg-red-950/80 border-red-500 text-red-300 animate-pulse'
                    : 'bg-[#1a1510] border-[#d2c8b0]/30 text-amber-300'
                }`}
              >
                {inventory.length} / {MAX_SLOTS} SLOTS USED {isFull && '(FULL)'}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-sm bg-[#1a1510] text-[#d2c8b0]/60 hover:text-[#d2c8b0] hover:bg-[#28211a] border border-[#d2c8b0]/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Equipment Hotbar Cards */}
        <div className="space-y-2">
          <div className="text-xs font-sans uppercase font-bold tracking-[0.15em] text-[#d2c8b0]/70 flex items-center gap-1.5">
            <span>🛡️ Active Equipment Loadout</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Light Source Slot */}
            <div className="p-2.5 rounded bg-[#100d0a] border border-[#d2c8b0]/20 flex flex-col justify-between">
              <div className="text-[10px] font-mono text-amber-400 uppercase tracking-wider font-bold">
                🔦 Light Source
              </div>
              {equippedLight ? (
                <div className="mt-1 flex items-center gap-2">
                  <Sun className="w-4 h-4 text-purple-400 shrink-0" />
                  <span className="text-xs font-bold text-[#d2c8b0] truncate">{equippedLight.name}</span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-[#d2c8b0]/40 italic">Standard Flashlight</div>
              )}
            </div>

            {/* Utility Tool Slot */}
            <div className="p-2.5 rounded bg-[#100d0a] border border-[#d2c8b0]/20 flex flex-col justify-between">
              <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider font-bold">
                🛠️ Utility Tool
              </div>
              {equippedTool ? (
                <div className="mt-1 flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="text-xs font-bold text-[#d2c8b0] truncate">{equippedTool.name}</span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-[#d2c8b0]/40 italic">None Equipped</div>
              )}
            </div>

            {/* Defensive Ward Slot */}
            <div className="p-2.5 rounded bg-[#100d0a] border border-[#d2c8b0]/20 flex flex-col justify-between">
              <div className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider font-bold">
                🛡️ Defensive Ward
              </div>
              {equippedWard ? (
                <div className="mt-1 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-bold text-[#d2c8b0] truncate">{equippedWard.name}</span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-[#d2c8b0]/40 italic">None Equipped</div>
              )}
            </div>
          </div>
        </div>

        {/* Inventory Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
          {inventory.map((item) => {
            const isEquipped =
              equippedLight?.id === item.id ||
              equippedTool?.id === item.id ||
              equippedWard?.id === item.id;

            const isConsumable = [
              'sanity_pills',
              'battery',
              'medkit',
              'adrenaline_shot',
              'emp_grenade',
            ].includes(item.type);

            const isEquippable = [
              'flashlight',
              'uv_flashlight',
              'lighter',
              'motion_tracker',
              'motion_radar',
              'xray_goggles',
              'thermal_visor',
              'cyber_deck',
              'shotgun',
              'electro_taser',
              'sacred_cross',
              'incense',
              'tactical_armor',
            ].includes(item.type);

            return (
              <div
                key={item.id}
                className={`p-3 rounded-sm border transition flex items-start justify-between gap-2.5 ${
                  isEquipped
                    ? 'bg-[#1a1510] border-amber-500/80 text-[#d2c8b0] shadow-[0_0_15px_rgba(217,119,6,0.15)]'
                    : 'bg-[#1a1510]/50 border-[#d2c8b0]/15 hover:border-[#d2c8b0]/30 text-[#d2c8b0]/80'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded bg-[#050505] border border-[#d2c8b0]/20 flex items-center justify-center shrink-0">
                    {item.type === 'shotgun' && <Crosshair className="w-4 h-4 text-red-500" />}
                    {item.type === 'cyber_deck' && <Terminal className="w-4 h-4 text-cyan-400" />}
                    {item.type === 'flare_gun' && <Flame className="w-4 h-4 text-orange-500" />}
                    {item.type === 'thermal_visor' && <Eye className="w-4 h-4 text-sky-400" />}
                    {item.type === 'adrenaline_shot' && <Activity className="w-4 h-4 text-emerald-400" />}
                    {item.type === 'emp_grenade' && <Zap className="w-4 h-4 text-yellow-400" />}
                    {item.type === 'uv_flashlight' && <Sun className="w-4 h-4 text-purple-400" />}
                    {item.type === 'motion_radar' && <Radio className="w-4 h-4 text-green-400" />}
                    {item.type === 'tactical_armor' && <ShieldAlert className="w-4 h-4 text-amber-400" />}
                    {item.type === 'electro_taser' && <Zap className="w-4 h-4 text-blue-400" />}
                    {item.type === 'flashlight' && <Lightbulb className="w-4 h-4 text-amber-300" />}
                    {item.type === 'battery' && <BatteryCharging className="w-4 h-4 text-amber-500" />}
                    {item.type === 'lighter' && <Flame className="w-4 h-4 text-orange-600" />}
                    {item.type === 'sanity_pills' && <Zap className="w-4 h-4 text-[#d2c8b0]" />}
                    {item.type === 'medkit' && <Heart className="w-4 h-4 text-red-400" />}
                    {item.type === 'motion_tracker' && <Radio className="w-4 h-4 text-amber-400" />}
                    {item.type === 'xray_goggles' && <Eye className="w-4 h-4 text-emerald-400" />}
                    {item.type === 'keycard' && <Key className="w-4 h-4 text-stone-400" />}
                    {item.type === 'sacred_cross' && <Shield className="w-4 h-4 text-amber-200" />}
                    {item.type === 'incense' && <Flame className="w-4 h-4 text-amber-600" />}
                  </div>

                  <div className="min-w-0">
                    <div className="font-bold text-xs flex items-center gap-1.5 truncate">
                      <span className="truncate">{item.name}</span>
                      {item.quantity > 1 && (
                        <span className="text-[10px] font-mono bg-[#050505] text-amber-400 px-1 py-0.2 rounded border border-[#d2c8b0]/20 shrink-0">
                          x{item.quantity}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-[#d2c8b0]/60 mt-0.5 line-clamp-2 leading-snug">
                      {item.description}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1 shrink-0">
                  {isConsumable && (
                    <button
                      onClick={() => onUseItem(item)}
                      className="text-[10px] bg-[#8b0000] hover:bg-red-800 text-[#d2c8b0] font-sans font-semibold tracking-wider uppercase px-2 py-1 rounded transition"
                    >
                      Use
                    </button>
                  )}

                  {isEquippable && (
                    <button
                      onClick={() => onEquipItem(item)}
                      className={`text-[10px] px-2 py-1 rounded border font-sans tracking-wider uppercase transition ${
                        isEquipped
                          ? 'bg-amber-950 border-amber-500 text-amber-200 font-bold'
                          : 'bg-[#1a1510] hover:bg-[#28211a] border-[#d2c8b0]/20 text-[#d2c8b0]/80'
                      }`}
                    >
                      {isEquipped ? 'Equipped' : 'Equip'}
                    </button>
                  )}

                  <button
                    onClick={() => onDiscardItem(item)}
                    title="Discard item to free inventory slot"
                    className="text-[10px] p-1 rounded bg-black/50 hover:bg-red-950 text-red-400 border border-red-900/30 transition flex items-center justify-center"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}

          {inventory.length === 0 && (
            <div className="col-span-2 py-8 text-center text-[#d2c8b0]/40 text-xs italic font-serif">
              Backpack is empty. Search subterranean crates for flashlight batteries, weapons, and keycards.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center border-t border-[#d2c8b0]/15 pt-3 text-xs text-[#d2c8b0]/50 font-sans tracking-wider uppercase">
          <span>Press [TAB] or [ESC] to return</span>
          <button
            onClick={onClose}
            className="bg-[#1a1510] hover:bg-[#28211a] text-[#d2c8b0] px-4 py-1.5 rounded border border-[#d2c8b0]/20 transition"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};

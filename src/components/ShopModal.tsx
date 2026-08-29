import React from 'react';
import { X, Coins, Sparkles, Zap, Battery, Shield, Radio, Magnet, CheckCircle2 } from 'lucide-react';
import { UpgradesState } from '../types';

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins: number;
  upgrades: UpgradesState;
  onBuyUpgrade: (key: keyof UpgradesState, cost: number) => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  isOpen,
  onClose,
  coins,
  upgrades,
  onBuyUpgrade,
}) => {
  if (!isOpen) return null;

  const SHOP_ITEMS: Array<{
    key: keyof UpgradesState;
    title: string;
    desc: string;
    icon: React.ReactNode;
    baseCost: number;
    maxLevel: number;
  }> = [
    {
      key: 'speedBoostLevel',
      title: 'Tactical Speed Boots',
      desc: '+12% movement speed & longer sprint duration to outrun fast stalkers.',
      icon: <Zap className="w-5 h-5 text-amber-400" />,
      baseCost: 50,
      maxLevel: 5,
    },
    {
      key: 'batteryLevel',
      title: 'High-Capacity Lithium Battery',
      desc: '+25% flashlight battery capacity & slower power drain rate.',
      icon: <Battery className="w-5 h-5 text-emerald-400" />,
      baseCost: 40,
      maxLevel: 5,
    },
    {
      key: 'sanityShieldLevel',
      title: 'Mental Clarity Pendant',
      desc: 'Reduces dark sanity decay by -20% and lowers stress glitching.',
      icon: <Shield className="w-5 h-5 text-cyan-400" />,
      baseCost: 60,
      maxLevel: 5,
    },
    {
      key: 'stalkerRadarLevel',
      title: 'Bio-Acoustic Radar Module',
      desc: 'Audio chime warns when stalkers approach within 18 meters.',
      icon: <Radio className="w-5 h-5 text-red-400" />,
      baseCost: 75,
      maxLevel: 3,
    },
    {
      key: 'coinMagnetLevel',
      title: 'Magnetic Salvage Scanner',
      desc: 'Pulls nearby loose coins and supply crates automatically.',
      icon: <Magnet className="w-5 h-5 text-yellow-400" />,
      baseCost: 45,
      maxLevel: 3,
    },
    {
      key: 'reviveArmorLevel',
      title: 'Kevlar Revive Armor',
      desc: 'Absorbs 1 fatal stalker attack per floor, triggering repelling flash.',
      icon: <Shield className="w-5 h-5 text-purple-400" />,
      baseCost: 100,
      maxLevel: 3,
    },
    {
      key: 'uvOverdriveLevel',
      title: 'UV Flashlight Overdrive',
      desc: 'Flashlight beam freezes & banishes stalkers 50% faster.',
      icon: <Sparkles className="w-5 h-5 text-indigo-400" />,
      baseCost: 80,
      maxLevel: 3,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#050505]/95 backdrop-blur-md flex items-center justify-center p-4 md:p-6 font-sans select-none overflow-hidden">
      <div className="relative w-full max-w-4xl bg-[#0a0a0d] border border-amber-500/50 rounded-lg shadow-[0_0_60px_rgba(217,119,6,0.2)] flex flex-col max-h-[90vh] overflow-hidden">
        {/* HEADER */}
        <div className="flex items-center justify-between bg-[#120f09] border-b border-amber-500/40 p-4 md:p-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded bg-amber-950 border border-amber-500/60 text-amber-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400 block">
                SURVIVAL QUARTERMASTER
              </span>
              <h2 className="text-xl md:text-2xl font-black text-white tracking-wider uppercase">
                PERMANENT UPGRADES SHOP
              </h2>
            </div>
          </div>

          {/* WALLET BALANCE */}
          <div className="flex items-center gap-2 bg-black border border-amber-500/60 px-4 py-2 rounded">
            <Coins className="w-6 h-6 text-yellow-400 animate-bounce" />
            <div className="text-right">
              <span className="text-[9px] font-mono text-amber-300 block uppercase">SALVAGE COINS</span>
              <span className="text-xl font-mono font-black text-yellow-300">{coins} COINS</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* ITEMS GRID */}
        <div className="flex-1 p-4 md:p-6 overflow-y-auto custom-scrollbar grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {SHOP_ITEMS.map((item) => {
            const currentLevel = upgrades[item.key] || 0;
            const isMax = currentLevel >= item.maxLevel;
            const cost = item.baseCost * (currentLevel + 1);
            const canAfford = coins >= cost;

            return (
              <div
                key={item.key as string}
                className={`p-4 rounded border transition-all flex flex-col justify-between ${
                  isMax
                    ? 'bg-zinc-900/60 border-zinc-700/50 opacity-80'
                    : canAfford
                    ? 'bg-[#121216] border-amber-500/40 hover:border-amber-400 shadow-md hover:shadow-amber-900/20'
                    : 'bg-[#0d0d0f] border-zinc-800 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded bg-black/60 border border-zinc-700">{item.icon}</div>
                      <div>
                        <h4 className="text-sm font-bold text-zinc-100 uppercase">{item.title}</h4>
                        <div className="flex items-center gap-1 mt-0.5">
                          {Array.from({ length: item.maxLevel }).map((_, idx) => (
                            <div
                              key={idx}
                              className={`w-3.5 h-1.5 rounded-xs ${
                                idx < currentLevel ? 'bg-amber-400' : 'bg-zinc-800'
                              }`}
                            />
                          ))}
                          <span className="text-[10px] font-mono text-zinc-400 ml-1">
                            LVL {currentLevel}/{item.maxLevel}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-400 mt-2.5 leading-relaxed">{item.desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                  {isMax ? (
                    <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> MAX LEVEL
                    </span>
                  ) : (
                    <span className="text-xs font-mono font-bold text-yellow-300 flex items-center gap-1">
                      <Coins className="w-4 h-4 text-yellow-400" /> {cost} Coins
                    </span>
                  )}

                  {!isMax && (
                    <button
                      onClick={() => onBuyUpgrade(item.key, cost)}
                      disabled={!canAfford}
                      className={`px-3.5 py-1.5 rounded text-xs font-bold font-mono tracking-wider transition-all uppercase flex items-center gap-1.5 ${
                        canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-950 cursor-pointer active:scale-95'
                          : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      UPGRADE
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

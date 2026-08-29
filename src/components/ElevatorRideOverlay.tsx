import React, { useEffect, useState } from 'react';
import { Battery, Eye, Flame, Radio, Volume2, Coins, ArrowRight, Sparkles, ShoppingBag, Shield, Activity, Zap, ShieldAlert } from 'lucide-react';
import { horrorAudio } from '../audio/HorrorAudioEngine';

interface ElevatorRideOverlayProps {
  currentFloor: number;
  targetFloor: number;
  coins: number;
  inventory: any[];
  onBuyItem: (itemType: string, cost: number) => void;
  onExitElevator: () => void;
}

const MERCHANT_ITEMS = [
  {
    type: 'sanity_pills',
    name: 'Calmative Sanity Pills',
    desc: 'Soothes shattered nerves. Instantly restores +40 sanity and stops auditory hallucinations.',
    icon: <Activity className="w-5 h-5 text-emerald-400" />,
    cost: 12,
    maxQty: 4,
  },
  {
    type: 'battery',
    name: 'High-Capacity Lithium Battery',
    desc: 'Restores +100 flashlight power. Crucial for keeping the pitch darkness at bay.',
    icon: <Battery className="w-5 h-5 text-cyan-400" />,
    cost: 8,
    maxQty: 5,
  },
  {
    type: 'sacred_cross',
    name: 'Sacred Silver Cross',
    desc: 'Invokes a holy protective aura for 6 seconds, forcibly repelling all active shadow stalkers.',
    icon: <Shield className="w-5 h-5 text-amber-400" />,
    cost: 25,
    maxQty: 3,
  },
  {
    type: 'incense',
    name: 'Sacred Incense Bundle',
    desc: 'Smoldering lavender ash. Essential item used to purify corrupt shadow altars.',
    icon: <Flame className="w-5 h-5 text-purple-400" />,
    cost: 15,
    maxQty: 3,
  },
  {
    type: 'xray_goggles',
    name: 'X-Ray Thermal Goggles',
    desc: 'Handheld visor. Reveals entity thermal signatures directly through solid concrete walls.',
    icon: <Eye className="w-5 h-5 text-rose-400" />,
    cost: 40,
    maxQty: 1,
  },
  {
    type: 'wrench',
    name: 'Heavy Steel Pipe Wrench',
    desc: 'A heavy industrial wrench. Necessary for sealing ruptured, scalding hot steam valves.',
    icon: <Zap className="w-5 h-5 text-zinc-400" />,
    cost: 15,
    maxQty: 1,
  },
  {
    type: 'fuse',
    name: 'Generator Replacement Fuse',
    desc: 'High-amperage silver wire fuse. Essential component for restoring broken circuit boxes.',
    icon: <Zap className="w-5 h-5 text-yellow-400" />,
    cost: 15,
    maxQty: 1,
  },
];

const MERCHANT_QUOTES = [
  "Ah... another soul seeking the bottom. My wares are clean, salvaged from those who didn't survive.",
  "Coins of silver, teeth of gold... it matters not. Give me your currency, and I shall sustain your lease on life.",
  "The entities below are starving. They can smell your fear, but they cannot bite through my silver and steel.",
  "You carry the scent of the upper world... how refreshing. But here, only the cold, hard salvage holds value.",
  "Do not stare too long at my face, traveller. Pay the price, claim your tools, and step back into the dark."
];

export const ElevatorRideOverlay: React.FC<ElevatorRideOverlayProps> = ({
  currentFloor,
  targetFloor,
  coins,
  inventory,
  onBuyItem,
  onExitElevator,
}) => {
  const [floorDisplay, setFloorDisplay] = useState<number>(currentFloor);
  const [isArrived, setIsArrived] = useState<boolean>(false);
  const [lightFlicker, setLightFlicker] = useState<boolean>(false);
  const [merchantQuote, setMerchantQuote] = useState<string>('');

  useEffect(() => {
    // Select random quote
    const randQuote = MERCHANT_QUOTES[Math.floor(Math.random() * MERCHANT_QUOTES.length)];
    setMerchantQuote(randQuote);

    horrorAudio.playElevatorArrive();

    const tickInterval = setInterval(() => {
      setFloorDisplay((prev) => {
        if (prev < targetFloor) return prev + 1;
        if (prev > targetFloor) return prev - 1;
        return prev;
      });
    }, 1000);

    const flickerInterval = setInterval(() => {
      setLightFlicker((prev) => !prev);
    }, 2400);

    const arriveTimer = setTimeout(() => {
      setIsArrived(true);
      horrorAudio.playElevatorArrive();
    }, 2200);

    return () => {
      clearInterval(tickInterval);
      clearInterval(flickerInterval);
      clearTimeout(arriveTimer);
    };
  }, [currentFloor, targetFloor]);

  return (
    <div className="fixed inset-0 z-50 bg-[#050505] flex flex-col justify-between p-4 md:p-8 select-none overflow-hidden font-sans text-[#d2c8b0]">
      {/* BACKGROUND GRAPHIC */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className={`absolute inset-0 transition-opacity duration-300 ${lightFlicker ? 'bg-[#000000]' : 'bg-[#120e0a]'}`} />
        <div className="absolute left-0 top-0 bottom-0 w-24 border-r border-[#d2c8b0]/15 bg-gradient-to-r from-black to-transparent" />
        <div className="absolute right-0 top-0 bottom-0 w-24 border-l border-[#d2c8b0]/15 bg-gradient-to-l from-black to-transparent" />
      </div>

      {/* HEADER BAR */}
      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between bg-[#0a0806] border border-[#d2c8b0]/20 p-4 md:p-5 rounded shadow-2xl backdrop-blur gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded border border-amber-500/40 bg-amber-950/40 flex items-center justify-center text-amber-400 font-mono font-bold text-lg animate-pulse shadow-[0_0_15px_rgba(245,158,11,0.25)]">
            🛗
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-widest text-amber-400/90 font-bold">REINFORCED DESCENT AIRLOCK</span>
              <span className="text-[10px] bg-red-950 border border-red-500/30 text-red-300 px-2 py-0.5 rounded font-mono font-bold uppercase">
                {isArrived ? 'STATIONARY DECK' : 'TRANSITING SUB-LEVELS...'}
              </span>
            </div>
            <h2 className="text-lg md:text-xl font-bold font-serif text-[#d2c8b0] tracking-wide uppercase mt-0.5">
              THE WANDERING OUTPOST
            </h2>
          </div>
        </div>

        {/* LED Counter Display */}
        <div className="flex items-center gap-6 bg-black border border-[#d2c8b0]/20 p-2.5 px-5 rounded">
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-mono uppercase tracking-widest text-zinc-500">SECTOR OUT</span>
            <span className="text-2xl font-mono font-black text-red-600 tracking-wider animate-pulse">
              {floorDisplay < 10 ? `0${floorDisplay}` : floorDisplay}
            </span>
          </div>
          <ArrowRight className="w-5 h-5 text-[#d2c8b0]/40 animate-pulse" />
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-mono uppercase tracking-widest text-amber-500">SECTOR IN</span>
            <span className="text-2xl font-mono font-black text-amber-400 tracking-wider">
              {targetFloor < 10 ? `0${targetFloor}` : targetFloor}
            </span>
          </div>
        </div>

        {/* Wallet */}
        <div className="flex items-center gap-3 bg-[#16120e] border border-amber-500/30 p-2.5 px-4 rounded shadow-lg">
          <Coins className="w-6 h-6 text-yellow-400 animate-bounce" />
          <div>
            <span className="text-[9px] font-mono uppercase tracking-widest text-amber-300 block font-bold">SALVAGE COINS</span>
            <span className="text-xl font-mono font-black text-yellow-300 tracking-wider">
              {coins} <span className="text-xs text-amber-500 font-sans font-bold">COINS</span>
            </span>
          </div>
        </div>
      </div>

      {/* MERCHANT SHOP CORE */}
      <div className="relative z-10 flex-1 my-4 grid grid-cols-1 lg:grid-cols-4 gap-4 max-h-[60vh] overflow-hidden">
        
        {/* Merchant Avatar & Dialogue (Left Panel) */}
        <div className="lg:col-span-1 bg-[#0a0806] border border-[#d2c8b0]/15 p-4 rounded flex flex-col items-center justify-between space-y-4">
          <div className="w-full text-center">
            <span className="text-[9px] font-sans font-bold uppercase tracking-widest text-amber-500/80 bg-amber-950/40 border border-amber-500/20 px-2 py-1 rounded">
              WANDERING MERCHANT
            </span>
            
            {/* Hooded Merchant Avatar Graphic */}
            <div className="w-32 h-32 mx-auto my-4 bg-zinc-950 border border-amber-500/30 rounded flex items-center justify-center relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-amber-950/20 to-black pointer-events-none" />
              <div className="absolute top-2 w-16 h-1 bg-amber-500/50 animate-pulse rounded" />
              
              {/* ASCII Portrait of Hooded entity with glowing eyes */}
              <div className="font-mono text-[9px] leading-3 text-amber-400/80 animate-pulse whitespace-pre text-left select-none">
                {`   .-----.\n  /       \\\n | ()   () |\n  \\  _ _  /\n   | \\_/ |\n  /       \\\n /|       |\\`}
              </div>

              {/* Hologram horizontal scanline */}
              <div className="absolute left-0 right-0 h-0.5 bg-amber-500/30 top-0 animate-scanline" />
            </div>

            <h3 className="font-serif font-bold text-sm text-amber-300">Silt-Mouth Merchant</h3>
            <p className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider mt-0.5">Clearance: Level Alpha</p>
          </div>

          <div className="bg-[#120e0a] border border-amber-500/10 p-3 rounded text-xs italic text-[#d2c8b0]/90 leading-relaxed font-serif relative">
            <span className="absolute -top-2 left-3 bg-[#0a0806] px-1 text-[8px] font-mono uppercase text-amber-500">Transmission</span>
            "{merchantQuote}"
          </div>

          <div className="w-full text-center text-[10px] text-zinc-500 font-mono">
            "Your survival is my business."
          </div>
        </div>

        {/* Merchant Items Grid (Right Panel) */}
        <div className="lg:col-span-3 bg-[#070605] border border-[#d2c8b0]/15 p-4 rounded overflow-y-auto custom-scrollbar flex flex-col justify-between">
          <div className="space-y-3">
            <div className="border-b border-[#d2c8b0]/15 pb-2">
              <h3 className="text-sm font-bold text-[#d2c8b0] uppercase tracking-wider flex items-center gap-2 font-serif">
                <ShoppingBag className="w-4 h-4 text-amber-500" />
                SALVAGE SURVIVAL WAREHOUSE
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {MERCHANT_ITEMS.map((item) => {
                const currentInvItem = inventory.find((i) => i.type === item.type);
                const currentQuantity = currentInvItem?.quantity || 0;
                const isFull = currentQuantity >= item.maxQty;
                const canAfford = coins >= item.cost;

                return (
                  <div
                    key={item.type}
                    className={`p-3.5 rounded border flex flex-col justify-between transition-all ${
                      isFull
                        ? 'bg-zinc-950/80 border-[#d2c8b0]/5 opacity-60'
                        : canAfford
                        ? 'bg-[#120e0a] border-amber-500/30 hover:border-amber-400 shadow-md shadow-black'
                        : 'bg-zinc-950/60 border-zinc-900 opacity-60'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded bg-black border border-[#d2c8b0]/10 shrink-0">
                            {item.icon}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold font-serif text-amber-200 uppercase">{item.name}</h4>
                            <span className="text-[9px] font-mono text-zinc-500">
                              Carrying: {currentQuantity} / {item.maxQty}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-[10px] text-zinc-400 font-serif mt-2 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>

                    <div className="mt-3.5 pt-2.5 border-t border-[#d2c8b0]/10 flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-yellow-300 flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5 text-yellow-500" /> {item.cost} Coins
                      </span>

                      {isFull ? (
                        <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest bg-emerald-950/20 border border-emerald-500/20 px-2 py-0.5 rounded">
                          MAXED
                        </span>
                      ) : (
                        <button
                          onClick={() => onBuyItem(item.type, item.cost)}
                          disabled={!canAfford}
                          className={`px-2.5 py-1 rounded text-[10px] font-mono tracking-wider font-bold transition-all uppercase ${
                            canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-md cursor-pointer'
                              : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'
                          }`}
                        >
                          BUY GEAR
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* FOOTER ACTION */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between bg-[#0a0806] border border-[#d2c8b0]/20 p-4 rounded backdrop-blur gap-4">
        <div className="text-[11px] text-[#d2c8b0]/60 font-mono flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4 text-amber-500" />
          <span>PREPARE YOUR MIND AND BODY. EXITING AIRLOCK COMMENCES IMMEDIATE DEPLOYMENT.</span>
        </div>

        <button
          onClick={() => {
            horrorAudio.playCreakyDoor();
            onExitElevator();
          }}
          className="px-6 py-2.5 rounded bg-[#8b0000] hover:bg-red-800 text-[#d2c8b0] font-mono font-bold text-xs tracking-widest uppercase transition-all shadow-[0_0_20px_rgba(139,0,0,0.5)] flex items-center gap-2 cursor-pointer"
        >
          <span>OPEN SECTOR GATE {targetFloor}</span>
          <ArrowRight className="w-4 h-4 animate-pulse" />
        </button>
      </div>
    </div>
  );
};

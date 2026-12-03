import { Home, CheckCircle2, Coins, BedDouble, Trophy, LogOut } from 'lucide-react';
import type { HouseStatus } from '../game/types';

interface HouseModalProps {
  house: HouseStatus | null;
  pokedollars: number;
  onBuy: (houseId: string) => void;
  onClose: () => void;
}

export function HouseModal({ house, pokedollars, onBuy, onClose }: HouseModalProps) {
  if (!house) return null;

  const canAfford = pokedollars >= house.price;
  const deficit = Math.max(0, house.price - pokedollars);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Lumiose Real Estate"
    >
      <div className="w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl border border-amber-400/35 bg-[#0f172a] text-white">
        <div className="px-6 py-4 bg-gradient-to-r from-[#1e293b] to-[#0f172a] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center">
              <Home className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Lumiose Real Estate · {house.district}
              </div>
              <h2 className="font-display font-bold text-lg text-white leading-tight">
                {house.name}
              </h2>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-lg bg-[#0b1220] border border-amber-400/40 flex items-center gap-1.5 font-mono-num text-sm font-bold text-amber-300">
            <Coins className="w-4 h-4" />
            <span>₽ {pokedollars.toLocaleString()}</span>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[#162238] border border-white/10">
              <BedDouble className="w-4 h-4 text-emerald-300 mb-1" />
              <div className="font-bold text-white">Healing Bed</div>
              <div className="text-slate-300 mt-0.5">Rest anytime to restore full party HP</div>
            </div>
            <div className="p-3 rounded-xl bg-[#162238] border border-white/10">
              <Trophy className="w-4 h-4 text-amber-300 mb-1" />
              <div className="font-bold text-white">Trophy Lounge</div>
              <div className="text-slate-300 mt-0.5">Private furnished Lumiose interior</div>
            </div>
            <div className="p-3 rounded-xl bg-[#162238] border border-white/10">
              <CheckCircle2 className="w-4 h-4 text-sky-300 mb-1" />
              <div className="font-bold text-white">Quest Reward</div>
              <div className="text-slate-300 mt-0.5">+150 Z-A pts &amp; +₽ 1,000 bonus</div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0b1220] border border-white/10 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Deed Price</div>
              <div className="font-display font-extrabold text-2xl text-amber-300 font-mono-num">
                ₽ {house.price.toLocaleString()}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Status</div>
              <div className={`text-sm font-bold ${canAfford ? 'text-emerald-300' : 'text-rose-300'}`}>
                {canAfford ? 'Ready to Purchase' : `Need ₽ ${deficit.toLocaleString()} more`}
              </div>
            </div>
          </div>

          {!canAfford && (
            <p className="text-xs text-slate-300 bg-rose-950/35 border border-rose-400/30 rounded-lg px-3 py-2">
              Catch or battle wild Pokémon, shatter Mega Crystals, clear Gyms, or complete Quests to earn more Pokédollars (₽).
            </p>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onBuy(house.id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-display font-bold text-sm transition-colors ${
                canAfford
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Buy House · ₽ {house.price.toLocaleString()}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Close [B]</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

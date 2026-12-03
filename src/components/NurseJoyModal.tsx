import { useState } from 'react';
import { HeartPulse, PackagePlus, LogOut, CheckCircle2, Coins, ShoppingBag, ScrollText } from 'lucide-react';
import type { BallType, PartyPokemon } from '../game/types';

interface NurseJoyModalProps {
  centerName: string | null;
  party: PartyPokemon[];
  balls: Record<BallType, number>;
  berries: number;
  pokedollars: number;
  onHeal: () => void;
  onRestock: () => void;
  onBuyItem: (item: BallType | 'berry') => boolean;
  onOpenQuests: () => void;
  onChooseStarter?: () => void;
  onClose: () => void;
}

export function NurseJoyModal({
  centerName,
  party,
  balls,
  berries,
  pokedollars,
  onHeal,
  onRestock,
  onBuyItem,
  onOpenQuests,
  onChooseStarter,
  onClose,
}: NurseJoyModalProps) {
  const noPartner = party.length === 0;
  const [dialogue, setDialogue] = useState(
    noPartner
      ? 'Bonjour! Please choose your Partner Pokémon at the Starter Showcase Pedestal right in the lobby first!'
      : 'Bonjour, and welcome to the Pokémon Center! How can we be of service?',
  );
  const [actionTaken, setActionTaken] = useState<'none' | 'healed' | 'restocked' | 'bought'>('none');

  if (!centerName) return null;

  const needsHeal = party.some((mon) => mon.hp < mon.maxHp);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Pokémon Center Nurse Joy Service"
    >
      <div className="w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-[#2a1d1a]">
        {/* Brick Apothecary Backdrop & Nurse Joy Portrait (inspired by Reference 6) */}
        <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-gradient-to-b from-[#4a2b25] to-[#2e1c18] flex items-end justify-center">
          {/* Brick Shelf SVG Scene */}
          <svg
            viewBox="0 0 640 280"
            className="absolute inset-0 w-full h-full object-cover"
            aria-hidden="true"
          >
            {/* Brick side columns */}
            <rect x="0" y="0" width="110" height="280" fill="#5c332c" />
            <rect x="530" y="0" width="110" height="280" fill="#5c332c" />
            {[20, 60, 100, 140, 180, 220].map((y) => (
              <g key={y} stroke="#3a1e1a" strokeWidth="3">
                <line x1="0" y1={y} x2="110" y2={y} />
                <line x1="530" y1={y} x2="640" y2={y} />
                <line x1="55" y1={y} x2="55" y2={y + 40} />
                <line x1="585" y1={y} x2="585" y2={y + 40} />
              </g>
            ))}

            {/* Apothecary alcove + shelves */}
            <rect x="115" y="14" width="410" height="240" rx="6" fill="#d6d3d1" />
            <rect x="122" y="20" width="396" height="230" rx="4" fill="#cbd5e1" />
            <rect x="115" y="92" width="410" height="10" fill="#5c3a21" />
            <rect x="115" y="168" width="410" height="10" fill="#5c3a21" />
            <rect x="115" y="242" width="410" height="12" fill="#5c3a21" />

            {/* Shelf Items: Pokeball, Potted Plant, Green Spray Potions, Golden Honey Jars */}
            <circle cx="220" cy="78" r="13" fill="#ef4444" stroke="#1e293b" strokeWidth="2.5" />
            <path d="M207 78h26" stroke="#1e293b" strokeWidth="2.5" />
            <circle cx="220" cy="78" r="4" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />

            <rect x="150" y="62" width="24" height="30" rx="3" fill="#60a5fa" />
            <rect x="446" y="128" width="22" height="40" rx="4" fill="#16a34a" />
            <rect x="476" y="128" width="22" height="40" rx="4" fill="#16a34a" />
            <circle cx="457" cy="148" r="6" fill="#f8fafc" />
            <circle cx="487" cy="148" r="6" fill="#f8fafc" />

            <ellipse cx="470" cy="226" rx="14" ry="15" fill="#d97706" />
            <ellipse cx="470" cy="200" rx="14" ry="15" fill="#f59e0b" />
            <rect x="142" y="196" width="52" height="46" rx="4" fill="#e2e8f0" />

            {/* Nurse Joy Portrait */}
            <g transform="translate(320, 148)">
              {/* Hair Loops */}
              <circle cx="-48" cy="-36" r="22" fill="#e11d48" />
              <circle cx="48" cy="-36" r="22" fill="#e11d48" />
              <circle cx="-48" cy="-36" r="10" fill="#fb7185" />
              <circle cx="48" cy="-36" r="10" fill="#fb7185" />
              {/* Shoulders / Nurse Dress */}
              <path d="M-58 108 C-56 36 -38 18 0 18 C38 18 56 36 58 108 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
              <path d="M-64 42 Q0 16 64 42 L50 62 Q0 42 -50 62 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
              <rect x="-14" y="0" width="28" height="26" rx="10" fill="#fbcfe8" />
              <circle cx="32" cy="48" r="6" fill="#94a3b8" />
              {/* Face */}
              <ellipse cx="0" cy="-32" rx="34" ry="38" fill="#fde2cc" />
              {/* Bangs & Eyes */}
              <path d="M-36 -46 Q0 -76 36 -46 Q18 -34 0 -46 Q-18 -34 -36 -46 Z" fill="#e11d48" />
              <ellipse cx="-14" cy="-30" rx="6" ry="9" fill="#1e293b" />
              <ellipse cx="14" cy="-30" rx="6" ry="9" fill="#1e293b" />
              <circle cx="-12" cy="-33" r="2.2" fill="#ffffff" />
              <circle cx="16" cy="-33" r="2.2" fill="#ffffff" />
              <path d="M-7 -12 Q0 -7 7 -12" stroke="#9f1239" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              {/* White Beret Nurse Hat */}
              <ellipse cx="0" cy="-70" rx="46" ry="22" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2.5" />
              <path d="M-40 -62 Q0 -52 40 -62" stroke="#cbd5e1" strokeWidth="2.5" fill="none" />
            </g>

            {/* Red & White Reception Counter Top */}
            <rect x="0" y="252" width="640" height="28" fill="#f8fafc" />
            <rect x="0" y="252" width="640" height="7" fill="#e11d48" />
          </svg>

          <div className="relative z-10 w-full px-5 pb-3 flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-md bg-[#0b1220]/90 text-xs font-bold text-rose-300 border border-rose-400/40">
              {centerName}
            </span>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-md bg-[#0b1220]/90 text-xs font-mono-num text-amber-300 border border-amber-400/40 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" />
                ₽ {pokedollars.toLocaleString()}
              </span>
              <span className="px-3 py-1 rounded-md bg-[#0b1220]/90 text-xs font-mono-num text-emerald-300 border border-emerald-400/40">
                Party {party.filter((m) => m.hp > 0).length}/{party.length} Ready
              </span>
            </div>
          </div>
        </div>

        {/* Legends Z-A Clean Rounded White Dialogue Box + Service & Mart Buttons */}
        <div className="p-5 bg-[#111827] flex flex-col gap-3.5">
          <div className="bg-white text-slate-900 rounded-2xl px-6 py-4 shadow-md border-2 border-slate-200">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-600 mb-1">
              Nurse Joy
            </div>
            <p className="text-base sm:text-lg font-semibold leading-snug">{dialogue}</p>
            {actionTaken !== 'none' && (
              <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {actionTaken === 'healed'
                    ? 'All party Pokémon restored to 100% HP and move stamina!'
                    : `Inventory updated (${balls.poke} Poké · ${balls.great} Great · ${balls.ultra} Ultra · ${berries} Berries).`}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {noPartner && onChooseStarter ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onChooseStarter();
                }}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-sm cursor-pointer transition-colors"
              >
                <HeartPulse className="w-4 h-4 shrink-0" />
                <span>Choose Starter Pokémon</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onHeal();
                  setActionTaken('healed');
                  setDialogue(
                    'Voilà! Your Pokémon are completely refreshed and ready for action in Lumiose City!',
                  );
                }}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-sm cursor-pointer transition-colors"
              >
                <HeartPulse className="w-4 h-4 shrink-0" />
                <span>{needsHeal ? 'Heal Party Pokémon' : 'Restore Full Party'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onRestock();
                setActionTaken('restocked');
                setDialogue(
                  'We have replenished your Poké Ball satchel and Oran Berries. Safe travels across the Wild Zones!',
                );
              }}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-display font-bold text-sm cursor-pointer transition-colors"
            >
              <PackagePlus className="w-4 h-4 shrink-0" />
              <span>Restock Supplies</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuests();
              }}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer transition-colors"
            >
              <ScrollText className="w-4 h-4 shrink-0" />
              <span>Quests &amp; Gyms</span>
            </button>
          </div>

          {/* Poké Mart Spend ₽ Counter */}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-sky-300">
                <ShoppingBag className="w-3.5 h-3.5" />
                Poké Mart Counter
              </span>
              <span className="font-mono-num text-amber-300 font-bold">
                Balance: ₽ {pokedollars.toLocaleString()}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(
                [
                  { id: 'poke', label: 'Poké Ball', price: 100 },
                  { id: 'great', label: 'Great Ball', price: 250 },
                  { id: 'ultra', label: 'Ultra Ball', price: 500 },
                  { id: 'berry', label: 'Oran Berry', price: 150 },
                ] as const
              ).map((item) => {
                const afford = pokedollars >= item.price;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!afford}
                    onClick={() => {
                      if (onBuyItem(item.id)) {
                        setActionTaken('bought');
                        setDialogue(`Thank you! Added ${item.label} to your satchel.`);
                      }
                    }}
                    className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                      afford
                        ? 'bg-[#162238] hover:bg-[#1e2f4d] border-sky-400/40 text-white cursor-pointer'
                        : 'bg-[#0b1220] border-white/10 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-[11px] font-bold leading-tight">{item.label}</div>
                    <div className="text-[10px] font-mono-num text-amber-300">₽ {item.price}</div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onClose}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Close [B]</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { STARTER_IDS, TYPE_COLORS, getSpeciesById } from '../game/pokemonData';
import { PokeballIcon } from './Icons';

interface TitleScreenProps {
  selectedStarter: string;
  onSelectStarter: (id: string) => void;
  onStart: () => void;
}

export function TitleScreen({
  selectedStarter,
  onSelectStarter,
  onStart,
}: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(10,18,32,0.62) 0%, rgba(10,18,32,0.12) 48%, rgba(10,18,32,0.75) 100%)',
      }}
    >
      {/* Top-Left Title Emblem over calm sky negative space */}
      <div className="max-w-xl pt-2">
        <svg
          viewBox="0 0 470 110"
          className="w-full max-w-[450px] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label="Prism Wilds: Lumiose Z-A"
        >
          <polygon
            points="36,14 58,52 36,90 14,52"
            fill="#38bdf8"
            stroke="#f8fafc"
            strokeWidth="3"
          />
          <polygon points="36,24 49,52 36,80 23,52" fill="#f43f5e" opacity="0.92" />
          <text
            x="76"
            y="56"
            fill="#f8fafc"
            fontFamily="Outfit, sans-serif"
            fontWeight="800"
            fontSize="42"
            letterSpacing="2"
          >
            PRISM WILDS
          </text>
          <text
            x="78"
            y="84"
            fill="#4ade80"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="700"
            fontSize="15"
            letterSpacing="4.5"
          >
            LUMIOSE Z-A · GEN I–VIII
          </text>
        </svg>

        <p className="mt-2 text-sm md:text-base text-slate-100/90 max-w-md hud-text-stroke">
          Explore Lumiose City and its six Wild Zones in third person alongside your partner.
          Choose your battles, heal at Pokémon Centers, complete Quests, and conquer 3 Lumiose Gyms.
        </p>
      </div>

      {/* Bottom Starter Companion Selection + Primary CTA + Single Flat Control Line */}
      <div className="flex flex-col items-start gap-5">
        <div className="pointer-events-auto">
          <div className="text-xs font-semibold uppercase tracking-widest text-slate-200/90 mb-2 hud-text-stroke">
            Choose Lumiose Partner Pokémon
          </div>
          <div className="flex flex-wrap gap-2.5">
            {STARTER_IDS.map((id) => {
              const sp = getSpeciesById(id);
              const active = selectedStarter === id;
              const typeColor = TYPE_COLORS[sp.types[0]];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectStarter(id)}
                  className={`px-3.5 py-2.5 rounded-lg border text-left transition-transform duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#111c2e]/95 border-emerald-400 text-white -translate-y-0.5 shadow-lg'
                      : 'bg-[#0e1726]/80 border-white/15 text-slate-200 hover:border-white/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: typeColor }}
                    />
                    <span className="font-display font-bold text-sm whitespace-nowrap">
                      {sp.name}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300 whitespace-nowrap">
                    Gen {sp.generation} · {sp.types.join('/')}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pointer-events-auto">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="flex items-center gap-2.5 px-6 py-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] text-slate-950 font-display font-bold text-base tracking-wide shadow-xl transition-all duration-150 cursor-pointer whitespace-nowrap"
          >
            <PokeballIcon ballType="poke" size={20} />
            <span>Enter Lumiose</span>
          </button>
          <span className="text-xs text-slate-200/80 hud-text-stroke">
            Press Enter or Space to start
          </span>
        </div>

        <div className="text-xs text-slate-200/85 tracking-wide hud-text-stroke">
          WASD Move · Space Jump · Mouse/Arrows Look · J/K/E/U 4 Moves · B Heal/Challenge · G Mega · F Throw · Tab Quests &amp; Gyms
        </div>
      </div>
    </div>
  );
}

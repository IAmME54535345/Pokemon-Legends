import { useState } from 'react';
import { Footprints, Sparkles, Check, Eye } from 'lucide-react';
import { getCompanionGaitStyle } from '../game/companionMotion';
import { STARTER_IDS, TYPE_COLORS, getSpeciesById } from '../game/pokemonData';
import { PokeballIcon } from './Icons';

interface StarterModalProps {
  onConfirm: (speciesId: string) => void;
  onClose: () => void;
}

const GAIT_LABELS: Record<ReturnType<typeof getCompanionGaitStyle>, string> = {
  hop_biped: 'Playful Hopping Gait',
  agile_stride: 'Agile Guard Stride',
  quadruped_trot: 'Quadruped Trot',
  dragon_flight: 'Winged Flight',
  heavy_stomp: 'Heavy Sentinel Step',
  avian_soar: 'High Soaring Circle',
  spectral_float: 'Spectral Hover',
  serpent_slither: 'Undulating Glide',
  blade_patrol: 'Sentinel Hover Patrol',
};

function getEvolutionChainLabel(speciesId: string): string {
  const chain: string[] = [];
  let cur = getSpeciesById(speciesId);
  while (cur.evolvesTo) {
    const next = getSpeciesById(cur.evolvesTo.speciesId);
    chain.push(`${next.name} Lv.${cur.evolvesTo.level}`);
    cur = next;
  }
  return chain.length > 0 ? `Evolves → ${chain.join(' → ')}` : '';
}

export function StarterModal({ onConfirm, onClose }: StarterModalProps) {
  const [focusedId, setFocusedId] = useState<string>(STARTER_IDS[0]);
  const focusedSp = getSpeciesById(focusedId);
  const focusedEvo = getEvolutionChainLabel(focusedId);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Your Partner Pokémon"
    >
      <div className="w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-[#0f172a] text-white">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#172554] via-[#0f172a] to-[#1e1b4b] border-b border-white/15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <PokeballIcon ballType="poke" size={24} />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                Centrico South Pokémon Center
              </div>
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white">
                Choose Your Lumiose Partner Pokémon
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer transition-colors shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Look Around [Esc]</span>
          </button>
        </div>

        {/* 4 Starter Cards */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STARTER_IDS.map((id) => {
            const sp = getSpeciesById(id);
            const selected = focusedId === id;
            const primaryHex = TYPE_COLORS[sp.types[0]];
            const gait = getCompanionGaitStyle(sp.id, sp.silhouette);

            return (
              <button
                key={id}
                type="button"
                onClick={() => setFocusedId(id)}
                className={`p-4 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 ${
                  selected
                    ? 'bg-[#16243d] border-emerald-400 shadow-lg ring-1 ring-emerald-400/50'
                    : 'bg-[#0b1220]/90 border-white/15 hover:border-white/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: primaryHex }}
                      />
                      <span className="font-display font-extrabold text-lg text-white">
                        {sp.name}
                      </span>
                      <span className="text-[11px] font-mono-num text-slate-400">
                        #{String(sp.dexNumber).padStart(3, '0')}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200 font-semibold">
                        Gen {sp.generation}
                      </span>
                      {sp.types.map((t) => (
                        <span
                          key={t}
                          className="px-1.5 py-0.5 rounded font-bold"
                          style={{
                            backgroundColor: `${TYPE_COLORS[t]}24`,
                            color: TYPE_COLORS[t],
                          }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {selected && (
                    <span className="w-6 h-6 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 stroke-[2.75]" />
                    </span>
                  )}
                </div>

                {/* Stats & Gait */}
                <div className="flex items-center justify-between text-xs text-slate-300 border-t border-white/10 pt-2">
                  <span className="flex items-center gap-1.5 text-sky-300 font-medium">
                    <Footprints className="w-3.5 h-3.5 shrink-0" />
                    <span>{GAIT_LABELS[gait]}</span>
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-300">
                    HP {sp.baseHp} · ATK {sp.baseAtk} · SPD {sp.baseSpd}
                  </span>
                </div>

                {/* Evolution Path */}
                <div className="text-[11px] font-semibold text-amber-300/95">
                  {getEvolutionChainLabel(id)}
                </div>

                {/* 4 Signature Moves */}
                <div className="flex flex-wrap gap-1">
                  {sp.moves.map((m) => (
                    <span
                      key={m.name}
                      className="px-1.5 py-0.5 rounded bg-[#09101c] border border-white/10 text-[10px] text-slate-200"
                    >
                      {m.name}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Confirm Footer */}
        <div className="px-6 py-4 bg-[#0b1220] border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              Selected: <strong className="text-white">{focusedSp.name}</strong> (Lv.5
              {focusedEvo ? ` · ${focusedEvo}` : ''})
            </span>
          </div>

          <button
            type="button"
            data-testid="confirm-starter-btn"
            onClick={() => onConfirm(focusedId)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] text-slate-950 font-display font-extrabold text-sm shadow-lg transition-all cursor-pointer"
          >
            <PokeballIcon ballType="poke" size={18} />
            <span>Choose {focusedSp.name} as Partner</span>
          </button>
        </div>
      </div>
    </div>
  );
}

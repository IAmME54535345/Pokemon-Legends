import type { HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function StatusModal({ hud, onResume, onRestart, onTitle }: StatusModalProps) {
  if (hud.phase !== 'paused' && hud.phase !== 'victory' && hud.phase !== 'gameover') {
    return null;
  }

  const isVictory = hud.phase === 'victory';
  const isDefeat = hud.phase === 'gameover';
  const active = hud.party[hud.activePartyIndex];

  const title = isVictory
    ? 'Lumiose Z-A Mastered'
    : isDefeat
      ? 'Expedition Ended'
      : 'Expedition Paused';

  const subtitle =
    hud.outcomeReason ||
    'Your party, Gym Badges, Quests, and captured Pokémon across Generations 1–8 await your command.';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md bg-[#0f172a] border border-white/15 rounded-xl p-6 shadow-2xl text-white">
        <div className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
          {isVictory ? 'Victory' : isDefeat ? 'Party Fainted' : 'Paused'}
        </div>
        <h2 className="mt-1 font-display font-extrabold text-2xl">{title}</h2>
        <p className="mt-1.5 text-sm text-slate-300">{subtitle}</p>

        <div className="mt-5 grid grid-cols-4 gap-2">
          <div className="bg-[#0b1220] border border-white/10 rounded-lg p-2.5">
            <div className="text-[11px] text-slate-400">Z-A Rank</div>
            <div className="font-mono-num font-bold text-lg text-emerald-300">
              {hud.zaRank}
            </div>
          </div>
          <div className="bg-[#0b1220] border border-white/10 rounded-lg p-2.5">
            <div className="text-[11px] text-slate-400">Badges</div>
            <div className="font-mono-num font-bold text-lg text-amber-300">
              {hud.badges.length}/3
            </div>
          </div>
          <div className="bg-[#0b1220] border border-white/10 rounded-lg p-2.5">
            <div className="text-[11px] text-slate-400">Caught</div>
            <div className="font-mono-num font-bold text-lg text-sky-300">
              {hud.stats.caughtCount}
            </div>
          </div>
          <div className="bg-[#0b1220] border border-white/10 rounded-lg p-2.5">
            <div className="text-[11px] text-slate-400">Shattered</div>
            <div className="font-mono-num font-bold text-lg text-rose-300">
              {hud.stats.propsDestroyed}
            </div>
          </div>
        </div>

        {active && (
          <div className="mt-3 text-xs text-slate-300 flex items-center justify-between gap-2 px-1">
            <span>
              Lead: <strong className="text-white">{active.nickname}</strong> (Lv.
              <span className="font-mono-num">{active.level}</span>)
            </span>
            <span className="font-mono-num text-amber-300 font-semibold">
              ₽ {hud.pokedollars.toLocaleString()} · Homes {hud.houses.filter((h) => h.owned).length}/3
            </span>
            <span className="font-mono-num text-slate-400">
              {hud.stats.elapsedSeconds}s
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2.5">
          {hud.phase === 'paused' ? (
            <button
              type="button"
              onClick={onResume}
              className="flex-1 px-4 py-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Resume
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 px-4 py-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Play Again
            </button>
          )}

          {isVictory && (
            <button
              type="button"
              onClick={onResume}
              className="px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Keep Exploring
            </button>
          )}

          {hud.phase === 'paused' && (
            <button
              type="button"
              onClick={onRestart}
              className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-sm cursor-pointer"
            >
              Restart
            </button>
          )}

          <button
            type="button"
            onClick={onTitle}
            className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 font-semibold text-sm cursor-pointer"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
}

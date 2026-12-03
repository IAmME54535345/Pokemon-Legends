import { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  BookOpen,
  CloudSun,
  Sparkles,
  Shield,
  ScrollText,
  HeartPulse,
  ArrowUpDown,
  Home,
  Coins,
  LogOut,
  MapPin,
} from 'lucide-react';
import { BALL_LABELS, WEATHER_LABELS } from '../game/combatMath';
import { POKEMON_SPECIES, TYPE_COLORS, WEATHER_TYPE_BOOSTS, getSpeciesById } from '../game/pokemonData';
import { LUMIOSE_GYMS, LUMIOSE_POKE_CENTERS } from '../game/quests';
import {
  BIOME_LABELS,
  LANDMARK_SHRINE,
  LUMIOSE_WILD_ZONES,
  PLAYABLE_RADIUS,
  compassBearing,
} from '../game/terrain';
import type { BallType, HudSnapshot, MoveDef } from '../game/types';
import { PokeballIcon, WeatherIcon } from './Icons';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  dexOpen: boolean;
  mapOpen: boolean;
  onToggleDex: () => void;
  onToggleMap: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onCycleWeather: () => void;
  onSelectBall: (b: BallType) => void;
  onSwitchPartner: (index: number) => void;
  onToggleRecall: () => void;
  onTriggerMove: (slot: 0 | 1 | 2 | 3) => void;
  onMegaEvolve: () => void;
  onGuard: () => void;
  onThrowBall: () => void;
  onUseBerry: () => void;
  onInteract: () => void;
}

const MOVE_BINDS: readonly string[] = ['LMB/J', 'K', 'E/RMB', 'U'];

function DiamondMoveNode({
  move,
  slot,
  bind,
  cdRatio,
  cdSec,
  onTrigger,
}: {
  move: MoveDef;
  slot: 0 | 1 | 2 | 3;
  bind: string;
  cdRatio: number;
  cdSec: number;
  onTrigger: (slot: 0 | 1 | 2 | 3) => void;
}) {
  const onCd = cdSec > 0;
  const typeColor = TYPE_COLORS[move.type];

  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onTrigger(slot);
      }}
      aria-label={`${move.name} (${move.type}, ${bind})`}
      className="group relative w-[96px] h-[96px] flex items-center justify-center cursor-pointer focus:outline-none"
    >
      {/* Rotated Diamond Frame (absolute behind upright label) */}
      <div
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[70px] h-[70px] rotate-45 rounded-md overflow-hidden border-2 transition-transform duration-100 group-hover:scale-105 ${
          onCd
            ? 'bg-[#0b1220]/88 border-white/25'
            : 'bg-[#0f172a]/96 border-white/85 shadow-lg'
        }`}
        style={{
          boxShadow: onCd ? undefined : `0 0 14px ${typeColor}55`,
        }}
      >
        {/* Type Accent Diamond Rim */}
        <div
          className="absolute inset-[4px] rounded-sm border-2 opacity-90"
          style={{ borderColor: typeColor }}
        />

        {/* Real-time Cooldown Sweep Overlay */}
        {onCd && (
          <div
            className="absolute inset-0 bg-black/75 pointer-events-none"
            style={{
              transform: `scaleY(${cdRatio})`,
              transformOrigin: 'bottom',
            }}
          />
        )}
      </div>

      {/* Counter-Rotated Crisp Upright Label Centered Over Diamond */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center pointer-events-none">
        <span
          className="text-[10px] font-mono-num font-extrabold leading-none tracking-tight px-1 rounded bg-[#0b1220]/85"
          style={{ color: onCd ? '#facc15' : typeColor }}
        >
          {onCd ? `${cdSec.toFixed(1)}s` : bind}
        </span>
        <span className="mt-0.5 px-1.5 py-0.5 rounded bg-[#0b1220]/90 text-[11px] font-bold text-white leading-none max-w-[92px] truncate shadow">
          {move.name}
        </span>
        <span className="mt-0.5 px-1 rounded bg-[#0b1220]/80 text-[9px] text-slate-200 leading-tight uppercase tracking-wider">
          {move.type}
        </span>
      </div>
    </button>
  );
}

export function GameHud({
  hud,
  muted,
  dexOpen,
  mapOpen,
  onToggleDex,
  onToggleMap,
  onToggleMute,
  onPause,
  onCycleWeather,
  onSelectBall,
  onSwitchPartner,
  onToggleRecall,
  onTriggerMove,
  onMegaEvolve,
  onGuard,
  onThrowBall,
  onUseBerry,
  onInteract,
}: GameHudProps) {
  const [drawerTab, setDrawerTab] = useState<'quests' | 'gyms' | 'houses' | 'dex'>('quests');
  const [genFilter, setGenFilter] = useState<number | 'all'>('all');
  const activePartner = hud.party[hud.activePartyIndex];
  const activeSp = activePartner ? getSpeciesById(activePartner.speciesId) : null;
  const hpPct = activePartner ? Math.max(0, Math.min(100, (activePartner.hp / activePartner.maxHp) * 100)) : 0;
  const xpPct = activePartner ? Math.max(0, Math.min(100, (activePartner.xp / activePartner.xpToNext) * 100)) : 0;

  const filteredDex =
    genFilter === 'all'
      ? POKEMON_SPECIES
      : POKEMON_SPECIES.filter((s) => s.generation === genFilter);

  const megaReady = !hud.isMegaActive && hud.megaCharge >= 100;
  const activeQuests = hud.quests.filter((q) => !q.completed).slice(0, 2);
  const completedQuestCount = hud.quests.filter((q) => q.completed).length;
  const ownedHousesCount = hud.houses.filter((h) => h.owned).length;

  const ticketPrev = Math.max(0, hud.zaNextRankThreshold - 110);
  const ticketSpan = Math.max(110, hud.zaNextRankThreshold - ticketPrev);
  const ticketPct = Math.max(0, Math.min(100, ((hud.zaPoints - ticketPrev) / ticketSpan) * 100));

  const eyeFill =
    hud.alertLevel === 'combat'
      ? '#ef4444'
      : hud.alertLevel === 'spotted'
        ? '#f59e0b'
        : '#64748b';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* TOP PERIMETER: Circular Minimap (Left) · Detection Eye & Weather (Center) · Z-A Royale & Controls (Right) */}
      <div className="flex items-start justify-between p-4 gap-4">
        {/* Top-Left: Legends Z-A Circular Minimap + Compact Active Quest Button */}
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Open Lumiose City Map (N)"
            title="Open Full Lumiose City Map [N]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMap();
            }}
            className="group relative flex flex-col items-center pointer-events-auto cursor-pointer focus:outline-none"
          >
            <span className="px-1.5 py-0.2 rounded bg-[#0b1220] border border-white/25 text-[10px] font-bold text-white leading-tight -mb-2 z-10">
              N
            </span>
            <div className="rounded-full p-1 bg-[#0b1220]/90 border-2 border-white/30 group-hover:border-sky-400 transition-colors shadow-xl">
              <svg width="118" height="118" viewBox="-115 -115 230 230" aria-label="Lumiose City Minimap">
                <circle cx="0" cy="0" r="110" fill="#182132" />
                {/* Urban District Blocks & Streets */}
                <circle cx="0" cy="-2" r="34" fill="none" stroke="rgba(226,232,240,0.22)" strokeWidth="5" />
                <circle cx="0" cy="-2" r="62" fill="none" stroke="rgba(226,232,240,0.16)" strokeWidth="5" />
                <circle cx="0" cy="-2" r="92" fill="none" stroke="rgba(226,232,240,0.12)" strokeWidth="4" />
                <line x1="-108" y1="-3" x2="108" y2="-3" stroke="rgba(226,232,240,0.24)" strokeWidth="6" />
                <line x1="0" y1="-108" x2="0" y2="108" stroke="rgba(226,232,240,0.24)" strokeWidth="6" />

                {/* 6 Emerald / Biome Wild Zones */}
                {LUMIOSE_WILD_ZONES.map((wz) => {
                  const scale = 100 / PLAYABLE_RADIUS;
                  return (
                    <circle
                      key={wz.id}
                      cx={wz.center.x * scale}
                      cy={wz.center.z * scale}
                      r={wz.radius * scale}
                      fill="#22c55e38"
                      stroke="#4ade8099"
                      strokeWidth="1.5"
                    />
                  );
                })}

                {/* Buyable / Owned Houses (H) */}
                {hud.houses.map((house) => {
                  const hx = (house.position.x * 100) / PLAYABLE_RADIUS;
                  const hy = (house.position.z * 100) / PLAYABLE_RADIUS;
                  return (
                    <g key={house.id} transform={`translate(${hx}, ${hy})`}>
                      <circle
                        cx="0"
                        cy="0"
                        r="6.5"
                        fill={house.owned ? '#065f46' : '#78350f'}
                        stroke={house.owned ? '#34d399' : '#f59e0b'}
                        strokeWidth="1.4"
                      />
                      <text
                        x="0"
                        y="2.7"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="7.5"
                        fontWeight="800"
                      >
                        H
                      </text>
                    </g>
                  );
                })}

                {/* Crimson Battle Zone / Gym Sectors */}
                {LUMIOSE_GYMS.map((g) => {
                  const status = hud.gyms.find((s) => s.id === g.id);
                  const gx = (g.position.x * 100) / PLAYABLE_RADIUS;
                  const gy = (g.position.z * 100) / PLAYABLE_RADIUS;
                  return (
                    <g key={g.id}>
                      <circle
                        cx={gx}
                        cy={gy}
                        r="10"
                        fill={status?.cleared ? '#22c55e22' : '#f43f5e36'}
                        stroke={status?.cleared ? '#34d399' : '#f43f5e'}
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={gx}
                        cy={gy}
                        r="4"
                        fill={status?.cleared ? '#34d399' : '#facc15'}
                        stroke="#0b1220"
                        strokeWidth="1.3"
                      />
                    </g>
                  );
                })}

                {/* Prism Tower */}
                <polygon
                  points="0,-9 7,5 -7,5"
                  transform={`translate(${(LANDMARK_SHRINE.x * 100) / PLAYABLE_RADIUS}, ${(LANDMARK_SHRINE.z * 100) / PLAYABLE_RADIUS})`}
                  fill="#38bdf8"
                />

                {/* 4 Pokemon Centers (+) */}
                {LUMIOSE_POKE_CENTERS.map((pc) => {
                  const cx = (pc.x * 100) / PLAYABLE_RADIUS;
                  const cy = (pc.z * 100) / PLAYABLE_RADIUS;
                  return (
                    <g key={pc.id} transform={`translate(${cx}, ${cy})`}>
                      <circle cx="0" cy="0" r="6.5" fill="#0b1220" stroke="#f43f5e" strokeWidth="1.4" />
                      <rect x="-3.8" y="-1.2" width="7.6" height="2.4" fill="#ffffff" rx="0.5" />
                      <rect x="-1.2" y="-3.8" width="2.4" height="7.6" fill="#ffffff" rx="0.5" />
                    </g>
                  );
                })}

                {/* Blue Player Heading Arrow */}
                <g
                  transform={`translate(${(hud.playerPos.x * 100) / PLAYABLE_RADIUS}, ${(hud.playerPos.z * 100) / PLAYABLE_RADIUS}) rotate(${(-hud.playerPos.yaw * 180) / Math.PI})`}
                >
                  <polygon points="0,-10 6.5,7 0,3.5 -6.5,7" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.6" />
                </g>
              </svg>
            </div>
            <span className="-mt-2 px-2 py-0.5 rounded bg-[#0b1220] border border-white/25 group-hover:border-sky-400 text-[10px] font-bold text-sky-300 leading-tight z-10 shadow">
              [N] Map
            </span>
          </button>

          {/* Nearest Pokémon Center & Gym Distance Readout */}
          {(hud.nearestCenter || hud.nearestGym || hud.locationMode !== 'overworld') && (
            <div className="bg-[#0b1220]/88 border border-white/15 rounded-lg px-2.5 py-1.5 w-[210px] shadow-md text-[11px]">
              {hud.locationMode !== 'overworld' && (
                <div className="flex items-center gap-1 text-[10px] font-bold text-cyan-300 truncate mb-1 pb-1 border-b border-white/10">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">Inside: {hud.locationName}</span>
                </div>
              )}
              {hud.nearestCenter && (
                <div
                  className="flex items-center justify-between gap-2 text-slate-200"
                  title={hud.nearestCenter.name}
                >
                  <span className="flex items-center gap-1 text-rose-300 font-semibold truncate">
                    <HeartPulse className="w-3 h-3 shrink-0" />
                    <span>Nearest Center</span>
                  </span>
                  <span className="font-mono-num text-white font-bold shrink-0">
                    {hud.nearestCenter.distance}m {hud.nearestCenter.bearing}
                  </span>
                </div>
              )}
              {hud.nearestGym && (
                <div
                  className="mt-0.5 flex items-center justify-between gap-2 text-slate-200"
                  title={hud.nearestGym.name}
                >
                  <span className="flex items-center gap-1 text-amber-300 font-semibold truncate">
                    <Shield className="w-3 h-3 shrink-0" />
                    <span>Nearest Gym</span>
                  </span>
                  <span className="font-mono-num text-white font-bold shrink-0">
                    {hud.nearestGym.distance}m {hud.nearestGym.bearing}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Compact Quests Summary Strip */}
          {activeQuests.length > 0 && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setDrawerTab('quests');
                onToggleDex();
              }}
              className="bg-[#0b1220]/86 border border-white/15 hover:border-emerald-400/60 rounded-lg px-3 py-1.5 text-left w-[210px] shadow-md pointer-events-auto cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <span className="flex items-center gap-1">
                  <ScrollText className="w-3 h-3" />
                  Quests
                </span>
                <span className="font-mono-num text-slate-300">
                  {completedQuestCount}/{hud.quests.length}
                </span>
              </div>
              <div className="mt-1 flex flex-col gap-0.5">
                {activeQuests.map((q) => (
                  <div key={q.id} className="flex items-center justify-between gap-2 text-[11px] text-slate-200">
                    <span className="truncate">{q.title}</span>
                    <span className="font-mono-num text-amber-300 shrink-0">
                      {q.progress}/{q.target}
                    </span>
                  </div>
                ))}
              </div>
            </button>
          )}
        </div>

        {/* Top-Center: Legends Z-A Detection Eye Gauge + Weather/District Strip + Target Lock */}
        <div className="flex flex-col items-center gap-2">
          {/* Tapered Z-A Detection Eye Bar (Reference 2) */}
          <div
            className={`flex items-center gap-3 px-5 py-1 rounded-full border transition-colors ${
              hud.alertLevel === 'combat'
                ? 'bg-[#7f1d1d]/92 border-rose-400'
                : hud.alertLevel === 'spotted'
                  ? 'bg-[#78350f]/90 border-amber-400'
                  : 'bg-[#0b1220]/86 border-white/20'
            }`}
          >
            <span className="text-[11px] font-mono-num tracking-widest" style={{ color: eyeFill }}>
              &lt;&lt;&lt;&lt;
            </span>
            <svg width="20" height="14" viewBox="0 0 24 16" aria-hidden="true">
              <path
                d="M1 8C4.5 2.5 8.5 1 12 1s7.5 1.5 11 7c-3.5 5.5-7.5 7-11 7S4.5 13.5 1 8z"
                fill="#ffffff"
                stroke={eyeFill}
                strokeWidth="2"
              />
              <circle cx="12" cy="8" r="3.4" fill={eyeFill} />
            </svg>
            <span className="text-[11px] font-mono-num tracking-widest" style={{ color: eyeFill }}>
              &gt;&gt;&gt;&gt;
            </span>
          </div>

          <div className="bg-[#0b1220]/84 border border-white/15 rounded-lg px-3.5 py-1 flex items-center gap-2.5 text-xs text-slate-100 shadow-md">
            <div className="flex items-center gap-1.5">
              <WeatherIcon weather={hud.weather} size={15} />
              <span className="font-semibold whitespace-nowrap">{WEATHER_LABELS[hud.weather]}</span>
              <span className="font-mono-num text-[11px] text-slate-400">{hud.weatherTimer}s</span>
            </div>
            <span className="text-slate-500">·</span>
            <span className="text-sky-300 hidden sm:inline whitespace-nowrap">
              {WEATHER_TYPE_BOOSTS[hud.weather].slice(0, 2).join('/')}
            </span>
            <span className="text-slate-500 hidden sm:inline">·</span>
            <span className="text-emerald-300 font-semibold whitespace-nowrap">
              {hud.locationMode === 'overworld' ? BIOME_LABELS[hud.biome] : hud.locationName}
            </span>
          </div>

          {hud.target && (
            <div className="bg-[#0b1220]/92 border border-amber-400/60 rounded-lg px-4 py-2 min-w-[280px] shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display font-bold text-sm text-white">
                  {hud.target.name}
                </span>
                <div className="flex items-center gap-2">
                  {hud.target.activeMoveName && (
                    <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold uppercase tracking-wider">
                      {hud.target.activeMoveName}
                    </span>
                  )}
                  {hud.target.level !== undefined ? (
                    <span className="font-mono-num text-xs text-amber-300">
                      Lv.{hud.target.level}
                      {hud.target.kind === 'pokemon' ? ` · ${hud.target.catchPreviewPct}%` : ' · Gym'}
                    </span>
                  ) : (
                    <span className="font-mono-num text-xs text-sky-300">
                      {Math.max(0, Math.round(hud.target.hp))}/{hud.target.maxHp}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">{hud.target.subtitle}</div>
              <div className="mt-1.5 h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.target.hp / hud.target.maxHp) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Z-A Royale Wins + Ticket Points Progress + Utility Controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Quests, Gyms, and Pokédex (Tab)"
              title="Quests, Gyms & Pokédex [Tab]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleDex();
              }}
              className="h-9 px-3 rounded-lg bg-[#0b1220]/90 border border-white/15 hover:border-emerald-400 text-slate-100 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-emerald-300" />
              <span className="hidden md:inline">Journal</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Cycle Weather (T)"
              title="Cycle Weather [T]"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleWeather();
              }}
              className="w-9 h-9 rounded-lg bg-[#0b1220]/90 border border-white/15 hover:border-sky-400 text-slate-100 flex items-center justify-center cursor-pointer"
            >
              <CloudSun className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
              title="Mute / Unmute [M]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-9 h-9 rounded-lg bg-[#0b1220]/90 border border-white/15 hover:border-white/40 text-slate-100 flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause Game (Esc)"
              title="Pause [Esc]"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-9 h-9 rounded-lg bg-[#0b1220]/90 border border-white/15 hover:border-white/40 text-slate-100 flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Z-A Royale Win Counter, Wallet & Pink Ticket Progress Bar (Reference 2) */}
          <div className="bg-[#0b1220]/88 border border-white/15 rounded-lg px-3.5 py-2 min-w-[204px] text-right shadow-lg">
            <div className="flex items-baseline justify-between gap-3">
              <span className="px-1.5 py-0.5 rounded bg-emerald-400/20 border border-emerald-400/50 text-emerald-300 font-mono-num text-[11px] font-extrabold">
                RANK {hud.zaRank}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-display font-extrabold text-xl text-white font-mono-num">
                  {hud.royaleWins}
                </span>
                <span className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider">
                  WINS
                </span>
              </div>
            </div>

            <div className="mt-1 flex items-center justify-between text-xs font-mono-num">
              <span className="flex items-center gap-1 font-bold text-amber-300">
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span>₽ {hud.pokedollars.toLocaleString()}</span>
              </span>
              <span className="text-emerald-300 font-semibold">
                Homes {ownedHousesCount}/{hud.houses.length || 3}
              </span>
            </div>

            <div className="mt-1 flex items-center justify-between text-[11px] font-mono-num">
              <span className="text-slate-300">{hud.badges.length}/3 Badges</span>
              <span className="text-pink-300 font-bold">
                {hud.zaPoints}/{hud.zaNextRankThreshold}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-pink-500 to-rose-400 transition-all duration-200"
                style={{ width: `${ticketPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* CENTER RETICLE (0, 0) */}
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      >
        <div
          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors duration-100 ${
            hud.target?.kind === 'pokemon' || hud.target?.kind === 'gym_pokemon'
              ? 'border-amber-400'
              : hud.target?.kind === 'destructible'
                ? 'border-rose-400'
                : 'border-white/75'
          }`}
        >
          <div className="w-1 h-1 rounded-full bg-white" />
        </div>
      </div>

      {/* TRANSIENT GLOWING CYAN "VS" BATTLE BANNER (Reference 1) */}
      {hud.vsBanner && (
        <div className="fixed inset-x-0 top-1/3 -translate-y-1/2 flex flex-col items-center justify-center pointer-events-none">
          <div
            className="font-display font-black italic text-7xl sm:text-8xl tracking-tight text-white select-none"
            style={{
              textShadow: '0 0 28px #22d3ee, 0 0 56px #06b6d4, 0 4px 12px rgba(0,0,0,0.8)',
            }}
          >
            VS
          </div>
          <div className="mt-1 px-5 py-1.5 rounded-md bg-[#0b1220]/90 border border-cyan-300/60 text-center shadow-2xl">
            <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
              {hud.vsBanner.trainerLabel}
            </div>
            <div className="font-display font-bold text-base text-white">
              {hud.vsBanner.opponentName}
            </div>
          </div>
        </div>
      )}

      {/* MID-RIGHT BATTLE EVENT CARDS (Reference 2 & 3 Style) */}
      {hud.recentEvents.length > 0 && (
        <div className="fixed right-4 top-1/2 -translate-y-1/2 flex flex-col items-end gap-1.5 max-w-[270px]">
          {hud.recentEvents.map((ev) => (
            <div
              key={ev.id}
              className={`text-xs font-semibold px-3 py-1.5 rounded-md bg-[#0f172a]/88 border shadow-md ${
                ev.tone === 'quest'
                  ? 'text-emerald-200 border-emerald-400/50'
                  : ev.tone === 'mega'
                    ? 'text-cyan-200 border-cyan-400/50'
                    : ev.tone === 'super' || ev.tone === 'capture' || ev.tone === 'level'
                      ? 'text-amber-200 border-amber-400/45'
                      : ev.tone === 'damage' || ev.tone === 'resist'
                        ? 'text-rose-200 border-rose-400/45'
                        : 'text-slate-100 border-white/15'
              }`}
            >
              {ev.text}
            </div>
          ))}
        </div>
      )}

      {/* CONTEXTUAL INTERACTION PROMPT */}
      {hud.nearbyPrompt &&
        !hud.nurseJoyCenterName &&
        !hud.houseModalTarget &&
        !hud.starterModalOpen && (
          <div className="fixed bottom-32 left-1/2 -translate-x-1/2 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onInteract();
              }}
              className={`flex items-center gap-3 px-4 py-2 rounded-lg border shadow-xl cursor-pointer transition-colors ${
                hud.nearbyPrompt.kind === 'pokemon_center' ||
                hud.nearbyPrompt.kind === 'enter_pokecenter' ||
                hud.nearbyPrompt.kind === 'house_bed' ||
                hud.nearbyPrompt.kind === 'choose_starter'
                  ? 'bg-[#0b1220]/94 border-emerald-400 text-white hover:bg-emerald-950/90'
                  : hud.nearbyPrompt.kind === 'gym' ||
                      hud.nearbyPrompt.kind === 'enter_gym' ||
                      hud.nearbyPrompt.kind === 'house_for_sale' ||
                      hud.nearbyPrompt.kind === 'enter_house'
                    ? 'bg-[#0b1220]/94 border-amber-400 text-white hover:bg-amber-950/90'
                    : 'bg-[#0b1220]/92 border-sky-400 text-white hover:bg-sky-950/90'
              }`}
            >
              {hud.nearbyPrompt.kind === 'choose_starter' ? (
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : hud.nearbyPrompt.kind === 'pokemon_center' ||
                hud.nearbyPrompt.kind === 'enter_pokecenter' ||
                hud.nearbyPrompt.kind === 'house_bed' ? (
                <HeartPulse className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : hud.nearbyPrompt.kind === 'house_for_sale' ||
                hud.nearbyPrompt.kind === 'enter_house' ? (
                <Home className="w-4 h-4 text-amber-300 shrink-0" />
              ) : hud.nearbyPrompt.kind === 'exit_interior' ? (
                <LogOut className="w-4 h-4 text-sky-300 shrink-0" />
              ) : hud.nearbyPrompt.kind === 'quest_board' ? (
                <ScrollText className="w-4 h-4 text-emerald-300 shrink-0" />
              ) : (
                <Shield className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <div className="text-left">
                <div className="text-xs font-bold leading-tight">{hud.nearbyPrompt.title}</div>
                <div className="text-[11px] text-slate-300 leading-tight">{hud.nearbyPrompt.subtitle}</div>
              </div>
              <span className="ml-1 px-2 py-1 rounded bg-white/15 text-xs font-bold text-amber-300 whitespace-nowrap">
                {hud.nearbyPrompt.actionLabel}
              </span>
            </button>
          </div>
        )}

      {/* BOTTOM PERIMETER: Active Partner + 6-Slot Party Strip (Left) · Diamond 4-Move Wheel + Ball Belt (Right) */}
      <div className="fixed bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-4">
        {/* Bottom-Left: Active Partner Card + 6-Slot Z-A Party Strip */}
        <div className="flex flex-col items-start gap-2 pointer-events-auto">
          {!activePartner && (
            <div className="bg-[#0b1220]/92 border border-emerald-400/50 rounded-lg px-3.5 py-2.5 max-w-[290px] shadow-xl">
              <div className="flex items-center gap-2 text-emerald-300 font-display font-bold text-sm">
                <PokeballIcon ballType="poke" size={16} />
                <span>Choose Your Starter Pokémon</span>
              </div>
              <p className="mt-1 text-xs text-slate-200 leading-snug">
                Step up to the Starter Showcase Pedestal ahead and press{' '}
                <strong className="text-amber-300">[B]</strong> to pick Pichu, Riolu, Froakie,
                or Scorbunny.
              </p>
            </div>
          )}
          {activePartner && activeSp && (
            <div className="bg-[#0b1220]/92 border border-white/15 rounded-lg px-3.5 py-2.5 min-w-[274px] shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: TYPE_COLORS[activeSp.types[0]] }}
                  />
                  <span className="font-display font-bold text-base text-white">
                    {hud.isMegaActive ? activeSp.megaTitle : activePartner.nickname}
                  </span>
                </div>
                <span className="font-mono-num text-xs font-bold text-amber-300">
                  Lv.{activePartner.level}
                </span>
              </div>

              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300">
                <div className="flex items-center gap-1.5">
                  {activeSp.types.map((t) => (
                    <span key={t} style={{ color: TYPE_COLORS[t] }} className="font-semibold">
                      {t}
                    </span>
                  ))}
                </div>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {activePartner.hp}/{activePartner.maxHp}
                </span>
              </div>

              {/* Clean Green/Yellow/Red HP Bar */}
              <div className="mt-1 h-2 w-full bg-slate-800 rounded-sm overflow-hidden">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${hpPct}%`,
                    backgroundColor: hpPct > 45 ? '#22c55e' : hpPct > 22 ? '#facc15' : '#ef4444',
                  }}
                />
              </div>

              {/* Mega Charge + Recall [V] + Berry [H] */}
              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!megaReady}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onMegaEvolve();
                  }}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold whitespace-nowrap ${
                    hud.isMegaActive
                      ? 'bg-rose-500/30 border border-rose-400 text-rose-200'
                      : megaReady
                        ? 'bg-gradient-to-r from-rose-500 to-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 border border-white/10 text-slate-400'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {hud.isMegaActive
                      ? `MEGA ${hud.megaRemainingSeconds}s`
                      : megaReady
                        ? '[G] MEGA'
                        : `[G] ${hud.megaCharge}%`}
                  </span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleRecall();
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-white/15 text-[11px] font-semibold text-sky-200 cursor-pointer whitespace-nowrap"
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>{hud.partnerRecalled ? '[V] Send' : '[V] Recall'}</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseBerry();
                  }}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-[11px] font-semibold text-emerald-200 cursor-pointer whitespace-nowrap"
                >
                  [H] Berry · {hud.berries}
                </button>
              </div>

              <div className="mt-1.5 h-1 w-full bg-slate-800/80 rounded-sm overflow-hidden">
                <div className="h-full bg-amber-400" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          )}

          {/* 6-Slot Party Switch Strip (< [1]..[6] >) */}
          <div className="flex items-center gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const mon = hud.party[idx];
              const active = idx === hud.activePartyIndex;
              if (!mon) {
                return (
                  <div
                    key={idx}
                    className="w-11 h-11 rounded-md border border-white/10 bg-[#0b1220]/55 flex items-center justify-center text-[10px] font-mono-num text-slate-600"
                  >
                    {idx + 1}
                  </div>
                );
              }
              const sp = getSpeciesById(mon.speciesId);
              const fainted = mon.hp <= 0;
              return (
                <button
                  key={mon.uid}
                  type="button"
                  tabIndex={-1}
                  disabled={fainted}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSwitchPartner(idx);
                  }}
                  title={`${mon.nickname} Lv.${mon.level}`}
                  className={`w-11 h-11 rounded-md border p-1 flex flex-col items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#12263f] border-cyan-400 text-white shadow-md'
                      : fainted
                        ? 'bg-[#0b1220]/60 border-white/10 text-slate-500 opacity-55 cursor-not-allowed'
                        : 'bg-[#0b1220]/85 border-white/20 text-slate-200 hover:border-white/50'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[9px] font-mono-num leading-none">
                    <span className="text-amber-300">{idx + 1}</span>
                    <span>{mon.level}</span>
                  </div>
                  <span
                    className="text-[11px] font-display font-extrabold leading-none"
                    style={{ color: TYPE_COLORS[sp.types[0]] }}
                  >
                    {mon.nickname.slice(0, 3).toUpperCase()}
                  </span>
                  <div className="w-full h-1 bg-slate-800 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${Math.max(0, (mon.hp / mon.maxHp) * 100)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Right: Legends Z-A Diamond 4-Move Cooldown Wheel + Guard & Ball Belt */}
        <div className="flex items-end gap-3 pointer-events-auto">
          <div className="flex flex-col gap-1.5 items-end">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onGuard();
              }}
              className="relative overflow-hidden px-3 py-1.5 rounded-md bg-[#0b1220]/90 border border-white/20 hover:border-sky-400 text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <span className="text-sky-300 font-mono-num mr-1.5">[Q]</span>
              <span>Guard</span>
              {hud.dodgeCooldownRatio > 0 && (
                <div
                  className="absolute inset-0 bg-black/60 pointer-events-none"
                  style={{ transform: `scaleY(${hud.dodgeCooldownRatio})`, transformOrigin: 'bottom' }}
                />
              )}
            </button>

            <div className="flex items-center bg-[#0b1220]/90 border border-white/20 rounded-md p-1 gap-1">
              {(['poke', 'great', 'ultra'] as BallType[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectBall(b);
                  }}
                  title={`${BALL_LABELS[b]} (${hud.balls[b]})`}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-mono-num cursor-pointer ${
                    hud.selectedBall === b
                      ? 'bg-white/20 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <PokeballIcon ballType={b} size={15} />
                  <span>{hud.balls[b]}</span>
                </button>
              ))}
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onThrowBall();
                }}
                className="ml-1 px-2.5 py-1 rounded bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                [F] Throw
              </button>
            </div>
          </div>

          {/* 4-Node Diamond Cross Layout (Top=slot 3 [U], Left=slot 0 [LMB/J], Right=slot 2 [E/RMB], Bottom=slot 1 [K]) */}
          {activeSp && (
            <div className="grid grid-cols-3 grid-rows-3 w-[274px] h-[244px] items-center justify-items-center">
              <div className="col-start-2 row-start-1">
                <DiamondMoveNode
                  move={activeSp.moves[3]}
                  slot={3}
                  bind={MOVE_BINDS[3]}
                  cdRatio={hud.moveCooldownRatios[3]}
                  cdSec={hud.moveCooldownSeconds[3]}
                  onTrigger={onTriggerMove}
                />
              </div>
              <div className="col-start-1 row-start-2">
                <DiamondMoveNode
                  move={activeSp.moves[0]}
                  slot={0}
                  bind={MOVE_BINDS[0]}
                  cdRatio={hud.moveCooldownRatios[0]}
                  cdSec={hud.moveCooldownSeconds[0]}
                  onTrigger={onTriggerMove}
                />
              </div>
              <div className="col-start-2 row-start-2 w-9 h-9 rounded-full border border-cyan-400/50 bg-[#0b1220]/90 flex items-center justify-center text-[10px] font-display font-bold text-cyan-300 shadow-lg">
                Z-A
              </div>
              <div className="col-start-3 row-start-2">
                <DiamondMoveNode
                  move={activeSp.moves[2]}
                  slot={2}
                  bind={MOVE_BINDS[2]}
                  cdRatio={hud.moveCooldownRatios[2]}
                  cdSec={hud.moveCooldownSeconds[2]}
                  onTrigger={onTriggerMove}
                />
              </div>
              <div className="col-start-2 row-start-3">
                <DiamondMoveNode
                  move={activeSp.moves[1]}
                  slot={1}
                  bind={MOVE_BINDS[1]}
                  cdRatio={hud.moveCooldownRatios[1]}
                  cdSec={hud.moveCooldownSeconds[1]}
                  onTrigger={onTriggerMove}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* QUESTS, GYMS & GEN 1-8 POKEDEX DRAWER [Tab] */}
      {dexOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4 pointer-events-auto">
          <div className="w-full max-w-4xl max-h-[85vh] flex flex-col bg-[#0f172a] border border-white/15 rounded-xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div>
                <h2 className="font-display font-bold text-lg text-white">
                  Lumiose Z-A Journal · Quests, Gyms, Houses &amp; Pokédex
                </h2>
                <p className="text-xs text-slate-400">
                  Rank <span className="text-emerald-300 font-bold">{hud.zaRank}</span> ({hud.zaPoints} pts) ·{' '}
                  <span className="text-amber-300 font-mono-num">₽ {hud.pokedollars.toLocaleString()}</span> ·{' '}
                  Badges <span className="text-amber-300 font-mono-num">{hud.badges.length}/3</span> ·{' '}
                  Houses <span className="text-emerald-300 font-mono-num">{ownedHousesCount}/{hud.houses.length || 3}</span> ·{' '}
                  Dex <span className="font-mono-num">{hud.pokedexCaught.length}/{POKEMON_SPECIES.length}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleDex}
                className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
              >
                Close [Tab]
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 px-5 py-2.5 border-b border-white/10 bg-[#0b1220]">
              {(
                [
                  { id: 'quests', label: `Quests (${completedQuestCount}/${hud.quests.length})` },
                  { id: 'gyms', label: `Lumiose Gyms (${hud.badges.length}/3)` },
                  { id: 'houses', label: `Houses (${ownedHousesCount}/${hud.houses.length || 3})` },
                  { id: 'dex', label: `Pokédex Gen I–VIII (${hud.pokedexCaught.length}/${POKEMON_SPECIES.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrawerTab(t.id)}
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    drawerTab === t.id
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {drawerTab === 'quests' && (
              <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3">
                {hud.quests.map((q) => (
                  <div
                    key={q.id}
                    className={`p-4 rounded-lg border ${
                      q.completed
                        ? 'bg-emerald-950/35 border-emerald-400/50'
                        : 'bg-[#162238] border-white/12'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-white">{q.title}</span>
                      <span
                        className={`font-mono-num text-xs font-bold ${
                          q.completed ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {q.completed ? 'COMPLETED' : `${q.progress}/${q.target}`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{q.description}</p>
                    <div className="mt-2.5 h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden">
                      <div
                        className={`h-full ${q.completed ? 'bg-emerald-400' : 'bg-amber-400'}`}
                        style={{ width: `${Math.min(100, (q.progress / q.target) * 100)}%` }}
                      />
                    </div>
                    <div className="mt-2 text-[11px] text-sky-300">Reward: {q.rewardText}</div>
                  </div>
                ))}
              </div>
            )}

            {drawerTab === 'gyms' && (
              <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-3">
                {hud.gyms.map((g) => (
                  <div
                    key={g.id}
                    className={`p-4 rounded-lg border flex flex-col justify-between ${
                      g.cleared
                        ? 'bg-emerald-950/35 border-emerald-400/50'
                        : 'bg-[#162238] border-white/12'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className="text-[11px] font-bold uppercase tracking-wider"
                          style={{ color: TYPE_COLORS[g.specialty] }}
                        >
                          {g.specialty} Gym
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            g.cleared ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {g.cleared ? 'BADGE EARNED' : 'CHALLENGE READY'}
                        </span>
                      </div>
                      <h3 className="mt-1 font-display font-bold text-base text-white">{g.name}</h3>
                      <p className="text-xs text-slate-300 mt-0.5">Leader: {g.leaderName}</p>
                      <p className="text-xs text-amber-300 mt-2">Prize: {g.badgeName}</p>
                    </div>
                    <div className="mt-3 text-[11px] text-slate-400">
                      Enter the Gym building in Lumiose with [B] to challenge the Leader inside.
                    </div>
                  </div>
                ))}
              </div>
            )}

            {drawerTab === 'houses' && (
              <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-3">
                {hud.houses.map((h) => {
                  const dx = h.position.x - hud.playerPos.x;
                  const dz = h.position.z - hud.playerPos.z;
                  const dist = Math.round(Math.hypot(dx, dz));
                  const dir = compassBearing(dx, dz);
                  return (
                    <div
                      key={h.id}
                      className={`p-4 rounded-lg border flex flex-col justify-between ${
                        h.owned
                          ? 'bg-emerald-950/35 border-emerald-400/50'
                          : 'bg-[#162238] border-white/12'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                            {h.district}
                          </span>
                          <span
                            className={`text-[11px] font-bold ${
                              h.owned ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {h.owned ? 'OWNED' : 'FOR SALE'}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display font-bold text-base text-white">{h.name}</h3>
                        <p className="text-sm font-mono-num font-bold text-amber-300 mt-1">
                          ₽ {h.price.toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-300 mt-1.5 font-mono-num">
                          Distance: {dist}m {dir}
                        </p>
                      </div>
                      <div className="mt-3 text-[11px] text-slate-400">
                        {h.owned
                          ? 'Approach the front door and press [B] to enter your private home.'
                          : 'Follow the golden H on your minimap and press [B] at the sign to buy.'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {drawerTab === 'dex' && (
              <>
                <div className="flex flex-wrap gap-1.5 px-5 py-2 border-b border-white/10 bg-[#0b1220]">
                  <button
                    type="button"
                    onClick={() => setGenFilter('all')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      genFilter === 'all' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    All Gens
                  </button>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGenFilter(g)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                        genFilter === g ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      Gen {g}
                    </button>
                  ))}
                </div>
                <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredDex.map((sp) => {
                    const caught = hud.pokedexCaught.includes(sp.id);
                    return (
                      <div
                        key={sp.id}
                        className={`p-3 rounded-lg border ${
                          caught
                            ? 'bg-[#162238] border-emerald-400/45'
                            : 'bg-[#0b1220]/80 border-white/10 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display font-bold text-sm text-white">
                            #{String(sp.dexNumber).padStart(3, '0')} {sp.name}
                          </span>
                          <span className="text-[11px] font-mono-num text-slate-300">
                            Gen {sp.generation}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs">
                          {sp.types.map((t) => (
                            <span key={t} style={{ color: TYPE_COLORS[t] }} className="font-semibold">
                              {t}
                            </span>
                          ))}
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-300">{WEATHER_LABELS[sp.weatherBoost]}</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                          <span>{sp.moves[3].name}</span>
                          <span className={caught ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                            {caught ? 'Caught' : 'Wild'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {/* FULL LUMIOSE CITY MAP OVERLAY [N] */}
      {mapOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4 pointer-events-auto"
          onClick={onToggleMap}
        >
          <div
            className="w-full max-w-5xl max-h-[88vh] flex flex-col bg-[#0f172a] border border-white/15 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div>
                <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-sky-400" />
                  Lumiose City Map · {hud.locationMode === 'overworld' ? BIOME_LABELS[hud.biome] : hud.locationName}
                </h2>
                <p className="text-xs text-slate-400">
                  Coords ({Math.round(hud.playerPos.x)}, {Math.round(hud.playerPos.z)}) ·{' '}
                  {hud.nearestCenter
                    ? `Nearest Center: ${hud.nearestCenter.distance}m ${hud.nearestCenter.bearing}`
                    : 'Inside Center'}{' '}
                  ·{' '}
                  {hud.nearestGym
                    ? `Nearest Gym: ${hud.nearestGym.distance}m ${hud.nearestGym.bearing}`
                    : 'At Gym'}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleMap}
                className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
              >
                Close [N / Esc]
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-6 items-center">
              {/* Large Enlarged City Map */}
              <div className="flex flex-col items-center justify-center">
                <div className="relative rounded-full p-2 bg-[#0b1220] border-2 border-sky-400/45 shadow-2xl">
                  <svg
                    className="w-[300px] h-[300px] sm:w-[410px] sm:h-[410px]"
                    viewBox="-122 -122 244 244"
                    aria-label="Expanded Lumiose City Map"
                  >
                    <circle cx="0" cy="0" r="110" fill="#182132" stroke="rgba(148,163,184,0.35)" strokeWidth="1.5" />
                    {/* Cardinal Directions */}
                    <text x="0" y="-113" textAnchor="middle" fill="#e2e8f0" fontSize="8" fontWeight="800">N</text>
                    <text x="0" y="119" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="700">S</text>
                    <text x="116" y="3" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="700">E</text>
                    <text x="-116" y="3" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="700">W</text>

                    {/* Concentric Boulevards & Avenues */}
                    <circle cx="0" cy="-2" r="34" fill="none" stroke="rgba(226,232,240,0.24)" strokeWidth="4.5" />
                    <circle cx="0" cy="-2" r="62" fill="none" stroke="rgba(226,232,240,0.18)" strokeWidth="4.5" />
                    <circle cx="0" cy="-2" r="92" fill="none" stroke="rgba(226,232,240,0.14)" strokeWidth="3.5" />
                    <line x1="-108" y1="-3" x2="108" y2="-3" stroke="rgba(226,232,240,0.26)" strokeWidth="5" />
                    <line x1="0" y1="-108" x2="0" y2="108" stroke="rgba(226,232,240,0.26)" strokeWidth="5" />

                    {/* 6 Wild Zones */}
                    {LUMIOSE_WILD_ZONES.map((wz, idx) => {
                      const scale = 100 / PLAYABLE_RADIUS;
                      const zx = wz.center.x * scale;
                      const zy = wz.center.z * scale;
                      const zr = wz.radius * scale;
                      return (
                        <g key={wz.id}>
                          <circle
                            cx={zx}
                            cy={zy}
                            r={zr}
                            fill="#22c55e33"
                            stroke="#4ade80bb"
                            strokeWidth="1.5"
                          />
                          <text
                            x={zx}
                            y={zy + 2.5}
                            textAnchor="middle"
                            fill="#bbf7d0"
                            fontSize="7"
                            fontWeight="800"
                          >
                            Z{idx + 1}
                          </text>
                        </g>
                      );
                    })}

                    {/* Buyable / Owned Houses */}
                    {hud.houses.map((house) => {
                      const hx = (house.position.x * 100) / PLAYABLE_RADIUS;
                      const hy = (house.position.z * 100) / PLAYABLE_RADIUS;
                      return (
                        <g key={house.id} transform={`translate(${hx}, ${hy})`}>
                          <circle
                            cx="0"
                            cy="0"
                            r="6.2"
                            fill={house.owned ? '#065f46' : '#78350f'}
                            stroke={house.owned ? '#34d399' : '#f59e0b'}
                            strokeWidth="1.3"
                          />
                          <text x="0" y="2.4" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="800">
                            H
                          </text>
                        </g>
                      );
                    })}

                    {/* 3 Lumiose Gyms */}
                    {LUMIOSE_GYMS.map((g) => {
                      const status = hud.gyms.find((s) => s.id === g.id);
                      const gx = (g.position.x * 100) / PLAYABLE_RADIUS;
                      const gy = (g.position.z * 100) / PLAYABLE_RADIUS;
                      return (
                        <g key={g.id}>
                          <circle
                            cx={gx}
                            cy={gy}
                            r="9.5"
                            fill={status?.cleared ? '#22c55e28' : '#f43f5e36'}
                            stroke={status?.cleared ? '#34d399' : '#f43f5e'}
                            strokeWidth="1.4"
                          />
                          <circle
                            cx={gx}
                            cy={gy}
                            r="4.2"
                            fill={status?.cleared ? '#34d399' : '#facc15'}
                            stroke="#0b1220"
                            strokeWidth="1.2"
                          />
                        </g>
                      );
                    })}

                    {/* Prism Tower */}
                    <polygon
                      points="0,-8 6.5,5 -6.5,5"
                      transform={`translate(${(LANDMARK_SHRINE.x * 100) / PLAYABLE_RADIUS}, ${(LANDMARK_SHRINE.z * 100) / PLAYABLE_RADIUS})`}
                      fill="#38bdf8"
                      stroke="#ffffff"
                      strokeWidth="0.9"
                    />

                    {/* 4 Pokemon Centers */}
                    {LUMIOSE_POKE_CENTERS.map((pc) => {
                      const cx = (pc.x * 100) / PLAYABLE_RADIUS;
                      const cy = (pc.z * 100) / PLAYABLE_RADIUS;
                      return (
                        <g key={pc.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="6" fill="#0b1220" stroke="#f43f5e" strokeWidth="1.4" />
                          <rect x="-3.4" y="-1.1" width="6.8" height="2.2" fill="#ffffff" rx="0.4" />
                          <rect x="-1.1" y="-3.4" width="2.2" height="6.8" fill="#ffffff" rx="0.4" />
                        </g>
                      );
                    })}

                    {/* Player Arrow */}
                    <g
                      transform={`translate(${(hud.playerPos.x * 100) / PLAYABLE_RADIUS}, ${(hud.playerPos.z * 100) / PLAYABLE_RADIUS}) rotate(${(-hud.playerPos.yaw * 180) / Math.PI})`}
                    >
                      <polygon points="0,-9.5 6,6.5 0,3.2 -6,6.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
                    </g>
                  </svg>
                </div>
              </div>

              {/* Tactical Legend & Live Distance Directory */}
              <div className="flex flex-col gap-3.5 text-xs">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300 mb-1.5">
                    Pokémon Centers (+)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {LUMIOSE_POKE_CENTERS.map((pc) => {
                      const dx = pc.x - hud.playerPos.x;
                      const dz = pc.z - hud.playerPos.z;
                      const dist = Math.round(Math.hypot(dx, dz));
                      const dir = dist <= 3 ? 'HERE' : compassBearing(dx, dz);
                      return (
                        <div key={pc.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#162238] border border-white/10">
                          <span className="truncate text-slate-200">{pc.name.replace(' Pokémon Center', '')}</span>
                          <span className="font-mono-num font-bold text-rose-300 shrink-0">{dist}m {dir}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1.5">
                    Lumiose Gyms
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {LUMIOSE_GYMS.map((g) => {
                      const status = hud.gyms.find((s) => s.id === g.id);
                      const dx = g.position.x - hud.playerPos.x;
                      const dz = g.position.z - hud.playerPos.z;
                      const dist = Math.round(Math.hypot(dx, dz));
                      const dir = dist <= 3 ? 'HERE' : compassBearing(dx, dz);
                      return (
                        <div key={g.id} className="px-2.5 py-1.5 rounded bg-[#162238] border border-white/10">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold text-white truncate">{g.name.replace(' Gym', '')}</span>
                            <span className="font-mono-num font-bold text-amber-300 shrink-0">{dist}m {dir}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {status?.cleared ? 'Badge Earned' : `${g.leaderName} · ${g.specialty}`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-1.5">
                    Wild Zones &amp; Houses
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {LUMIOSE_WILD_ZONES.map((wz, idx) => {
                      const dx = wz.center.x - hud.playerPos.x;
                      const dz = wz.center.z - hud.playerPos.z;
                      const dist = Math.round(Math.hypot(dx, dz));
                      const dir = dist <= wz.radius ? 'INSIDE' : compassBearing(dx, dz);
                      return (
                        <div key={wz.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#162238] border border-white/10">
                          <span className="truncate text-slate-200">
                            <strong className="text-emerald-300">Z{idx + 1}</strong> {wz.label.split(' · ')[1]}
                          </span>
                          <span className="font-mono-num font-bold text-emerald-300 shrink-0">
                            {dir === 'INSIDE' ? 'INSIDE' : `${dist}m ${dir}`}
                          </span>
                        </div>
                      );
                    })}
                    {hud.houses.map((h) => {
                      const dx = h.position.x - hud.playerPos.x;
                      const dz = h.position.z - hud.playerPos.z;
                      const dist = Math.round(Math.hypot(dx, dz));
                      const dir = dist <= 4 ? 'HERE' : compassBearing(dx, dz);
                      return (
                        <div key={h.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#162238] border border-white/10">
                          <span className="truncate text-slate-200">
                            <strong className={h.owned ? 'text-emerald-300' : 'text-amber-300'}>H</strong> {h.name}
                          </span>
                          <span className="font-mono-num font-bold text-amber-300 shrink-0">
                            {h.owned ? 'OWNED' : `${dist}m ${dir}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

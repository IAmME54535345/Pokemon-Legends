import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { NurseJoyModal } from './components/NurseJoyModal';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { createInitialQuests } from './game/quests';
import type { HudSnapshot } from './game/types';
import { PrismWorldEngine } from './game/worldEngine';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  weather: 'clear',
  weatherTimer: 42,
  biome: 'centrico_plaza',
  playerPos: { x: 0, z: 42, yaw: 0 },
  pointerLocked: false,
  party: [],
  activePartyIndex: 0,
  partnerRecalled: false,
  partnerCastLabel: null,
  alertLevel: 'none',
  megaCharge: 55,
  isMegaActive: false,
  megaRemainingSeconds: 0,
  moveCooldownRatios: [0, 0, 0, 0],
  moveCooldownSeconds: [0, 0, 0, 0],
  dodgeCooldownRatio: 0,
  selectedBall: 'poke',
  balls: { poke: 18, great: 6, ultra: 3 },
  berries: 4,
  pokedexCaught: ['pikachu'],
  zaRank: 'Z',
  zaPoints: 0,
  zaNextRankThreshold: 110,
  royaleWins: 0,
  badges: [],
  quests: createInitialQuests(),
  gyms: [],
  activeGymId: null,
  nearbyPrompt: null,
  nurseJoyCenterName: null,
  vsBanner: null,
  stats: {
    caughtCount: 1,
    defeatedCount: 0,
    propsDestroyed: 0,
    alphaDefeated: false,
    elapsedSeconds: 0,
  },
  target: null,
  recentEvents: [],
  outcomeReason: '',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PrismWorldEngine | null>(null);
  const [selectedStarter, setSelectedStarter] = useState<string>('pikachu');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [dexOpen, setDexOpen] = useState(false);

  const starterRef = useRef(selectedStarter);
  starterRef.current = selectedStarter;
  const phaseRef = useRef(hud.phase);
  phaseRef.current = hud.phase;
  const dexOpenRef = useRef(dexOpen);
  dexOpenRef.current = dexOpen;
  const nurseOpenRef = useRef(Boolean(hud.nurseJoyCenterName));
  nurseOpenRef.current = Boolean(hud.nurseJoyCenterName);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new PrismWorldEngine(mountRef.current, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewGame(starterRef.current);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      const phase = phaseRef.current;

      if (phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        engine.startNewGame(starterRef.current);
        return;
      }

      if (e.code === 'Tab' && phase === 'playing') {
        e.preventDefault();
        setDexOpen((prev) => !prev);
        return;
      }

      if (e.code === 'KeyM') {
        setMuted(engine.toggleMute());
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (nurseOpenRef.current) {
          engine.closeNurseJoy();
          return;
        }
        if (dexOpenRef.current) {
          setDexOpen(false);
          return;
        }
        if (phase === 'playing') {
          engine.setPhase('paused');
        } else if (phase === 'paused') {
          engine.setPhase('playing');
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const handleStart = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setDexOpen(false);
    engineRef.current?.startNewGame(selectedStarter);
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e1726]">
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {hud.phase === 'title' && (
        <TitleScreen
          selectedStarter={selectedStarter}
          onSelectStarter={setSelectedStarter}
          onStart={handleStart}
        />
      )}

      {hud.phase !== 'title' && (
        <GameHud
          hud={hud}
          muted={muted}
          dexOpen={dexOpen}
          onToggleDex={() => setDexOpen((p) => !p)}
          onToggleMute={() => {
            if (engineRef.current) setMuted(engineRef.current.toggleMute());
          }}
          onPause={() => engineRef.current?.setPhase('paused')}
          onCycleWeather={() => engineRef.current?.cycleWeather()}
          onSelectBall={(b) => engineRef.current?.selectBall(b)}
          onSwitchPartner={(i) => engineRef.current?.switchPartner(i)}
          onToggleRecall={() => engineRef.current?.toggleRecallPartner()}
          onTriggerMove={(slot) => engineRef.current?.triggerPartnerMove(slot)}
          onMegaEvolve={() => engineRef.current?.triggerMegaEvolve()}
          onGuard={() => engineRef.current?.triggerGuardDodge()}
          onThrowBall={() => engineRef.current?.throwPokeball()}
          onUseBerry={() => engineRef.current?.useBerry()}
          onInteract={() => engineRef.current?.triggerNearbyInteraction()}
        />
      )}

      {hud.phase === 'playing' && hud.nurseJoyCenterName && (
        <NurseJoyModal
          centerName={hud.nurseJoyCenterName}
          party={hud.party}
          balls={hud.balls}
          berries={hud.berries}
          onHeal={() => engineRef.current?.nurseJoyHeal()}
          onRestock={() => engineRef.current?.nurseJoyRestock()}
          onClose={() => engineRef.current?.closeNurseJoy()}
        />
      )}

      <StatusModal
        hud={hud}
        onResume={() => {
          setDexOpen(false);
          engineRef.current?.setPhase('playing');
        }}
        onRestart={handleStart}
        onTitle={() => {
          setDexOpen(false);
          engineRef.current?.resetRunState(selectedStarter, 'title');
        }}
      />
    </main>
  );
}


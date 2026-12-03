import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { HouseModal } from './components/HouseModal';
import { NurseJoyModal } from './components/NurseJoyModal';
import { StarterModal } from './components/StarterModal';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { createInitialQuests } from './game/quests';
import type { HudSnapshot } from './game/types';
import { PrismWorldEngine } from './game/worldEngine';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  starterChosen: false,
  starterModalOpen: false,
  locationMode: 'overworld',
  locationName: 'Lumiose City',
  weather: 'clear',
  weatherTimer: 42,
  biome: 'centrico_plaza',
  playerPos: { x: 0, z: 42, yaw: 0 },
  nearestCenter: null,
  nearestGym: null,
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
  pokedollars: 1200,
  pokedexCaught: [],
  zaRank: 'Z',
  zaPoints: 0,
  zaNextRankThreshold: 110,
  royaleWins: 0,
  badges: [],
  quests: createInitialQuests(),
  gyms: [],
  houses: [],
  activeGymId: null,
  nearbyPrompt: null,
  nurseJoyCenterName: null,
  houseModalTarget: null,
  vsBanner: null,
  stats: {
    caughtCount: 0,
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
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [dexOpen, setDexOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);

  const phaseRef = useRef(hud.phase);
  phaseRef.current = hud.phase;
  const dexOpenRef = useRef(dexOpen);
  dexOpenRef.current = dexOpen;
  const mapOpenRef = useRef(mapOpen);
  mapOpenRef.current = mapOpen;
  const starterOpenRef = useRef(hud.starterModalOpen);
  starterOpenRef.current = hud.starterModalOpen;
  const nurseOpenRef = useRef(Boolean(hud.nurseJoyCenterName));
  nurseOpenRef.current = Boolean(hud.nurseJoyCenterName);
  const houseOpenRef = useRef(Boolean(hud.houseModalTarget));
  houseOpenRef.current = Boolean(hud.houseModalTarget);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new PrismWorldEngine(
      mountRef.current,
      (snapshot) => {
        setHud(snapshot);
      },
      () => {
        setDexOpen(true);
      },
    );
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewGame();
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
        engine.startNewGame();
        return;
      }

      if (e.code === 'Tab' && phase === 'playing' && !starterOpenRef.current) {
        e.preventDefault();
        setMapOpen(false);
        setDexOpen((prev) => !prev);
        return;
      }

      if (
        e.code === 'KeyN' &&
        phase === 'playing' &&
        !starterOpenRef.current &&
        !nurseOpenRef.current &&
        !houseOpenRef.current
      ) {
        e.preventDefault();
        setDexOpen(false);
        setMapOpen((prev) => !prev);
        return;
      }

      if (e.code === 'KeyM') {
        setMuted(engine.toggleMute());
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (starterOpenRef.current) {
          engine.closeStarterModal();
          return;
        }
        if (nurseOpenRef.current) {
          engine.closeNurseJoy();
          return;
        }
        if (houseOpenRef.current) {
          engine.closeHouseModal();
          return;
        }
        if (mapOpenRef.current) {
          setMapOpen(false);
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
    setMapOpen(false);
    engineRef.current?.startNewGame();
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e1726]">
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {hud.phase === 'title' && <TitleScreen onStart={handleStart} />}

      {hud.phase !== 'title' && (
        <GameHud
          hud={hud}
          muted={muted}
          dexOpen={dexOpen}
          mapOpen={mapOpen}
          onToggleDex={() => {
            setMapOpen(false);
            setDexOpen((p) => !p);
          }}
          onToggleMap={() => {
            setDexOpen(false);
            setMapOpen((p) => !p);
          }}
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

      {hud.phase === 'playing' && hud.starterModalOpen && !hud.starterChosen && (
        <StarterModal
          onConfirm={(id) => engineRef.current?.chooseStarter(id)}
          onClose={() => engineRef.current?.closeStarterModal()}
        />
      )}

      {hud.phase === 'playing' && hud.nurseJoyCenterName && (
        <NurseJoyModal
          centerName={hud.nurseJoyCenterName}
          party={hud.party}
          balls={hud.balls}
          berries={hud.berries}
          pokedollars={hud.pokedollars}
          onHeal={() => engineRef.current?.nurseJoyHeal()}
          onRestock={() => engineRef.current?.nurseJoyRestock()}
          onBuyItem={(item) => engineRef.current?.buyShopItem(item) ?? false}
          onOpenQuests={() => {
            setMapOpen(false);
            setDexOpen(true);
          }}
          onChooseStarter={() => engineRef.current?.openStarterModal()}
          onClose={() => engineRef.current?.closeNurseJoy()}
        />
      )}

      {hud.phase === 'playing' && hud.houseModalTarget && (
        <HouseModal
          house={hud.houseModalTarget}
          pokedollars={hud.pokedollars}
          onBuy={(id) => engineRef.current?.buyHouse(id)}
          onClose={() => engineRef.current?.closeHouseModal()}
        />
      )}

      <StatusModal
        hud={hud}
        onResume={() => {
          setDexOpen(false);
          setMapOpen(false);
          engineRef.current?.setPhase('playing');
        }}
        onRestart={handleStart}
        onTitle={() => {
          setDexOpen(false);
          setMapOpen(false);
          engineRef.current?.resetRunState('pikachu', 'title');
        }}
      />
    </main>
  );
}


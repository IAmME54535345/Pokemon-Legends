import type { BallType, WeatherType } from '../game/types';

export function PokeballIcon({
  ballType = 'poke',
  size = 20,
}: {
  ballType?: BallType;
  size?: number;
}) {
  const topFill =
    ballType === 'ultra' ? '#1e293b' : ballType === 'great' ? '#2563eb' : '#ef4444';
  const accent = ballType === 'ultra' ? '#facc15' : ballType === 'great' ? '#ef4444' : '#ef4444';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#0f172a" />
      <path d="M3 12a9 9 0 0 1 18 0H3z" fill={topFill} />
      <path d="M3 12a9 9 0 0 0 18 0H3z" fill="#f8fafc" />
      {ballType === 'great' && (
        <>
          <path d="M5.5 7.5L8.5 10" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M18.5 7.5L15.5 10" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {ballType === 'ultra' && (
        <path d="M7.5 5.5v4M16.5 5.5v4" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
      )}
      <rect x="2.5" y="11" width="19" height="2" fill="#0f172a" />
      <circle cx="12" cy="12" r="3.4" fill="#0f172a" />
      <circle cx="12" cy="12" r="2" fill="#f8fafc" />
    </svg>
  );
}

export function WeatherIcon({
  weather,
  size = 18,
}: {
  weather: WeatherType;
  size?: number;
}) {
  if (weather === 'clear' || weather === 'harsh_sun') {
    const fill = weather === 'harsh_sun' ? '#fb923c' : '#facc15';
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="5" fill={fill} stroke="#0f172a" strokeWidth="1.5" />
        <path
          d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"
          stroke={fill}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (weather === 'rain' || weather === 'thunderstorm') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M6.5 15h11a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 8.2 7.2 4 4 0 0 0 6.5 15z"
          fill="#94a3b8"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        {weather === 'thunderstorm' ? (
          <path d="M13 15l-2.5 4h2.5l-1.5 3.5 4-5h-2.5L13 15z" fill="#facc15" />
        ) : (
          <path
            d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }
  if (weather === 'blizzard') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"
          stroke="#bae6fd"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.2" fill="#e0f2fe" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 9h14M6 13h14M3 17h12"
        stroke="#c4b5fd"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

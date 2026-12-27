import { useId, useState } from 'react';
import { DrinkVisualTheme } from '../types';

interface DrinkVisualProps {
  name: string;
  imageUrl?: string;
  theme: DrinkVisualTheme;
  className?: string;
  aspectClassName?: string;
}

export function DrinkVisual({
  name,
  imageUrl,
  theme,
  className = '',
  aspectClassName = 'aspect-[4/3]',
}: DrinkVisualProps) {
  const [failed, setFailed] = useState(false);
  const gradId = useId();
  const clipId = useId();

  const showImage = Boolean(imageUrl) && !failed;

  return (
    <div
      className={`relative overflow-hidden bg-[#EFECE7] ${aspectClassName} ${className}`}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#F1EEE9]">
          <svg
            viewBox="0 0 240 180"
            className="h-full w-full"
            role="img"
            aria-label={name}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.topColor} />
                <stop offset="100%" stopColor={theme.bottomColor} />
              </linearGradient>
              <clipPath id={clipId}>
                <path d="M84 44 L156 44 L148 144 Q147 151 140 151 L100 151 Q93 151 92 144 Z" />
              </clipPath>
            </defs>

            {/* Studio stone tabletop line */}
            <rect x="0" y="138" width="240" height="42" fill="#E6E1D9" />
            <ellipse cx="120" cy="152" rx="40" ry="6" fill="#000000" opacity="0.08" />

            {/* Glass body */}
            <g clipPath={`url(#${clipId})`}>
              <rect x="80" y="42" width="80" height="112" fill={`url(#${gradId})`} />
              {/* Optional milk foam cap */}
              {theme.foamColor && (
                <rect x="80" y="42" width="80" height="26" fill={theme.foamColor} opacity="0.96" />
              )}
              {/* Ice cubes */}
              <rect x="96" y="64" width="18" height="16" rx="3" fill="#FFFFFF" opacity="0.28" transform="rotate(-8 105 72)" />
              <rect x="122" y="70" width="19" height="16" rx="3" fill="#FFFFFF" opacity="0.24" transform="rotate(10 131 78)" />
              <rect x="108" y="88" width="17" height="15" rx="3" fill="#FFFFFF" opacity="0.2" transform="rotate(-4 116 95)" />

              {/* Pearls / jelly / mochi layer */}
              {theme.pearlType === 'dark' && (
                <g fill="#23140B" opacity="0.92">
                  <circle cx="101" cy="143" r="6" />
                  <circle cx="114" cy="145" r="6" />
                  <circle cx="127" cy="144" r="6" />
                  <circle cx="139" cy="142" r="5.5" />
                  <circle cx="107" cy="133" r="5.5" />
                  <circle cx="121" cy="134" r="5.8" />
                  <circle cx="134" cy="133" r="5.4" />
                </g>
              )}
              {theme.pearlType === 'golden' && (
                <g fill="#C98727" opacity="0.9">
                  <circle cx="102" cy="143" r="5.8" />
                  <circle cx="115" cy="145" r="6" />
                  <circle cx="128" cy="144" r="5.8" />
                  <circle cx="139" cy="142" r="5.2" />
                  <circle cx="108" cy="134" r="5.2" />
                  <circle cx="122" cy="134" r="5.5" />
                </g>
              )}
              {theme.pearlType === 'jelly' && (
                <g fill="#FFFFFF" opacity="0.72">
                  <rect x="97" y="136" width="11" height="10" rx="2" transform="rotate(-6 102 141)" />
                  <rect x="111" y="138" width="11" height="10" rx="2" transform="rotate(5 116 143)" />
                  <rect x="125" y="135" width="11" height="10" rx="2" transform="rotate(-8 130 140)" />
                  <rect x="135" y="128" width="10" height="9" rx="2" transform="rotate(12 140 132)" />
                  <rect x="104" y="125" width="10" height="9" rx="2" transform="rotate(9 109 129)" />
                </g>
              )}
              {theme.pearlType === 'taro' && (
                <g fill="#7C6387" opacity="0.88">
                  <circle cx="103" cy="142" r="6.5" />
                  <circle cx="118" cy="144" r="7" />
                  <circle cx="134" cy="142" r="6.5" />
                  <circle cx="110" cy="132" r="5.8" />
                  <circle cx="126" cy="132" r="6" />
                </g>
              )}
              {/* Soft glass highlight */}
              <path d="M92 48 L98 48 L104 146 L98 146 Z" fill="#FFFFFF" opacity="0.24" />
            </g>

            {/* Glass outline */}
            <path
              d="M84 44 L156 44 L148 144 Q147 151 140 151 L100 151 Q93 151 92 144 Z"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              opacity="0.8"
            />
            <ellipse
              cx="120"
              cy="44"
              rx="36"
              ry="4.5"
              fill={theme.foamColor ? theme.foamColor : theme.topColor}
              stroke="#FFFFFF"
              strokeWidth="1.5"
              opacity="0.95"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

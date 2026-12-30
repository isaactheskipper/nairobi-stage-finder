import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

interface TransportIllustrationProps {
  width?: number;
  height?: number;
  /** Unique prefix so multiple instances do not collide gradient IDs. */
  idPrefix?: string;
}

/**
 * Original stylised Nairobi matatu illustration for the STAGE green hero.
 * Vector port of the web `MatatuIllustration` so both platforms share the
 * same front-three-quarter minibus artwork.
 */
export const TransportIllustration: React.FC<TransportIllustrationProps> = ({
  width = 228,
  height,
  idPrefix = 'stage-mobile-matatu',
}) => {
  const resolvedHeight = height ?? Math.round((width * 190) / 300);
  const body = `${idPrefix}-body`;
  const glass = `${idPrefix}-glass`;
  const stripe = `${idPrefix}-stripe`;
  const tyre = `${idPrefix}-tyre`;

  return (
    <Svg
      width={width}
      height={resolvedHeight}
      viewBox="0 0 300 190"
      accessibilityLabel="Nairobi matatu illustration"
    >
      <Defs>
        <SvgLinearGradient id={body} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="55%" stopColor="#EAF9F0" />
          <Stop offset="100%" stopColor="#C9EFD9" />
        </SvgLinearGradient>
        <SvgLinearGradient id={glass} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#16543C" />
          <Stop offset="48%" stopColor="#0B2F21" />
          <Stop offset="100%" stopColor="#061A12" />
        </SvgLinearGradient>
        <SvgLinearGradient id={stripe} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor="#0E7544" />
          <Stop offset="55%" stopColor="#00B84C" />
          <Stop offset="100%" stopColor="#16E065" />
        </SvgLinearGradient>
        <RadialGradient id={tyre} cx="50%" cy="45%" r="60%">
          <Stop offset="0%" stopColor="#2B3A33" />
          <Stop offset="100%" stopColor="#0A120E" />
        </RadialGradient>
      </Defs>

      {/* Ground shadow */}
      <Ellipse cx="168" cy="170" rx="122" ry="11" fill="rgba(2, 22, 13, 0.22)" />

      {/* Roof rack + luggage */}
      <Rect x="122" y="22" width="22" height="10" rx="3" fill="#0B4E2E" opacity="0.85" />
      <Rect x="150" y="19" width="30" height="13" rx="4" fill="#0E7544" opacity="0.9" />
      <Rect x="186" y="24" width="26" height="8" rx="3" fill="#0B4E2E" opacity="0.75" />
      <Path
        d="M112 34h136"
        stroke="#0B3B26"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.75"
      />

      {/* Body shell */}
      <Path
        d="M62 48C66 38 76 32 92 32H262C278 32 288 42 288 58V128C288 139 279 147 267 147H86C72 147 62 140 56 128L42 106C36 97 34 86 36 77C38 64 48 54 62 48Z"
        fill={`url(#${body})`}
        stroke="#0A4B2C"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Lower body shadow */}
      <Path
        d="M52 118C68 128 82 131 104 131H276C283 131 288 134 288 138V144H267C279 144 288 138 288 128V118H52Z"
        fill="#0A4B2C"
        opacity="0.2"
      />

      {/* Green livery band */}
      <Path
        d="M64 100H288V114H74C60 114 50 109 42 100Z"
        fill={`url(#${stripe})`}
      />
      <Path d="M78 107H288" stroke="#FFFFFF" strokeWidth="2" opacity="0.4" />
      <Path d="M108 114H288" stroke="#06371F" strokeWidth="1.5" opacity="0.35" />

      {/* Front windshield */}
      <Path
        d="M56 57C62 50 70 47 82 46L96 45L100 86L48 91C46 79 49 66 56 57Z"
        fill={`url(#${glass})`}
        stroke="#083321"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <Path
        d="M58 66C66 58 78 54 93 53L94 60C80 61 69 65 61 72Z"
        fill="#FFFFFF"
        opacity="0.18"
      />
      <Path d="M70 47L66 89" stroke="#0A4B2C" strokeWidth="1.4" opacity="0.5" />

      {/* Destination route board */}
      <Rect x="62" y="36" width="66" height="13" rx="4" fill="#07271A" />
      <SvgText
        x="95"
        y="45.5"
        textAnchor="middle"
        fontSize="8"
        fontWeight="800"
        letterSpacing="1.2"
        fill="#7CF0AE"
      >
        STAGE 105
      </SvgText>

      {/* Side windows */}
      <Rect x="112" y="46" width="36" height="38" rx="7" fill={`url(#${glass})`} stroke="#083321" strokeWidth="1.8" />
      <Rect x="156" y="46" width="36" height="38" rx="7" fill={`url(#${glass})`} stroke="#083321" strokeWidth="1.8" />
      <Rect x="200" y="46" width="36" height="38" rx="7" fill={`url(#${glass})`} stroke="#083321" strokeWidth="1.8" />
      <Rect x="244" y="46" width="34" height="38" rx="7" fill={`url(#${glass})`} stroke="#083321" strokeWidth="1.8" />
      {/* Window reflections */}
      <Path d="M118 50h10l-6 26h-6Z" fill="#FFFFFF" opacity="0.16" />
      <Path d="M162 50h10l-6 26h-6Z" fill="#FFFFFF" opacity="0.14" />
      <Path d="M206 50h10l-6 26h-6Z" fill="#FFFFFF" opacity="0.12" />
      <Path d="M250 50h8l-6 26h-5Z" fill="#FFFFFF" opacity="0.12" />
      {/* Door seam + handle */}
      <Path d="M148 44V118" stroke="#0A4B2C" strokeWidth="1.6" opacity="0.45" />
      <Rect x="152" y="88" width="10" height="4" rx="2" fill="#0A4B2C" opacity="0.8" />
      <Path d="M192 44V98" stroke="#0A4B2C" strokeWidth="1.3" opacity="0.3" />

      {/* Front details: grille, lights, bumper */}
      <Rect x="44" y="94" width="46" height="9" rx="4.5" fill="#0B2F21" opacity="0.9" />
      <Rect x="48" y="102" width="16" height="11" rx="4" fill="#FEF3C7" stroke="#0A4B2C" strokeWidth="1.5" />
      <Rect x="76" y="101" width="15" height="11" rx="4" fill="#FEF3C7" stroke="#0A4B2C" strokeWidth="1.5" />
      <Circle cx="55" cy="108" r="3" fill="#FFFFFF" />
      <Circle cx="82" cy="107" r="2.6" fill="#FFFFFF" />
      <Path
        d="M38 121C48 128 58 131 72 131H108L104 143H84C70 143 58 138 50 130Z"
        fill="#083321"
      />
      <Rect x="42" y="120" width="33" height="7" rx="3.5" fill="#0B4E2E" />
      {/* Mirror */}
      <Path d="M62 57L44 54" stroke="#083321" strokeWidth="3" strokeLinecap="round" />
      <Rect x="34" y="49" width="11" height="9" rx="3" fill="#083321" />

      {/* Rear side detail */}
      <Rect x="268" y="90" width="10" height="8" rx="3" fill="#F87171" />

      {/* Wheels */}
      <Circle cx="112" cy="144" r="23" fill={`url(#${tyre})`} />
      <Circle cx="112" cy="144" r="12" fill="#DCEFE3" />
      <Circle cx="112" cy="144" r="6" fill="#0E7544" />
      <Circle cx="112" cy="144" r="2.2" fill="#EAF9F0" />
      <Circle cx="240" cy="144" r="23" fill={`url(#${tyre})`} />
      <Circle cx="240" cy="144" r="12" fill="#DCEFE3" />
      <Circle cx="240" cy="144" r="6" fill="#0E7544" />
      <Circle cx="240" cy="144" r="2.2" fill="#EAF9F0" />
      {/* Wheel arches */}
      <Path d="M86 139C90 122 100 116 112 116C124 116 134 122 138 139" stroke="#0A4B2C" strokeWidth="2.5" fill="none" opacity="0.55" />
      <Path d="M214 139C218 122 228 116 240 116C252 116 262 122 266 139" stroke="#0A4B2C" strokeWidth="2.5" fill="none" opacity="0.55" />

      {/* Soft specular highlight along roof */}
      <Path d="M98 37H256C267 37 275 42 279 50" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    </Svg>
  );
};

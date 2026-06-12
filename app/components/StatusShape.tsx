import Svg, { Polygon, Circle } from 'react-native-svg';
import { Colors, StatusColors, type StatusLevel } from '@/constants/theme';

type Props = {
  level: StatusLevel;
  size?: number;
  outline?: boolean;
};

export function StatusShape({ level, size = 64, outline = false }: Props) {
  const fill = outline ? 'none' : StatusColors[level];
  const stroke = outline ? StatusColors[level] : Colors.black;
  const strokeWidth = outline ? 5 : 4;

  if (level === 'good') {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Polygon
          points="32,8 60,56 4,56"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="miter"
        />
      </Svg>
    );
  }

  if (level === 'caution') {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Polygon
          points="32,4 60,32 32,60 4,32"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="miter"
        />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle
        cx={32}
        cy={32}
        r={26}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    </Svg>
  );
}

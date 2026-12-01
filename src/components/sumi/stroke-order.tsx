import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { SumiFonts } from '@/constants/sumi-theme';
import { getStrokesForChar } from '@/data/sumi-dataset';
import { useSumiTheme } from '@/hooks/use-sumi-theme';

interface StrokeOrderProps {
  char: string;
  size?: number;
  showNumbers?: boolean;
  showGrid?: boolean;
}

export function StrokeOrder({
  char,
  size = 200,
  showNumbers = true,
  showGrid = true,
}: StrokeOrderProps) {
  const { palette } = useSumiTheme();
  const strokes = getStrokesForChar(char);
  const [visibleCount, setVisibleCount] = useState(0);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    if (!strokes) return;
    setVisibleCount(0);
    let current = 0;
    const timer = setInterval(() => {
      current += 1;
      setVisibleCount(current);
      if (current >= strokes.s.length) {
        clearInterval(timer);
      }
    }, 360);
    return () => clearInterval(timer);
  }, [char, runId, strokes]);

  return (
    <Pressable
      onPress={() => setRunId((r) => r + 1)}
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderColor: palette.inkLine,
          backgroundColor: palette.paper,
        },
      ]}>
      <Svg viewBox="0 0 109 109" width={size} height={size}>
        {showGrid ? (
          <G stroke={palette.shu} strokeOpacity={0.25} strokeWidth={0.6} fill="none">
            <Rect x={1} y={1} width={107} height={107} strokeOpacity={0.4} />
            <Line x1={54.5} y1={1} x2={54.5} y2={108} strokeDasharray="2 2.5" />
            <Line x1={1} y1={54.5} x2={108} y2={54.5} strokeDasharray="2 2.5" />
          </G>
        ) : null}

        {!strokes ? (
          <SvgText
            x={54.5}
            y={82}
            textAnchor="middle"
            fontSize={76}
            fill={palette.ink}
            opacity={0.85}>
            {char}
          </SvgText>
        ) : (
          <G fill="none" strokeLinecap="round" strokeLinejoin="round">
            {strokes.s.map((d, i) => (
              <Path
                key={`guide-${i}`}
                d={d}
                stroke={palette.ink}
                strokeOpacity={0.12}
                strokeWidth={4}
              />
            ))}
            {strokes.s.slice(0, visibleCount).map((d, i) => (
              <Path
                key={`ink-${i}`}
                d={d}
                stroke={i === visibleCount - 1 ? palette.shu : palette.ink}
                strokeWidth={4.4}
              />
            ))}
            {showNumbers
              ? strokes.n.map(([nx, ny], i) => (
                  <SvgText
                    key={`num-${i}`}
                    x={nx}
                    y={ny}
                    fontSize={6.5}
                    fill={i < visibleCount ? palette.shu : palette.inkFaint}
                    fontWeight="700">
                    {i + 1}
                  </SvgText>
                ))
              : null}
          </G>
        )}
      </Svg>
      <View style={styles.replayBadge}>
        <Text style={[styles.replayText, { color: palette.inkFaint, fontFamily: SumiFonts.sans }]}>
          ↻ {strokes ? `${Math.min(visibleCount, strokes.s.length)}/${strokes.s.length}` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderRadius: 2,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  replayBadge: {
    position: 'absolute',
    bottom: 4,
    right: 6,
  },
  replayText: {
    fontSize: 10,
    fontWeight: '700',
  },
});

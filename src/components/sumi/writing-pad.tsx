import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { judgeStroke, Pt, sampleSvgPath, StrokeResult } from '@/lib/stroke-math';
import { SumiStrokes } from '@/types/sumi';

interface WritingPadProps {
  strokes: SumiStrokes;
  size: number;
  guide: boolean;
  hintRequested: number;
  resetKey: number;
  onStroke: (result: StrokeResult, index: number) => void;
  onComplete: () => void;
}

export function WritingPad({
  strokes,
  size,
  guide,
  hintRequested,
  resetKey,
  onStroke,
  onComplete,
}: WritingPadProps) {
  const { palette } = useSumiTheme();
  const [done, setDone] = useState(0);
  const [misses, setMisses] = useState(0);
  const [livePts, setLivePts] = useState<Pt[]>([]);

  const doneRef = useRef(0);
  const ptsRef = useRef<Pt[]>([]);
  const expected = useMemo(() => strokes.s.map(sampleSvgPath), [strokes]);

  useEffect(() => {
    setDone(0);
    doneRef.current = 0;
    setMisses(0);
    setLivePts([]);
    ptsRef.current = [];
  }, [resetKey, strokes]);

  const toBoxCoord = (lx: number, ly: number): Pt => [
    Math.max(0, Math.min(109, (lx / size) * 109)),
    Math.max(0, Math.min(109, (ly / size) * 109)),
  ];

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => doneRef.current < strokes.s.length,
        onMoveShouldSetPanResponder: () => doneRef.current < strokes.s.length,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          if (doneRef.current >= strokes.s.length) return;
          const pt = toBoxCoord(
            evt.nativeEvent.locationX,
            evt.nativeEvent.locationY
          );
          ptsRef.current = [pt];
          setLivePts([pt]);
        },
        onPanResponderMove: (evt) => {
          if (doneRef.current >= strokes.s.length) return;
          const pt = toBoxCoord(
            evt.nativeEvent.locationX,
            evt.nativeEvent.locationY
          );
          const prev = ptsRef.current[ptsRef.current.length - 1];
          if (prev && Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) < 0.8) {
            return;
          }
          ptsRef.current = [...ptsRef.current, pt];
          setLivePts(ptsRef.current);
        },
        onPanResponderRelease: () => {
          const pts = ptsRef.current;
          const curIndex = doneRef.current;
          ptsRef.current = [];
          setTimeout(() => setLivePts([]), 100);

          if (curIndex >= strokes.s.length || pts.length === 0) return;
          const target = expected[curIndex];
          if (pts.length < 2 && target.length > 14) return;
          const normalized = pts.length < 2 ? [pts[0], pts[0]] : pts;
          const result = judgeStroke(normalized, target);
          onStroke(result, curIndex);
          if (result === 'ok') {
            const next = curIndex + 1;
            doneRef.current = next;
            setDone(next);
            setMisses(0);
            if (next === strokes.s.length) {
              setTimeout(onComplete, 250);
            }
          } else {
            setMisses((m) => m + 1);
          }
        },
      }),
    [expected, onComplete, onStroke, size, strokes.s.length]
  );

  const livePathD = useMemo(() => {
    if (livePts.length === 0) return '';
    return livePts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(' ');
  }, [livePts]);

  const showHint = misses >= 2 || hintRequested > 0;
  const hintStart = expected[done]?.points[0];

  return (
    <View
      {...panResponder.panHandlers}
      style={[
        styles.padWrap,
        {
          width: size,
          height: size,
          backgroundColor: palette.paper2,
          borderColor: palette.inkLine,
        },
      ]}>
      <Svg viewBox="0 0 109 109" width={size} height={size}>
        <G stroke={palette.shu} strokeOpacity={0.25} strokeWidth={0.6} fill="none">
          <Rect x={1} y={1} width={107} height={107} strokeOpacity={0.4} />
          <Line x1={54.5} y1={1} x2={54.5} y2={108} strokeDasharray="2 2.5" />
          <Line x1={1} y1={54.5} x2={108} y2={54.5} strokeDasharray="2 2.5" />
        </G>

        {guide ? (
          <G
            fill="none"
            stroke={palette.ink}
            strokeOpacity={0.12}
            strokeWidth={3.8}
            strokeLinecap="round"
            strokeLinejoin="round">
            {strokes.s.map((d, i) => (
              <Path key={`guide-${i}`} d={d} />
            ))}
          </G>
        ) : null}

        <G
          fill="none"
          stroke={palette.ink}
          strokeWidth={4.8}
          strokeLinecap="round"
          strokeLinejoin="round">
          {strokes.s.slice(0, done).map((d, i) => (
            <Path key={`done-${resetKey}-${i}`} d={d} />
          ))}
        </G>

        {showHint && done < strokes.s.length ? (
          <G>
            <Path
              d={strokes.s[done]}
              fill="none"
              stroke={palette.shu}
              strokeOpacity={0.65}
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            {hintStart ? (
              <Circle cx={hintStart[0]} cy={hintStart[1]} r={3.2} fill={palette.shu} />
            ) : null}
          </G>
        ) : null}

        {livePathD ? (
          <Path
            d={livePathD}
            fill="none"
            stroke={palette.ink}
            strokeWidth={4.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </Svg>

      <Text style={[styles.counter, { color: palette.inkFaint }]}>
        {done}/{strokes.s.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  padWrap: {
    borderWidth: 1,
    borderRadius: 2,
    position: 'relative',
    alignSelf: 'center',
  },
  counter: {
    position: 'absolute',
    bottom: 6,
    right: 10,
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: '700',
  },
});

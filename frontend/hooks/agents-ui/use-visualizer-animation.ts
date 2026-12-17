import { useCallback, useEffect, useState } from 'react';
import {
  type ValueAnimationTransition,
  animate,
  useMotionValue,
  useMotionValueEvent,
} from 'motion/react';

export function useVisualizerFrame<T>(frames: readonly T[], interval: number): T | undefined {
  const [tick, setTick] = useState<{ frames: readonly T[]; index: number }>();

  useEffect(() => {
    if (frames.length < 2) return;
    let index = 0;
    const timer = setInterval(() => {
      index = (index + 1) % frames.length;
      setTick({ frames, index });
    }, interval);
    return () => clearInterval(timer);
  }, [frames, interval]);

  return frames[tick?.frames === frames ? tick.index : 0];
}

export function useAnimatedValue(initial: number) {
  const [value, setValue] = useState(initial);
  const motionValue = useMotionValue(initial);
  useMotionValueEvent(motionValue, 'change', setValue);

  useEffect(() => () => motionValue.stop(), [motionValue]);

  const animateValue = useCallback(
    (target: number | number[], transition: ValueAnimationTransition) => {
      animate(motionValue, target, transition);
    },
    [motionValue]
  );

  return { value, motionValue, animate: animateValue };
}

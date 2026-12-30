import { useRef, useEffect, useState } from 'preact/hooks';
import style from './style.module.scss';
import { RenderWhen } from '../utils/RenderWhen';
import { useIsDocumentVisible } from '../../utils/hooks/use-is-document-visible';
import { usePrefersReducedMotion } from '../../utils/hooks/use-prefers-reduced-motion';
import { PixelSize, postStarfieldMessage } from './starfield-message';

const getElementPixelSize = (element: Element): PixelSize => {
  const { width, height } = element.getBoundingClientRect();
  return {
    width: Math.round(width * window.devicePixelRatio),
    height: Math.round(height * window.devicePixelRatio),
  };
};

type StarfieldProps = {
  numStars: number;
  speed: number;
  isPaused?: boolean;
  isPartyTime?: boolean;
};

export const Starfield = ({
  numStars,
  speed,
  isPaused = false,
  isPartyTime = false,
}: StarfieldProps) => {
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <div className={style.background}>
      <RenderWhen when={numStars > 0 && !prefersReducedMotion}>
        <NonEmptyStarfield
          numStars={numStars}
          speed={speed}
          isPaused={isPaused}
          isPartyTime={isPartyTime}
        />
      </RenderWhen>
    </div>
  );
};

export const NonEmptyStarfield = ({
  numStars,
  speed,
  isPaused,
  isPartyTime,
}: Required<StarfieldProps>) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [worker] = useState(
    () => new Worker(new URL('./starfield.worker.ts', import.meta.url)),
  );
  const isDocumentVisible = useIsDocumentVisible();

  useEffect(() => {
    const canvasElement = canvasRef.current!;
    const canvas = canvasElement.transferControlToOffscreen();
    postStarfieldMessage(
      worker,
      { type: 'init', canvas, size: getElementPixelSize(canvasElement) },
      [canvas],
    );

    return () => {
      worker.terminate();
    };
  }, [worker]);

  useEffect(() => {
    const canvasElement = canvasRef.current!;
    const resizeObserver = new ResizeObserver(() => {
      postStarfieldMessage(worker, {
        type: 'resize',
        size: getElementPixelSize(canvasElement),
      });
    });
    resizeObserver.observe(canvasElement);

    return () => {
      resizeObserver.disconnect();
    };
  }, [worker]);

  useEffect(() => {
    postStarfieldMessage(worker, {
      type: 'configure',
      numStars,
      speed,
      isPaused: isPaused || !isDocumentVisible,
      isPartyTime,
    });
  }, [numStars, speed, isPaused, isPartyTime, isDocumentVisible, worker]);

  return <canvas className={style.canvas} ref={canvasRef} />;
};

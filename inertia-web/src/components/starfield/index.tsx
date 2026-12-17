import { useRef, useEffect } from 'preact/hooks';
import style from './style.module.scss';
import { RenderWhen } from '../utils/RenderWhen';
import { useLazyRef } from '../../utils/hooks/use-lazy-ref';
import { useIsDocumentVisible } from '../../utils/hooks/use-is-document-visible';
import { PixelSize, postStarfieldMessage } from './starfield-message';

const MAX_PIXEL_RATIO = 2;

const getElementPixelSize = (element: Element): PixelSize => {
  const { width, height } = element.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  return {
    width: Math.round(width * pixelRatio),
    height: Math.round(height * pixelRatio),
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
  return (
    <div className={style.background}>
      <RenderWhen when={numStars > 0}>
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
  const workerRef = useLazyRef(
    () => new Worker(new URL('./starfield.worker.ts', import.meta.url)),
  );
  const isDocumentVisible = useIsDocumentVisible();

  useEffect(() => {
    const canvasElement = canvasRef.current!;
    const canvas = canvasElement.transferControlToOffscreen();
    const worker = workerRef.current;
    postStarfieldMessage(
      worker,
      { type: 'init', canvas, size: getElementPixelSize(canvasElement) },
      [canvas],
    );

    return () => {
      worker.terminate();
    };
  }, [workerRef]);

  useEffect(() => {
    const canvasElement = canvasRef.current!;
    const worker = workerRef.current;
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
  }, [workerRef]);

  useEffect(() => {
    postStarfieldMessage(workerRef.current, {
      type: 'configure',
      numStars,
      speed,
      isPaused: isPaused || !isDocumentVisible,
      isPartyTime,
    });
  }, [numStars, speed, isPaused, isPartyTime, isDocumentVisible, workerRef]);

  return <canvas className={style.canvas} ref={canvasRef} />;
};

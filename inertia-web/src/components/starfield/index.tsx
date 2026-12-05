import { useRef, useEffect } from 'preact/hooks';
import style from './style.module.scss';
import { debounce } from 'es-toolkit';
import { RenderWhen } from '../utils/RenderWhen';
import { useLazyRef } from '../../utils/hooks/use-lazy-ref';
import { useIsDocumentVisible } from '../../utils/hooks/use-is-document-visible';

const getCanvasWidth = () =>
  Math.floor(window.innerWidth * window.devicePixelRatio);

const getCanvasHeight = () =>
  Math.floor(window.innerHeight * window.devicePixelRatio);

type StarfieldProps = {
  numStars: number;
  speed: number;
  isPaused?: boolean;
};

export const Starfield = ({
  numStars,
  speed,
  isPaused = false,
}: StarfieldProps) => {
  return (
    <div className={style.background}>
      <RenderWhen when={numStars > 0}>
        <NonEmptyStarfield
          numStars={numStars}
          speed={speed}
          isPaused={isPaused}
        />
      </RenderWhen>
    </div>
  );
};

export const NonEmptyStarfield = ({
  numStars,
  speed,
  isPaused,
}: Required<StarfieldProps>) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workerRef = useLazyRef(
    () => new Worker(new URL('./starfield.worker.ts', import.meta.url)),
  );

  useEffect(() => {
    const canvas = canvasRef.current!.transferControlToOffscreen();
    const worker = workerRef.current;
    worker.postMessage(
      {
        canvas,
        canvasWidth: getCanvasWidth(),
        canvasHeight: getCanvasHeight(),
      },
      [canvas],
    );

    return () => {
      worker.terminate();
    };
  }, [workerRef]);

  useEffect(() => {
    const handleResize = debounce(() => {
      workerRef.current.postMessage({
        canvasWidth: getCanvasWidth(),
        canvasHeight: getCanvasHeight(),
      });
    }, 200);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [workerRef]);

  const isDocumentVisible = useIsDocumentVisible();

  useEffect(() => {
    workerRef.current.postMessage({
      numStars,
      speed,
      isPaused: isPaused || !isDocumentVisible,
    });
  }, [numStars, speed, isPaused, isDocumentVisible, workerRef]);

  return <canvas className={style.canvas} ref={canvasRef} />;
};

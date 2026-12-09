export type PixelSize = {
  width: number;
  height: number;
};

export type InitMessage = {
  type: 'init';
  canvas: OffscreenCanvas;
  size: PixelSize;
};

export type ResizeMessage = {
  type: 'resize';
  size: PixelSize;
};

export type ConfigureMessage = {
  type: 'configure';
  numStars: number;
  speed: number;
  isPaused: boolean;
  isPartyTime: boolean;
};

export type StarfieldMessage = InitMessage | ResizeMessage | ConfigureMessage;

export const postStarfieldMessage = (
  worker: Worker,
  message: StarfieldMessage,
  transfer: Transferable[] = [],
) => {
  worker.postMessage(message, transfer);
};

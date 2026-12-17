import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PixelSize, StarfieldMessage } from './starfield-message';

const getSRGBColor = (color: Color) => color.clone().convertLinearToSRGB();

const scaleLightness = (color: number, amount: number) => {
  const { h, s, l } = new Color(color).getHSL(
    { h: 0, s: 0, l: 0 },
    SRGBColorSpace,
  );
  return new Color().setHSL(h, s, l + (1 - l) * amount, SRGBColorSpace);
};

const Z_LIMIT = 1000;
const CAMERA_NEAR = 50;

const STAR_COLOR = 0xffffff;
const PARTY_STAR_LIGHTNESS_SCALE = 0.5;
const PARTY_STAR_COLORS = [0xff0000, 0x00e600, 0x2828ff, 0xf0f000].map(
  (color) => getSRGBColor(scaleLightness(color, PARTY_STAR_LIGHTNESS_SCALE)),
);
const BACKGROUND_COLOR = 0x373b55;
const FOG_DENSITY = 0.0025;

const RADIAL_GEOMETRY_SEGMENTS = 16;
const STAR_GEOMETRY = mergeGeometries([
  new CylinderGeometry(1, 1, 1, RADIAL_GEOMETRY_SEGMENTS, 1, true).rotateX(
    Math.PI / 2,
  ),
  new CircleGeometry(1, RADIAL_GEOMETRY_SEGMENTS).translate(0, 0, 0.5),
]);
const MAX_STAR_COUNT = 10_000;
const REBASE_DISTANCE = 10_000;
const REFERENCE_FPS = 60;
const MS_PER_REFERENCE_FRAME = 1000 / REFERENCE_FPS;
const MAX_FRAME_ELAPSED_MS = 100;

const STAR_SPAWN_ITEM_SIZE = 3;
const STAR_PARTY_COLOR_ITEM_SIZE = 3;

const STAR_VERTEX_SHADER = `
attribute vec3 starSpawn;
attribute vec3 starPartyColor;
uniform vec2 starFarHalfExtent;
uniform float starTravelled;
uniform float starSpeed;
uniform vec3 starColor;
uniform bool isPartyTime;
varying float viewDepth;
varying vec3 starFragmentColor;

void main() {
  starFragmentColor = isPartyTime ? starPartyColor : starColor;
  vec3 starPosition = vec3(
    position.xy + starSpawn.xy * starFarHalfExtent,
    position.z * starSpeed + starTravelled - starSpawn.z - ${Z_LIMIT.toFixed(1)}
  );
  vec4 viewPosition = modelViewMatrix * vec4(starPosition, 1.0);
  viewDepth = -viewPosition.z;
  gl_Position = projectionMatrix * viewPosition;
}
`;

const STAR_FRAGMENT_SHADER = `
uniform vec3 fogColor;
uniform float fogDensity;
varying float viewDepth;
varying vec3 starFragmentColor;

void main() {
  float fogFactor = 1.0 - exp(-fogDensity * fogDensity * viewDepth * viewDepth);
  gl_FragColor = vec4(mix(starFragmentColor, fogColor, fogFactor), 1.0);
}
`;

const getStarLifetimeDistance = (
  farPlaneFractionX: number,
  farPlaneFractionY: number,
) =>
  Z_LIMIT *
  (1 -
    Math.max(
      Math.abs(farPlaneFractionX),
      Math.abs(farPlaneFractionY),
      CAMERA_NEAR / Z_LIMIT,
    ));

class StarfieldAnimation {
  private starCount = 0;
  private travelled = 0;
  private starSpawns = new InstancedBufferAttribute(
    new Float32Array(MAX_STAR_COUNT * STAR_SPAWN_ITEM_SIZE),
    STAR_SPAWN_ITEM_SIZE,
  ).setUsage(DynamicDrawUsage);
  private starPartyColors = new InstancedBufferAttribute(
    new Float32Array(MAX_STAR_COUNT * STAR_PARTY_COLOR_ITEM_SIZE),
    STAR_PARTY_COLOR_ITEM_SIZE,
  ).setUsage(DynamicDrawUsage);
  private starDeathDistances = new Float64Array(MAX_STAR_COUNT);
  private pendingUploadStart = Infinity;
  private pendingUploadEnd = -Infinity;
  private isPaused = false;
  private frameRequest: number | undefined;
  private previousTimestamp: number | undefined;
  private uniforms = {
    starFarHalfExtent: { value: new Vector2() },
    starTravelled: { value: 0 },
    starSpeed: { value: 0 },
    isPartyTime: { value: false },
  };

  private starGeometry: InstancedBufferGeometry;

  private camera: PerspectiveCamera;
  private scene: Scene;
  private renderer: WebGLRenderer;

  constructor(
    private canvas: OffscreenCanvas,
    size: PixelSize,
  ) {
    this.starGeometry = this.createStarGeometry();

    this.camera = this.createCamera();
    this.scene = this.createScene();
    this.renderer = this.createRenderer();

    const starMesh = new Mesh(this.starGeometry, this.createStarMaterial());
    starMesh.frustumCulled = false;
    this.scene.add(starMesh);

    this.handleResize(size);
  }

  private createStarGeometry() {
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(STAR_GEOMETRY.getIndex());
    geometry.setAttribute('position', STAR_GEOMETRY.getAttribute('position'));
    geometry.setAttribute('starSpawn', this.starSpawns);
    geometry.setAttribute('starPartyColor', this.starPartyColors);
    geometry.instanceCount = 0;
    return geometry;
  }

  private createStarMaterial() {
    return new ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      uniforms: {
        ...this.uniforms,
        starColor: { value: getSRGBColor(new Color(STAR_COLOR)) },
        fogColor: { value: getSRGBColor(new Color(BACKGROUND_COLOR)) },
        fogDensity: { value: FOG_DENSITY },
      },
    });
  }

  private getCanvasAspectRatio() {
    return this.canvas.width / this.canvas.height;
  }

  private createCamera() {
    return new PerspectiveCamera(
      50,
      this.getCanvasAspectRatio(),
      CAMERA_NEAR,
      Z_LIMIT,
    );
  }

  private createScene() {
    const scene = new Scene();
    scene.background = new Color(BACKGROUND_COLOR);
    return scene;
  }

  private createRenderer() {
    return new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
    });
  }

  private render() {
    this.uploadPendingStars();
    this.renderer.render(this.scene, this.camera);
  }

  private spawnStarAt(index: number, spawnDistance: number) {
    const farPlaneFractionX = Math.random() * 2 - 1;
    const farPlaneFractionY = Math.random() * 2 - 1;
    this.starSpawns.setXYZ(
      index,
      farPlaneFractionX,
      farPlaneFractionY,
      spawnDistance,
    );
    const { r, g, b } =
      PARTY_STAR_COLORS[Math.floor(Math.random() * PARTY_STAR_COLORS.length)]!;
    this.starPartyColors.setXYZ(index, r, g, b);
    this.starDeathDistances[index] =
      spawnDistance +
      getStarLifetimeDistance(farPlaneFractionX, farPlaneFractionY);
  }

  private markStarsForUpload(start: number, count: number) {
    this.pendingUploadStart = Math.min(this.pendingUploadStart, start);
    this.pendingUploadEnd = Math.max(this.pendingUploadEnd, start + count);
  }

  private uploadPendingStars() {
    if (this.pendingUploadEnd <= this.pendingUploadStart) {
      return;
    }
    const start = this.pendingUploadStart;
    const count = this.pendingUploadEnd - start;
    this.starSpawns.addUpdateRange(
      start * STAR_SPAWN_ITEM_SIZE,
      count * STAR_SPAWN_ITEM_SIZE,
    );
    this.starSpawns.needsUpdate = true;
    this.starPartyColors.addUpdateRange(
      start * STAR_PARTY_COLOR_ITEM_SIZE,
      count * STAR_PARTY_COLOR_ITEM_SIZE,
    );
    this.starPartyColors.needsUpdate = true;
    this.pendingUploadStart = Infinity;
    this.pendingUploadEnd = -Infinity;
  }

  private rebaseDistances() {
    const offset = this.travelled;
    this.travelled = 0;
    for (let index = 0; index < this.starCount; index++) {
      this.starSpawns.setZ(index, this.starSpawns.getZ(index) - offset);
      this.starDeathDistances[index]! -= offset;
    }
    this.markStarsForUpload(0, this.starCount);
  }

  handleResize({ width, height }: PixelSize) {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = this.getCanvasAspectRatio();
    this.camera.updateProjectionMatrix();

    const farCorner = new Vector3(1, 1, 1).unproject(this.camera);
    this.uniforms.starFarHalfExtent.value.set(farCorner.x, farCorner.y);
  }

  setSpeed(speed: number) {
    this.uniforms.starSpeed.value = speed;
  }

  setPartyTime(isPartyTime: boolean) {
    this.uniforms.isPartyTime.value = isPartyTime;
  }

  setPaused(isPaused: boolean) {
    this.isPaused = isPaused;
  }

  setNumStars(numStars: number) {
    const resultingCount = Math.min(numStars, MAX_STAR_COUNT);
    for (let index = this.starCount; index < resultingCount; index++) {
      this.spawnStarAt(index, this.travelled - Z_LIMIT * Math.random());
    }
    if (resultingCount > this.starCount) {
      this.markStarsForUpload(this.starCount, resultingCount - this.starCount);
    }
    this.starCount = resultingCount;
    this.starGeometry.instanceCount = resultingCount;
  }

  requestFrame() {
    if (this.frameRequest !== undefined) {
      return;
    }
    this.frameRequest = requestAnimationFrame(this.drawFrame);
  }

  private drawFrame = (timestamp: number) => {
    this.frameRequest = undefined;
    const speed = this.uniforms.starSpeed.value;
    if (this.isPaused || speed <= 0) {
      this.previousTimestamp = undefined;
      this.render();
      return;
    }
    const elapsedMs = Math.min(
      timestamp - (this.previousTimestamp ?? timestamp),
      MAX_FRAME_ELAPSED_MS,
    );
    this.moveStars((speed * elapsedMs) / MS_PER_REFERENCE_FRAME);
    this.previousTimestamp = timestamp;
    this.requestFrame();
    this.render();
  };

  private moveStars(distance: number) {
    this.travelled += distance;
    for (let index = 0; index < this.starCount; index++) {
      if (this.starDeathDistances[index]! > this.travelled) {
        continue;
      }
      this.spawnStarAt(index, this.travelled);
      this.markStarsForUpload(index, 1);
    }
    if (this.travelled >= REBASE_DISTANCE) {
      this.rebaseDistances();
    }
    this.uniforms.starTravelled.value = this.travelled;
  }
}

let starfield: StarfieldAnimation | undefined;

const handleMessage = (message: StarfieldMessage) => {
  switch (message.type) {
    case 'init':
      starfield = new StarfieldAnimation(message.canvas, message.size);
      break;
    case 'resize':
      starfield?.handleResize(message.size);
      break;
    case 'configure':
      starfield?.setSpeed(message.speed);
      starfield?.setNumStars(message.numStars);
      starfield?.setPaused(message.isPaused);
      starfield?.setPartyTime(message.isPartyTime);
      break;
  }
  starfield?.requestFrame();
};

addEventListener('message', (event: MessageEvent<StarfieldMessage>) => {
  handleMessage(event.data);
});

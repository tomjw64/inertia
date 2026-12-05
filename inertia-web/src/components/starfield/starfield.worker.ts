import {
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

const Z_LIMIT = 1000;
const CAMERA_NEAR = 50;

const STAR_COLOR = 0xffffff;
const BACKGROUND_COLOR = 0x373b55;
const FOG_DENSITY = 0.0025;

const RADIAL_GEOMETRY_SEGMENTS = 16;
const STAR_GEOMETRY = new CylinderGeometry(
  1,
  1,
  1,
  RADIAL_GEOMETRY_SEGMENTS,
).rotateX(Math.PI / 2);
const MAX_STAR_COUNT = 10_000;
const REBASE_DISTANCE = 10_000;
const REFERENCE_FPS = 60;
const MS_PER_REFERENCE_FRAME = 1000 / REFERENCE_FPS;
const MAX_FRAME_ELAPSED_MS = 100;

const STAR_SPAWN_ITEM_SIZE = 3;

const STAR_VERTEX_SHADER = `
attribute vec3 starSpawn;
uniform vec2 starFarHalfExtent;
uniform float starTravelled;
uniform float starSpeed;
varying float viewDepth;

void main() {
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
uniform vec3 starColor;
uniform vec3 fogColor;
uniform float fogDensity;
varying float viewDepth;

void main() {
  float fogFactor = 1.0 - exp(-fogDensity * fogDensity * viewDepth * viewDepth);
  gl_FragColor = vec4(mix(starColor, fogColor, fogFactor), 1.0);
}
`;

const getSRGBColor = (color: number) => new Color(color).convertLinearToSRGB();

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
  private starDeathDistances = new Float64Array(MAX_STAR_COUNT);
  private isVisible = true;
  private frameRequest: number | undefined;
  private previousTimestamp: number | undefined;
  private uniforms = {
    starFarHalfExtent: { value: new Vector2() },
    starTravelled: { value: 0 },
    starSpeed: { value: 0 },
  };

  private starGeometry: InstancedBufferGeometry;

  private camera: PerspectiveCamera;
  private scene: Scene;
  private renderer: WebGLRenderer;

  constructor(
    private canvas: HTMLCanvasElement,
    private canvasWidth: number,
    private canvasHeight: number,
  ) {
    this.starGeometry = this.createStarGeometry();

    this.camera = this.createCamera();
    this.scene = this.createScene();
    this.renderer = this.createRenderer();

    const starMesh = new Mesh(this.starGeometry, this.createStarMaterial());
    starMesh.frustumCulled = false;
    this.scene.add(starMesh);
  }

  private createStarGeometry() {
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(STAR_GEOMETRY.getIndex());
    geometry.setAttribute('position', STAR_GEOMETRY.getAttribute('position'));
    geometry.setAttribute('starSpawn', this.starSpawns);
    geometry.instanceCount = 0;
    return geometry;
  }

  private createStarMaterial() {
    return new ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      uniforms: {
        ...this.uniforms,
        starColor: { value: getSRGBColor(STAR_COLOR) },
        fogColor: { value: getSRGBColor(BACKGROUND_COLOR) },
        fogDensity: { value: FOG_DENSITY },
      },
    });
  }

  private getCanvasAspectRatio() {
    return this.canvasWidth / this.canvasHeight;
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
    this.starDeathDistances[index] =
      spawnDistance +
      getStarLifetimeDistance(farPlaneFractionX, farPlaneFractionY);
  }

  private markStarsForUpload(start: number, count: number) {
    this.starSpawns.addUpdateRange(
      start * STAR_SPAWN_ITEM_SIZE,
      count * STAR_SPAWN_ITEM_SIZE,
    );
    this.starSpawns.needsUpdate = true;
  }

  private rebaseDistances() {
    const offset = this.travelled;
    this.travelled = 0;
    for (let index = 0; index < this.starCount; index++) {
      this.starSpawns.setZ(index, this.starSpawns.getZ(index) - offset);
      this.starDeathDistances[index]! -= offset;
    }
    this.starSpawns.clearUpdateRanges();
    this.markStarsForUpload(0, this.starCount);
  }

  handleResize(width: number, height: number) {
    this.canvasWidth = width;
    this.canvasHeight = height;

    this.camera.aspect = this.getCanvasAspectRatio();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);

    const farCorner = new Vector3(1, 1, 1).unproject(this.camera);
    this.uniforms.starFarHalfExtent.value.set(farCorner.x, farCorner.y);
  }

  setSpeed(speed: number) {
    this.uniforms.starSpeed.value = speed;
  }

  setVisible(isVisible: boolean) {
    this.isVisible = isVisible;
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
    if (!this.isVisible) {
      this.previousTimestamp = undefined;
      return;
    }
    const speed = this.uniforms.starSpeed.value;
    if (speed <= 0) {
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

type MessageData = {
  canvas?: HTMLCanvasElement;
  canvasWidth: number;
  canvasHeight: number;
  numStars?: number;
  speed?: number;
  isVisible?: boolean;
};

let starfield: StarfieldAnimation | undefined;
addEventListener('message', (msg) => {
  const { canvas, canvasWidth, canvasHeight, numStars, speed, isVisible } =
    msg.data as MessageData;

  if (canvas && canvasWidth != null && canvasHeight != null) {
    starfield = new StarfieldAnimation(canvas, canvasWidth, canvasHeight);
  }
  if (canvasWidth != null && canvasHeight != null) {
    starfield?.handleResize(canvasWidth, canvasHeight);
  }
  if (speed != null) {
    starfield?.setSpeed(speed);
  }
  if (numStars != null) {
    starfield?.setNumStars(numStars);
  }
  if (isVisible != null) {
    starfield?.setVisible(isVisible);
  }
  starfield?.requestFrame();
});

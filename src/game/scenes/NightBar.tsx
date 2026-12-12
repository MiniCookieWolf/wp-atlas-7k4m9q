import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

// Draw once per mount. A distant, softly focused shelf wraps around the
// orbit camera without adding a separate mesh for every bottle and lamp.
function paint(
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D, random: () => number) => void,
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  let seed = 71;
  draw(canvas.getContext('2d')!, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function shelves(c: CanvasRenderingContext2D, random: () => number) {
  c.fillStyle = '#1d1523';
  c.fillRect(0, 0, 2048, 1024);
  for (let x = -128; x < 2048; x += 256) {
    for (const y of [490, 601]) {
      const glow = c.createLinearGradient(0, y - 110, 0, y);
      glow.addColorStop(0, '#23172b');
      glow.addColorStop(1, '#c26a38');
      c.fillStyle = glow;
      c.fillRect(x + 9, y - 106, 238, 103);
      for (let i = 0; i < 9; i++) {
        const bx = x + 24 + i * 25,
          h = 27 + random() * 28;
        c.fillStyle = ['#302039', '#283538', '#793925', '#421e22'][Math.floor(random() * 4)]!;
        c.fillRect(bx - 10, y - h, 20, h);
        c.fillRect(bx - 4, y - h - 22, 8, 25);
        c.fillStyle = '#eba96799';
        c.fillRect(bx - 9, y - h * 0.7, 18, 14);
      }
      c.fillStyle = '#ffba6a';
      c.fillRect(x + 10, y, 236, 2);
    }
    for (const bx of [x + 60, x + 196]) {
      const y = 410 + random() * 35;
      const glow = c.createRadialGradient(bx, y, 3, bx, y, 57);
      glow.addColorStop(0, '#fff6bb');
      glow.addColorStop(0.21, '#ffab54');
      glow.addColorStop(1, '#ff704000');
      c.fillStyle = glow;
      c.fillRect(bx - 58, y - 58, 116, 116);
      c.fillStyle = '#180f1c';
      c.fillRect(bx - 2, 295, 4, y - 306);
      c.fillRect(bx - 19, y - 19, 38, 10);
    }
  }
  c.filter = 'blur(4px)';
  c.drawImage(c.canvas, 0, 0);
}

function walnut(c: CanvasRenderingContext2D, random: () => number) {
  const light = c.createLinearGradient(0, 0, 0, 384);
  light.addColorStop(0, '#58302a');
  light.addColorStop(0.48, '#925232');
  light.addColorStop(1, '#492328');
  c.fillStyle = light;
  c.fillRect(0, 0, 1024, 384);
  for (let i = 0; i < 1100; i++) {
    const y = random() * 384,
      x = random() * 1400 - 550;
    c.strokeStyle = random() > 0.52 ? '#24112014' : '#ffc48612';
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + 190, y + 6, x + 310, y - 9, x + 590, y);
    c.stroke();
  }
  for (const y of [98, 254]) {
    c.fillStyle = '#30132190';
    c.fillRect(0, y, 1024, 2);
    c.fillStyle = '#ffe5b740';
    c.fillRect(0, y + 2, 1024, 1);
  }
  // Contact occlusion under the planted elbow and the resting wrist.
  for (const x of [360, 627]) {
    const shade = c.createRadialGradient(x, 43, 12, x, 43, 90);
    shade.addColorStop(0, '#1d091dc0');
    shade.addColorStop(1, '#1d091d00');
    c.fillStyle = shade;
    c.fillRect(x - 90, 0, 180, 138);
  }
}

export function NightBar() {
  const backdrop = useMemo(() => paint(2048, 1024, shelves), []);
  const wood = useMemo(() => paint(1024, 384, walnut), []);
  useEffect(
    () => () => {
      backdrop.dispose();
      wood.dispose();
    },
    [backdrop, wood],
  );
  return (
    <>
      <mesh>
        <sphereGeometry args={[16, 64, 32]} />
        <meshBasicMaterial map={backdrop} side={THREE.BackSide} toneMapped={false} />
      </mesh>
      <directionalLight position={[-3, 1, -2]} color="#c0a6ff" intensity={3.2} />
      <mesh position={[0, 0.645, 0.396]}>
        <boxGeometry args={[1.25, 0.05, 0.47]} />
        <meshStandardMaterial color="#50282a" />
      </mesh>
      <mesh position={[0, 0.6701, 0.396]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.25, 0.47]} />
        <meshStandardMaterial map={wood} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.64, 0.632]}>
        <boxGeometry args={[1.25, 0.008, 0.004]} />
        <meshStandardMaterial color="#da9951" metalness={0.35} roughness={0.34} />
      </mesh>
      <mesh position={[0.044, 0.671, 0.337]}>
        <cylinderGeometry args={[0.064, 0.065, 0.0016, 48]} />
        <meshStandardMaterial color="#44232a" />
      </mesh>
      <mesh position={[0.044, 0.672, 0.337]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.059, 0.001, 6, 48]} />
        <meshStandardMaterial color="#c69250" />
      </mesh>
    </>
  );
}

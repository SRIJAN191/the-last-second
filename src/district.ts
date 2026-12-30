import * as T from 'three';
import { atlas } from './landscape';
import { village, passage, millHouse } from './village';
import { type Mats, Parts, oak, lamp } from './art';
import { doorX } from './layout';

export function district(scene: T.Scene, base: Mats) {
  const m = atlas(base);
  const streets = new T.Group(),
    gate = new T.Group(),
    mill = new T.Group();
  scene.add(streets, gate, mill);
  const display = village(streets, m);
  passage(gate, m);
  millHouse(mill, m);
  const reverse = new T.Group();
  mill.add(reverse);
  const p = new Parts();
  p.box(m.plaster, 0xddc6a5, 0, 1.51, 12.53, 14, 3.17, 0.46);
  p.box(m.timber, oak, 0, 3.26, 12.36, 14.4, 0.34, 0.72);
  for (let i = -5; i <= 5; i++) p.box(m.timber, oak, i * 0.18, 1.42, 12.22, 0.177, 2.86, 0.19);
  p.finish(reverse);
  lamp(mill, -2.43, 2.64, -1.66, 0xb4e6ff, 3.74, 4);
  lamp(mill, 2.4, 2.73, 1.84, 0xffae62, 2.84, 4.4);
  const update = (stage: number, open: number, camera: T.Camera, quality: number, flow: number) => {
    streets.visible = stage === 2 || (stage === 1 && open > 0);
    if (streets.visible) {
      streets.position.set(stage === 1 ? doorX : 0, stage === 1 ? -2.2 : 0, stage === 1 ? -26 : 0);
      display(
        camera.position.x - streets.position.x,
        camera.position.z - streets.position.z,
        quality,
        stage === 1,
        flow,
      );
    }
    gate.visible = streets.visible;
    gate.position.copy(streets.position);
    mill.visible = stage === 3 || (stage === 2 && open > 0 && camera.position.z < 8);
    reverse.visible = stage === 3;
    mill.position.set(stage === 2 ? doorX : 0, 0, stage === 2 ? -16 : 0);
  };
  return { update, streets };
}

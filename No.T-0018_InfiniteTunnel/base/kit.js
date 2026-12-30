// 制作画面の土台。画面・再生・書き出し・キーフレームは共通の studio/scene.js、描画と建物の読み取りはこの作品のものを使う。
import * as THREE from '../vendor/three.r170.module.min.js';
import {createPipeline,makeEnvironment} from './render.js?v=20261231-10';
import {analyze,inkRatio} from './building.js';
import {WALLS,paintWall,traceShapes} from './wall.js';
import {sampleBuilding} from './samples.js?v=20261231-10';
import {createRunWork} from '../../No.0000_Home/studio/scene.js?v=20261231-10';
export * from '../../No.0000_Home/studio/scene.js?v=20261231-10';
export {THREE};
export const runWork=createRunWork({THREE,createPipeline,makeEnvironment,WALLS,paintWall,traceShapes,base:{analyze,inkRatio,sampleBuilding}});

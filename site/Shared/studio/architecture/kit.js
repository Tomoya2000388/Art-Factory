// 建物を使うエンジン（No.T-0057〜）の制作画面の土台（使い方は docs/studio-architecture.md）。画面・再生・書き出し・キーフレームは studio/scene.js、ここでは建物コアをつなぐ。
import * as THREE from './vendor/three.r170.module.min.js';
import {createPipeline,makeEnvironment} from './render.js?v=20261231-14';
import {compile,detect,inkRatio,moveModel,readModel,writeModel,TYPES} from './core.js?v=20261231-14';
import {createEditor} from './editor.js?v=20261231-14';
import * as store from './store.js?v=20261231-14';
import {WALLS,paintWall,traceShapes} from './wall.js?v=20261231-14';
import {SAMPLES} from './samples.js?v=20261231-14';
import {createRunWork} from '../scene.js?v=20261231-14';
export * from '../scene.js?v=20261231-14';
export {THREE,TYPES};
export const runWork=createRunWork({THREE,createPipeline,makeEnvironment,WALLS,paintWall,traceShapes,core:{compile,detect,inkRatio,moveModel,readModel,writeModel,TYPES,createEditor,store,SAMPLES}});

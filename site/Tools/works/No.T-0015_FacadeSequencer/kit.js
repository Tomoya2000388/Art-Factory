// 画面と書き出しは共通の facade.js（Studio V2）。建物の画像の読み取りと見本だけを、この作品のものにする
import {createFacadeTool} from '../../../Shared/studio/facade.js?v=20261231-14';
import {analyze,inkRatio} from './building.js?v=20261231-14';
import {SAMPLES} from './samples.js?v=20261231-14';
export {f1,f2,pct,sec,px,or0,download,h,FPS} from '../../../Shared/studio/facade.js?v=20261231-14';
export const createTool=createFacadeTool({analyze,inkRatio,SAMPLES});

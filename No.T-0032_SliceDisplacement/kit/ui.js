// 画面と書き出しは共通の modelkit.js（Studio V2）。描画とモデルの読み込みだけを、この作品のものにする
import {createModelApp,fmt} from '../../No.0000_Home/studio/modelkit.js?v=20261231-14';
import {createStage,THREE,FINISHES,COLOR_BY,CAMS,keyColor} from './stage.js?v=20261231-14';
import {loadFiles,bake,makeVat,FPS} from './model.js?v=20261231-14';
export {FINISHES,COLOR_BY,FPS,fmt};
export const createApp=createModelApp({THREE,createStage,COLOR_BY,CAMS,keyColor,loadFiles,bake,makeVat,FPS});

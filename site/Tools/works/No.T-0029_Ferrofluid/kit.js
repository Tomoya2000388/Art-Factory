// 画面と書き出しは共通の tool.js（Studio V2）。描画の道具と音の解析だけを、この作品のものにする
import {createTool as create,fmt} from '../../../Shared/studio/tool.js?v=20261231-14';
import * as gl from './gl.js?v=20261231-14';
import {analyze,createPlayer} from './audio.js?v=20261231-14';
export {fmt};
export const createTool=cfg=>create(cfg,{...gl,analyze,createPlayer});

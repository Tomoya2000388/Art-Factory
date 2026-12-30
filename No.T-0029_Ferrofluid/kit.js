// 画面と書き出しは共通の tool.js（Studio V2）。描画の道具と音の解析だけを、この作品のものにする
import {createTool as create,fmt} from '../No.0000_Home/studio/tool.js?v=20261231-11';
import * as gl from './gl.js?v=20261231-11';
import {analyze,createPlayer} from './audio.js?v=20261231-11';
export {fmt};
export const createTool=cfg=>create(cfg,{...gl,analyze,createPlayer});

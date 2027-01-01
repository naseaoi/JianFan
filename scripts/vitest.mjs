// Windows 下从小写盘符的目录启动时，Vitest 会以大小写两种路径各加载一份自身，导致所有测试无法注册。
// 启动前把工作目录规范为真实大小写。
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

process.chdir(realpathSync.native(process.cwd()));
await import(pathToFileURL(resolve('node_modules/vitest/vitest.mjs')).href);

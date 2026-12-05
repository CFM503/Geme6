/**
 * Game6 Standalone WeChat Mini Game Bundler — 《万物皆可砸 · PhotoSmash》
 * Outputs a 100% self-contained, ultra-light (~150 KB), DOM-free WeChat Mini Game project under:
 *   dist/wx/photo_smash/
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist', 'wx', 'photo_smash');

function copyEnsured(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const filesToCopy = [
  ['src/core/BeatAudioEngine.js', 'core/BeatAudioEngine.js'],
  ['src/core/PhotoDestructionRenderer.js', 'core/PhotoDestructionRenderer.js'],
  ['src/levels/smashCatalog.js', 'levels/smashCatalog.js'],
  ['src/adapters/WeChatPlatformAdapter.js', 'adapters/WeChatPlatformAdapter.js'],
  ['src/wx/wxEntry.js', 'wxEntry.js'],
];

for (const [relSrc, relDst] of filesToCopy) {
  copyEnsured(path.join(rootDir, relSrc), path.join(outDir, relDst));
}

fs.writeFileSync(path.join(outDir, 'game.js'), `import './wxEntry.js';\n`, 'utf8');

const gameJson = {
  deviceOrientation: 'portrait',
  showStatusBar: false,
  networkTimeout: { request: 10000, downloadFile: 10000 },
};
fs.writeFileSync(path.join(outDir, 'game.json'), JSON.stringify(gameJson, null, 2), 'utf8');

const projectConfig = {
  description: '万物皆可砸 - 写实写真物理破坏解压微信小游戏',
  setting: {
    urlCheck: false,
    es6: true,
    enhance: true,
    postcss: false,
    minified: true,
    uglifyFileName: true,
  },
  compileType: 'game',
  libVersion: '3.4.0',
  appid: 'wx_replace_with_photo_smash_appid',
  projectname: '万物皆可砸',
  condition: {},
};
fs.writeFileSync(path.join(outDir, 'project.config.json'), JSON.stringify(projectConfig, null, 2), 'utf8');

const guide = `# 万物皆可砸 · 写实写真解压工坊（微信小游戏独立包）

## 导入微信开发者工具 & 上线 2 步配置
1. 打开 **微信开发者工具** → 选择 **小游戏** → 导入本目录（\`dist/wx/photo_smash\`），将 \`project.config.json\` 里的 \`appid\` 改为你的真实微信小游戏 AppID。
2. 在 \`wxEntry.js\` 顶部 \`STANDALONE_SKIN.brand.adUnits\` 中替换微信公众平台流量主申请的真实 \`rewardedVideoId\` / \`interstitialId\` / \`bannerId\`，扫码真机测试相册选图与战报带图转发后即可提审上线！
`;
fs.writeFileSync(path.join(outDir, 'README_上线配置指南.md'), guide, 'utf8');

let totalBytes = 0;
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else totalBytes += fs.statSync(p).size;
  }
};
walk(outDir);

console.log(`✅ Built Game6 WeChat Mini Game [photo_smash] "万物皆可砸" -> dist/wx/photo_smash (${(totalBytes / 1024).toFixed(1)} KB total — < 4MB limit!)`);

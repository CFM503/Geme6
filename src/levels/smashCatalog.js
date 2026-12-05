/**
 * TEST 2 — Dynamic Level Builder for ALL 12 Strike Modes + Full Medley Combo!
 * Lets the player pick ANY strike mode to demolish their uploaded (or preset) photo on beat!
 */

function even(count, start = 0, step = 1, type = 'HIT', lane = 'CENTER') {
  return Array.from({ length: count }, (_, i) => ({ beat: start + i * step, type, lane }));
}

function altLR(count, start = 0, step = 1, rushIdx = []) {
  return Array.from({ length: count }, (_, i) => {
    const lane = i % 2 === 0 ? 'LEFT' : 'RIGHT';
    if (rushIdx.includes(i)) {
      return [
        { beat: start + i * step, type: 'RUSH_HIT', lane },
        { beat: start + i * step + 0.5, type: 'RUSH_HIT', lane: lane === 'LEFT' ? 'RIGHT' : 'LEFT' },
      ];
    }
    return { beat: start + i * step, type: 'HIT', lane };
  }).flat();
}

export const TEST2_WEAPONS = [
  { id: 'PAN',        icon: '🍳', name: '铸铁平底锅', desc: '咣当金属回响 + 凹陷乌黑锅印', titleWord: '平底锅战神',     price: 0 },
  { id: 'SLIPPER',    icon: '🩴', name: '经典人字拖', desc: '超脆响啪一声 + 红印鞋底纹',   titleWord: '神拖巴掌宗师',   price: 0 },
  { id: 'GLOVE',      icon: '🥊', name: '血红拳套',   desc: '重低音闷拳 + 真实淤青肿胀',   titleWord: '重拳拆家王',     price: 120 },
  { id: 'EGG_TOMATO', icon: '🍅', name: '番茄生鸡蛋', desc: '噗叽爆浆流汁 + 蛋黄挂满屏',   titleWord: '爆浆洗礼大师',   price: 160 },
  { id: 'HAMMER',     icon: '🔨', name: '重工大铁锤', desc: '碎玻璃炸响 + 狂崩大块碎片',   titleWord: '百吨重锤终结者', price: 220 },
  { id: 'PAINTBALL',  icon: '🎨', name: '爆浆彩弹枪', desc: '气动连发彩弹 + 霓虹颜料涂鸦', titleWord: '涂鸦爆破艺术家', price: 260 },
  { id: 'LASER',      icon: '⚡', name: '赛博激光刃', desc: '等离子斜斩 + 焦痕切裂错位',   titleWord: '霓虹一闪斩裂者', price: 300 },
  { id: 'FREEZE',     icon: '❄️', name: '液氮急冻枪', desc: '瞬间冰封结霜 + 冰晶碎裂特效', titleWord: '零度冰封粉碎师', price: 360 },
  { id: 'BOMB',       icon: '💣', name: '粘性小炸弹', desc: '震撼爆破巨坑 + 四块大片炸飞', titleWord: '爆破拆迁总司令', price: 420 },
];

export const TEST2_PRESETS = [
  { id: 'ALARM',      icon: '⏰', name: '早八闹钟',   shortTag: '周一 07:00', defaultShape: 'CIRCLE', material: 'HOUSE' },
  { id: 'WORK_POPUP', icon: '💻', name: '99+加班机', shortTag: '紧急弹窗',   defaultShape: 'SQUARE', material: 'HOUSE' },
  { id: 'HOUSE',      icon: '🏠', name: '红砖老楼',   shortTag: '硬核拆迁',   defaultShape: 'SQUARE', material: 'HOUSE' },
  { id: 'PET',        icon: '🐶', name: '拆家萌犬',   shortTag: '趣味弹晃',   defaultShape: 'CIRCLE', material: 'PET' },
  { id: 'PERSON',     icon: '🧑', name: '傲娇肖像',   shortTag: '写实光影',   defaultShape: 'CIRCLE', material: 'PERSON' },
  { id: 'TRAFFIC',    icon: '🚗', name: '晚高峰堵车', shortTag: '红灯长龙',   defaultShape: 'SQUARE', material: 'HOUSE' },
  { id: 'SCALE',      icon: '⚖️', name: '扎心体重秤', shortTag: '88.8 KG',    defaultShape: 'SQUARE', material: 'HOUSE' },
  { id: 'EXAM',       icon: '📄', name: '爆表账单',   shortTag: '¥9,999',     defaultShape: 'SQUARE', material: 'HOUSE' },
];

export const TEST2_STRIKE_MODES = [
  { id: 'ALL_COMBO', icon: '🔥', name: '全模式大串烧', desc: '扇→拳→踢→斩→重锤终结!', gestureLabel: '全武行' },
  { id: 'SLAP',      icon: '👋', name: '狂扇耳光',     desc: '左右横划 · 印出真实红掌印', gestureLabel: '左右横划' },
  { id: 'PUNCH',     icon: '🥊', name: '暴风连拳',     desc: '点击/空格 · 打出凹陷淤青', gestureLabel: '连拳直击' },
  { id: 'SLAM',      icon: '🔨', name: '蓄力重锤',     desc: '按住蓄力松手 · 玻璃碎块炸飞', gestureLabel: '重锤爆破' },
  { id: 'WALK',      icon: '🦶', name: '飞脚连踹',     desc: '左右交替踹 · 留下真实鞋底印', gestureLabel: '左右飞脚' },
  { id: 'KNOCK',     icon: '🥁', name: '左右双敲',     desc: '点左/右双侧暴击碎裂', gestureLabel: '左右敲击' },
  { id: 'THROW',     icon: '🪨', name: '飞石狂砸',     desc: '向上快甩 · 砸出深坑裂纹', gestureLabel: '上甩砸碎' },
  { id: 'DODGE',     icon: '⚔️', name: '利刃斜斩',     desc: '左右斜斩 · 直接切裂图片', gestureLabel: '左右斜斩' },
  { id: 'POINT',     icon: '👆', name: '精准点戳',     desc: '定点弹孔冲击碎裂', gestureLabel: '精准点爆' },
  { id: 'CLAP',      icon: '👏', name: '双手挤爆',     desc: '双拍强力挤压揉皱目标', gestureLabel: '双拍挤压' },
  { id: 'SHAKE',     icon: '🌀', name: '地震震碎',     desc: '左右狂摇 · 地震波撕裂像素', gestureLabel: '地震狂摇' },
  { id: 'WIPE',      icon: '🧽', name: '强力刮花',     desc: '来回涂擦 · 强行刮剥涂层', gestureLabel: '来回刮剥' },
  { id: 'JUMP_DUCK', icon: '⚡', name: '跃砸+滑铲',    desc: '上划跃起下砸 / 下划铲碎', gestureLabel: '上跳下铲' },
];

export function buildTest2CustomLevel({
  strikeMode = 'ALL_COMBO',
  weaponId = 'PAN',
  bpm = 120,
  subjectType = 'PERSON',
} = {}) {
  const modeMeta = TEST2_STRIKE_MODES.find((m) => m.id === strikeMode) || TEST2_STRIKE_MODES[0];
  const weaponMeta = TEST2_WEAPONS.find((w) => w.id === weaponId) || TEST2_WEAPONS[0];
  const slot = 'SLOT_TEST2_PHOTO_LAB';
  const subjectNames = { PERSON: '人像写真', PET: '萌宠写真', HOUSE: '建筑实景' };
  const subLabel = subjectNames[subjectType] || '自定义写真';

  let segments = [];
  if (strikeMode === 'ALL_COMBO') {
    segments = [
      { startBeat: 4, durationBeats: 4, mode: 'NEON_PREVIEW', gesture: 'SLAP', actorSlot: slot, events: [] },
      { startBeat: 8, durationBeats: 6, mode: 'PLAY', gesture: 'SLAP', actorSlot: slot, events: altLR(6) },
      { startBeat: 14, durationBeats: 6, mode: 'PLAY', gesture: 'PUNCH', actorSlot: slot, events: even(6) },
      { startBeat: 20, durationBeats: 6, mode: 'PLAY', gesture: 'WALK', actorSlot: slot, events: altLR(6) },
      { startBeat: 26, durationBeats: 6, mode: 'PLAY', gesture: 'DODGE', actorSlot: slot, events: altLR(6) },
      {
        startBeat: 32, durationBeats: 6, mode: 'PLAY', gesture: 'SLAM', actorSlot: slot,
        events: [{ beat: 1, type: 'HOLD_RELEASE' }, { beat: 3, type: 'HOLD_RELEASE' }, { beat: 5, type: 'HOLD_RELEASE' }],
      },
    ];
  } else if (strikeMode === 'SLAM') {
    segments = [
      { startBeat: 4, durationBeats: 4, mode: 'NEON_PREVIEW', gesture: 'SLAM', actorSlot: slot, events: [] },
      {
        startBeat: 8, durationBeats: 8, mode: 'PLAY', gesture: 'SLAM', actorSlot: slot,
        events: [{ beat: 1, type: 'HOLD_RELEASE' }, { beat: 3, type: 'HOLD_RELEASE' }, { beat: 5, type: 'HOLD_RELEASE' }, { beat: 7, type: 'HOLD_RELEASE' }],
      },
      {
        startBeat: 16, durationBeats: 9, mode: 'PLAY', gesture: 'SLAM', actorSlot: slot,
        events: [{ beat: 1, type: 'HOLD_RELEASE' }, { beat: 2.5, type: 'HOLD_RELEASE' }, { beat: 4, type: 'HOLD_RELEASE' }, { beat: 6, type: 'HOLD_RELEASE' }, { beat: 7.5, type: 'HOLD_RELEASE' }],
      },
    ];
  } else if (strikeMode === 'JUMP_DUCK') {
    segments = [
      { startBeat: 4, durationBeats: 4, mode: 'NEON_PREVIEW', gesture: 'JUMP_DUCK', actorSlot: slot, events: [] },
      {
        startBeat: 8, durationBeats: 8, mode: 'PLAY', gesture: 'JUMP_DUCK', actorSlot: slot,
        events: [
          { beat: 0, type: 'HIT', lane: 'UP' }, { beat: 1, type: 'HIT', lane: 'DOWN' },
          { beat: 2, type: 'HIT', lane: 'UP' }, { beat: 3, type: 'HIT', lane: 'DOWN' },
          { beat: 4, type: 'HIT', lane: 'UP' }, { beat: 5, type: 'HIT', lane: 'UP' },
          { beat: 6, type: 'HIT', lane: 'DOWN' }, { beat: 7, type: 'HIT', lane: 'UP' },
        ],
      },
      {
        startBeat: 16, durationBeats: 8, mode: 'PLAY', gesture: 'JUMP_DUCK', actorSlot: slot,
        events: [
          { beat: 0, type: 'HIT', lane: 'UP' }, { beat: 1, type: 'HIT', lane: 'DOWN' },
          { beat: 2, type: 'DOUBLE_HIT', lane: 'UP' }, { beat: 2.5, type: 'DOUBLE_HIT', lane: 'DOWN' },
          { beat: 4, type: 'HIT', lane: 'UP' }, { beat: 5, type: 'HIT', lane: 'DOWN' },
          { beat: 6, type: 'HIT', lane: 'UP' }, { beat: 7, type: 'HIT', lane: 'DOWN' },
        ],
      },
    ];
  } else if (['SLAP', 'KNOCK', 'WALK', 'SHAKE', 'DODGE'].includes(strikeMode)) {
    segments = [
      { startBeat: 4, durationBeats: 4, mode: 'NEON_PREVIEW', gesture: strikeMode, actorSlot: slot, events: [] },
      { startBeat: 8, durationBeats: 8, mode: 'PLAY', gesture: strikeMode, actorSlot: slot, events: altLR(8) },
      { startBeat: 16, durationBeats: 8, mode: 'PLAY', gesture: strikeMode, actorSlot: slot, events: altLR(8, 0, 1, [2, 6]) },
    ];
  } else {
    // PUNCH, CLAP, POINT, THROW, WIPE
    segments = [
      { startBeat: 4, durationBeats: 4, mode: 'NEON_PREVIEW', gesture: strikeMode, actorSlot: slot, events: [] },
      { startBeat: 8, durationBeats: 8, mode: 'PLAY', gesture: strikeMode, actorSlot: slot, events: even(8) },
      {
        startBeat: 16, durationBeats: 8, mode: 'PLAY', gesture: strikeMode, actorSlot: slot,
        events: [
          { beat: 0, type: 'HIT', lane: 'CENTER' }, { beat: 1, type: 'HIT', lane: 'CENTER' },
          { beat: 2, type: 'RUSH_HIT', lane: 'CENTER' }, { beat: 2.5, type: 'RUSH_HIT', lane: 'CENTER' },
          { beat: 4, type: 'HIT', lane: 'CENTER' }, { beat: 5, type: 'HIT', lane: 'CENTER' },
          { beat: 6, type: 'RUSH_HIT', lane: 'CENTER' }, { beat: 6.5, type: 'RUSH_HIT', lane: 'CENTER' },
        ],
      },
    ];
  }

  return {
    id: 'TEST2',
    chapter: 'TEST',
    defaultTitle: `TEST2 · ${weaponMeta.icon} ${weaponMeta.name} × ${modeMeta.name}`,
    tag: `📸 TEST 2 · ${weaponMeta.name}`,
    bpm: Number(bpm) || 120,
    hearts: 8,
    isRemixBoss: false,
    isTestChapter: true,
    isTest2PhotoLab: true,
    weaponId: weaponMeta.id,
    description: `已选【${subLabel}】+ 武器【${weaponMeta.name}】+ 模式【${modeMeta.name}】，打碎照片碎片飞溅！`,
    segments,
  };
}

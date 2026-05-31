const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { doveButtons } = require('./dove-copy');

const sourceDir = process.argv[2] || 'C:\\Users\\xzfffff\\Downloads\\成品_alpha_webm';
const userDataDir = path.join(process.env.APPDATA || '', 'dove-desktop-pet');
const mediaDir = path.join(userDataDir, 'media');
const configPath = path.join(userDataDir, 'config.json');

const actionKeywordRules = [
  ['sleep', ['静止-翻肚皮睡觉', '静止-蜷缩睡觉', '静止-趴-闭眼', '静止-趴-眨眼', '静止-趴-睁眼', '静止-趴-手交叉', '静止-斜躺']],
  ['curl', ['蜷缩']],
  ['sit', ['静止-端坐', '坐下来看', '斜坐']],
  ['look', ['静止-趴-向上看', '静止-向前趴-睁眼', '静止-站-到处看', '站起来看', '四处看看', '坐起来看', '抬头看', '抬头看然后举爪', '歪头', '眨眼睛', '眯眼']],
  ['stretch', ['伸懒腰']],
  ['hunt', ['准备捕猎', '捕猎准备', '匍匐前进', '看到虫子']],
  ['eat', ['吃饭']],
  ['drink', ['喝水']],
  ['scratch', ['后脚挠头']],
  ['sharpen', ['磨爪子']],
  ['walk', ['向左慢跑', '日常走路']],
  ['yawn', ['打哈欠']],
  ['greet', ['打招呼']],
  ['groom', ['揉眼', '擦脸', '舔抓', '舔毛']],
  ['sulk', ['委屈']],
  ['defensive', ['凶人', '炸毛']],
  ['play', ['玩球', '翻滚', '翻肚皮玩耍', '翻肚皮', '跳跃', '咬玩具']],
  ['ear', ['耳朵2']],
  ['rub', ['蹭手']]
];

const interactionButtons = [
  { id: 'pat', actionKeys: ['rub', 'greet', 'look', 'groom'], ...doveButtons.pat },
  { id: 'call', actionKeys: ['greet', 'look', 'sit', 'ear'], ...doveButtons.call },
  { id: 'tease', actionKeys: ['play', 'hunt', 'walk', 'sharpen'], ...doveButtons.tease },
  { id: 'feed', actionKeys: ['eat', 'drink', 'groom', 'sit'], ...doveButtons.feed }
];

const actionMessages = {
  sleep: ['德芙睡成安静的一团，进入长时间待机。', '猫咪的睡眠份额正在稳步增加。', '它睡得很浅，耳朵偶尔还会动一下。', '现在最好不要打扰它的午觉。', '它把世界暂时调成了静音。'],
  curl: ['德芙把自己慢慢收成一小团，准备睡了。', '它调整了一下姿势，像是在寻找最舒服的入睡角度。', '小猫准备进入睡眠流程，先把身体卷起来。', '德芙把尾巴和爪爪都安顿好，困意快要落下来了。'],
  yawn: ['一个很完整的哈欠。', '它困意上来了，动作也慢了下来。', '打完哈欠，像是又想睡一会儿。', '它伸了伸嘴角，重新整理精神。'],
  stretch: ['睡醒前后，伸懒腰是必要流程。', '它把身体慢慢拉长，准备切换状态。', '这一伸，像是把自己重新开机。', '猫咪正在做非常正式的伸展运动。'],
  groom: ['它开始认真打理毛发。', '清洁工作正在进行，谁也别催。', '舔毛是猫咪保持体面的方式。', '它把刚才的小混乱一点点整理好。', '它专心到像是在完成一项重要任务。'],
  scratch: ['后脚挠了挠，舒服了。', '它突然想起有个地方需要处理一下。', '挠完之后，表情轻松了一点。'],
  rub: ['它蹭了过来，留下猫咪式问候。', '这一下蹭手，大概算是喜欢你。', '它把气味标记悄悄交给了你。', '亲近发生得很自然。'],
  eat: ['它进入专注进食状态。', '吃饭的时候，世界变得很简单。', '它认真检查了这份食物。', '吃完可能还要整理一下毛。'],
  drink: ['德芙低头喝了几口水，动作很轻。', '补水时间到了，它喝得很认真。', '它喝完水，像是把一天重新调顺了一点。', '水碗通过了德芙的临时检查。'],
  look: ['它正在观察房间里的细节。', '猫咪的注意力短暂停在了某个方向。', '它像是发现了什么，但暂时不打算解释。', '它安静地看了一会儿。', '眼神很专注，也很猫。'],
  ear: ['耳朵动了动，附近好像有声音。', '它不用转身也能收集情报。', '猫咪雷达短暂上线。', '一点小动静被它捕捉到了。'],
  sit: ['它坐起来，认真观察局势。', '这个姿势说明它暂时不想睡。', '它保持着随时改变主意的坐姿。', '猫咪正在审阅周围环境。'],
  walk: ['它慢慢走了几步，像是在巡逻。', '猫咪开始进行日常路线检查。', '它移动得不急，目标却很明确。', '这是一段很有主见的散步。'],
  hunt: ['它压低身体，狩猎模式启动。', '有什么小东西被它盯上了。', '它正在计算一个非常猫咪的角度。', '空气里好像有值得追踪的线索。', '它把注意力收成了一条线。'],
  play: ['玩耍让它一下子精神起来。', '它的活力突然冒了出来。', '这个动作看起来有点得意。', '猫咪短暂进入高能模式。', '它玩得很投入，但不会承认。'],
  sharpen: ['德芙开始认真磨爪子，顺便标记地盘。', '爪子保养时间到了。', '它磨了磨爪，心情像是更有底气了。', '这是猫咪很正式的装备维护。'],
  sulk: ['德芙露出一点点委屈，但只是暂时的。', '它好像有小情绪了，需要被温柔对待。', '德芙安静地委屈了一小会儿。', '它没有生气，只是在表达猫咪式不满。'],
  defensive: ['德芙突然警觉起来，先别靠太近。', '它把自己撑得很有气势。', '附近好像有什么让德芙不太放心。', '德芙进入短暂防御状态，很快会缓下来。'],
  greet: ['它打了个小招呼。', '这是猫咪版本的回应。', '它愿意理你一下，已经很不错了。', '它把注意力转向了你。']
};

function inferActionKey(fileName) {
  const baseName = path.basename(fileName, path.extname(fileName));
  for (const [actionKey, keywords] of actionKeywordRules) {
    if (keywords.some((keyword) => baseName.includes(keyword))) return actionKey;
  }
  return 'look';
}

function inferAssetBehavior(fileName) {
  const baseName = path.basename(String(fileName || ''), path.extname(String(fileName || '')));
  return baseName.startsWith('静止') ? 'still' : 'motion';
}

function isDeletedAssetName(fileName) {
  return path.basename(String(fileName || ''), path.extname(String(fileName || ''))).includes('-del');
}

function safeFileName(fileName) {
  return path.basename(fileName).replace(/[<>:"/\\|?*\x00-\x1F]+/g, '_');
}

function buttonIdsForAction(actionKey) {
  return interactionButtons
    .filter((button) => Array.isArray(button.actionKeys) && button.actionKeys.includes(actionKey))
    .map((button) => button.id);
}

function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    return {};
  }
}

function importCatAssets() {
  if (!fs.existsSync(sourceDir)) {
    throw new Error(`Source directory does not exist: ${sourceDir}`);
  }

  fs.mkdirSync(mediaDir, { recursive: true });

  for (const item of fs.readdirSync(mediaDir)) {
    if (item.toLowerCase().endsWith('.webm')) {
      fs.rmSync(path.join(mediaDir, item), { force: true });
    }
  }

  const sourceFiles = fs.readdirSync(sourceDir)
    .filter((fileName) => fileName.toLowerCase().endsWith('.webm'))
    .filter((fileName) => !isDeletedAssetName(fileName))
    .sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));

  const assets = sourceFiles.map((fileName) => {
    const id = crypto.randomUUID();
    const actionKey = inferActionKey(fileName);
    const targetPath = path.join(mediaDir, `${id}-${safeFileName(fileName)}`);
    fs.copyFileSync(path.join(sourceDir, fileName), targetPath);
    return {
      id,
      name: fileName,
      path: targetPath,
      type: 'video',
      extension: 'webm',
      actionKey,
      behavior: inferAssetBehavior(fileName),
      enabled: true,
      interactionButtonIds: buttonIdsForAction(actionKey),
      createdAt: new Date().toISOString()
    };
  });

  const config = loadConfig();
  const activeAsset = assets.find((asset) => asset.enabled !== false && asset.actionKey === 'sleep')
    || assets.find((asset) => asset.enabled !== false)
    || null;
  const nextConfig = {
    ...config,
    size: Number(config.size) || 260,
    activeAssetId: activeAsset?.id || null,
    assets,
    interactionButtons,
    responses: [
      '它看起来心情不错。',
      '猫咪短暂地同意你靠近。',
      '它把今天的注意力分给了你一点点。',
      '呼噜声好像变明显了。'
    ],
    idleMessages: [
      '它正在按自己的节奏生活。',
      '猫咪进入了省电模式。',
      '它偶尔会看你一眼，然后继续忙自己的事。',
      '房间很安静，猫咪很满意。',
      '德芙喝了水，又慢慢恢复到自己的节奏。',
      '它磨了磨爪，确认这里还是自己的地盘。',
      '它没有无聊，只是在做猫咪自己的安排。',
      '它把大部分时间都留给了睡觉、观察和清洁。',
      '如果它不回应你，那通常不是故障，是猫。'
    ],
    actionMessages
  };

  fs.writeFileSync(configPath, JSON.stringify(nextConfig, null, 2), 'utf8');

  const byAction = assets.reduce((acc, asset) => {
    acc[asset.actionKey] = (acc[asset.actionKey] || 0) + 1;
    return acc;
  }, {});

  console.log(`Imported ${assets.length} assets into ${configPath}`);
  console.log(JSON.stringify(byAction, null, 2));
}

if (require.main === module) {
  importCatAssets();
}

module.exports = {
  actionMessages,
  inferAssetBehavior,
  inferActionKey,
  isDeletedAssetName,
  interactionButtons,
  buttonIdsForAction,
  importCatAssets
};

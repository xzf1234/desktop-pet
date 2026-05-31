const { app, BrowserWindow, ipcMain, dialog, screen, Tray, Menu, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { pathToFileURL } = require('url');

const ALLOWED_EXTENSIONS = new Set(['.webp', '.webm', '.mp4', '.mov', '.gif']);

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

const defaultInteractionButtons = [
  {
    id: 'pat',
    label: '摸摸德芙',
    actionKeys: ['rub', 'greet', 'look', 'groom'],
    responses: [
      '嗯，就摸这里。',
      '呼噜呼噜，德芙批准了。',
      '手法还可以，再来一下。',
      '德芙现在有一点点开心。',
      '别停，刚好摸到舒服的位置。',
      '好吧，允许你再靠近一点。'
    ]
  },
  {
    id: 'call',
    label: '叫德芙',
    actionKeys: ['greet', 'look', 'sit', 'ear'],
    responses: [
      '听见啦，但德芙要先想一想。',
      '喵？是在叫我吗。',
      '德芙看你一眼，已经很给面子了。',
      '来了没有不重要，听见了很重要。',
      '德芙正在考虑要不要回应。',
      '嗯？有什么事要请示德芙。'
    ]
  },
  {
    id: 'tease',
    label: '逗德芙',
    actionKeys: ['play', 'hunt', 'walk', 'sharpen'],
    responses: [
      '那个东西动了，德芙看见了。',
      '先别急，德芙正在锁定目标。',
      '爪子准备好了，你也准备好了吗。',
      '德芙要认真玩一小会儿。',
      '这个游戏有点意思。',
      '目标确认，开始猫咪作战。'
    ]
  },
  {
    id: 'feed',
    label: '喂德芙',
    actionKeys: ['eat', 'drink', 'groom', 'sit'],
    responses: [
      '嗯，这个可以收下。',
      '德芙先尝一口，再决定夸不夸你。',
      '现在是德芙的用餐时间。',
      '不错，记得下次也这么主动。',
      '吃完德芙要去舔毛整理一下。',
      '这份投喂，德芙暂时满意。'
    ]
  }
];

const defaultActionMessages = {
  sleep: [
    '德芙睡成安静的一团，进入长时间待机。',
    '猫咪的睡眠份额正在稳步增加。',
    '它睡得很浅，耳朵偶尔还会动一下。',
    '现在最好不要打扰它的午觉。',
    '它把世界暂时调成了静音。'
  ],
  curl: [
    '德芙把自己慢慢收成一小团，准备睡了。',
    '它调整了一下姿势，像是在寻找最舒服的入睡角度。',
    '小猫准备进入睡眠流程，先把身体卷起来。',
    '德芙把尾巴和爪爪都安顿好，困意快要落下来了。'
  ],
  yawn: [
    '一个很完整的哈欠。',
    '它困意上来了，动作也慢了下来。',
    '打完哈欠，像是又想睡一会儿。',
    '它伸了伸嘴角，重新整理精神。'
  ],
  stretch: [
    '睡醒前后，伸懒腰是必要流程。',
    '它把身体慢慢拉长，准备切换状态。',
    '这一伸，像是把自己重新开机。',
    '猫咪正在做非常正式的伸展运动。'
  ],
  groom: [
    '它开始认真打理毛发。',
    '清洁工作正在进行，谁也别催。',
    '舔毛是猫咪保持体面的方式。',
    '它把刚才的小混乱一点点整理好。',
    '它专心到像是在完成一项重要任务。'
  ],
  scratch: [
    '后脚挠了挠，舒服了。',
    '它突然想起有个地方需要处理一下。',
    '挠完之后，表情轻松了一点。'
  ],
  rub: [
    '它蹭了过来，留下猫咪式问候。',
    '这一下蹭手，大概算是喜欢你。',
    '它把气味标记悄悄交给了你。',
    '亲近发生得很自然。'
  ],
  eat: [
    '它进入专注进食状态。',
    '吃饭的时候，世界变得很简单。',
    '它认真检查了这份食物。',
    '吃完可能还要整理一下毛。'
  ],
  drink: [
    '德芙低头喝了几口水，动作很轻。',
    '补水时间到了，它喝得很认真。',
    '它喝完水，像是把一天重新调顺了一点。',
    '水碗通过了德芙的临时检查。'
  ],
  look: [
    '它正在观察房间里的细节。',
    '猫咪的注意力短暂停在了某个方向。',
    '它像是发现了什么，但暂时不打算解释。',
    '它安静地看了一会儿。',
    '眼神很专注，也很猫。'
  ],
  ear: [
    '耳朵动了动，附近好像有声音。',
    '它不用转身也能收集情报。',
    '猫咪雷达短暂上线。',
    '一点小动静被它捕捉到了。'
  ],
  sit: [
    '它坐起来，认真观察局势。',
    '这个姿势说明它暂时不想睡。',
    '它保持着随时改变主意的坐姿。',
    '猫咪正在审阅周围环境。'
  ],
  walk: [
    '它慢慢走了几步，像是在巡逻。',
    '猫咪开始进行日常路线检查。',
    '它移动得不急，目标却很明确。',
    '这是一段很有主见的散步。'
  ],
  hunt: [
    '它压低身体，狩猎模式启动。',
    '有什么小东西被它盯上了。',
    '它正在计算一个非常猫咪的角度。',
    '空气里好像有值得追踪的线索。',
    '它把注意力收成了一条线。'
  ],
  play: [
    '玩耍让它一下子精神起来。',
    '它的活力突然冒了出来。',
    '这个动作看起来有点得意。',
    '猫咪短暂进入高能模式。',
    '它玩得很投入，但不会承认。'
  ],
  sharpen: [
    '德芙开始认真磨爪子，顺便标记地盘。',
    '爪子保养时间到了。',
    '它磨了磨爪，心情像是更有底气了。',
    '这是猫咪很正式的装备维护。'
  ],
  sulk: [
    '德芙露出一点点委屈，但只是暂时的。',
    '它好像有小情绪了，需要被温柔对待。',
    '德芙安静地委屈了一小会儿。',
    '它没有生气，只是在表达猫咪式不满。'
  ],
  defensive: [
    '德芙突然警觉起来，先别靠太近。',
    '它把自己撑得很有气势。',
    '附近好像有什么让德芙不太放心。',
    '德芙进入短暂防御状态，很快会缓下来。'
  ],
  greet: [
    '它打了个小招呼。',
    '这是猫咪版本的回应。',
    '它愿意理你一下，已经很不错了。',
    '它把注意力转向了你。'
  ]
};

const defaultConfig = {
  size: 260,
  autoLaunch: true,
  position: null,
  activeAssetId: null,
  assets: [],
  interactionButtons: defaultInteractionButtons,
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
  actionMessages: defaultActionMessages
};

let petWindow;
let panelWindow;
let tray;
let configPath;
let mediaDir;
let config;
let saveTimer;
let isQuitting = false;

function startupLog(message, error = null) {
  try {
    const logDir = app.isReady() ? app.getPath('userData') : os.tmpdir();
    const logPath = path.join(logDir, 'dove-startup.log');
    const detail = error ? ` ${error.stack || error.message || error}` : '';
    fs.appendFileSync(logPath, `[${new Date().toISOString()}] ${message}${detail}\n`, 'utf8');
  } catch {}
}

function ensureStorage() {
  configPath = path.join(app.getPath('userData'), 'config.json');
  mediaDir = path.join(app.getPath('userData'), 'media');
  fs.mkdirSync(mediaDir, { recursive: true });
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeStringList(list, fallback) {
  const normalized = (Array.isArray(list) ? list : fallback)
    .map((item) => String(item || '').trim())
    .filter(Boolean);
  return normalized.length ? normalized : fallback;
}

function normalizeActionKeys(keys) {
  if (!Array.isArray(keys)) return [];
  return keys.map((key) => String(key || '').trim()).filter(Boolean);
}

function normalizeButtonIds(ids) {
  if (!Array.isArray(ids)) return [];
  return ids.map((id) => String(id || '').trim()).filter(Boolean);
}

function inferActionKey(fileName) {
  const baseName = path.basename(String(fileName || ''), path.extname(String(fileName || '')));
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

function buttonIdsForAction(actionKey, buttons = defaultInteractionButtons) {
  return buttons
    .filter((button) => Array.isArray(button.actionKeys) && button.actionKeys.includes(actionKey))
    .map((button) => button.id);
}

function normalizeAsset(asset) {
  const name = String(asset?.name || '').trim();
  const extension = String(asset?.extension || path.extname(name).slice(1) || '').toLowerCase();
  const { fileUrl, ...storedAsset } = asset || {};
  return {
    ...storedAsset,
    id: asset?.id || crypto.randomUUID(),
    name,
    type: asset?.type || (['webp', 'gif'].includes(extension) ? 'image' : 'video'),
    extension,
    actionKey: asset?.actionKey || inferActionKey(name),
    behavior: asset?.behavior || inferAssetBehavior(name),
    enabled: asset?.enabled !== false,
    interactionButtonIds: Array.isArray(asset?.interactionButtonIds) ? normalizeButtonIds(asset.interactionButtonIds) : null
  };
}

function normalizeTextItems(items, fallback) {
  const fallbackById = new Map(fallback.map((item) => [item.id, item]));
  const source = Array.isArray(items) ? items : fallback;
  const normalized = source
    .map((item) => {
      if (typeof item === 'string') {
        return { id: crypto.randomUUID(), label: item.trim(), actionKeys: [], responses: [] };
      }

      const fallbackItem = fallbackById.get(item?.id) || {};
      return {
        id: item?.id || crypto.randomUUID(),
        label: String(item?.label || fallbackItem.label || '').trim(),
        actionKeys: normalizeActionKeys(item?.actionKeys?.length ? item.actionKeys : fallbackItem.actionKeys),
        responses: normalizeStringList(item?.responses || fallbackItem.responses || [], [])
      };
    })
    .filter((item) => item.label);

  return normalized.length ? normalized : fallback;
}

function normalizeActionMessages(messages) {
  const next = { ...defaultActionMessages };
  if (!messages || typeof messages !== 'object') return next;

  for (const [actionKey, list] of Object.entries(messages)) {
    next[actionKey] = normalizeStringList(list, next[actionKey] || []);
  }

  return next;
}

function normalizeConfig(raw) {
  const next = {
    ...defaultConfig,
    ...(raw && typeof raw === 'object' ? raw : {})
  };

  next.size = clamp(Number(next.size) || defaultConfig.size, 120, 520);
  next.autoLaunch = next.autoLaunch !== false;
  next.assets = (Array.isArray(next.assets) ? next.assets.filter(Boolean) : []).map(normalizeAsset);
  next.interactionButtons = normalizeTextItems(next.interactionButtons, defaultInteractionButtons);
  const validButtonIds = new Set(next.interactionButtons.map((button) => button.id));
  next.assets = next.assets.map((asset) => ({
    ...asset,
    interactionButtonIds: (asset.interactionButtonIds === null
      ? buttonIdsForAction(asset.actionKey, next.interactionButtons)
      : asset.interactionButtonIds
    ).filter((id) => validButtonIds.has(id))
  }));
  next.responses = normalizeStringList(next.responses, defaultConfig.responses);
  next.idleMessages = normalizeStringList(next.idleMessages, defaultConfig.idleMessages);
  next.actionMessages = normalizeActionMessages(next.actionMessages);

  if (!next.assets.some((asset) => asset.enabled !== false && asset.id === next.activeAssetId)) {
    next.activeAssetId = next.assets.find((asset) => asset.enabled !== false)?.id || null;
  }

  if (
    !next.position ||
    !Number.isFinite(next.position.x) ||
    !Number.isFinite(next.position.y)
  ) {
    next.position = null;
  }

  return next;
}

function bundledCatAssetsDir() {
  const unpackedDir = path.join(process.resourcesPath || '', 'app.asar.unpacked', 'assets', 'cat');
  if (fs.existsSync(unpackedDir)) return unpackedDir;
  return path.join(__dirname, 'assets', 'cat');
}

function makeAssetFromFile(sourcePath) {
  const ext = path.extname(sourcePath).toLowerCase();
  const id = crypto.randomUUID();
  const originalName = path.basename(sourcePath);
  const actionKey = inferActionKey(originalName);
  const targetPath = path.join(mediaDir, `${id}-${safeFileName(originalName)}`);
  fs.copyFileSync(sourcePath, targetPath);

  return normalizeAsset({
    id,
    name: originalName,
    path: targetPath,
    type: ['.webp', '.gif'].includes(ext) ? 'image' : 'video',
    extension: ext.slice(1),
    actionKey,
    behavior: inferAssetBehavior(originalName),
    enabled: true,
    interactionButtonIds: buttonIdsForAction(actionKey, config?.interactionButtons || defaultInteractionButtons),
    createdAt: new Date().toISOString()
  });
}

function seedBundledAssetsIfNeeded() {
  const hasUsableAssets = config.assets.some((asset) => asset.path && fs.existsSync(asset.path));
  if (hasUsableAssets) return;

  const sourceDir = bundledCatAssetsDir();
  startupLog(`seeding assets from ${sourceDir}`);
  if (!fs.existsSync(sourceDir)) return;

  const sourceFiles = fs.readdirSync(sourceDir)
    .filter((fileName) => ALLOWED_EXTENSIONS.has(path.extname(fileName).toLowerCase()))
    .filter((fileName) => !isDeletedAssetName(fileName))
    .sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))
    .map((fileName) => path.join(sourceDir, fileName));

  if (!sourceFiles.length) return;

  config.assets = sourceFiles.map(makeAssetFromFile);
  startupLog(`seeded ${config.assets.length} bundled assets`);
  config.activeAssetId = config.assets.find((asset) => asset.enabled !== false && asset.actionKey === 'sleep')?.id
    || config.assets.find((asset) => asset.enabled !== false)?.id
    || null;
}

function loadConfig() {
  ensureStorage();
  try {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    config = normalizeConfig(raw);
  } catch {
    config = normalizeConfig(defaultConfig);
  }
  seedBundledAssetsIfNeeded();
  saveConfigNow();
  applyAutoLaunchSetting();
}

function saveConfigSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveConfigNow, 120);
}

function saveConfigNow() {
  if (!configPath || !config) return;
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
}

function publicConfig() {
  return {
    ...config,
    assets: config.assets.map((asset) => ({
      ...asset,
      fileUrl: pathToFileURL(asset.path).toString()
    }))
  };
}

function getPetBounds() {
  const size = clamp(Number(config.size) || defaultConfig.size, 120, 520);
  return {
    width: Math.round(size + 96),
    height: Math.round(size + 152)
  };
}

function broadcastConfig() {
  const payload = publicConfig();
  for (const win of [petWindow, panelWindow]) {
    if (win && !win.isDestroyed()) {
      win.webContents.send('config:changed', payload);
    }
  }
  resizePetWindow();
}

function createPetWindow() {
  const bounds = getPetBounds();
  petWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: config.position?.x,
    y: config.position?.y,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: '#00000000',
    title: '德芙在呢',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  petWindow.setAlwaysOnTop(true, 'screen-saver');
  petWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  setPetClickThrough(true);
  petWindow.loadFile('pet.html');

  if (!config.position) {
    petWindow.once('ready-to-show', () => {
      const display = screen.getPrimaryDisplay().workArea;
      petWindow.setPosition(
        Math.round(display.x + display.width - bounds.width - 64),
        Math.round(display.y + display.height - bounds.height - 64)
      );
    });
  }

  petWindow.on('closed', () => {
    petWindow = null;
  });
}

function createPanelWindow() {
  if (panelWindow && !panelWindow.isDestroyed()) {
    panelWindow.show();
    panelWindow.focus();
    return;
  }

  panelWindow = new BrowserWindow({
    width: 920,
    height: 720,
    minWidth: 760,
    minHeight: 560,
    title: '德芙在呢控制面板',
    backgroundColor: '#f6f4ef',
    autoHideMenuBar: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  panelWindow.setMenu(Menu.getApplicationMenu());
  panelWindow.loadFile('panel.html');
  panelWindow.on('closed', () => {
    panelWindow = null;
  });
}

function appIconPath() {
  const icoPath = path.join(__dirname, 'build', 'face.ico');
  const pngPath = path.join(__dirname, 'build', 'face.png');
  if (fs.existsSync(icoPath)) return icoPath;
  if (fs.existsSync(pngPath)) return pngPath;
  return null;
}

function createTray() {
  if (tray) return;

  const iconPath = appIconPath();
  const icon = iconPath ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.setToolTip('德芙在呢');
  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: '打开控制面板',
      click: () => createPanelWindow()
    },
    {
      label: '显示德芙',
      click: () => {
        if (petWindow && !petWindow.isDestroyed()) {
          petWindow.showInactive();
        } else {
          createPetWindow();
        }
      }
    },
    {
      label: '隐藏德芙',
      click: () => {
        if (petWindow && !petWindow.isDestroyed()) petWindow.hide();
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]));

  tray.on('click', () => createPanelWindow());
}

function resizePetWindow() {
  if (!petWindow || petWindow.isDestroyed()) return;
  const bounds = getPetBounds();
  const [x, y] = petWindow.getPosition();
  petWindow.setBounds({ x, y, width: bounds.width, height: bounds.height }, false);
}

function setPetClickThrough(ignore) {
  if (!petWindow || petWindow.isDestroyed()) return;
  petWindow.setIgnoreMouseEvents(Boolean(ignore), { forward: true });
}

function focusedWindow() {
  const win = BrowserWindow.getFocusedWindow();
  return win && !win.isDestroyed() ? win : null;
}

function focusedWebContents() {
  return focusedWindow()?.webContents || null;
}

function changeZoom(delta) {
  const contents = focusedWebContents();
  if (!contents) return;
  contents.setZoomLevel(contents.getZoomLevel() + delta);
}

function createChineseAppMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '打开控制面板',
          accelerator: 'CommandOrControl+,',
          click: () => createPanelWindow()
        },
        { type: 'separator' },
        {
          label: '退出',
          accelerator: 'CommandOrControl+Q',
          click: () => {
            isQuitting = true;
            app.quit();
          }
        }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', accelerator: 'CommandOrControl+Z', click: () => focusedWebContents()?.undo() },
        { label: '重做', accelerator: 'CommandOrControl+Y', click: () => focusedWebContents()?.redo() },
        { type: 'separator' },
        { label: '剪切', accelerator: 'CommandOrControl+X', click: () => focusedWebContents()?.cut() },
        { label: '复制', accelerator: 'CommandOrControl+C', click: () => focusedWebContents()?.copy() },
        { label: '粘贴', accelerator: 'CommandOrControl+V', click: () => focusedWebContents()?.paste() },
        { label: '全选', accelerator: 'CommandOrControl+A', click: () => focusedWebContents()?.selectAll() }
      ]
    },
    {
      label: '视图',
      submenu: [
        { label: '重新加载', accelerator: 'CommandOrControl+R', click: () => focusedWebContents()?.reload() },
        { label: '放大', accelerator: 'CommandOrControl+=', click: () => changeZoom(1) },
        { label: '缩小', accelerator: 'CommandOrControl+-', click: () => changeZoom(-1) },
        { label: '恢复默认缩放', accelerator: 'CommandOrControl+0', click: () => focusedWebContents()?.setZoomLevel(0) },
        { type: 'separator' },
        {
          label: '切换全屏',
          accelerator: 'F11',
          click: () => {
            const win = focusedWindow();
            if (win) win.setFullScreen(!win.isFullScreen());
          }
        }
      ]
    },
    {
      label: '窗口',
      submenu: [
        { label: '最小化', accelerator: 'CommandOrControl+M', click: () => focusedWindow()?.minimize() },
        { label: '关闭窗口', accelerator: 'CommandOrControl+W', click: () => focusedWindow()?.close() }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于德芙在呢',
          click: () => {
            dialog.showMessageBox(focusedWindow() || panelWindow || petWindow, {
              type: 'info',
              title: '关于德芙在呢',
              message: '德芙在呢',
              detail: '透明悬浮桌宠 App\n作者：xzf',
              buttons: ['知道了']
            });
          }
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function loginItemOptions(openAtLogin) {
  const options = {
    openAtLogin: Boolean(openAtLogin),
    openAsHidden: false
  };

  if (process.defaultApp) {
    options.path = process.execPath;
    options.args = [app.getAppPath()];
  }

  return options;
}

function applyAutoLaunchSetting() {
  try {
    app.setLoginItemSettings(loginItemOptions(config?.autoLaunch !== false));
  } catch (error) {
    startupLog('failed to update auto launch setting', error);
  }
}

function mergeConfig(patch) {
  const cleanPatch = patch && typeof patch === 'object' ? patch : {};
  const shouldUpdateAutoLaunch = Object.prototype.hasOwnProperty.call(cleanPatch, 'autoLaunch');
  config = normalizeConfig({
    ...config,
    ...cleanPatch,
    assets: Array.isArray(cleanPatch.assets) ? cleanPatch.assets : config.assets
  });
  if (shouldUpdateAutoLaunch) applyAutoLaunchSetting();
  saveConfigSoon();
  broadcastConfig();
  return publicConfig();
}

function updatePosition(position) {
  if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) return;
  config.position = {
    x: Math.round(position.x),
    y: Math.round(position.y)
  };
  saveConfigSoon();
}

async function uploadAssets() {
  const result = await dialog.showOpenDialog(panelWindow || petWindow, {
    title: '选择猫咪素材',
    buttonLabel: '上传素材',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: '猫咪素材', extensions: ['webp', 'webm', 'mp4', 'mov', 'gif'] }
    ]
  });

  if (result.canceled || !result.filePaths.length) return publicConfig();

  const newAssets = [];
  for (const sourcePath of result.filePaths) {
    const ext = path.extname(sourcePath).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || isDeletedAssetName(sourcePath)) continue;
    newAssets.push(makeAssetFromFile(sourcePath));
  }

  if (newAssets.length) {
    config.assets = [...newAssets, ...config.assets];
    config.activeAssetId = newAssets.find((asset) => asset.enabled !== false)?.id || config.activeAssetId;
    saveConfigSoon();
    broadcastConfig();
  }

  return publicConfig();
}

function deleteAsset(assetId) {
  const target = config.assets.find((asset) => asset.id === assetId);
  config.assets = config.assets.filter((asset) => asset.id !== assetId);

  if (target) {
    fs.rm(target.path, { force: true }, () => {});
  }

  if (config.activeAssetId === assetId) {
    config.activeAssetId = config.assets.find((asset) => asset.enabled !== false)?.id || null;
  }

  saveConfigSoon();
  broadcastConfig();
  return publicConfig();
}

app.whenReady().then(() => {
  startupLog('app ready');
  app.setAppUserModelId('com.desktop-pet.dove');
  createChineseAppMenu();
  startupLog('loading config');
  loadConfig();
  startupLog('creating pet window');
  createPetWindow();
  startupLog('creating tray');
  createTray();
  startupLog('startup complete');

  ipcMain.handle('config:get', () => publicConfig());
  ipcMain.handle('config:update', (_event, patch) => mergeConfig(patch));
  ipcMain.handle('assets:upload', uploadAssets);
  ipcMain.handle('assets:delete', (_event, assetId) => deleteAsset(assetId));
  ipcMain.handle('panel:open', () => {
    createPanelWindow();
    return true;
  });
  ipcMain.handle('pet:get-position', () => {
    if (!petWindow || petWindow.isDestroyed()) return { x: 0, y: 0 };
    const [x, y] = petWindow.getPosition();
    return { x, y };
  });
  ipcMain.on('pet:move-by', (_event, delta) => {
    if (!petWindow || petWindow.isDestroyed()) return;
    const dx = Number(delta?.dx) || 0;
    const dy = Number(delta?.dy) || 0;
    if (!dx && !dy) return;

    const [currentX, currentY] = petWindow.getPosition();
    const x = Math.round(currentX + dx);
    const y = Math.round(currentY + dy);
    petWindow.setPosition(x, y, false);
    updatePosition({ x, y });
  });
  ipcMain.on('pet:move', (_event, position) => {
    if (!petWindow || petWindow.isDestroyed()) return;
    const x = Math.round(position?.x || 0);
    const y = Math.round(position?.y || 0);
    petWindow.setPosition(x, y, false);
    updatePosition({ x, y });
  });
  ipcMain.on('pet:set-click-through', (_event, ignore) => {
    setPetClickThrough(ignore);
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createPetWindow();
  });
}).catch((error) => {
  startupLog('startup failed', error);
  throw error;
});

app.on('window-all-closed', () => {
  saveConfigNow();
  if (isQuitting && process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  isQuitting = true;
  saveConfigNow();
});

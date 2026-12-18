/* ============ 内容数据：之后换成真实内容只需改这里 ============ */
const SITE = {
  updated: '2026.10.10',
  email: 'hello@example.com',
};

/* 耳机里的歌：把音频文件放进 prototype/music/，再在这里加一行（mp3 / m4a / wav 都行） */
const PLAYLIST = [
  { title: 'Go Solo', artist: 'Tom Rosenthal', src: 'music/go-solo.mp3' },
];

/* 封面占位图（CSS 画的），之后换成真实图片：art: 'url(img/xxx.jpg) center/cover' */
const ART = {
  cafe:   'radial-gradient(circle at 70% 35%,#e9b76a 0 30px,transparent 31px),linear-gradient(#7f9a8c 0 62%,#5a6e5f 62%)',
  habit:  'linear-gradient(135deg,#2E5A88 0 50%,#d9cdb5 50%)',
  stripe: 'repeating-linear-gradient(90deg,#B5462F 0 22px,#e7d6b8 22px 44px)',
  dots:   'radial-gradient(circle at 30% 60%,#D9A441 0 40px,transparent 41px),radial-gradient(circle at 72% 40%,#3B2A20 0 26px,transparent 27px),#e6dccb',
  dusk:   'linear-gradient(160deg,#3b3a36,#7b746a 60%,#b9ad98)',
  sunset: 'radial-gradient(circle at 50% 120%,#c8673f 0 90px,transparent 91px),linear-gradient(#f0dcb4,#d9b88a)',
  lines:  'repeating-linear-gradient(0deg,#d7cfbf 0 14px,#c9bfab 14px 28px)',
  split:  'linear-gradient(90deg,#24453a 0 40%,#e8dcc4 40% 44%,#9b5a3a 44%)',
  ring:   'radial-gradient(circle at 50% 50%,transparent 38px,#B5462F 39px 58px,transparent 59px),radial-gradient(circle at 50% 50%,#2A2420 0 14px,transparent 15px),#efe6d2',
  sky:    'radial-gradient(circle at 65% 40%,#f3c25a 0 34px,transparent 35px),linear-gradient(#9fbcd0,#dde6e6)',
  island: 'radial-gradient(ellipse 120px 50px at 50% 78%,#6f8a55 0 98%,transparent),linear-gradient(#e8dcc4 0 70%,#2E5A88 70%)',
  grid:   'repeating-linear-gradient(0deg,transparent 0 22px,rgba(59,42,32,.35) 22px 23px),repeating-linear-gradient(90deg,transparent 0 22px,rgba(59,42,32,.35) 22px 23px),#e6c983',
};

const CATS = {
  design: { zh: '设计', en: 'DESIGN', full: 'DESIGN' },
  dev:    { zh: '开发', en: 'DEV',    full: 'DEVELOPMENT' },
  '3d':   { zh: '3D',   en: '3D',     full: '3D' },
  photo:  { zh: '摄影', en: 'PHOTO',  full: 'PHOTOGRAPHY' },
  other:  { zh: '其他', en: 'OTHER',  full: 'OTHER' },
};

/* 按编号倒序；board 字段表示挂在首页墙上的拍立得 */
const WORKS = [
  { id: '012', cat: 'design', year: 2026, tilt: -1,   art: ART.cafe,   stamp: 'NEW',
    zh: '品牌视觉 · 小镇咖啡', name: 'Town Café', en: 'TOWN CAFÉ BRANDING',
    board: { zh: '小镇咖啡 · 品牌', en: 'Town Café', sub: '2026 · BRANDING' } },
  { id: '011', cat: 'dev', year: 2026, tilt: 1, art: ART.habit,
    zh: '习惯打卡小程序', name: 'Habit Tracker', en: 'HABIT TRACKER MINI-APP',
    board: { zh: '打卡小程序', en: 'Habit Tracker', sub: '2026 · UI/UX' },
    detail: {
      date: '2026.03 — 2026.06',
      role: { zh: '独立完成：设计 + 开发', en: 'Solo: design + build' },
      tools: 'Figma · Taro · Supabase',
      status: { zh: '已上线 · 1.2k 用户', en: 'Live · 1.2k users' },
      link: 'https://example.com',
      stamp: 'SHIPPED',
      tags: ['UI/UX', { zh: '小程序', en: 'Mini-app' }, { zh: '交互动效', en: 'Motion' }, { zh: '数据可视化', en: 'Data viz' }],
      quote: { zh: '"本来只是想让自己<br>早起，结果做成了一个<br>产品。"', en: '"I just wanted to<br>wake up earlier. It<br>turned into a product."' },
      lede: {
        zh: '一个只做一件事的打卡工具：每天点一下，看着格子慢慢被填满。重点放在「坚持的成就感」——连续打卡会让格子从浅到深地变色，像一块被慢慢晒黑的皮肤。',
        en: 'A check-in tool that does exactly one thing: tap once a day and watch the grid fill up. It is all about the feeling of keeping going — streaks slowly darken the squares, like skin tanning in the sun.',
      },
      steps: [
        { zh: '草图与流程', en: 'SKETCH & FLOW',        art: ART.lines },
        { zh: '视觉与组件', en: 'VISUAL & COMPONENTS',  art: ART.dots },
        { zh: '上线与迭代', en: 'SHIP & ITERATE',       art: ART.split },
        { zh: '数据看板',   en: 'DASHBOARD',            art: ART.grid },
        { zh: '动效细节',   en: 'MOTION DETAILS',       art: ART.sunset },
        { zh: '用户反馈',   en: 'USER FEEDBACK',        art: ART.sky },
        { zh: '复盘',       en: 'RETROSPECTIVE',        art: ART.dusk },
      ],
      notes: {
        zh: ['最早的版本只有一个按钮和一张格子图，给自己用了三个月才决定把它做完整。',
             '最难的部分不是技术，而是克制：每加一个功能，都要问一句「它会不会让打卡这件事变复杂」。'],
        en: ['The first version was a single button and a grid. I used it myself for three months before deciding to finish it properly.',
             'The hard part was not the tech but restraint: every new feature had to answer "does this make checking in more complicated?"'],
      },
    } },
  { id: '010', cat: '3d', year: 2026, tilt: -1.5, art: ART.stripe,
    zh: '桌面小物 3D 建模', name: 'Desk Objects', en: 'DESK OBJECTS IN 3D',
    board: { zh: '桌面小物 · 3D', en: 'Desk Objects', sub: '2026 · 3D' } },
  { id: '009', cat: 'photo', year: 2025, tilt: 1.2, art: ART.dots, stamp: { zh: '精选', en: 'PICK' },
    zh: '胶片 · 城市夜行', name: 'City at Night', en: 'CITY AT NIGHT · FILM',
    board: { zh: '城市夜行 · 胶片', en: 'City at Night', sub: '2025 · PHOTO' } },
  { id: '008', cat: 'dev',    year: 2025, tilt: .8,  art: ART.dusk,   zh: '个人工具：截图标注', name: 'Snap & Note', en: 'SNAP & NOTE TOOL' },
  { id: '007', cat: 'design', year: 2025, tilt: -1,  art: ART.sunset, zh: '独立杂志排版',       name: 'Zine Vol.2',  en: 'ZINE LAYOUT VOL.2' },
  { id: '006', cat: 'other',  year: 2025, tilt: 1.4, art: ART.lines,  zh: '手工皮具',           name: 'Leather Goods', en: 'HANDMADE LEATHER' },
  { id: '005', cat: 'design', year: 2024, tilt: -.6, art: ART.split,  zh: '播客封面系列',       name: 'Podcast Covers', en: 'PODCAST COVERS' },
  { id: '004', cat: 'design', year: 2024, tilt: .9,  art: ART.ring,   zh: '字体海报练习',       name: 'Type Posters', en: 'TYPE POSTER STUDIES' },
  { id: '003', cat: 'dev',    year: 2024, tilt: -1.2,art: ART.sky,    zh: '天气小组件',         name: 'Weather Widget', en: 'WEATHER WIDGET' },
  { id: '002', cat: '3d',     year: 2024, tilt: 1,   art: ART.island, zh: '低多边形小岛',       name: 'Low-poly Island', en: 'LOW-POLY ISLAND' },
  { id: '001', cat: 'design', year: 2023, tilt: -.8, art: ART.grid,   zh: '第一个个人网站',     name: 'First Website', en: 'MY FIRST WEBSITE' },
];

/* 没有写 detail 的作品，用占位内容补齐 */
function detailOf(w) {
  const d = w.detail || {};
  return {
    date: d.date || String(w.year),
    role: d.role || { zh: '独立完成', en: 'Solo project' },
    tools: d.tools || '—',
    status: d.status || { zh: '已归档', en: 'Archived' },
    link: d.link || null,
    stamp: d.stamp || 'ARCHIVED',
    tags: d.tags || [CATS[w.cat]],
    quote: d.quote || { zh: '"这份档案的手写批注<br>还没写好。"', en: '"The handwritten note<br>for this file is<br>still pending."' },
    lede: d.lede || {
      zh: `「${w.zh}」的完整档案还在整理中。这里先放一段占位介绍：做了什么、为什么做、最得意的一个细节。`,
      en: `The full file for "${w.name}" is still being written. Placeholder: what it is, why I made it, and the one detail I am proudest of.`,
    },
    steps: d.steps || [
      { zh: '起因', en: 'WHY',     art: ART.lines },
      { zh: '过程', en: 'PROCESS', art: w.art },
      { zh: '成品', en: 'RESULT',  art: ART.dots },
    ],
    notes: d.notes || { zh: ['档案记录待补充。'], en: ['Notes coming soon.'] },
  };
}

/* 台历撕开后的计划 */
const PLANS = [
  { done: true,  zh: '把作品档案补完整',     en: 'Finish the works archive' },
  { done: false, zh: '学会做一把小木凳',     en: 'Build a small wooden stool' },
  { done: false, zh: '读完《设计中的设计》', en: 'Read "Designing Design"' },
  { done: false, zh: '去海边拍一卷胶片',     en: 'Shoot a roll of film by the sea' },
];

/* 信箱的邮票 = 来信主题；art 是邮票图案（CSS 画的） */
const LETTER_TOPICS = [
  { key: 'hello', zh: '打个招呼', en: 'SAY HI',   price: '1.20', art: ART.sky },
  { key: 'work',  zh: '合作',     en: 'WORK',     price: '2.40', art: ART.split },
  { key: 'ask',   zh: '提问',     en: 'ASK',      price: '0.80', art: ART.ring },
  { key: 'other', zh: '其他',     en: 'OTHER',    price: '0.50', art: ART.island },
];

/* 便利贴颜色：黄 / 粉 / 绿 / 蓝 */
const NOTE_COLORS = ['#F2D06B', '#E8A8A0', '#A9C9B4', '#A8C3DD'];

/* 示例留言（按时间倒序）。访客自己留的存在浏览器里，见 common.js 的 guestNotes() */
const GUEST_NOTES = [
  { c: 0, text: '网站好可爱！\n台历撕上瘾了~', who: '小A', date: '2026.10.21' },
  { c: 1, text: '从东京路过，\n你好呀', who: 'Ken', date: '2026.10.19' },
  { c: 2, text: '耳机里的歌\n叫什么？', who: '', date: '2026.10.18' },
  { c: 3, text: '打卡小程序\n我也在用！', who: '阿林', date: '2026.10.15' },
  { c: 0, text: '求一篇胶片\n入门教程 🙏', who: 'Mia', date: '2026.10.12' },
  { c: 2, text: '工牌背面\n笑死我了', who: '', date: '2026.10.10' },
  { c: 1, text: 'Love the\nclock!', who: 'Sam', date: '2026.10.08' },
  { c: 3, text: '同为三分钟\n热度的人 +1', who: '豆豆', date: '2026.10.05' },
];

/* 关于我：之后换成真实内容只需改这里 */
const ABOUT = {
  hello: { zh: '你好，我是<br>你的名字。', en: "Hi, I'm<br>Your Name." },
  lede: {
    zh: '一个什么都想试试的人：白天做设计和前端，晚上捣鼓 3D、拍胶片、缝皮具。相信「先做出来再说」，也相信好东西都是被反复打磨出来的。',
    en: 'Someone who wants to try everything: design and front-end by day, 3D, film and leathercraft by night. I believe in making it first — and in polishing it until it is good.',
  },
  facts: [
    ['base', { zh: '上海 · 偶尔在路上', en: 'Shanghai · often on the road' }],
    ['now',  { zh: '独立设计师 / 前端开发', en: 'Independent designer / front-end dev' }],
    ['lang', { zh: '中文 · English · 一点点日本語', en: '中文 · English · a little 日本語' }],
    ['like', { zh: '胶片、旧物、早起、手冲咖啡', en: 'Film, old things, early mornings, pour-over' }],
  ],
  /* 每组工具对应一个作品分类，点了跳到那一类作品 */
  skills: [
    { cat: 'design', items: ['Figma', 'Illustrator', { zh: '品牌视觉', en: 'Branding' }, { zh: '排版', en: 'Layout' }] },
    { cat: 'dev',    items: ['HTML / CSS', 'TypeScript', 'React', { zh: '小程序', en: 'Mini-apps' }] },
    { cat: '3d',     items: ['Blender', 'Cinema 4D', { zh: '低多边形', en: 'Low-poly' }] },
    { cat: 'photo',  items: [{ zh: '胶片', en: 'Film' }, { zh: '暗房冲洗', en: 'Darkroom' }, 'Lightroom'] },
  ],
  timeline: [
    { y: '2026', zh: '独立接项目，开始做这个网站', en: 'Went independent, started this site' },
    { y: '2024', zh: '某设计工作室 · 视觉设计师', en: 'Visual designer at a design studio' },
    { y: '2023', zh: '自学前端，做了第一个个人网站', en: 'Taught myself front-end; first website' },
    { y: '2021', zh: '入坑胶片和暗房', en: 'Got into film and the darkroom' },
    { y: '2019', zh: '某大学 · 视觉传达专业', en: 'BA in Visual Communication' },
  ],
  now: { zh: '最近在：<br>学木工、<br>重新学日语、<br>每周拍一卷胶片。', en: 'Lately:<br>woodworking,<br>re-learning Japanese,<br>a roll of film a week.' },
  /* 工牌背面 */
  back: [
    [{ zh: '血型', en: 'BLOOD TYPE' }, { zh: '咖啡因 +', en: 'Caffeine +' }],
    [{ zh: '充电方式', en: 'RECHARGE' }, { zh: '散步 / 睡觉', en: 'Walks / naps' }],
    [{ zh: '紧急联系', en: 'EMERGENCY' }, SITE.email],
  ],
  links: [
    ['GitHub', 'https://github.com/'],
    [{ zh: '小红书', en: 'Xiaohongshu' }, 'https://www.xiaohongshu.com/'],
    ['Instagram', 'https://instagram.com/'],
  ],
};

/* ============ 随笔本：之后换成真实文章只需改这里 ============ */
const BLOG_TAGS = {
  life:    { zh: '生活', en: 'LIFE' },
  dev:     { zh: '开发', en: 'DEV' },
  design:  { zh: '设计', en: 'DESIGN' },
  photo:   { zh: '摄影', en: 'PHOTO' },
  reading: { zh: '读书', en: 'READING' },
};

/* 按编号倒序，第一篇会出现在首页墙上。
   body 里每一项是一段：普通字符串 = 正文段落，{ h } = 小标题，{ q } = 引用 */
const BLOG = [
  { id: '006', date: '2026.10.08', min: 5, tags: ['life'], art: ART.sunset,
    zh: '为什么我总是同时开十个坑', en: 'Why I always start ten things at once',
    board: { zh: '为什么我总是同时<br>开十个坑', en: 'Why I always start<br>ten things at once' },
    ex: { zh: '好奇心是一种很难<br>关掉的东西……', en: 'Curiosity is a hard<br>thing to switch off……' },
    lede: {
      zh: '书桌上躺着一块没缝完的皮子、一卷没冲的胶片、一个写了一半的小程序。朋友问我累不累，我想了想：不累，但确实有点乱。',
      en: 'On my desk: a half-stitched piece of leather, an undeveloped roll of film, and an app that is half written. A friend asked if I was tired. Not tired, I said — just a little chaotic.',
    },
    note: { zh: '写给每一个<br>「三分钟热度」<br>的人。', en: 'For everyone<br>who gets excited<br>for three minutes.' },
    body: {
      zh: [
        '我一直有个毛病：看到什么都想试试。看了一部讲木工的纪录片，第二天就去买了刨子；刷到一张胶片照，周末就翻出了家里的旧相机。',
        '很长一段时间里，我为此感到愧疚。好像一个「靠谱」的人应该只做一件事，并且把它做到最好。',
        { h: '后来我想通了一件事' },
        '那些看起来没做完的坑，其实一直在互相喂养。学排版让我做 UI 时更在意留白；拍胶片让我学会等待；缝皮具教会我，慢一点，线才会直。',
        { q: '好奇心不是分心，<br>它是另一种专注。' },
        '当然，「开十个坑」也需要一点方法。我现在的做法是：同时最多推进三件事，其他的放进一个叫「以后」的清单里。清单不会消失，只是排队。',
        { h: '给自己的三条规矩' },
        '一、每个坑至少要做出一个能给别人看的东西，哪怕很小。二、放下一件事之前，写三行笔记：做到哪了、卡在哪、下次从哪开始。三、不因为放下而自责。',
        '这个网站，大概就是这些坑的集合。如果你也是一个「什么都想试试」的人——欢迎来坐坐。',
      ],
      en: [
        'I have always had this habit: I want to try everything I see. After a documentary about woodworking I bought a hand plane the next day; one film photo on my feed and I dug out an old camera that weekend.',
        'For a long time I felt guilty about it, as if a "serious" person should do one thing and do it best.',
        { h: 'Then something clicked' },
        'Those unfinished projects were feeding each other all along. Typography made me care about whitespace in UI. Film taught me to wait. Leatherwork taught me that if you go slower, the stitches come out straight.',
        { q: 'Curiosity is not distraction.<br>It is another kind of focus.' },
        'Starting ten things still needs a little method. These days I push at most three at a time; the rest go on a list called "Later". The list never disappears — it just queues.',
        { h: 'Three rules for myself' },
        'One: every project must produce something I can show someone, however small. Two: before putting something down, write three lines — where I got to, where I am stuck, where to start next time. Three: no guilt for putting things down.',
        'This site is more or less a collection of those projects. If you also want to try everything — come on in.',
      ],
    } },
  { id: '005', date: '2026.07.20', min: 7, tags: ['dev', 'design'], art: ART.habit, work: '011',
    zh: '做打卡小程序的三个月', en: 'Three months of building a habit tracker',
    lede: { zh: '从一个按钮到 1.2k 个用户，中间踩过的坑和学会的克制。', en: 'From one button to 1.2k users — the pitfalls along the way and the restraint I learned.' } },
  { id: '004', date: '2026.06.02', min: 4, tags: ['photo', 'life'], art: ART.dusk,
    zh: '第一卷胶片全是废片', en: 'My first roll of film was all duds',
    lede: { zh: '36 张里只有 2 张能看。但我第一次那么认真地等待一张照片。', en: 'Two usable shots out of 36. But I had never waited so patiently for a photo.' } },
  { id: '003', date: '2026.04.16', min: 6, tags: ['reading', 'design'], art: ART.ring,
    zh: '读《设计中的设计》', en: 'Reading "Designing Design"',
    lede: { zh: '原研哉说设计是「再设计」。读完以后，我把家里的牙刷杯换掉了。', en: 'Kenya Hara says design is "re-design". After reading it, I replaced my toothbrush cup.' } },
  { id: '002', date: '2026.03.05', min: 3, tags: ['dev'], art: ART.grid,
    zh: '为什么要自己做个人网站', en: 'Why build your own personal site',
    lede: { zh: '模板很好用，但我想要一个「长得像我」的地方。', en: 'Templates are great, but I wanted a place that looks like me.' } },
  { id: '001', date: '2026.01.01', min: 2, tags: ['life'], art: ART.sky,
    zh: '开张', en: 'Opening day',
    lede: { zh: '新年第一天，给这个本子写下第一页。', en: 'First day of the year, first page of this notebook.' } },
];

/* 没写正文的文章，用占位内容补齐 */
function postOf(p) {
  return {
    ...p,
    note: p.note || { zh: '这篇的批注<br>还没写。', en: 'Margin note<br>coming soon.' },
    body: p.body || {
      zh: [p.lede.zh, '正文还在草稿本里，整理好就贴上来。'],
      en: [p.lede.en, 'The full text is still in the draft book — it will be pasted in soon.'],
    },
  };
}

/* ============ 界面文案 ============ */
const I18N = {
  zh: {
    'intro.name': '欢迎来到LK的个人网站模板', 'intro.ename': 'WELCOME TO LK’S PERSONAL WEB TEMPLATE',
    'intro.say': '想到什么，就做下来。', 'intro.hint': '点击或按任意键进入',
    'site.mark': 'YOUR NAME — PERSONAL BOARD · EST. 2026',
    'badge.name': '你的名字', 'badge.ename': 'YOUR NAME', 'badge.aria': '打开关于我',
    'cal.hint': '往下撕，看看我的计划 ↓',
    'cal.plans': '近期计划 · PLANS', 'cal.restore': '↺ 贴回去',
    'ktag.b': 'WORKS · 作品集', 'ktag.s': '查看全部作品 →',
    'blog.lbl': 'BLOG · 最新一篇', 'blog.min': '阅读 {n} 分钟', 'blog.go': '去读读 →',
    'env.to': '写信给我', 'env.sub': 'Say hi →',
    'pad.t': '给我留言', 'pad.s': 'leave a note',
    'phones.np': '♪ 正在听 · ', 'phones.idle': '♪ 点耳机听首歌', 'phones.next': '下一首', 'phones.replay': '从头播放', 'phones.mute': '静音', 'phones.vol': '音量', 'phones.err': '这首歌的文件没找到：',
    'howto.title': 'HOW TO PLAY · 怎么玩',
    'howto.items': [
      ['拍立得', '点开看这份作品的档案'],
      ['牛皮纸吊牌', '进入全部作品集'],
      ['撕页台历', '往下拖（或点一下）撕掉，看看我的计划'],
      ['工牌', '关于我'],
      ['航空信封', '写信给我'],
      ['随笔便签', '读最新一篇博客'],
      ['便利贴本', '给我留言'],
      ['木牌「中」', '切换中文 / English'],
      ['耳机', '点一下听首歌，再点暂停；悬停可重播、调音量（滚轮也行）'],
      ['挂钟', '它是真的会走的'],
    ],
    'back.b': '← BACK TO BOARD', 'back.s': '回到墙面',
    'works.sub': '作品档案 · 什么都试试，什么都留档',
    'works.meta': '共 {n} 份 · 更新于 {d}',
    'tab.all': '全部 ALL',
    'view.card': '▦ 卡片', 'view.list': '≡ 清单',
    'file.open': '打开档案 →',
    'ledger.no': 'No.', 'ledger.title': '项目', 'ledger.year': '年份', 'ledger.cat': '分类',
    'crumb.works': '作品档案',
    'card.h': 'PROJECT CARD · 项目卡',
    'row.no': 'FILE NO.', 'row.name': '项目', 'row.date': 'DATE', 'row.role': '角色', 'row.tools': 'TOOLS', 'row.status': '状态', 'row.link': 'LINK',
    'link.go': '体验一下 ↗',
    'sec.process': 'PROCESS · 过程', 'sec.notes': 'NOTES · 档案记录',
    'nav.down': '向下滚动查看完整档案 ↓', 'nav.top': '回到顶部 ↑',
    'eof': '— 档案到此为止 · END OF FILE —',
    'empty': '这个分类还是空的。',
    'about.sub': '个人档案 · 好奇心驱动的杂食型创作者',
    'about.kick': 'PERSONNEL FILE · 个人档案',
    'fact.base': '坐标', 'fact.now': '在做', 'fact.lang': '语言', 'fact.like': '喜欢',
    'sec.tools': 'TOOLBOX · 工具箱', 'tools.go': '看作品 →',
    'badge.flip': '点一下工牌，看看背面 ↻', 'badge.back': 'IF FOUND · 拾到请联系',
    'rc.shop': 'CURIOUS & CO.', 'rc.sub': '人生小票 · 概不退换', 'rc.total': 'TOTAL', 'rc.totalv': '还在累加中…', 'rc.thanks': '谢谢光临 · 欢迎常来',
    'nb.sub': '随笔本 · 想到什么就写什么',
    'nb.kick': 'NOTEBOOK · 随笔本', 'nb.h': '想到什么，<br>就写下来。',
    'nb.intro': '做东西时的碎碎念、读书笔记、和一些没想清楚的问题。不定期更新，写完一篇贴一篇。',
    'nb.latest': 'LATEST · 最新一篇', 'nb.toc': 'CONTENTS · 目录', 'nb.count': '共 {n} 篇',
    'nb.hint': '全部文章都在右边那页 →', 'nb.all': '全部', 'nb.empty': '这个标签下还没有文章。',
    'nb.loading': '正在加载文章…', 'nb.loadError': '文章加载失败。', 'nb.retry': '重新加载',
    'nb.noPosts': '还没有发布的文章。', 'nb.missing': '这篇文章暂时无法阅读。',
    'nb.back': '← 回目录', 'nb.work': '相关作品：', 'nb.end': '— 写完了 · THE END —',
    'gb.sub': '留言板 · 随手写一张，钉在墙上',
    'gb.count': '墙上共 {n} 张', 'gb.pad': '写一张便利贴', 'gb.ph': '想说点什么？',
    'gb.who': '署名（可不填）', 'gb.anon': '匿名', 'gb.pin': '钉上去 →', 'gb.left': '还能写 {n} 字',
    'gb.empty': '先写点什么再钉吧 ✎', 'gb.done': '钉好啦！谢谢你的留言 ✿', 'gb.tear': '撕掉',
    'gb.mine': '你留的', 'gb.local': '* 原型阶段：留言只保存在你自己的浏览器里，别人暂时看不到。',
    'mb.sub': '信箱 · 写封信给我，我会回的',
    'mb.dear': 'Dear 你的名字，', 'mb.ph': '想跟我说点什么？合作、提问、或者只是打个招呼都好。',
    'mb.from': '署名', 'mb.fromPh': '你的名字', 'mb.mail': '回信地址', 'mb.mailPh': 'you@example.com（方便我回信）',
    'mb.stamps': 'STAMPS · 选一枚邮票（来信主题）', 'mb.send': '封口寄出 →',
    'mb.empty': '信纸还是空的哦 ✎', 'mb.bad': '回信地址好像不太对，检查一下？',
    'mb.sent': '信已寄出！', 'mb.sentS': '邮件软件已经打开，内容都填好了，点「发送」就真的寄到啦。没有弹出来的话，也可以直接发到：',
    'mb.again': '再写一封', 'mb.copy': '复制邮箱', 'mb.or': '不想写信？直接发邮件也行：',
    'mb.local': '* 原型阶段：寄出时会打开你电脑上的邮件软件来发送。',
    'contact.h': 'CONTACT · 联系我', 'contact.copy': '点邮箱复制', 'contact.copied': '邮箱已复制 ✓ 等你来信',
  },
  en: {
    'intro.name': 'Welcome to YOUR NAME’s personal web', 'intro.ename': '欢迎来到你的名字的个人网站',
    'intro.say': 'Whatever comes to mind, make it.', 'intro.hint': 'Click or press any key to enter',
    'site.mark':'YOUR NAME — PERSONAL BOARD · EST. 2026',
    'badge.name': 'YOUR NAME', 'badge.ename': '你的名字', 'badge.aria': 'Open about me',
    'cal.hint': 'Tear for my plans ↓',
    'cal.plans': "PLANS · WHAT'S NEXT", 'cal.restore': '↺ Stick it back',
    'ktag.b': 'WORKS · ALL', 'ktag.s': 'See all works →',
    'blog.lbl': 'BLOG · LATEST', 'blog.min': '{n} min read', 'blog.go': 'Read it →',
    'env.to': 'Write me', 'env.sub': 'Say hi →',
    'pad.t': 'Leave a note', 'pad.s': '给我留言',
    'phones.np': '♪ Now playing · ', 'phones.idle': '♪ Click to play a song', 'phones.next': 'Next', 'phones.replay': 'Play from the start', 'phones.mute': 'Mute', 'phones.vol': 'Volume', 'phones.err': 'Song file not found: ',
    'howto.title': 'HOW TO PLAY',
    'howto.items': [
      ['Polaroids', 'Open the file of that project'],
      ['Kraft tag', 'Browse all works'],
      ['Calendar', 'Drag down (or click) to tear — see my plans'],
      ['ID badge', 'About me'],
      ['Air mail', 'Write to me'],
      ['Notepad sheets', 'Read the latest blog post'],
      ['Sticky pad', 'Leave a note'],
      ['Wooden tile', 'Switch 中文 / English'],
      ['Headphones', 'Click to play / pause; hover to replay or set volume (wheel works too)'],
      ['Clock', 'Yes, it really ticks'],
    ],
    'back.b': '← BACK TO BOARD', 'back.s': 'back to the wall',
    'works.sub': 'Works archive · try everything, file everything',
    'works.meta': '{n} files · updated {d}',
    'tab.all': 'ALL',
    'view.card': '▦ Cards', 'view.list': '≡ List',
    'file.open': 'Open file →',
    'ledger.no': 'No.', 'ledger.title': 'Project', 'ledger.year': 'Year', 'ledger.cat': 'Type',
    'crumb.works': 'Works',
    'card.h': 'PROJECT CARD',
    'row.no': 'FILE NO.', 'row.name': 'PROJECT', 'row.date': 'DATE', 'row.role': 'ROLE', 'row.tools': 'TOOLS', 'row.status': 'STATUS', 'row.link': 'LINK',
    'link.go': 'Try it ↗',
    'sec.process': 'PROCESS', 'sec.notes': 'NOTES',
    'nav.down': 'Scroll for the full file ↓', 'nav.top': 'Back to top ↑',
    'eof': '— END OF FILE —',
    'empty': 'Nothing filed here yet.',
    'about.sub': 'Personnel file · a curious, omnivorous maker',
    'about.kick': 'PERSONNEL FILE',
    'fact.base': 'BASED', 'fact.now': 'DOING', 'fact.lang': 'SPEAKS', 'fact.like': 'LIKES',
    'sec.tools': 'TOOLBOX', 'tools.go': 'Works →',
    'badge.flip': 'Click the badge to flip it ↻', 'badge.back': 'IF FOUND · PLEASE RETURN',
    'rc.shop': 'CURIOUS & CO.', 'rc.sub': 'Life receipt · no refunds', 'rc.total': 'TOTAL', 'rc.totalv': 'still adding up…', 'rc.thanks': 'THANK YOU · COME AGAIN',
    'nb.sub': 'Notebook · whatever comes to mind',
    'nb.kick': 'NOTEBOOK', 'nb.h': 'Whatever comes<br>to mind.',
    'nb.intro': 'Mumblings from making things, reading notes, and questions I have not figured out yet. Updated whenever a page is done.',
    'nb.latest': 'LATEST', 'nb.toc': 'CONTENTS', 'nb.count': '{n} entries',
    'nb.hint': 'Every entry is on the right-hand page →', 'nb.all': 'ALL', 'nb.empty': 'Nothing under this tag yet.',
    'nb.loading': 'Loading articles…', 'nb.loadError': 'Could not load articles.', 'nb.retry': 'Try again',
    'nb.noPosts': 'No published articles yet.', 'nb.missing': 'This article is currently unavailable.',
    'nb.back': '← Contents', 'nb.work': 'Related work: ', 'nb.end': '— THE END —',
    'gb.sub': 'Guestbook · write a note, pin it to the wall',
    'gb.count': '{n} notes on the wall', 'gb.pad': 'Write a note', 'gb.ph': 'Say something…',
    'gb.who': 'Your name (optional)', 'gb.anon': 'Anonymous', 'gb.pin': 'Pin it →', 'gb.left': '{n} left',
    'gb.empty': 'Write something first ✎', 'gb.done': 'Pinned! Thanks for the note ✿', 'gb.tear': 'Tear off',
    'gb.mine': 'yours', 'gb.local': '* Prototype: notes are saved only in your own browser for now.',
    'mb.sub': 'Mailbox · write me a letter, I will write back',
    'mb.dear': 'Dear Your Name,', 'mb.ph': 'What is on your mind? Work, a question, or just saying hi.',
    'mb.from': 'FROM', 'mb.fromPh': 'Your name', 'mb.mail': 'REPLY TO', 'mb.mailPh': 'you@example.com (so I can reply)',
    'mb.stamps': 'STAMPS · pick one (topic)', 'mb.send': 'Seal & send →',
    'mb.empty': 'The letter is still blank ✎', 'mb.bad': 'That reply address looks off — check it?',
    'mb.sent': 'Letter sent!', 'mb.sentS': 'Your mail app is open with everything filled in — hit Send and it is on its way. If nothing popped up, email me directly:',
    'mb.again': 'Write another', 'mb.copy': 'Copy email', 'mb.or': 'Rather just email? ',
    'mb.local': '* Prototype: sending opens the mail app on your computer.',
    'contact.h': 'CONTACT', 'contact.copy': 'click email to copy', 'contact.copied': 'Email copied ✓ write anytime',
  },
};

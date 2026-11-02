# YOUR NAME — Personal Board

一个「软木板墙」风格的个人网站原型。首页是一面挂满物件的墙，点拍立得、工牌、信封、便利贴等物件，会进入对应的页面。纯 HTML / CSS / JS，不需要安装依赖，也没有构建步骤。

## 怎么打开

用浏览器打开 [prototype/shell.html](prototype/shell.html)（双击或拖进浏览器）。

`shell.html` 是外层壳，耳机的音乐在它里面播放，所以切换页面时音乐不会断。直接打开其它页面（比如 `works.html`）会自动转到 `shell.html`。

首页有三种主题。打开 `shell.html?p=index.html%3Fv%3D2` 这样的地址即可切换到 2 号主题（`v=1`、`v=2`、`v=3`），会记住上次的选择。

## 页面

| 页面 | 文件 | 首页入口 |
| --- | --- | --- |
| 外层壳（音乐在这里） | `prototype/shell.html` | — |
| 首页（软木板墙） | `prototype/index.html` | — |
| 作品档案（列表 / 详情） | `prototype/works.html`、`works.html?id=011` | 拍立得、牛皮纸吊牌 |
| 关于我 | `prototype/about.html` | 工牌 |
| 随笔本（目录 / 文章） | `prototype/blog.html`、`blog.html?id=006` | 「最新一篇」便签 |
| 留言板 | `prototype/guestbook.html` | 便利贴、便利贴本 |
| 信箱 | `prototype/mailbox.html` | 航空信封 |

所有页面都支持中文 / English 切换（右上角的木牌），选择会记住。

## 目录结构

```
home.html, works.html     最早的静态设计稿（只作参考，网站不用它们）
shot.sh                   截图脚本（无头 Chrome）
prototype/                网站本体
  shell.html              外层壳：装着页面的 iframe，并持有音频播放器
  *.html                  各页面，只是个壳，内容由 JS 渲染
  music/                  耳机播放的歌曲（不进仓库，见下文）
  assets/
    data.js               所有内容和中英文文案 ← 改内容只改这里
    common.js / .css      所有页面共用：语言切换、画布缩放、提示条、弹窗等
    desk.css              桌面页（除首页外）共用的毛毡背景和顶部栏
    home / works / about / blog / guestbook / mailbox .js / .css
                          每个页面各自的逻辑和样式
```

## 怎么改内容

内容基本都在 [prototype/assets/data.js](prototype/assets/data.js) 里：

- **基本信息**：`SITE`（邮箱、更新日期）
- **作品**：`WORKS`。带 `board` 的会挂在首页墙上；带 `detail` 的有完整详情页，没写的会用占位内容补齐。
- **关于我**：`ABOUT`
- **博客**：`BLOG`。第一篇自动显示在首页。正文 `body` 里，普通字符串是段落，`{ h: '…' }` 是小标题，`{ q: '…' }` 是引用。
- **近期计划**（首页台历）：`PLANS`
- **示例留言**：`GUEST_NOTES`
- **信箱的邮票 / 来信主题**：`LETTER_TOPICS`
- **界面文案**：`I18N`。中文 `zh` 和英文 `en` 两份要一起改。

图片目前都是 CSS 画的占位图（`ART`），换成真实图片写成 `art: 'url(img/xxx.jpg) center/cover'`。

## 耳机里的音乐

1. 把音频文件（mp3 / m4a / wav）放进 `prototype/music/`
2. 在 `data.js` 的 `PLAYLIST` 里加一行：
   ```js
   { title: '歌名', artist: '歌手', src: 'music/文件名.mp3' },
   ```

歌曲文件**不进仓库**（`.gitignore` 已排除），因为大部分歌曲有版权。新拷贝一份仓库时需要自己放歌；找不到文件时页面会提示，不会出错。公开上线前，请换成有授权的音乐。

## 目前的限制

- **留言只存在访客自己的浏览器里**（localStorage），别人看不到。要让留言公开，需要接后端。
- **信箱寄信**会打开访客电脑上的邮件软件来发送（mailto）。以后换成表单服务时，只需要改 `mailbox.js` 里的 `openMail()`。
- 页面是一块固定 1600×1000 的画布，按窗口等比缩放，**还没有手机版布局**。
- 手写字体用的是系统自带字体（华文行楷、Ink Free 等），不同系统上看起来会不一样。
- 内容（名字、邮箱、文章、经历）都还是占位的。

## 截图

```sh
./shot.sh prototype/about.html about          # 生成 about.png
./shot.sh prototype/works.html detail id=011  # 第三个参数是地址参数
```

脚本里写死了 Windows 上 Chrome 的路径，在别的系统上用需要改第 3 行。生成的 png 不进仓库。

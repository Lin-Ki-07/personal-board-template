/* ============ 启动页：只在第一次打开时出现，之后直接进首页 ============ */
const INTRO_SEEN_KEY = 'board-intro-seen';
const INTRO_AUTO_MS = 5000;   // 停留多久自动进入

let entered = false;
const enter = () => {
  if (entered) return;
  entered = true;
  localStorage.setItem(INTRO_SEEN_KEY, '1');
  go('index.html');
};

function render() {
  document.title = 'YOUR NAME — Personal Board';
  stage.innerHTML = `
  <div class="intro">
    <div class="name">${t('intro.name')}</div>
    <div class="ename">${t('intro.ename')}</div>
    <div class="line"></div>
    <div class="say">${t('intro.say')}</div>
    <div class="hint">${t('intro.hint')}</div>
  </div>`;
}

/* 点击或按任意键进入 */
addEventListener('click', enter);
addEventListener('keydown', enter);
setTimeout(enter, INTRO_AUTO_MS);

RENDER = render;
render();

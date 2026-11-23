/* ============ 关于我：个人档案桌面 ============ */

const person = `<svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMax meet"><circle cx="60" cy="48" r="24" fill="#6d5c48"/><path d="M14 120 C18 86 40 76 60 76 C80 76 102 86 106 120Z" fill="#6d5c48"/></svg>`;

function render() {
  document.title = (lang === 'zh' ? '关于我' : 'About') + ' — YOUR NAME';
  stage.innerHTML = deskTop() + `
  <div class="obj abs dymo title-dymo">ABOUT ME</div>
  <div class="abs meta-line title-sub">${t('about.sub')}</div>

  <div class="abs badge-stage" ${act('badge')} aria-label="${t('badge.flip')}"></div>

  <div class="obj contact">
    <h4>${t('contact.h')}</h4>
    <div class="mail" ${act('copy')}>${SITE.email}</div>
    <div class="tip">${t('contact.copy')}</div>
    <div class="links">${ABOUT.links.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${L(n)} ↗</a>`).join('')}</div>
    <div class="stamp">SAY HI</div>
  </div>

  <div class="obj file-sheet">
    <div class="clipr"></div>
    <div class="snap"><div class="tape"></div><div class="img">${person}</div><span>me, 2026</span></div>
    <div class="kick">${t('about.kick')}</div>
    <h1>${L(ABOUT.hello)}</h1>
    <p class="lede">${L(ABOUT.lede)}</p>
    <div class="facts">${ABOUT.facts.map(([k, val]) => `<div class="fact"><b>${t('fact.' + k)}</b><span>${L(val)}</span></div>`).join('')}</div>
    <div class="sec">${t('sec.tools')}</div>
    <div class="tools">${ABOUT.skills.map((s) => `<div class="tool" ${href('works.html?cat=' + s.cat)}>
      <b>${CATS[s.cat].full}</b>
      <span class="chips">${s.items.map((g) => `<span class="chip">${L(g)}</span>`).join('')}</span>
      <em>${t('tools.go')}</em></div>`).join('')}</div>
  </div>

  <div class="obj receipt">
    <div class="tape"></div>
    <div class="paper">
    <div class="shop">${t('rc.shop')}</div>
    <div class="rsub">${t('rc.sub')}</div>
    <div class="rrow dim"><span>No.001</span><span>${SITE.updated}</span></div>
    ${ABOUT.timeline.map((e) => `<div class="item"><span class="y">${e.y}</span><span>${L(e)}</span></div>`).join('')}
    <div class="rrow total"><span>${t('rc.total')}</span><span>${t('rc.totalv')}</span></div>
    <div class="rbar"></div>
    <div class="thanks">${t('rc.thanks')}</div>
    </div>
  </div>

  <div class="obj now"><div class="pin" style="left:108px;top:-5px;--pc:#B5462F"></div>${L(ABOUT.now)}</div>`;
}

/* 工牌：三维挂绳挂在这里，挂点是原来工牌顶部的位置 */
const BADGE_HOOK = { x: 246, y: 136 };
ACT.badge = () => Lanyard.flip();

RENDER = () => { render(); Lanyard.mount(stage, BADGE_HOOK); };
RENDER();

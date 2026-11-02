/* ============ 信箱：信纸 + 邮票 + 航空信封 ============ */
const letter = { topic: 0, text: '', from: '', mail: '' };
let sent = false;

const stampHTML = (s, i, on) => `
  <div class="stampx${on ? ' on' : ''}" ${i == null ? '' : act('topic', `data-i="${i}"`)}>
    <div class="art" style="background:${s.art}"></div>
    <div class="cap"><b>${L(s)}</b><span>${s.price}</span></div>
  </div>`;

function today() {
  const d = new Date();
  return { day: d.getDate(), mon: d.toLocaleString('en', { month: 'short' }).toUpperCase(), year: d.getFullYear() };
}

function render() {
  document.title = (lang === 'zh' ? '信箱' : 'Mailbox') + ' — YOUR NAME';
  stage.classList.toggle('is-sent', sent);
  const d = today(), s = LETTER_TOPICS[letter.topic];
  stage.innerHTML = deskTop() + `
  <div class="obj abs dymo title-dymo">MAILBOX</div>
  <div class="abs meta-line title-sub">${t('mb.sub')}</div>

  <div class="obj paper${sent ? ' gone' : ''}">
    <div class="date">${d.day} ${d.mon} ${d.year}</div>
    <div class="dear">${t('mb.dear')}</div>
    <textarea maxlength="2000" placeholder="${t('mb.ph')}" aria-label="${t('mb.ph')}">${esc(letter.text)}</textarea>
    <div class="sign">
      <label><b>${t('mb.from')}</b><input class="from" maxlength="30" placeholder="${t('mb.fromPh')}" value="${esc(letter.from)}"></label>
      <label><b>${t('mb.mail')}</b><input class="mail" type="email" maxlength="80" placeholder="${t('mb.mailPh')}" value="${esc(letter.mail)}"></label>
    </div>
  </div>

  <div class="abs stamps-h">${t('mb.stamps')}</div>
  <div class="abs stamps">${LETTER_TOPICS.map((x, i) => stampHTML(x, i, i === letter.topic)).join('')}</div>

  <div class="obj envelope${sent ? ' flown' : ''}">
    <div class="in">
      <div class="flapline"></div>
      <div class="par">PAR AVION · ${lang === 'zh' ? '航空' : 'AIR MAIL'}</div>
      <div class="slot">${stampHTML(s, null, false)}</div>
      <div class="pm">${d.day} ${d.mon}<br>${d.year}<br>· HELLO ·</div>
      <div class="to">To: <b>${t('badge.name')}</b><span>${SITE.email}</span></div>
    </div>
  </div>
  <div class="obj abs send" ${act('send')}>${t('mb.send')}</div>
  <div class="abs or">${t('mb.or')}<span class="mailto" ${act('copy')}>${SITE.email}</span></div>
  <div class="abs local-tip">${t('mb.local')}</div>

  <div class="obj done${sent ? ' on' : ''}">
    <div class="tape"></div>
    <h3>${t('mb.sent')}</h3>
    <p>${t('mb.sentS')}</p>
    <div class="mailto" ${act('copy')}>${SITE.email}</div>
    <div class="again" ${act('again')}>${t('mb.again')} ✎</div>
  </div>`;

  const ta = stage.querySelector('.paper textarea'), from = stage.querySelector('.paper .from'), mail = stage.querySelector('.paper .mail');
  ta.addEventListener('input', () => (letter.text = ta.value));
  from.addEventListener('input', () => (letter.from = from.value));
  mail.addEventListener('input', () => { letter.mail = mail.value; mail.classList.remove('bad'); });
  /* 输入框里的空格 / 回车别被全局按钮逻辑吃掉 */
  for (const el of [ta, from, mail]) el.addEventListener('keydown', (e) => e.stopPropagation());
}

ACT.topic = (el) => {
  letter.topic = +el.dataset.i;
  stage.querySelectorAll('.stamps .stampx').forEach((s, i) => s.classList.toggle('on', i === letter.topic));
  /* 信封上的邮票跟着换，贴上去时晃一下 */
  const slot = stage.querySelector('.envelope .slot');
  slot.innerHTML = stampHTML(LETTER_TOPICS[letter.topic], null, false);
  slot.classList.remove('stick'); void slot.offsetWidth; slot.classList.add('stick');
};

/* 用访客电脑上的邮件软件发信（以后换成表单服务只改这里） */
function openMail(url) { location.href = url; }

const looksLikeMail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

ACT.send = () => {
  const text = letter.text.trim(), mail = letter.mail.trim();
  if (!text) { toast(t('mb.empty')); stage.querySelector('.paper textarea').focus(); return; }
  if (mail && !looksLikeMail(mail)) {
    const el = stage.querySelector('.paper .mail');
    el.classList.add('bad'); el.focus(); toast(t('mb.bad')); return;
  }
  const s = LETTER_TOPICS[letter.topic];
  const subject = `[${L(s)}] ${lang === 'zh' ? '来自网站的信' : 'A letter from your site'}${letter.from.trim() ? ' — ' + letter.from.trim() : ''}`;
  const body = text + '\n\n— ' + (letter.from.trim() || t('gb.anon')) + (mail ? '\n' + mail : '');

  /* 信纸塞进信封 → 盖邮戳 → 信封飞走 → 打开邮件软件 */
  stage.querySelector('.paper').classList.add('gone');
  stage.classList.add('is-sent');
  setTimeout(() => stage.querySelector('.envelope').classList.add('stamped'), 550);
  setTimeout(() => stage.querySelector('.envelope').classList.add('flown'), 1250);
  setTimeout(() => {
    sent = true;
    stage.querySelector('.done').classList.add('on');
    openMail(`mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
  }, 1850);
};

ACT.again = () => {
  sent = false;
  Object.assign(letter, { text: '', from: letter.from, mail: letter.mail });
  render();
};

RENDER = render;
render();

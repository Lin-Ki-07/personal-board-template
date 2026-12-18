/* 配置了数据库的外层页面负责匿名读取，原版入口继续使用示例。 */
const onlineArticles = (() => {
  try { return window.frameElement?.dataset.boardArticles === 'online'; }
  catch { return false; }
})();
let onlineArticleRequest = 0;
function loadOnlineArticles(receive) {
  const request = ++onlineArticleRequest;
  const finish = (data) => {
    removeEventListener('message', onMessage);
    clearTimeout(timeout);
    if (onlineArticleRequest !== request) return;
    receive(data);
  };
  const onMessage = (event) => {
    if (event.source === parent && event.origin === location.origin && event.data?.boardArticleData?.request === request) {
      finish(event.data.boardArticleData);
    }
  };
  addEventListener('message', onMessage);
  const timeout = setTimeout(() => finish({ error: true }), 15000);
  parent.postMessage({ boardArticles: { request } }, location.origin);
}

function syncOnlineArticleURL() {
  if (onlineArticles) parent.postMessage({ boardArticles: { syncURL: true } }, location.origin);
}

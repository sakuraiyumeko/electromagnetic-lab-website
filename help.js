"use strict";
/* ═══════════ 使用说明 ═══════════
   说明正文已经搬进三份词典的 help.body 键（中文基准在 i18n.zh.js），
   改文案只动词典，不用碰 index.html，也不用碰这里。
   这个文件只留一个入口：把词典里那段 HTML 灌进面板 ——
   渲染只有这一处，ui.js 不自己拼 HTML，也就不必操心 <code> <b> 会不会被转义。
   用 <script> 而不是 fetch 加载词典：file:// 下 fetch 会被 CORS 挡死。 */

function helpBodyHTML() {
  return WebfunI18n.t('help.body');
}

/* 开关逻辑在 ui.js 里 —— 这样即使这个文件没加载成功，
   按钮依然能打开并提示「说明没加载上」，而不是点了没反应。 */

/* ============================================================================
   mermaid 图渲染

   Markdown 里的 ```mermaid 围栏由 layouts/_markup/render-codeblock.html
   换成 <div class="mermaid">，颜色和布局在这里交给 mermaid.min.js 画成 SVG。
   （Chroma 不认识 mermaid，不换的话它只会输出一段灰扑扑的源码。）

   两个必须自己处理的地方：

   1. 主题切换要重画。mermaid 的配色是烘进 SVG 里的，不是 CSS 变量，
      页面切到暗色后它还是亮底黑字。所以切完主题必须拿回源码重画。
      重画之前要先存好源码 —— mermaid 会直接用 <svg> 盖掉容器内容。

   2. 单张图写错不能连累别的。mermaid.run() 默认遇到语法错误会中断整批，
      加上 suppressErrors 后它会画一个错误提示接着画下一张。
   ========================================================================== */
(function () {
  'use strict';

  var nodes = Array.prototype.slice.call(
    document.querySelectorAll('.post-body .mermaid')
  );
  // 只有真画图、且 mermaid.min.js 确实加载成功时才继续。
  // 前者省掉别的页面的无谓工作，后者保证脚本挂了也不会白跑
  if (!nodes.length || !window.mermaid) return;

  var root = document.documentElement;

  function configure() {
    window.mermaid.initialize({
      startOnLoad: false,

      // default（亮）/ dark（暗），和 data-theme 一一对应
      theme: root.getAttribute('data-theme') === 'dark' ? 'dark' : 'default',

      // mermaid 默认的 trebuchet 不覆盖中文，不换的话浏览器会临时找
      // 一个回退字体，图里的中文和正文观感对不上
      fontFamily: getComputedStyle(document.body).fontFamily,

      // 图都是自己写的，没理由允许标签里的 HTML / 脚本执行
      securityLevel: 'strict'
    });
  }

  nodes.forEach(function (node) {
    node.setAttribute('data-src', node.textContent);
  });

  function render() {
    var queue = nodes.map(function (node) {
      // run() 会跳过带 data-processed 的元素，重画前要先清掉，
      // 再把容器内容还原成源码（上一次渲染留下的是 <svg>）
      node.removeAttribute('data-processed');
      node.textContent = node.getAttribute('data-src');
      return node;
    });

    window.mermaid
      .run({ nodes: queue, suppressErrors: true })
      .catch(function () { /* 画失败了就把源码留在页面上，别静默消失 */ });
  }

  configure();
  render();

  /* 主题切换后重画。
     theme.js 是直接改 <html data-theme> 的，没有派发事件；
     监听属性变化比去改 theme.js 更省事，而且系统偏好变化
     （theme.js 里的 matchMedia 分支）也能一起覆盖到 */
  var timer = 0;
  new MutationObserver(function () {
    clearTimeout(timer);
    // 连点切换只画最后一次，避免排一串没人看得到的渲染
    timer = setTimeout(function () {
      configure();
      render();
    }, 80);
  }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
})();

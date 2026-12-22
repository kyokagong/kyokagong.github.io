(function () {
  var WEBSITE_ID = 'ab44fd00-c4f4-4ce6-a143-b9903ebe5b26';
  var ALLOWED_DOMAINS = 'kyokagong.github.io';

  // 本地预览（file:// / localhost / 127.0.0.1）不上报，避免污染线上数据
  var host = window.location.hostname;
  if (
    window.location.protocol === 'file:' ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]'
  ) {
    return;
  }

  // 防止重复加载
  if (document.querySelector('script[data-website-id="' + WEBSITE_ID + '"]')) {
    return;
  }

  var script = document.createElement('script');
  script.defer = true;
  script.src = 'https://cloud.umami.is/script.js';
  script.setAttribute('data-website-id', WEBSITE_ID);
  script.setAttribute('data-domains', ALLOWED_DOMAINS);
  document.head.appendChild(script);
})();

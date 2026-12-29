(function () {
  var WEBSITE_ID = 'ab44fd00-c4f4-4ce6-a143-b9903ebe5b26';
  var ALLOWED_DOMAINS = 'kyokagong.github.io';
  var MIN_ENGAGE_SEC = 5;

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

  // 防止重复初始化
  if (window.__kgAnalyticsInitialized) {
    return;
  }
  window.__kgAnalyticsInitialized = true;

  // 1) 加载 Umami Cloud 探针
  if (!document.querySelector('script[data-website-id="' + WEBSITE_ID + '"]')) {
    var script = document.createElement('script');
    script.defer = true;
    script.src = 'https://cloud.umami.is/script.js';
    script.setAttribute('data-website-id', WEBSITE_ID);
    script.setAttribute('data-domains', ALLOWED_DOMAINS);
    document.head.appendChild(script);
  }

  function track(eventName, data) {
    try {
      if (window.umami && typeof window.umami.track === 'function') {
        window.umami.track(eventName, data);
      }
    } catch (_) {
      // 忽略广告拦截器或第三方脚本异常，绝不影响页面正常功能
    }
  }

  // 2) 有效前台停留时长 + 最大滚动深度（离开/切后台时上报，解决单页 Visit duration 为 0s）
  var visibleSince = document.visibilityState === 'hidden' ? null : Date.now();
  var activeMs = 0;
  var maxScrollPct = 0;

  function updateScrollDepth() {
    var docEl = document.documentElement;
    var body = document.body;
    var scrollHeight = Math.max(
      docEl ? docEl.scrollHeight : 0,
      body ? body.scrollHeight : 0
    );
    if (scrollHeight <= 0) return;
    var viewportBottom = (window.scrollY || window.pageYOffset || 0) + window.innerHeight;
    var pct = Math.min(100, Math.max(0, Math.round((viewportBottom / scrollHeight) * 100)));
    if (pct > maxScrollPct) {
      maxScrollPct = pct;
    }
  }

  function flushEngagement() {
    if (visibleSince !== null) {
      activeMs += Math.max(0, Date.now() - visibleSince);
      visibleSince = null;
    }
    updateScrollDepth();
    var durationSec = Math.round(activeMs / 1000);
    activeMs = 0;
    if (durationSec >= MIN_ENGAGE_SEC) {
      track('page_leave', {
        duration_sec: durationSec,
        max_scroll_pct: maxScrollPct
      });
    }
  }

  window.addEventListener('scroll', updateScrollDepth, { passive: true });
  window.addEventListener('load', updateScrollDepth, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      flushEngagement();
    } else if (visibleSince === null) {
      visibleSince = Date.now();
    }
  });

  window.addEventListener('pagehide', flushEngagement);

  // 3) 高价值交互埋点（捕获阶段监听，确保在 profile.js 替换视频节点前捕获点击）
  document.addEventListener(
    'click',
    function (event) {
      var target = event.target;
      if (!target || typeof target.closest !== 'function') return;

      // 3a) 视频封面点击播放 (.video-facade)
      var videoBtn = target.closest('[data-video-src]');
      if (videoBtn) {
        var videoSrc = videoBtn.getAttribute('data-video-src') || '';
        var videoName = videoSrc.split('/').pop().split('?')[0] || videoSrc;
        if (videoName) {
          track('video_play', { video: videoName });
        }
        return;
      }

      // 3b) 外链与邮箱点击（如 GitHub 仓库跳转）
      var link = target.closest('a[href]');
      if (!link) return;
      var href = link.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#') return;

      if (href.indexOf('mailto:') === 0) {
        track('outbound_click', {
          target: href,
          label: (link.textContent || '').trim().slice(0, 60)
        });
        return;
      }

      try {
        var parsed = new URL(link.href, window.location.href);
        if (
          (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
          parsed.hostname &&
          parsed.hostname !== window.location.hostname
        ) {
          track('outbound_click', {
            host: parsed.hostname,
            url: parsed.origin + parsed.pathname,
            label: (link.textContent || '').trim().slice(0, 60)
          });
        }
      } catch (_) {}
    },
    true
  );
})();

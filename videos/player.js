// Project video lightbox
(function () {
  var box = document.getElementById('lightbox');
  if (!box) return;
  var frame = document.getElementById('lightbox-frame');
  var label = document.getElementById('lightbox-label');
  var closeBtn = box.querySelector('.lightbox-close');
  var lastFocus = null;
  var closeTimer;
  var stream;
  var library;

  function playTeaser(video, source, button) {
    function fallback() {
      if (!frame.contains(video) || !video.autoplay) return;
      var link = document.createElement('a');
      link.href = button.dataset.fallback;
      link.textContent = document.documentElement.lang === 'ru' ? 'Смотреть на YouTube' : 'Watch on YouTube';
      label.replaceChildren(button.dataset.label + ' · ', link);
    }
    video.addEventListener('error', fallback, { once: true });
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = source;
      return;
    }
    if (!library) {
      library = new Promise(function (resolve, reject) {
        var script = document.createElement('script');
        script.src = '/videos/vendor/hls.light.min.js';
        script.onload = function () { resolve(window.Hls); };
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }
    library.then(function (Hls) {
      if (!frame.contains(video) || !video.autoplay) return;
      if (!Hls.isSupported()) return fallback();
      stream = new Hls();
      stream.on(Hls.Events.ERROR, function (_, data) {
        if (data.fatal) fallback();
      });
      stream.loadSource(source);
      stream.attachMedia(video);
    }).catch(function () {
      library = null;
      fallback();
    });
  }

  function open(button) {
    window.clearTimeout(closeTimer);
    lastFocus = button;
    var text = button.getAttribute('data-label') || '';
    var videoSource = button.getAttribute('data-video');
    label.textContent = text;
    var player;
    if (videoSource) {
      player = document.createElement('video');
      player.controls = true;
      player.playsInline = true;
      player.autoplay = true;
      player.setAttribute('aria-label', text);
    } else {
      player = document.createElement('iframe');
      player.src = 'https://player.vimeo.com/video/' + button.getAttribute('data-vimeo') +
        '?autoplay=1&title=0&byline=0&portrait=0&dnt=1';
      player.allow = 'autoplay; fullscreen; picture-in-picture';
      player.title = text;
    }
    frame.replaceChildren(player);
    box.hidden = false;
    if (videoSource) playTeaser(player, videoSource, button);
    document.body.classList.add('no-scroll');
    requestAnimationFrame(function () { box.classList.add('is-open'); });
    closeBtn.focus();
  }

  function close() {
    box.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    var video = frame.querySelector('video');
    if (video) {
      video.autoplay = false;
      video.pause();
      if (stream) {
        stream.destroy();
        stream = null;
      }
      video.removeAttribute('src');
      video.load();
    }
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(function () {
      box.hidden = true;
      frame.replaceChildren();
    }, 220);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.querySelectorAll('.reel-open').forEach(function (btn) {
    btn.addEventListener('click', function () {
      open(btn);
    });
  });

  closeBtn.addEventListener('click', close);
  box.addEventListener('click', function (e) {
    if (e.target === box || e.target.classList.contains('lightbox-stage')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !box.hidden) close();
  });
})();


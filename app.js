/* 婚礼电子请柬 · 交互与回执逻辑 */
(function () {
  'use strict';

  var CFG = window.WEDDING_CONFIG || {};
  var API = (CFG.apiBase || '').replace(/\/$/, '');
  var LS = {
    clientId: 'wedding_client_id',
    last: 'wedding_rsvp_last',
    pending: 'wedding_rsvp_pending'
  };

  // ---------------- 工具 ----------------
  function $(id) { return document.getElementById(id); }
  function txt(el, v) { if (el && v != null) el.textContent = v; }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  var toastTimer = null;
  function toast(msg, isError) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3200);
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) {
      try { return crypto.randomUUID(); } catch (e) {}
    }
    return 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function getClientId() {
    var id = null;
    try { id = localStorage.getItem(LS.clientId); } catch (e) {}
    if (!id) {
      id = uuid();
      try { localStorage.setItem(LS.clientId, id); } catch (e) {}
    }
    return id;
  }

  function store(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {}
  }
  function load(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }

  // ---------------- 1. 渲染配置 ----------------
  function renderConfig() {
    var c = CFG.couple || {};
    var names = (c.groom || '新郎') + ' & ' + (c.bride || '新娘');
    txt($('heroNames'), names);
    txt($('envTitle'), names);
    txt($('envSeal'), c.monogram || 'C & H');
    
    var hd = $('heroDate');
    if (hd) {
      hd.innerHTML = '<span class="badge-date">2026.12.26 星期六</span><span class="badge-time">17:00 迎宾入场 ✦ 18:30 晚宴开席</span>';
    }
    
    txt($('envTip'), (CFG.dateShort || '') + ' · 婚礼邀请函');
    txt($('rsvpDeadline'), CFG.rsvpDeadlineText || '');

    var v = CFG.venue || {};
    txt($('venueName'), v.name || '');
    txt($('venueAddress'), (v.address || '') + (v.hall ? ' · ' + v.hall : ''));

    document.title = names + ' · 婚礼与冬日游园会邀请函';

    // 视频
    var video = $('weddingVideo');
    var src = (CFG.video && CFG.video.src) || '';
    if (src) {
      video.src = src;
      var vs = $('videoSource');
      if (vs) vs.src = src;
      if (CFG.video && CFG.video.poster) video.poster = CFG.video.poster;
      video.load();
    }

    $('videoFallbackPath').textContent = src;

    // 背景音乐
    var m = (CFG.music && CFG.music.src) || '';
    if (m) {
      audio.src = m;
      var as = $('bgAudioSource');
      if (as) as.src = m;
      audio.load();
    }

    renderZones();
    renderMap();
    renderFormOptions();

    // 方案3：为所有磨砂玻璃卡片注入完整的上下四角法式烫金花角
    document.querySelectorAll('.glass-card').forEach(function (card) {
      if (card.querySelector('.card-filigree-corner')) return;
      ['tl', 'tr', 'bl', 'br'].forEach(function (pos) {
        var el = document.createElement('div');
        el.className = 'card-filigree-corner ' + pos;
        card.appendChild(el);
      });
    });
  }

  function renderZones() {
    var wrap = $('zoneGrid');
    if (!wrap) return;
    var zones = CFG.zones || [];
    wrap.innerHTML = '';
    zones.forEach(function (z) {
      var item = document.createElement('div');
      item.className = 'zone-item';
      var icon = document.createElement('div');
      icon.className = 'zone-icon';
      icon.textContent = z.icon || '🎪';
      var box = document.createElement('div');
      var name = document.createElement('div');
      name.className = 'zone-name';
      name.textContent = z.name || '';
      var desc = document.createElement('div');
      desc.className = 'zone-desc';
      desc.textContent = z.desc || '';
      box.appendChild(name);
      box.appendChild(desc);
      item.appendChild(icon);
      item.appendChild(box);
      wrap.appendChild(item);
    });
  }

  function renderMap() {
    var map = CFG.map || {};
    var venue = CFG.venue || {};
    var name = encodeURIComponent(map.keyword || venue.name || '');
    var city = encodeURIComponent(map.region || venue.city || '');
    var hasCoord = map.lng !== '' && map.lat !== '' && map.lng != null && map.lat != null;

    var amap, qq;
    if (hasCoord) {
      amap = 'https://uri.amap.com/marker?position=' + map.lng + ',' + map.lat +
             '&name=' + name + '&src=wedding&coordinate=gaode&callnative=1';
      qq = 'https://apis.map.qq.com/uri/v1/marker?marker=coord:' + map.lat + ',' + map.lng +
           ';title:' + name + '&referer=wedding';
    } else {
      amap = 'https://uri.amap.com/search?keyword=' + name + '&city=' + city + '&callnative=1';
      qq = 'https://apis.map.qq.com/uri/v1/search?keyword=' + name + '&region=' + city + '&referer=wedding';
    }
    $('navAmap').href = amap;
    $('navQQ').href = qq;
  }

  // ---------------- 2. 表单选项 ----------------
  var form = CFG.form || {};
  var state = { adult: 1, child: 0, room: 1, hotel: 'none', shuttle: 'self' };

  function renderFormOptions() {
    // 住宿
    var hotelStack = $('hotelStack');
    hotelStack.innerHTML = '';
    (form.hotels || []).forEach(function (h, i) {
      var label = document.createElement('label');
      label.className = 'option-stack-item' + (i === 0 ? ' active' : '');
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'hotelNeed';
      input.value = h.value;
      if (i === 0) input.checked = true;
      var span = document.createElement('span');
      span.textContent = h.label;
      label.appendChild(input);
      label.appendChild(span);
      hotelStack.appendChild(label);
    });

    // 接送
    var shuttleStack = $('shuttleStack');
    shuttleStack.innerHTML = '';
    [{ value: 'self', label: '自驾 / 自行前往，无需接送' },
     { value: 'need', label: '需要安排接送（韶关站 / 韶关东站接驳）' }].forEach(function (s, i) {
      var label = document.createElement('label');
      label.className = 'option-stack-item' + (i === 0 ? ' active' : '');
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'shuttleNeed';
      input.value = s.value;
      if (i === 0) input.checked = true;
      var span = document.createElement('span');
      span.textContent = s.label;
      label.appendChild(input);
      label.appendChild(span);
      shuttleStack.appendChild(label);
    });

    // 站点
    var sel = $('stationSelect');
    sel.innerHTML = '';
    (form.stations || []).forEach(function (s) {
      var o = document.createElement('option');
      o.value = s.value;
      o.textContent = s.label;
      sel.appendChild(o);
    });

    bindOptionStack(hotelStack, function (val) {
      state.hotel = val;
      var g = $('roomGroup');
      if (val === 'none') {
        g.classList.add('hidden');
      } else {
        g.classList.remove('hidden');
      }
    });

    bindOptionStack(shuttleStack, function (val) {
      state.shuttle = val;
      var g = $('shuttleGroup');
      if (val === 'need') g.classList.remove('hidden');
      else g.classList.add('hidden');
    });
  }

  function bindOptionStack(container, onChange) {
    container.addEventListener('change', function (e) {
      if (!e.target || e.target.type !== 'radio') return;
      container.querySelectorAll('.option-stack-item').forEach(function (it) {
        it.classList.remove('active');
      });
      var item = e.target.closest('.option-stack-item');
      if (item) item.classList.add('active');
      onChange(e.target.value);
    });
  }

  // 步进器
  document.querySelectorAll('.stepper-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var type = btn.getAttribute('data-step');
      var delta = Number(btn.getAttribute('data-delta'));
      var maxMap = { adult: form.maxAdults || 10, child: form.maxChildren || 10, room: form.maxRooms || 4 };
      var minMap = { adult: 1, child: 0, room: 1 };
      state[type] = clamp((state[type] || 0) + delta, minMap[type], maxMap[type]);
      var el = $({ adult: 'adultCount', child: 'childCount', room: 'roomCount' }[type]);
      if (el) el.textContent = state[type];
    });
  });

  // 出席 / 缺席切换
  document.querySelectorAll('input[name="attendStatus"]').forEach(function (r) {
    r.addEventListener('change', function () {
      $('attendDetails').classList.toggle('hidden', this.value === 'decline');
    });
  });

  // ---------------- 3. 冬日漫天飘雪、冰晶与金尘 ----------------
  (function snow() {
    var canvas = $('snowCanvas');
    if (!canvas) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    var ctx = canvas.getContext('2d');
    var W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    var count = W < 420 ? 38 : 52;
    var particles = [];
    for (var i = 0; i < count; i++) {
      var isCrystal = Math.random() < 0.22;
      var isGold = !isCrystal && Math.random() < 0.4;
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: isCrystal ? (Math.random() * 4 + 5) : (Math.random() * 2.5 + 0.8),
        vy: isCrystal ? (Math.random() * 0.45 + 0.2) : (Math.random() * 0.75 + 0.25),
        vx: Math.random() * 0.4 - 0.2,
        swing: Math.random() * Math.PI * 2,
        swingSpeed: Math.random() * 0.02 + 0.01,
        a: Math.random() * 0.5 + 0.35,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.02,
        isCrystal: isCrystal,
        isGold: isGold
      });
    }

    var running = true;
    document.addEventListener('visibilitychange', function () {
      running = !document.hidden;
      if (running) requestAnimationFrame(tick);
    });

    function drawSnowCrystal(ctx, x, y, size, alpha, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(235, 245, 255, ' + (alpha * 0.85) + ')';
      ctx.lineWidth = 1;
      for (var a = 0; a < 3; a++) {
        ctx.beginPath();
        ctx.moveTo(-size, 0); ctx.lineTo(size, 0);
        ctx.stroke();
        // 小分支
        var branch = size * 0.5;
        ctx.beginPath();
        ctx.moveTo(branch, 0); ctx.lineTo(branch + 2.5, -2.5);
        ctx.moveTo(branch, 0); ctx.lineTo(branch + 2.5, 2.5);
        ctx.moveTo(-branch, 0); ctx.lineTo(-branch - 2.5, -2.5);
        ctx.moveTo(-branch, 0); ctx.lineTo(-branch - 2.5, 2.5);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    }

    function tick() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.swing += p.swingSpeed;
        var curX = p.x + Math.sin(p.swing) * 2.5;
        
        if (p.isCrystal) {
          p.rot += p.vrot;
          drawSnowCrystal(ctx, curX, p.y, p.r, p.a, p.rot);
        } else {
          ctx.beginPath();
          ctx.arc(curX, p.y, p.r, 0, Math.PI * 2);
          if (p.isGold) {
            ctx.fillStyle = 'rgba(229,195,120,' + p.a + ')';
          } else {
            ctx.fillStyle = 'rgba(240,248,255,' + (p.a * 0.8) + ')';
          }
          ctx.fill();
        }

        p.y += p.vy;
        p.x += p.vx;
        if (p.y > H + 15) { p.y = -15; p.x = Math.random() * W; }
        if (p.x > W + 15) p.x = -15;
        if (p.x < -15) p.x = W + 15;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  // ---------------- 4. 背景音乐 ----------------
  var audio = $('bgAudio');
  var musicBtn = $('musicToggle');
  var musicOn = false;

  function playMusic() {
    var m = (CFG.music && CFG.music.src) || 'assets/music/its-you.mp3';
    if (!audio.src) audio.src = m;
    var p = audio.play();
    if (p && p.then) {
      p.then(function () {
        musicOn = true;
        musicBtn.classList.add('playing');
      }).catch(function () {
        musicOn = false;
        musicBtn.classList.remove('playing');
      });
    } else {
      musicOn = true;
      musicBtn.classList.add('playing');
    }
  }
  function pauseMusic() {
    audio.pause();
    musicOn = false;
    musicBtn.classList.remove('playing');
  }
  musicBtn.addEventListener('click', function () {
    if (musicOn) pauseMusic(); else playMusic();
  });

  // 微信与移动端自动播放支持
  function tryAutoPlayAudio() {
    if (typeof WeixinJSBridge === 'object' && typeof WeixinJSBridge.invoke === 'function') {
      playMusic();
    } else {
      document.addEventListener('WeixinJSBridgeReady', function () {
        playMusic();
      }, false);
    }
  }
  tryAutoPlayAudio();

  // 任意首次触摸/点击解锁音频
  var unlockFirstTouch = function () {
    if (!musicOn) {
      playMusic();
    }
    document.removeEventListener('touchstart', unlockFirstTouch);
    document.removeEventListener('click', unlockFirstTouch);
  };
  document.addEventListener('touchstart', unlockFirstTouch, { passive: true });
  document.addEventListener('click', unlockFirstTouch, { passive: true });

  // ---------------- 5. 开屏信封 ----------------
  function openEnvelope() {
    var screen = $('envelopeScreen');
    if (!screen || screen.classList.contains('opened')) return;
    screen.classList.add('opened');
    screen.style.pointerEvents = 'none';
    
    setTimeout(function () {
      if (screen) {
        screen.style.setProperty('display', 'none', 'important');
        screen.style.visibility = 'hidden';
      }
    }, 600);

    try { playMusic(); } catch (e) {}

    // 关键优化：利用开屏点击真实手势，预热视频播放通道，获取微信与移动端自动起播权限
    try {
      var v = $('weddingVideo');
      if (v) {
        var prePlay = v.play();
        if (prePlay && prePlay.then) {
          prePlay.then(function () {
            v.pause();
            v.currentTime = 0;
          }).catch(function () {
            v.muted = true;
            v.play().then(function () {
              v.pause();
              v.currentTime = 0;
            }).catch(function () {});
          });
        }
      }
    } catch (e) {}
  }

  var openBtn = $('openInviteBtn');
  if (openBtn) {
    openBtn.addEventListener('click', openEnvelope);
    openBtn.addEventListener('touchend', function (e) {
      openEnvelope();
    });
  }
  var screenEl = $('envelopeScreen');
  if (screenEl) {
    screenEl.addEventListener('click', openEnvelope);
    screenEl.addEventListener('touchend', function (e) {
      openEnvelope();
    });
  }

  // ---------------- 6. 视频 ----------------
  var video = $('weddingVideo');
  var overlay = $('videoOverlay');
  var fallback = $('videoFallback');

  function showVideoFallback(msg) {
    txt($('videoFallbackText'), msg || '视频暂时无法播放');
    fallback.classList.add('show');
    overlay.style.display = 'none';
    var wrap = video.parentNode;
    if (wrap) wrap.classList.add('no-video');
  }

  overlay.addEventListener('click', function () {
    overlay.style.opacity = '0';
    setTimeout(function () { overlay.style.display = 'none'; }, 350);
    if (CFG.video && CFG.video.hasOwnAudio) pauseMusic();
    video.muted = false;
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
  });

  video.addEventListener('error', function () {
    showVideoFallback('还没有放入视频文件');
  });
  var vsrc = video.querySelector('source');
  if (vsrc) {
    vsrc.addEventListener('error', function () {
      showVideoFallback('还没有放入视频文件');
    });
  }
  // 元数据加载成功 → 视作正常
  video.addEventListener('loadedmetadata', function () {
    fallback.classList.remove('show');
    if (video.parentNode) video.parentNode.classList.remove('no-video');
  });

  if (!(CFG.video && CFG.video.src)) {
    showVideoFallback('还没有放入视频文件');
  }
  // 播放结束 → 恢复页面音乐
  video.addEventListener('ended', function () {
    overlay.style.opacity = '1';
    overlay.style.display = 'flex';
    if (CFG.video && CFG.video.hasOwnAudio) playMusic();
  });

  // 下滑到视频区域自动流畅起播 (IntersectionObserver)
  var hasAutoplayed = false;
  if ('IntersectionObserver' in window) {
    var videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !hasAutoplayed) {
          hasAutoplayed = true;
          overlay.style.opacity = '0';
          setTimeout(function () { overlay.style.display = 'none'; }, 350);
          if (CFG.video && CFG.video.hasOwnAudio) pauseMusic();
          
          video.muted = false;
          var p = video.play();
          if (p && p.catch) {
            p.catch(function () {
              // 若浏览器安全策略拦截有声起播，立即平滑转为静音自动起播
              video.muted = true;
              video.play().then(function () {
                // 点击页面任意位置解锁原声
                var unlockAudio = function () {
                  video.muted = false;
                  document.removeEventListener('click', unlockAudio);
                  document.removeEventListener('touchstart', unlockAudio);
                };
                document.addEventListener('click', unlockAudio, { once: true });
                document.addEventListener('touchstart', unlockAudio, { once: true });
              }).catch(function () {
                overlay.style.opacity = '1';
                overlay.style.display = 'flex';
              });
            });
          }
        }
      });
    }, { threshold: 0.35 });
    var vSection = $('videoSection') || video.parentNode;
    if (vSection) videoObserver.observe(vSection);
  }

  // 全屏按钮（iOS 需 webkitEnterFullscreen）
  function toggleFullscreen() {
    if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    else if (video.requestFullscreen) video.requestFullscreen();
  }
  video.addEventListener('dblclick', toggleFullscreen);

  // ---------------- 7. 倒计时 ----------------
  (function countdown() {
    var target = new Date(CFG.datetime || '2026-12-26T11:58:00+08:00').getTime();
    var grid = $('countdownGrid');

    function setNum(id, v) {
      var el = $(id);
      if (el) el.textContent = v;
    }

    function tick() {
      var diff = target - Date.now();
      if (diff <= 0) {
        grid.classList.add('done');
        grid.innerHTML = '<div style="width:100%;text-align:center;font-size:15px;color:var(--gold-light);letter-spacing:2px;">' +
          '✨ 今天是我们的大日子，感谢你一路见证 ✨</div>';
        return true;
      }
      var d = Math.floor(diff / 86400000);
      var h = Math.floor((diff % 86400000) / 3600000);
      var m = Math.floor((diff % 3600000) / 60000);
      var s = Math.floor((diff % 60000) / 1000);
      setNum('cdDays', String(d).padStart(2, '0'));
      setNum('cdHours', String(h).padStart(2, '0'));
      setNum('cdMinutes', String(m).padStart(2, '0'));
      setNum('cdSeconds', String(s).padStart(2, '0'));
      return false;
    }
    if (tick()) return;
    var timer = setInterval(function () { if (tick()) clearInterval(timer); }, 1000);
  })();

  // ---------------- 8. 回执提交 ----------------
  var rsvpForm = $('rsvpForm');
  var submittedCard = $('submittedCard');
  var submitBtn = $('submitBtn');
  var clientId = getClientId();

  var HOTEL_LABEL = {};
  (form.hotels || []).forEach(function (h) { HOTEL_LABEL[h.value] = h.label; });
  var STATION_LABEL = {};
  (form.stations || []).forEach(function (s) { STATION_LABEL[s.value] = s.label; });

  function currentPayload() {
    var status = document.querySelector('input[name="attendStatus"]:checked').value;
    var hotelEl = document.querySelector('input[name="hotelNeed"]:checked');
    var shuttleEl = document.querySelector('input[name="shuttleNeed"]:checked');
    var retEl = document.querySelector('input[name="shuttleReturn"]:checked');

    return {
      clientId: clientId,
      name: $('guestName').value.trim(),
      phone: $('guestPhone').value.replace(/\s|-/g, '').trim(),
      status: status,
      adults: status === 'attend' ? state.adult : 0,
      children: status === 'attend' ? state.child : 0,
      hotel: status === 'attend' ? (hotelEl ? hotelEl.value : 'none') : 'none',
      rooms: status === 'attend' && hotelEl && hotelEl.value !== 'none' ? state.room : 0,
      shuttle: status === 'attend' ? (shuttleEl ? shuttleEl.value : 'self') : 'self',
      station: status === 'attend' && shuttleEl && shuttleEl.value === 'need' ? $('stationSelect').value : '',
      arrivalTime: status === 'attend' && shuttleEl && shuttleEl.value === 'need' ? $('arrivalTime').value.trim() : '',
      shuttleReturn: status === 'attend' && retEl && retEl.value === 'yes',
      blessing: $('guestBlessing').value.trim()
    };
  }

  function markError(el, on) {
    if (!el) return;
    el.classList.toggle('is-error', !!on);
  }

  function validate(p) {
    markError($('guestName'), false);
    markError($('guestPhone'), false);
    markError($('arrivalTime'), false);

    if (!p.name) {
      markError($('guestName'), true);
      toast('请填写您的姓名', true);
      $('guestName').focus();
      return false;
    }
    if (!/^1[3-9]\d{9}$/.test(p.phone)) {
      markError($('guestPhone'), true);
      toast('请填写正确的 11 位手机号', true);
      $('guestPhone').focus();
      return false;
    }
    if (p.status === 'attend' && p.shuttle === 'need' && !p.arrivalTime) {
      markError($('arrivalTime'), true);
      toast('需要接送的话，请填写到达时间或车次', true);
      $('arrivalTime').focus();
      return false;
    }
    return true;
  }

  function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.innerHTML = on
      ? '<span class="spinner"></span>提交中…'
      : '✨ 确认提交回执';
  }

  function renderSubmitted(rec) {
    if (!rec) return;
    var rows = [];
    rows.push(['姓名', rec.name]);
    if (rec.status === 'decline') {
      rows.push(['出席', '遗憾不能到场']);
    } else {
      rows.push(['出席', '成人 ' + rec.adults + ' 人 / 儿童 ' + rec.children + ' 人']);
      rows.push(['住宿', rec.hotel === 'none' ? '无需安排' : (HOTEL_LABEL[rec.hotel] || rec.hotel) + ' · ' + (rec.rooms || 0) + ' 间']);
      rows.push(['接送', rec.shuttle === 'need'
        ? (STATION_LABEL[rec.station] || rec.station) + ' · ' + (rec.arrivalTime || '') + (rec.shuttleReturn ? ' · 需送站' : '')
        : '自行前往']);
    }
    if (rec._pending) rows.push(['状态', '本次未联网，已保存在本机，联网后自动重试']);

    var html = '';
    rows.forEach(function (r) {
      html += '<div><span>' + r[0] + '</span><span>' + escapeHtml(String(r[1])) + '</span></div>';
    });
    $('submittedDetail').innerHTML = html;
    submittedCard.classList.add('show');
    rsvpForm.style.display = 'none';
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function showEditable() {
    submittedCard.classList.remove('show');
    rsvpForm.style.display = 'block';
  }

  function fillForm(rec) {
    if (!rec) return;
    $('guestName').value = rec.name || '';
    $('guestPhone').value = rec.phone || '';
    $('guestBlessing').value = rec.blessing || '';

    var setRadio = function (name, val) {
      var el = document.querySelector('input[name="' + name + '"][value="' + val + '"]');
      if (el) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); }
    };
    setRadio('attendStatus', rec.status === 'decline' ? 'decline' : 'attend');

    if (rec.status !== 'decline') {
      state.adult = rec.adults || 1;
      state.child = rec.children || 0;
      state.room = rec.rooms || 1;
      $('adultCount').textContent = state.adult;
      $('childCount').textContent = state.child;
      $('roomCount').textContent = state.room;

      if (rec.hotel && document.querySelector('input[name="hotelNeed"][value="' + rec.hotel + '"]')) {
        setRadio('hotelNeed', rec.hotel);
      }
      if (rec.shuttle === 'need') {
        setRadio('shuttleNeed', 'need');
        if (rec.station) $('stationSelect').value = rec.station;
        $('arrivalTime').value = rec.arrivalTime || '';
        setRadio('shuttleReturn', rec.shuttleReturn ? 'yes' : 'no');
      }
    }
  }

  function saveLast(payload, serverRecord) {
    store(LS.last, serverRecord || payload);
  }

  rsvpForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var payload = currentPayload();
    if (!validate(payload)) return;

    setLoading(true);

    var url = API + '/api/rsvp';
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 12000);

    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    }).then(function (res) {
      clearTimeout(timer);
      return res.json().catch(function () { return {}; }).then(function (body) {
        return { status: res.status, body: body };
      });
    }).then(function (r) {
      setLoading(false);
      if (r.status === 200 && r.body.ok) {
        var rec = Object.assign({}, payload, r.body.record || {});
        saveLast(payload);
        try { localStorage.removeItem(LS.pending); } catch (er) {}
        renderSubmitted(rec);
        $('successTitle').textContent = '回执提交成功';
        $('successDesc').textContent = '谢谢你！我们已经收到你的回复，期待 12 月 26 日在冬日游园会见到你。';
        $('successModal').classList.add('show');
      } else if (r.status === 409) {
        toast(r.body.message || '该手机号已提交过回执', true);
      } else {
        toast(r.body.message || '提交失败，请稍后重试', true);
      }
    }).catch(function () {
      clearTimeout(timer);
      setLoading(false);
      // 离线兜底：存本地，联网后重试
      var pending = load(LS.pending) || [];
      pending.push(payload);
      store(LS.pending, pending);
      saveLast(payload);
      renderSubmitted(Object.assign({ _pending: true }, payload));
      $('offlineBar').classList.add('show');
      toast('网络不稳，回执已暂存，联网后会自动补传', true);
    });
  });

  $('editRsvpBtn').addEventListener('click', showEditable);
  $('successCloseBtn').addEventListener('click', function () {
    $('successModal').classList.remove('show');
  });

  // 网络恢复后补传
  function flushPending() {
    var pending = load(LS.pending) || [];
    if (!pending.length) return;
    var p = pending[0];
    fetch(API + '/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p)
    }).then(function (res) {
      if (res.status === 200 || res.status === 409) {
        pending.shift();
        store(LS.pending, pending);
        $('offlineBar').classList.remove('show');
        if (pending.length) flushPending();
        else {
          renderSubmitted(Object.assign({}, p));
          toast('回执已成功同步到新人后台');
        }
      }
    }).catch(function () {});
  }
  window.addEventListener('online', flushPending);

  // 载入已有回执（换手机后需重新填，但同机可修改）
  function loadMine() {
    var last = load(LS.last);
    if (last && last.name) {
      fillForm(last);
      renderSubmitted(last);
    }
    fetch(API + '/api/rsvp/mine?clientId=' + encodeURIComponent(clientId))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (body) {
        if (body && body.ok && body.record) {
          fillForm(body.record);
          renderSubmitted(body.record);
          store(LS.last, body.record);
        }
      })
      .catch(function () {});
  }

  // 启动
  renderConfig();
  if (location.protocol === 'file:') {
    $('offlineBar').classList.add('show');
    $('offlineBar').textContent = '本地预览模式：回执只在当前设备保存，正式发布请通过网址在手机打开';
  }
  loadMine();
  flushPending();
})();

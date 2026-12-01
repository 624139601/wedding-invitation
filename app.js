/* 婚礼电子请柬 · 交互与回执逻辑 */
(function () {
  'use strict';

  var CFG = window.WEDDING_CONFIG || {};
  var API = (CFG.apiBase || '').replace(/\/$/, '');
  var LS = { clientId: 'wedding_client_id', last: 'wedding_rsvp_last', pending: 'wedding_rsvp_pending' };
  function $(id) { return document.getElementById(id); }
  function txt(el, v) { if (el && v != null) el.textContent = v; }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  var toastTimer = null;
  function toast(msg, isError) { var el = $('toast'); if (!el) return; el.textContent = msg; el.className = 'toast show' + (isError ? ' error' : ''); clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.className = 'toast'; }, 3200); }
  function uuid() { if (window.crypto && crypto.randomUUID) { try { return crypto.randomUUID(); } catch (e) {} } return 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function getClientId() { var id = null; try { id = localStorage.getItem(LS.clientId); } catch (e) {} if (!id) { id = uuid(); try { localStorage.setItem(LS.clientId, id); } catch (e) {} } return id; }
  function store(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  function load(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
  function renderConfig() { var c = CFG.couple || {}; var names = (c.groom || '新郎') + ' & ' + (c.bride || '新娘'); txt($('heroNames'), names); txt($('envTitle'), names); txt($('envSeal'), c.monogram || 'C & H'); txt($('envTip'), (CFG.dateShort || '') + ' · 婚礼邀请函'); txt($('rsvpDeadline'), CFG.rsvpDeadlineText || ''); var v = CFG.venue || {}; txt($('venueName'), v.name || ''); txt($('venueAddress'), (v.address || '') + (v.hall ? ' · ' + v.hall : '')); document.title = names + ' · 婚礼邀请函'; renderMap(); renderFormOptions(); renderZones(); }
  function renderZones() { var wrap = $('zoneGrid'); if (!wrap) return; wrap.innerHTML = ''; (CFG.zones || []).forEach(function (z) { var item = document.createElement('div'); item.className = 'zone-item'; item.textContent = (z.icon || '🎪') + ' ' + (z.name || '') + ' ' + (z.desc || ''); wrap.appendChild(item); }); }
  function renderMap() { var map = CFG.map || {}, venue = CFG.venue || {}, name = encodeURIComponent(map.keyword || venue.name || ''), city = encodeURIComponent(map.region || venue.city || ''); var amap = 'https://uri.amap.com/search?keyword=' + name + '&city=' + city + '&callnative=1'; var qq = 'https://apis.map.qq.com/uri/v1/search?keyword=' + name + '&region=' + city + '&referer=wedding'; if ($('navAmap')) $('navAmap').href = amap; if ($('navQQ')) $('navQQ').href = qq; }
  var form = CFG.form || {}; var state = { adult: 1, child: 0, room: 1, hotel: 'none', shuttle: 'self' };
  function renderFormOptions() { var sel = $('stationSelect'); if (sel) { sel.innerHTML = ''; (form.stations || []).forEach(function (s) { var o = document.createElement('option'); o.value = s.value; o.textContent = s.label; sel.appendChild(o); }); } }
  function currentPayload() { var status = document.querySelector('input[name="attendStatus"]:checked'); var hotelEl = document.querySelector('input[name="hotelNeed"]:checked'); var shuttleEl = document.querySelector('input[name="shuttleNeed"]:checked'); var retEl = document.querySelector('input[name="shuttleReturn"]:checked'); return { clientId: getClientId(), name: ($('guestName') || {}).value?.trim() || '', phone: (($('guestPhone') || {}).value || '').replace(/\s|-/g, '').trim(), status: status ? status.value : 'attend', adults: state.adult, children: state.child, hotel: hotelEl ? hotelEl.value : 'none', rooms: state.room, shuttle: shuttleEl ? shuttleEl.value : 'self', station: $('stationSelect')?.value || '', arrivalTime: $('arrivalTime')?.value?.trim() || '', shuttleReturn: retEl ? retEl.value === 'yes' : false, blessing: $('guestBlessing')?.value?.trim() || '' }; }
  function validate(p) { if (!p.name) { toast('请填写您的姓名', true); return false; } if (!/^1[3-9]\d{9}$/.test(p.phone)) { toast('请填写正确的 11 位手机号', true); return false; } return true; }
  function setLoading(on) { var b = $('submitBtn'); if (b) { b.disabled = on; b.textContent = on ? '提交中…' : '✨ 确认提交回执'; } }
  function escapeHtml(s) { return s.replace(/[&<>"']/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function renderSubmitted(rec) { var d = $('submittedDetail'); if (d) d.innerHTML = '<div><span>姓名</span><span>' + escapeHtml(rec.name) + '</span></div>'; if ($('submittedCard')) $('submittedCard').classList.add('show'); if ($('rsvpForm')) $('rsvpForm').style.display = 'none'; }
  function sendFeishuCard(p) {
    if (!CFG.feishuWebhook) return Promise.reject(new Error('no webhook'));
    var isAttend = p.status === 'attend';
    var attendTxt = isAttend ? '<font color="green">欣然出席</font> · 成人 ' + (p.adults || 1) + ' 位' + (p.children > 0 ? (' / 儿童 ' + p.children + ' 位') : '') : '<font color="red">遗憾祝福</font>';
    var cardData = { msg_type: 'interactive', card: { header: { title: { tag: 'plain_text', content: (isAttend ? '💍 收到婚礼回执 · ' : '💌 收到婚礼回执 · ') + p.name }, template: isAttend ? 'carmine' : 'grey' }, elements: [{ tag: 'div', fields: [{ is_short: true, text: { tag: 'lark_md', content: '**👤 宾客姓名**\n' + p.name } }, { is_short: true, text: { tag: 'lark_md', content: '**📱 联系电话**\n' + p.phone } }, { is_short: true, text: { tag: 'lark_md', content: '**🎉 出席状态**\n' + attendTxt } }, { is_short: true, text: { tag: 'lark_md', content: '**💌 祝福寄语**\n' + (p.blessing || '（未填写寄语）') } }] }, { tag: 'hr' }, { tag: 'note', elements: [{ tag: 'plain_text', content: '婚礼邀请函回执系统 · ' + new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) }] }] } };
    return fetch(CFG.feishuWebhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cardData) }).then(function (res) { return res.json().catch(function () { return {}; }); });
  }
  var rsvpForm = $('rsvpForm');
  if (rsvpForm) rsvpForm.addEventListener('submit', function (e) { e.preventDefault(); var payload = currentPayload(); if (!validate(payload)) return; setLoading(true); sendFeishuCard(payload).then(function () { setLoading(false); store(LS.last, payload); renderSubmitted(payload); if ($('successModal')) $('successModal').classList.add('show'); }).catch(function () { setLoading(false); store(LS.last, payload); renderSubmitted(payload); if ($('successModal')) $('successModal').classList.add('show'); }); });
  if ($('editRsvpBtn')) $('editRsvpBtn').addEventListener('click', function () { if ($('submittedCard')) $('submittedCard').classList.remove('show'); if (rsvpForm) rsvpForm.style.display = 'block'; });
  renderConfig();
})();

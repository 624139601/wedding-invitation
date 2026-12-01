/**
 * 婚礼 H5 电子请柬 · 对外配置（此文件会被浏览器公开访问，不要放密码）
 * 新人只需改这个文件，页面文案/视频/地图/表单选项会自动跟着变。
 */
window.WEDDING_CONFIG = {
  couple: {
    groom: '陈光烨',
    bride: '贺瑶瑶',
    groomEn: 'CHEN GUANGYE',
    brideEn: 'HE YAOYAO',
    monogram: 'C & H'
  },

  // 婚礼时间（北京时间 / UTC+8）。倒计时以此为准。
  datetime: '2026-12-26T16:30:00+08:00',
  datetimeText: '2026.12.26 周六 · 16:30 迎宾入场 / 18:30 开席',
  dateShort: '2026.12.26',

  venue: {
    name: '韶关始兴石湖酒店',
    hall: '宴会厅',
    address: '广东省韶关市始兴县 · 石湖酒店',
    city: '韶关'
  },

  map: {
    lng: '',
    lat: '',
    keyword: '始兴石湖酒店',
    region: '韶关'
  },

  video: {
    src: 'assets/video/wedding.mp4',
    poster: 'assets/master_cover_poster.jpg',
    hasOwnAudio: true
  },

  music: {
    src: 'assets/music/its-you.mp3',
    title: "It's You"
  },

  rsvpDeadlineText: '请于 12 月 18 日前回复，方便我们安排席位与住宿',

  form: {
    hotels: [
      { value: 'none', label: '不需要安排住宿（本地 / 自理）', nights: 0 },
      { value: 'n25', label: '需要 1 晚 · 12月25日（婚礼前夜）', nights: 1 },
      { value: 'n26', label: '需要 1 晚 · 12月26日（婚礼当晚）', nights: 1 },
      { value: 'n2', label: '需要 2 晚 · 12月25日 ~ 26日', nights: 2 }
    ],
    stations: [
      { value: 'shaoguan', label: '韶关站（高铁）' },
      { value: 'shaoguandong', label: '韶关东站（普速）' },
      { value: 'other', label: '其他 / 自驾' }
    ],
    maxAdults: 10,
    maxChildren: 10,
    maxRooms: 4
  },

  zones: [
    {
      icon: '🎮',
      name: '区域一：竞技挑战 & 婚礼盲盒娃娃机',
      desc: '套圈、桌面冰壶等 10 秒轻挑战赢取专属代币，投币畅玩娃娃机，抓取婚礼限定盲盒与大奖。'
    },
    {
      icon: '📸',
      name: '区域二：Photobooth 拍立得 & 手作坊',
      desc: '拍立得拍一张、写一句祝福贴上照片墙，即可兑换一张刮刮乐；还能亲手串珠、调配冬日香囊带走。'
    },
    {
      icon: '🍷',
      name: '区域三：冬日暖饮 & 微醺甜点吧',
      desc: '现煮肉桂香橙热红酒、冬日特调无酒精饮、法式一口甜点，随时补给、随时聊天。'
    }
  ],

  feishuWebhook: 'https://open.feishu.cn/open-apis/bot/v2/hook/d5e16506-b440-466b-ac6f-1cc353b4725d',
  apiBase: ''
};

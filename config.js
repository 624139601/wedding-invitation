/* 婚礼电子请柬 · 核心配置 */
window.WEDDING_CONFIG = {
  // 基础信息
  couple: {
    groom: '陈光烨',
    bride: '贺瑶瑶',
    monogram: 'C & H'
  },
  date: '2026-12-26T18:30:00+08:00',
  dateShort: '2026.12.26',
  dateDisplay: '2026年12月26日 星期六',
  timeDisplay: '16:30 迎宾入场 ✦ 18:30 晚宴开席',

  // 地点与导航
  venue: {
    name: '韶关始兴石湖酒店',
    city: '韶关市',
    address: '广东省韶关市始兴县 · 石湖酒店',
    hall: '宴会厅'
  },
  map: {
    keyword: '石湖酒店',
    region: '韶关市',
    lat: '',
    lng: ''
  },

  // 视频请柬
  video: {
    src: 'assets/video/wedding.mp4',
    poster: 'assets/video/video_poster.jpg',
    hasOwnAudio: true
  },

  // 背景音乐
  music: {
    src: 'assets/music/its-you.mp3',
    title: "It's You - 刘宪华"
  },

  // 回执接口
  apiBase: 'https://open.feishu.cn/open-apis/bot/v2/hook/d5e16506-b440-466b-ac6f-1cc353b4725d',
  rsvpDeadlineText: '请于 12 月 18 日前回复',

  // 游园会区域
  zones: [
    { icon: '🎯', name: '竞技挑战区', desc: '趣味通关赚取游戏硬币，赢取专属婚礼盲盒' },
    { icon: '📸', name: '拍立得 & DIY', desc: '定格手作温暖回忆，换取开运彩票与好礼' },
    { icon: '🍹', name: '甜品与特调吧', desc: '冬日热红酒、精美茶歇与微醺特调饮品' }
  ],

  // 表单选项
  form: {
    maxAdults: 10,
    maxChildren: 10,
    maxRooms: 4,
    hotels: [
      { value: 'none', label: '不需要安排住宿' },
      { value: 'need_1', label: '需要安排 1 晚住宿（12月26日晚）' },
      { value: 'need_2', label: '需要安排 2 晚住宿（12月25日 - 26日）' }
    ],
    stations: [
      { value: 'shaoguan', label: '韶关站（高铁站）' },
      { value: 'shaoguandong', label: '韶关东站（普速站）' },
      { value: 'other', label: '其他地点（请在备注中说明）' }
    ]
  }
};

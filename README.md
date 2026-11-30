# 婚礼 H5 电子请柬 · 使用与部署说明

一句话架构：**一个静态 H5 页面（电影感）+ 一个零依赖 Node 后端（收数据）**。
宾客在微信里打开链接 → 开信封看视频 → 填回执 → 新人在后台看到实时汇总并导出 Excel。

---

## 1. 目录结构

```
h5_invitation/
├── index.html          宾客端请柬（主页面）
├── admin.html          新人后台（回执统计，需密码）
├── config.js           对外配置：姓名/日期/酒店/地图/视频/音乐/表单选项
├── styles.css          视觉样式（酒红 + 香槟金）
├── app.css             增强样式
├── app.js              交互逻辑（视频/音乐/倒计时/表单/提交）
├── assets/
│   ├── wedding_monogram.png   专属徽标
│   ├── wax_seal.png           火漆印
│   ├── chibi_couple.png       卡通新人（备用）
│   ├── video/wedding.mp4      ← 把你的婚礼视频放这里
│   └── music/its-you.mp3      ← 把 BGM 放这里
└── server/
    ├── server.js       后端服务（无需 npm install）
    ├── config.json     私有配置：管理密码 / 端口 / 通知 webhook
    └── data/rsvp.json  回执数据（首次提交自动生成，注意备份）
```

---

## 2. 本地跑起来（1 分钟）

需要 Node.js 18+（本机已装 v22）。

```bash
cd h5_invitation
node server/server.js
```

- 宾客端：<http://localhost:8080/>
- 管理端：<http://localhost:8080/admin.html>（密码 `1226`）

> ⚠️ 不要直接用双击 `index.html`（file://）方式测试回执，那样没有后端，数据只会存在本机。

---

## 3. 三件必做的事

### ① 放入视频与音乐

| 文件 | 位置 | 要求 |
|---|---|---|
| 婚礼视频 | `assets/video/wedding.mp4` | H.264 + AAC，建议 1080p，**压在 30MB 以内** |
| 背景音乐 | `assets/music/its-you.mp3` | 128~192kbps，2~4MB |

视频压缩（有 ffmpeg 的话，**不加这步 iPhone 上会加载很慢**）：

```bash
ffmpeg -i 原片.mov -c:v libx264 -crf 26 -preset slow -profile:v high \
  -vf "scale=-2:1080" -c:a aac -b:a 128k -movflags +faststart \
  assets/video/wedding.mp4
```

`-movflags +faststart` 很关键：它把索引放到文件头，微信里才能边下边播。

### ② 改 `config.js`

至少确认这几项：`couple`（姓名）、`datetime`（婚期）、`venue`（酒店）、`form`（住宿/接站选项）。

### ③ 填酒店真实坐标（**强烈建议**）

现在 `config.js` 里 `map.lng / map.lat` 是空的，导航按钮会退化成「按名称搜索」，
可能把宾客导到县城中心而不是酒店门口。

获取方法（30 秒）：
1. 手机高德地图搜索「始兴石湖酒店」，进入详情页；
2. 点「分享」→ 复制链接，链接里会有 `position=114.xxxxxx,24.xxxxxx`；
3. 把这两个数按 **经度,纬度** 填进 `config.js` 的 `lng` 和 `lat`（注意高德是经度在前）。

填完后两个按钮都会直接定位到酒店门口。

---

## 4. 部署上线（宾客要能在微信里打开，必须公网可访问）

回执统计的前提是：**所有宾客访问的是同一个网址**，数据才会汇总到你这里。

### 方案 A：云服务器 / 已有 VPS（最推荐）

1. 把整个 `h5_invitation` 目录上传到服务器（如 `/var/www/wedding`）；
2. `node server/server.js` 或 pm2 常驻：

```bash
npm i -g pm2
pm2 start server/server.js --name wedding
pm2 save && pm2 startup
```

3. Nginx 反代 + HTTPS（微信里 http 会被提示不安全，强烈建议配证书）：

```nginx
server {
    listen 443 ssl http2;
    server_name wedding.yourdomain.com;
    ssl_certificate     /etc/letsencrypt/live/wedding.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/wedding.yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        client_max_body_size 64m;
        proxy_buffering off;   # 视频 Range 请求需要
    }
}
```

> 国内服务器 + 域名需要 **ICP 备案** 才能用 80/443 正常访问。
> 如果没备案，可先用香港/海外轻量服务器，或用方案 B 临时过渡。

### 方案 B：没服务器，临时用内网穿透（适合婚礼前给亲友试看）

```bash
node server/server.js
# 另开终端
npx localtunnel --port 8080     # 或 ngrok / cpolar / natapp
```

会得到一个临时公网链接。**缺点：需要你的电脑一直开着，链接可能会变**，不适合正式发请柬。

### 方案 C：只想静态托管（Vercel / Netlify / OSS）
页面和视频能正常看，但**回执无法汇总**（没有后端接口）。不推荐用于正式收数据。

---

## 5. 新人后台怎么用

打开 `https://你的域名/admin.html`，输入密码（`server/config.json` 里的 `adminPassword`，默认 `1226` —— **发出去之前一定改掉**）。

- **顶部八宫格**：确认出席户数 / 总人数 / 成人儿童 / 需房间数 / 12.25 与 12.26 分别几间 / 需接送户数人数 / 缺席数
- **筛选**：全部、出席、缺席、需住宿、需接送；支持按姓名手机号搜索
- **导出 Excel**：下载带 BOM 的 CSV，Excel 直接双击打开不乱码，可直接发给酒店和车队

### 想让「有人提交就收到提醒」

在 `server/config.json` 填 `notifyWebhook`：

- 飞书群 → 群设置 → 群机器人 → 添加「自定义机器人」→ 复制 Webhook 地址
- 企业微信群机器人 / 钉钉群机器人 同理

填好后每次有人提交，手机会收到一条包含姓名、人数、住宿、接送时间的推送。

---

## 6. 数据安全

- 所有回执存在 `server/data/rsvp.json`，建议每天备份一次：

```bash
cp server/data/rsvp.json ~/wedding-backup-$(date +%F).json
```

- 同一台手机重复提交会**覆盖更新**（宾客可自助修改），不同手机同一手机号 30 分钟内重复提交会被拦截。
- 单个 IP 10 分钟最多提交 12 次，管理密码错误 10 分钟最多 8 次。

---

## 7. 常见问题

**Q：微信里点开没有声音／音乐不播**
A：iOS 禁止自动播放，必须先有一次用户点击。现在的逻辑是「点火漆印开信封」时才起播，符合规则。
如果还是没声音，检查 `assets/music/its-you.mp3` 是否放好、文件名是否完全一致（区分大小写）。

**Q：视频一直转圈 / 黑屏**
A：① 确认 `assets/video/wedding.mp4` 存在；② 文件必须是 H.264 编码（HEVC/H.265 微信内很多机型不支持）；③ 用上面的 ffmpeg 命令重压并加 `+faststart`。

**Q：分享到微信，标题是默认的、缩略图不对**
A：要做自定义分享卡片（标题/描述/缩略图），需要 **微信公众号 + JS-SDK + 已备案域名**，并且要在服务端签名。
这一步需要你们提供公众号 `appId/secret`，本次没有做。不配也能正常打开，只是分享卡片显示为网页标题。

**Q：宾客说提交失败**
A：先看他是否在网络差的地方（页面会自动本地暂存，联网后补传）；再确认服务器是否在运行、`/api/health` 是否返回 200。

**Q：想改住宿选项 / 接站站点**
A：只改 `config.js` 的 `form.hotels` / `form.stations` 即可，前端渲染和后端校验都会自动跟随。

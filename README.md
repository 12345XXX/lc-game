# 太阳宫街赛

使用 Node.js 24。首次运行执行 `npm ci`，之后执行 `npm start`，在桌面浏览器打开 [本机车库](http://127.0.0.1:5173)。开发模式只监听本机。开发服务器不应直接暴露到公网。

选车后可以单人试跑。多人测试时用两个浏览器窗口分别选车，第一人创建房间，第二人填入四位房号加入，房主发车。每房至多 8 人，比赛中不能加入。离开会退出比赛，空房间自动销毁。

### 高速环线操作

- ↑ 加速，↓ 刹车或倒车，← → 转向。Shift 配合方向键漂移，反打时方向键回中约 0.13 秒内可接上。左右 Shift 和 Ctrl 均可用。WASD、空格漂移和 J 加速仍兼容。房主在大厅按空格发车。
- 持续有效漂移约 0.25 秒后，松开 Shift，接着松开再按 ↑。出弯后的 0.68 秒内触发一次小喷，持续 0.72 秒。一直按住油门不会自动喷射。
- 集气受速度和侧滑角影响，进度满 100% 自动存入一瓶氮气，多余进度进入下一瓶。最多存两瓶。按 Ctrl 使用一瓶，持续 2.65 秒。喷射期间不会消耗第二瓶。
- 撞墙打断喷射和本次小喷资格，贴墙减速且不集气。R 原地回到路中，停顿 0.85 秒，保留已有氮气瓶。车辆之间可穿过。
- 第一处右弯建议在距离弯心约 35 米时按 Shift + →，出弯收回方向并触发小喷。连续弯内可提前减速，直道再用氮气。

### 双喷、连喷和断位

在车库点击「漂移教学」即可查看按键。以下以右弯为例，左弯交换左右键。先在凯德右弯练习，进弯前约 30 至 35 米按 ↑ + → + Shift，车身开始转过弯心后松开 → 和 Shift，用 ↑ + ← 短暂反打。看到 ◆ 就有一次小喷可用。

| 动作 | 按键节奏 | 观察点 |
| --- | --- | --- |
| 双喷 | 松开油门和反打键，按 → + Shift 约 0.15 秒，松开后按 ↑ + ←，松开再按 ↑ | 第二漂需要不带油门。两个 ◆ 可以分两次消耗 |
| 连喷 | 第一喷后不急着收尾，松开 ↑ 和 ←，再做 → + Shift 短漂，接 ↑ + ←。重复，再点 ↑ 收尾 | 每次有效短漂增加一次机会。只连按 ↑ 不能凭空加喷 |
| 断位 | 第一漂后保持 ↑，反打 ← 时在 0.34 秒内再轻点 Shift，接着松开方向键 | 快速收回侧滑，保留出弯小喷。始终按住 Shift 属于普通反打 |

第一漂需持续有效转向至少 0.25 秒。短漂至少 5 个模拟步，约 83 毫秒。第一喷后剩余一次的窗口是 0.64 秒，连续喷射计数在 0.8 秒内有效。刹车、撞墙或复位打断储备。氮气瓶和小喷独立。小喷速度上限从 176.4 km/h 开始，连续触发最高到 194.4 km/h。氮气另算。

指法参考 [17173 玩家漂移手册](https://news.17173.com/z/popkart/content/2007-03-06/20070306143806140.shtml) 和 [双喷、连喷指法总结](https://news.17173.com/z/popkart/content/2007-09-22/1190467841.shtml)。物理、触发窗口、速度和辅助回正均为本项目调校。

## 实景依据与改造

- [OpenStreetMap 太阳宫街区](https://www.openstreetmap.org/#map=17/39.9691/116.4396) 的道路和楼体轮廓由 © OpenStreetMap contributors 提供，遵循 [ODbL 1.0](https://www.openstreetmap.org/copyright)。本项目中的地图数据 blocks.json 与 race.ts 中的路线坐标同样按 ODbL 1.0 提供。原始数据来自 [OSM Map API](https://api.openstreetmap.org/api/0.6/map?bbox=116.435,39.965,116.448,39.973)。
- 以东经 116.445°、北纬 39.975° 为局部原点，向东为 x、向南为 z，单位为米。经纬度差分别乘以 85400 和 -111100，取整得到建筑点。沿太阳宫中路向东北发车，右转太阳宫南街。南侧新增原创封闭赛段，包含连续回头弯和反向 S 弯，最后接回西坝河东路和太阳宫中路。单圈约 2401 米，新增部分不对应实际道路。
- 冠捷大厦参考[楼宇外景照片](https://www.bj-gjds.cn/images/0loupantu/1.jpg)建模。没有在游戏中嵌入照片。凯德 MALL 和周围住宅采用地图轮廓。楼高、外墙、地铁标识、行道树、坝河水面及街道设施均为近似表达。门架、护栏、冲线格为比赛新增。游戏不提供街景全景或导航。
- 大黄狗为原创柴犬造型，豆包 AI 用蓝白配色、语音波形和文字表达产品主题，没有调用豆包服务或使用官方头像。

## 验证

- `npm run check`、`npm test` 和 `npm run build` 分别检查类型、车辆模拟和前端构建。单人模式在浏览器内独立模拟，多人模式需要 WebSocket 服务。
- 先保持本地服务运行，执行 `npm run smoke` 用本机 Chrome 测试双页面选车与发车。执行 `npm run endurance` 用两个 WebSocket 客户端实跑三圈，约需 5 分 40 秒。
- 服务器按 60 Hz 计算，20 Hz 广播。WebSocket 仅接受操作和房间命令。客户端预测自己的运动，平滑显示其他车辆。房间驻留内存，不支持断线重连、跨进程房间或持久战绩。

## 冠捷至凯德街区预览

打开 [六个观察点](http://127.0.0.1:5173/#street) 或点击车库右上方的街区预览。方向键切换，Esc 返回。预览与比赛共用同一场景。运行中的本地服务可以配合 `node street.mjs` 生成六张预览截图。

- 冠捷参照[街角](https://www.bj-gjds.cn/images/0loupantu/2.jpg)及[旋转门](https://www.bj-gjds.cn/images/0loupantu/3.jpg)重建。凯德参照[凯德官网](https://www.capitaland.com/cn/zh/shop/malls-listing/capitamalltaiyanggong.html)外景，海报和入口已按下文街拍修订，未核实当前布置。
- [OSM 街区数据](https://www.openstreetmap.org/#map=18/39.9702/116.4414)中，站厅在地下，地上只保留出入口。district.ts 里的商户、车站坐标同属 © OpenStreetMap contributors，采用 [ODbL 1.0](https://www.openstreetmap.org/copyright)。部分商户点位投影到相邻立面，南街侧以实拍为准，公交站棚向赛道外侧偏移。店面朝向、招牌、玻璃倒影、车道数、停车、绿化与路灯均为美术近似，不能据此推断实时营业情况。
- 参考照片仅作为建模依据。未接入百度街景或打包原始照片。百度[全景静态图接口](https://lbsyun.baidu.com/docs/webapi/viewstatic/index)提供图像展示能力，另见[服务条款第 3.3.4 条](https://lbsyun.baidu.com/docs/pcsa/law/open/law)。

## 太阳宫南街实拍修订

按 [4K 太阳宫南街徒步视频](https://www.youtube.com/watch?v=tQM-H016f-U) 多个时刻的可见结构人工重建，未嵌入影片或原声。坐标沿用 OSM，尺寸为近似值，没有通过连续帧解算相机轨迹或生成点云。

| 观察时刻 | 场景变更 |
| --- | --- |
| [14:18](https://www.youtube.com/watch?v=tQM-H016f-U&t=858s) | 商场拐角石材柱、红色餐饮广告、红色过街带和斑马线。广告文案简化 |
| [14:49](https://www.youtube.com/watch?v=tQM-H016f-U&t=889s) | 对街低层玻璃商业裙房与后面的住宅体量分开 |
| [15:23](https://www.youtube.com/watch?v=tQM-H016f-U&t=923s) | 连排花箱、非机动车停车带 |
| [15:48](https://www.youtube.com/watch?v=tQM-H016f-U&t=948s) | 车站 C 口与凯德相连，上方有海底捞、丝芙兰广告。移除缺乏外门证据的临街餐厅 |
| [16:10](https://www.youtube.com/watch?v=tQM-H016f-U&t=970s) | 深色百叶通风构筑物 |
| [16:37](https://www.youtube.com/watch?v=tQM-H016f-U&t=997s) | 对面绿玻璃、红褐色住宅和屋顶框架，位置及数量按视觉估计 |

另参考 N509FZ 的 [C 口正面照片](https://commons.wikimedia.org/wiki/File:Exit_C_of_Taiyanggong_Station_(20250310163849).jpg) 和 [商场转角](https://commons.wikimedia.org/wiki/File:CapitaMall_at_Taiyanggong_(20201021135941).jpg)。街拍覆盖的是南街，未据此变更冠捷大厦所在中路段。季节、车辆、商铺广告及绿化做了游戏化处理。

## 漂移回归验证

- 启动服务后用 `node drive.mjs` 在本地 Chrome 试跑首弯，检查集气、手动小喷、氮气和复位。脚本通过键盘操作，按游戏内计时触发，不同机器的截图时机有差异。
- `node drift-check.mjs` 在 1280×720 下连续左右漂移并报告短时间帧间隔。结果只反映测试窗口，不代表整圈或不同设备的表现。
- 赛道圆角半径之和必须小于相邻拐点间距。方向键短暂回中可维持漂移约 0.13 秒，贴墙时暂停集气，离墙后恢复。单人不经过服务器校正。
- 运行服务后，执行 `node nitro-online.mjs` 检查服务端在首弯的集气、快速松油并重新加速、小喷和氮气消耗。
- `npm run laps` 通过 Chrome 自动发送方向键、Shift 和 Ctrl 事件，按赛道进度在 12 处轮换过弯操作，跑完三圈并记录每圈时间、碰墙次数、各喷射事件和断位。只读采样仅在单人模式带 `?telemetry` 时启用，不改写车速或位置。加 `-- --one` 可改为一圈并抓取双喷和连喷截图。
- `node tricks-online.mjs` 启动三个客户端加入同一房间，分别在首弯尝试双喷、三连喷和断位，验证三个客户端都收到一致的结果。

## 云端部署

在 Linux 上将指定的 GitHub 提交检出至 `/opt/lc-game/app`，Node 24 与 npm 安装在 `/opt/lc-game/bin`。在 app 目录执行以下命令，先确认 80 端口空闲。生产服务由 systemd 传入监听套接字，使用动态低权限用户，只提供构建结果与 `/race`。

```sh
export PATH=/opt/lc-game/bin:$PATH
npm ci --ignore-scripts --no-audit --no-fund
npm run check && npm test && npm run build
sudo install -m 644 deploy/lc-game.{socket,service} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now lc-game.socket
sudo systemctl restart lc-game.service
curl -fsSI http://127.0.0.1/
RACE_URL=ws://127.0.0.1/race node tricks-online.mjs
```

更新时先确认房间已空。切换到新的 Git 提交并重新构建后重启服务，进行中的比赛会中断。默认通过 HTTP 和 WS 访问，域名和 TLS 需另行配置。

### 结算与再赛

单人和好友房都在第三次过线后结算。中途过线显示刚完成的圈速，以及与此前最快圈的差值。好友房采用服务端计时，同一模拟步完赛按发车顺序排列。先到的车手离开后仍保留名次，途中离开记为退赛。

单人点击「再跑一次」立即重新倒计时。好友房点击「准备再赛」，仍在线的车手都准备后回到原房号大厅，房主再次发车。车库「成绩册」按赛道保存本浏览器最近 30 次完赛和历史最佳总成绩、单圈，单人与好友房共用个人纪录。清理站点数据会删除这些记录。

本地开发可用 `PORT=5183 npm start`，对应测试也指定同一端口，如 `PORT=5183 npm run laps`。未指定时默认使用 5173。

### 六辆赛车

方向键或点击切换车辆。大黄狗是均衡的柴犬车。豆包 AI 抓地最高，适合熟悉弯道。赤焰号直道极速高，弯前需收油。青竹号起步和碰墙后提速快。夜航鲸靠漂移更快攒瓶。极地狐兼顾高速与抓地，集气较慢。抓地、集气百分比都以大黄狗为基准，极速为平路持续踩油门时的上限，喷射另算。

`node balance.mjs` 用相同驾驶规则比较六车三圈，分别测试只踩油、弯道转向以及漂移配合氮气。`node fleet.mjs` 测试浏览器选车和发车，`node fleet-online.mjs` 用八个客户端核对车辆和加速。

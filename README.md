# 栖光漫游 · Driftlight

[在线体验](https://evil2d.com/cute_cute/) · [湖边木屋](https://evil2d.com/cute_cute/#cabin) · [果冻海](https://evil2d.com/cute_cute/#sea) · [山顶星空](https://evil2d.com/cute_cute/#summit)

在支持 WebGL 2 的浏览器中打开 index.html 即可游玩，无需联网。cute_cute-H5.zip 是发布包，内含独立的 index.html。线上路径为 /cute_cute/，首页另用 /arcade/cute-cute.jpg 作为封面。

点击左上角「栖光漫游」切换四个场景。时间和天气会延续到下个场景。各场景在本次打开期间记住机位，切换时重置转向和缩放。

## 果冻海

直接打开 /cute_cute/#sea 会进入上午 11 点的浅滩。从左上角菜单进入时保留当前时间和天气。「日光」和「夜光」分别切到 11:00 和 21:30 的晴天，并退出随机天气。

- 浅滩可以观察帆船、浪花和夜光潮。小船朝向落日，可关闭船身起伏。右上角波纹按钮可在前方激起涟漪。
- 珊瑚和水母是两个水下机位。可隐藏鱼群，点击右上角气泡按钮放出一串气泡。水下随时间和云量变暗，雨雪只在海面上方显示。
- 打开扬声器能听到海浪、船边水声和风声。水下用低通滤波模拟听感，回到陆地后恢复正常。

## 山顶星空

直接访问 /cute_cute/#summit 会从晴天 21:30 开始。用游戏菜单进入时可以点「晴夜观星」将天气设为晴天、关闭随机天气并跳到 21:30。暂停和流速设置保持不变。

- 营地可看帐篷和篝火全景，帐篷机位可在雨雪中避雨。两处都能开启或熄灭篝火。
- 云海机位面向落日，适合在晚霞时看雪峰。仰望机位适合看银河、月牙和流星。
- 极光开关控制晴夜的光带。晴夜有偶发流星，右上角流星按钮可立即切换到晴夜并触发一阵流星雨。天象为艺术化模拟。
- 环境音默认静音。点扬声器可听到风声、虫鸣、雨声和火声。篝火沿用壁炉录音，随开关和机位调节，帐篷内风声减弱。

## 湖边木屋

- 直接打开 /cute_cute/#cabin 可从木屋开始。摩天轮转速与星湾场景同步。
- 窗边看摩天轮、湖面和烟花，壁炉旁看火光。下雨时可观察玻璃上的雨珠。推开窗会增强风声、水声和雨声。熄火也会关闭炉火声。
- 阳台适合无遮挡看湖景，码头可回望木屋。四个机位都能开关灯。灯、窗、壁炉的状态在本次游玩期间保留。
- 采用固定取景点和可转动的相机。房屋、栈道和林地只在木屋场景显示。天气粒子在屋顶下方避让，雪天有积雪效果。环境音默认静音，点右上角扬声器开启。

## 观景

- 湖岸看全景，栈桥看入口和轮盘，吊舱随摩天轮升降。吊舱机位采用独立内景，在车厢外侧沿轮盘轨迹移动，转动角度有限。
- 拖动环顾，滚轮或双指缩放，双击复位。轻点画面显隐界面，默认闲置约 7 秒自动隐藏。右上角设置可关闭自动隐藏，支持全屏的浏览器会显示全屏按钮。
- 拖动时间轴，或用晨光、晚霞和星夜快捷按钮。窄屏会收起晨光按钮。默认 1× 每 12 分钟过一天，另有 5× 和 20×。时间只在游戏运行时推进，后台和极低帧率时会变慢。
- 时间暂停和轮盘停留相互独立。设置里可切换正常、慢速、停留。正常速度约 82 秒一圈。
- 随机天气会在阴天与晴、雨、雪之间过渡，约每 65 到 110 个模拟秒切换一次。手动选天气后退出随机。屋面和木板会随降雪逐渐变白。
- 晴朗的傍晚和夜间会出现烟花。点烟花图标可主动燃放，点相机保存无界面的 PNG。
- 画质有省电、标准、高清三档，设置保存在当前浏览器中。省电档限制渲染频率并降低倒影分辨率。游戏默认静音。点右上角扬声器可开启或关闭环境音，设置中可调音量。

## 构建

在项目目录运行以下命令。需要 Node.js 18 或更新版本，首次安装需要联网。

```sh
npm ci
npm run build
zip -X cute_cute-H5.zip index.html
```

detail.js 生成木纹、云杉、花叶和旋转体模型，材质在本地生成，使用独立的随机种子。湖岸的花枝只在全景机位显示，远岸树冠使用交叉贴片。山顶草叶通过顶点着色器随风摆动，省电档只绘制一半草叶。船头的罗盘为固定装饰。

果冻海的海面、帆船和潜水场景在 sea.js。山顶模型和天象在 summit.js，首次进入时初始化。木屋模型、窗户与炉火动画在 cabin.js，场景缩略图在 covers。界面在 template.html，三维场景、程序材质和交互逻辑在 vista.js。build.cjs 将依赖和许可信息嵌入网页。本地 design 目录仅用于存放参考稿，不随仓库分发。

修改轮轴高度请查看 hub，吊舱变换在 movePods，车厢近景在 interior，机位在 frame。天空着色器与 cloudMap 控制云层，skyTime 和 palettes 控制时段。water.onBeforeRender 控制倒影更新频率，resize 控制各档分辨率。


## 栈桥与环境音

栈桥视角沿着入口木板路取景。镜头保持水平，垂直移轴保证拱门和支柱竖直。切换机位会复位缩放，双击可随时复位。栈桥前方的引桥只在此机位显示，湖岸视角仍保留原来的水面构图。

ambience.js 使用 Web Audio 播放现有录音。首次点扬声器启用，设置可调节并保存总音量。水声随机位和吊舱高度变化，风声随高度增强，雨天逐渐淡入雨声，晴朗夜间有虫鸣。页面进入后台时会暂停。音频都编译到 index.html 中。

下列音轨取自 [Blanket 的音效库及授权清单](https://github.com/rafaelmardojai/blanket/blob/88127f234de8471d5593dc482e2f2fddf1981045/SOUNDS_LICENSING.md)。本项目对素材进行了截取、高通滤波、音量处理、循环交叉淡化、MP3 转码和动态混音。游戏内可在「观景设置 → 录音来源与许可」查看。

- [rain ambience](https://freesound.org/people/alex36917/sounds/524605/) 由 alex36917 录制，Porrumentzio 编辑，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。
- [Boat](https://freesound.org/people/Falcet/sounds/439365/) 由 Falcet 录制，Porrumentzio 编辑，CC0。
- [Wind](https://freesound.org/people/felix.blume/sounds/217506/) 由 felix.blume 录制，Porrumentzio 编辑，CC0。
- [Crickets Chirping At Night](https://soundbible.com/2083-Crickets-Chirping-At-Night.html) 由 Lisa Redfern 录制，公有领域。

- [Fireplace](https://soundbible.com/1543-Fireplace.html) 由 ezwa 录制，公有领域。游戏中截取并处理为 23 秒的壁炉循环音。
- [oceanwavescrushing.wav](https://freesound.org/people/Luftrum/sounds/48412/) 由 Luftrum 录制，Porrumentzio 编辑，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。游戏中将录音截取为 26 秒循环，并对水下机位做低通滤波。

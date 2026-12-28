import * as T from '../three.module.min.js';
import { createHoTaiClock } from '../hotai-clock.js?v=1228photo';
import { gameClock } from '../world-time.js?v=1224g';

// Five distinct Henan county high-school (淅川一高) classroom templates sharing the authentic
// 48-seat desk/stool matrix while differing clearly in:
// 1. Front & rear mottos (前后标语)
// 2. Left & right blackboard flank boards (黑板两侧内容与排版)
// 3. Rear blackboard newspaper themes & wall decorations (后墙板报/奖状/展板)
// 4. Interior furniture placement & props (图书角/饮水机/绿植/卫生角/储物箱/伞架/讲台旁单人位)

export const CLASSROOM_VARIANTS = [
  {
    id: 0,
    key: 'science-sprint',
    name: '冲刺清北 · 理科实验班',
    frontMotto: '求实踏实   落实诚实',
    rearMotto: '决胜高考 · 每天进步一点点 · 淅川一高',
    subject: {
      name: '数学 · 圆锥曲线与导数',
      accent: '#1f62b5',
      slideTitle: '专题突破：椭圆焦点三角形与导数单调性',
      slideLines: [
        '【典例】已知椭圆 x²/a² + y²/b² = 1 (a > b > 0) 离心率 e = √2/2',
        '过右焦点 F₂ 的直线交椭圆于 A、B 两点，△ABF₁ 周长为 4√2',
        '(1) 求椭圆标准方程；(2) 若 AF₂ = 2 F₂B，求直线 AB 斜率 k。',
        '提示：|AF₁| + |AF₂| = 2a ⇒ a = √2，c = 1，b² = 1',
      ],
      chalkL: ['一、导数单调性', "f(x) = x³ - 3x² - 9x", "f'(x) = 3(x-3)(x+1)", '极大 f(-1)=10', '极小 f(3)=-22'],
      chalkR: ['二、焦点三角形', 'S = b²·tan(θ/2)', '联立 y=k(x-1)', '韦达定理消元', '今晚作业：五三 P48'],
    },
    leftBoard: {
      kind: 'countdown',
      title: '高考倒计时',
      big: '68 天',
      sub: '距全国统一高考',
      footer: '清北目标 · 稳扎稳打',
      lowerTitle: '物理/数学常考公式',
      lowerLines: ['qvB = mv² / R', 'E = hν - W₀', 'S = b² tan(θ/2)', 'sin2α = 2sinαcosα'],
    },
    rightBoard: {
      kind: 'schedule',
      title: '班级课程表 · 夏季作息',
      rows: [
        ['早读', '05:15 语文 / 英语'],
        ['上午', '数学 · 物理 · 化学 · 英语'],
        ['下午', '生物 · 数学 · 专题限时练'],
        ['晚自习', '18:30–22:10 全科答疑'],
      ],
      lowerTitle: '本周值日生表',
      lowerLines: ['一组：擦黑板 · 倒垃圾', '二组：扫地 · 拖地', '三组：整理图书角 · 关灯'],
    },
    rearTheme: { bg: '#213a34', accent: '#f0cb72', title: '理科冲刺专栏 · 错题清零计划', note: '今日事今日毕 · 难题不过夜' },
    props: {
      bookshelf: 'back-right',
      waterDispenser: 'back-right-side',
      homeworkCrate: 'front-podium-right',
      cleaningCorner: 'none',
      plants: 'window-sill',
      umbrellaRack: 'none',
      certWall: false,
      extraSeats: 'none',
      clockWall: 'right',
      bookHeight: 1.25,
    },
  },
  {
    id: 1,
    key: 'humanities-poetry',
    name: '书香文科 · 人文励志班',
    frontMotto: '自主自律   自信自强',
    rearMotto: '腹有诗书气自华 · 笔底生花筑梦行',
    subject: {
      name: '语文 · 议论文思辨与古诗文',
      accent: '#9f3a2e',
      slideTitle: '作文升格：时代青年与守正创新',
      slideLines: [
        '【审题立意】“守正”是根基，“创新”是动力，二者相辅相成。',
        '【素材积累】敦煌研究院樊锦诗、大国工匠、县中求学精神',
        '【名句引用】“周虽旧邦，其命维新。”——《诗经》',
        '【晚自习任务】完成 800 字时评写作并互评批注。',
      ],
      chalkL: ['古诗文默写重点', '《离骚》长太息以掩涕兮', '《赤壁赋》逝者如斯', '《师说》道之所存', '背诵抽查：第3组'],
      chalkR: ['议论文结构', '1. 亮明中心论点', '2. 辩证分析层进', '3. 联系当代青年', '4. 铿锵收束全文'],
    },
    leftBoard: {
      kind: 'pledge',
      title: '班级公约 · 晨读打卡',
      big: '书声琅琅',
      sub: '每日 05:15 准时站立早读',
      footer: '文言实词 · 英语范文日清',
      lowerTitle: '本周背诵清单',
      lowerLines: ['《滕王阁序》全篇', '《琵琶行》名句默写', '英语读后续写金句 20 条', '历史时间轴近代史专题'],
    },
    rightBoard: {
      kind: 'honor',
      title: '模考光荣榜 · 文科标兵',
      rows: [
        ['总分状元', '班级前三 · 稳居年级前列'],
        ['语文之星', '作文范文全年级展示'],
        ['进步先锋', '单月跃升 35 名'],
        ['流动红旗', '文明书香示范班'],
      ],
      lowerTitle: '流动红旗荣誉',
      lowerLines: ['★ 卫生文明先进班集体', '★ 晨读优胜标杆班级'],
    },
    rearTheme: { bg: '#2c3d35', accent: '#f3b778', title: '青春诗行 · 班级文学社专刊', note: '以梦为马 不负韶华 · 淅川一高' },
    props: {
      bookshelf: 'back-left',
      waterDispenser: 'none',
      homeworkCrate: 'none',
      cleaningCorner: 'none',
      plants: 'back-left-corner',
      umbrellaRack: 'front-door-inside',
      certWall: false,
      extraSeats: 'none',
      clockWall: 'left',
      bookHeight: 1.05,
    },
  },
  {
    id: 2,
    key: 'discipline-model',
    name: '勤学笃行 · 模范纪律班',
    frontMotto: '博学审问   慎思笃行',
    rearMotto: '要想自己班级更加出彩，必须坚持“五更”思想！',
    subject: {
      name: '物理 · 带电粒子在磁场中的运动',
      accent: '#0f766e',
      slideTitle: '复合场压轴突破：洛伦兹力与边界圆',
      slideLines: [
        '【解题三步】1. 找圆心（速度垂线交点） 2. 定半径 R = mv/(qB)',
        '3. 求圆心角 α 与运动时间 t = (α / 2π) · T',
        '【易错提醒】洛伦兹力永不做功，只改变粒子速度方向！',
        '【课堂演练】同步练习册 P62 第 4、6 题限时 12 分钟。',
      ],
      chalkL: ['洛伦兹力核心', 'F = qvB (v⊥B)', 'R = mv / (qB)', 'T = 2πm / (qB)', 'T 与速度 v 无关'],
      chalkR: ['磁场边界模型', '直线边界：对称性', '圆形边界：径向进出', '磁聚焦与磁发散', '注意左手定则！'],
    },
    leftBoard: {
      kind: 'quant',
      title: '一周量化考勤评比',
      big: '98.6 分',
      sub: '纪律 · 卫生 · 两操综合评分',
      footer: '小组积分竞赛 · 每周公示',
      lowerTitle: '小组积分榜',
      lowerLines: ['第一组：★★★★☆  96分', '第二组：★★★★★  99分', '第三组：★★★★☆  95分', '第四组：★★★★★  98分'],
    },
    rightBoard: {
      kind: 'five-more',
      title: '淅川一高 · “五更”思想',
      rows: [
        ['目标更高', '志存高远 · 追求卓越'],
        ['管理更严', '令行禁止 · 井然有序'],
        ['落脚更实', '堂清日结 · 精益求精'],
        ['干劲更足', '团结拼搏 · 争创一流'],
      ],
      lowerTitle: '教室安全管理提示',
      lowerLines: ['离室随手关闭电灯与风扇', '多媒体设备课后及时断电'],
    },
    rearTheme: { bg: '#1e3534', accent: '#9ae2c8', title: '模范班级风采 · 习惯成就未来', note: '整齐划一 静心治学' },
    props: {
      bookshelf: 'none',
      waterDispenser: 'front-podium-left',
      homeworkCrate: 'none',
      cleaningCorner: 'back-right',
      plants: 'window-sill',
      umbrellaRack: 'none',
      certWall: true,
      extraSeats: 'none',
      clockWall: 'center-rear',
      bookHeight: 0.92,
    },
  },
  {
    id: 3,
    key: 'hundred-day-oath',
    name: '百日誓师 · 热血拼搏班',
    frontMotto: '拼搏百日   圆梦今夏',
    rearMotto: '乾坤未定 你我皆是黑马 · 淅川一高加油！',
    subject: {
      name: '化学 · 有机合成与氧化还原',
      accent: '#7c3aed',
      slideTitle: '高频推断：官能团转化与同分异构体',
      slideLines: [
        '【转化主线】烯烃 → 醇 → 醛 → 羧酸 → 酯（注意反应条件！）',
        '【检验口诀】醛基银镜 / 酚羟基显紫 / 羧基遇碳酸氢钠冒泡',
        '【配平法则】化合价升降守恒 + 电荷守恒 + 原子守恒',
        '【周测预告】本周五晚自习进行理综全真模拟限时训练。',
      ],
      chalkL: ['氧化还原配平', '升失氧 · 降得还', '2MnO₄⁻+5H₂O₂+6H⁺', '= 2Mn²⁺+5O₂↑+8H₂O', '离子共存易错点'],
      chalkR: ['有机反应条件', '取代：光照 / FeBr₃', '消去：NaOH 醇溶液 △', '酯化：浓 H₂SO₄ △', '水解：稀酸或碱液'],
    },
    leftBoard: {
      kind: 'oath',
      title: '百日誓师 · 梦想墙',
      big: '清北可期',
      sub: '全班签名明志 · 破釜沉舟',
      footer: '拼一个春夏秋冬 · 赢一生无怨无悔',
      lowerTitle: '目标大学心愿签',
      lowerLines: ['✦ 清华大学 · 北京大学', '✦ 复旦 · 上交 · 浙大', '✦ 武汉大学 · 华中科大', '✦ 郑州大学 · 冲刺 985'],
    },
    rightBoard: {
      kind: 'ranking',
      title: '月考龙虎榜 · 进步之星',
      rows: [
        ['巅峰领跑', '年级前 20 名占 4 席'],
        ['单科王牌', '理综 275+ 突破新高'],
        ['黑马飞跃', '十余位同学跃升 50 名+'],
        ['冲刺口号', '分秒必争 · 绝不放弃'],
      ],
      lowerTitle: '温湿度与考场时钟',
      lowerLines: ['室温 24°C · 保持清爽专注', '距下次联考：12 天'],
    },
    rearTheme: { bg: '#4b1a1b', accent: '#ffd978', title: '百日誓师战报 · 热血青春不留遗憾', note: '狭路相逢勇者胜 · 2026 必胜' },
    props: {
      bookshelf: 'none',
      waterDispenser: 'back-left',
      homeworkCrate: 'back-left-stack',
      cleaningCorner: 'none',
      plants: 'none',
      umbrellaRack: 'none',
      certWall: true,
      extraSeats: 'front-pair', // Two extra front seats flanking the podium!
      clockWall: 'right',
      bookHeight: 1.38,
    },
  },
  {
    id: 4,
    key: 'quiet-study',
    name: '静心自习 · 清新自修班',
    frontMotto: '宁静致远   厚积薄发',
    rearMotto: '星光不问赶路人 · 时光不负有心人',
    subject: {
      name: '英语 · 阅读理解与长难句精析',
      accent: '#b45309',
      slideTitle: 'Reading & Writing: High-Frequency Structures',
      slideLines: [
        'Faced with pressure, taking a walk beside the lake clears minds.',
        '【语法要点】过去分词作状语 + find it + adj. + to do 形式宾语',
        '【续写高频动作】glanced at / beamed with joy / took a deep breath',
        '【晚间打卡】Unit 5–8 核心词组默写 + 1 篇七选五限时 7 分钟。',
      ],
      chalkL: ['非谓语三步法', '1. 找逻辑主语', '2. 判主被动关系', 'doing 主动/进行', 'done 被动/完成'],
      chalkR: ['今日自习作业', '语文：文言翻译 2 篇', '数学：导数大题 3 道', '英语：完形+阅读 2 篇', '请保持绝对安静！'],
    },
    leftBoard: {
      kind: 'study',
      title: '静音自习 · 错题反思栏',
      big: '静 · 思',
      sub: '入室即静 · 入座即学',
      footer: '高效 40 分钟 · 零抬头零交谈',
      lowerTitle: '英语每日 5 词',
      lowerLines: ['address v. 处理；演讲', 'digest v. 领会；消化', 'observe v. 遵守；观察', 'cherish v. 珍视青春'],
    },
    rightBoard: {
      kind: 'homework',
      title: '班委分工 · 班主任寄语',
      rows: [
        ['班主任寄语', '稳住节奏，相信每一次积累'],
        ['学习委员', '晚间收齐各科限时练'],
        ['纪律委员', '维护自习安静氛围'],
        ['生活委员', '每日开窗通风消毒'],
      ],
      lowerTitle: '今日各科作业清单',
      lowerLines: ['数：导数卷 B 面', '英：阅读理解 3 篇', '理/政：专题笔记整理'],
    },
    rearTheme: { bg: '#203b38', accent: '#b7e8c4', title: '静思自修角 · 慢下来把每道题弄懂', note: '沉心静气 水滴石穿 · 淅川一高' },
    props: {
      bookshelf: 'back-left',
      waterDispenser: 'none',
      homeworkCrate: 'back-right-bins',
      cleaningCorner: 'back-right-edge',
      plants: 'back-left-tall',
      umbrellaRack: 'none',
      certWall: false,
      extraSeats: 'front-wall', // Sideways single seat near front door!
      clockWall: 'left',
      bookHeight: 1.12,
    },
  },
];

function makeCanvasTex(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function paintBanner(text, bgColor, fgColor, borderColor) {
  return makeCanvasTex(1024, 150, (ctx, w, h) => {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = fgColor;
    ctx.font = '800 52px "PingFang SC", "STSong", "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w * 0.5, h * 0.52);
  });
}

function paintBlackboard(spec) {
  return makeCanvasTex(1536, 460, (ctx, w, h) => {
    // Matte dark green slate base
    ctx.fillStyle = '#1f3b35';
    ctx.fillRect(0, 0, w, h);
    // Subtle chalk dust smudges
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fillRect(36, 36, 430, h - 72);
    ctx.fillRect(w - 466, 36, 430, h - 72);

    // Left chalk writing
    ctx.fillStyle = '#f2efe4';
    ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    spec.chalkL.forEach((line, i) => {
      ctx.fillStyle = i === 0 ? '#ffe49e' : 'rgba(244,242,235,0.92)';
      ctx.font = i === 0 ? '700 28px "PingFang SC",sans-serif' : '500 23px "PingFang SC",sans-serif';
      ctx.fillText(line, 44, 72 + i * 64);
    });

    // Right chalk writing
    spec.chalkR.forEach((line, i) => {
      ctx.fillStyle = i === 0 ? '#ffe49e' : 'rgba(244,242,235,0.92)';
      ctx.font = i === 0 ? '700 28px "PingFang SC",sans-serif' : '500 23px "PingFang SC",sans-serif';
      ctx.fillText(line, w - 456, 72 + i * 64);
    });

    // Center HD electronic whiteboard / multimedia panel
    const ex = 496, ey = 26, ew = 544, eh = h - 52;
    ctx.fillStyle = '#1b2026';
    ctx.fillRect(ex - 8, ey - 8, ew + 16, eh + 16);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(ex, ey, ew, eh);
    // Header ribbon
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ex, ey, ew, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "PingFang SC",sans-serif';
    ctx.fillText(spec.name, ex + 18, ey + 35);
    // Slide title
    ctx.fillStyle = '#142334';
    ctx.font = '700 22px "PingFang SC",sans-serif';
    ctx.fillText(spec.slideTitle, ex + 18, ey + 92);
    // Divider
    ctx.fillStyle = 'rgba(20,35,52,0.14)';
    ctx.fillRect(ex + 18, ey + 108, ew - 36, 2);
    // Slide body
    ctx.fillStyle = '#243447';
    ctx.font = '500 18.5px "PingFang SC",sans-serif';
    spec.slideLines.forEach((ln, idx) => {
      ctx.fillText(ln, ex + 18, ey + 146 + idx * 54);
    });
    // Bottom status strip
    ctx.fillStyle = '#eef2f6';
    ctx.fillRect(ex, ey + eh - 34, ew, 34);
    ctx.fillStyle = '#5a6b7c';
    ctx.font = '500 14px "PingFang SC",sans-serif';
    ctx.fillText('淅川一高 · 智慧电子白板课件', ex + 18, ey + eh - 12);
  });
}

function paintSideBoard(cfg, isLeft) {
  return makeCanvasTex(512, 768, (ctx, w, h) => {
    const isRed = cfg.kind === 'countdown' || cfg.kind === 'oath' || cfg.kind === 'honor' || cfg.kind === 'ranking';
    ctx.fillStyle = isRed ? '#fbf5ee' : '#f4f7f5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isRed ? '#9e2624' : '#2f5d56';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Top banner
    ctx.fillStyle = isRed ? '#a81e1d' : '#26534c';
    ctx.fillRect(16, 16, w - 32, 96);
    ctx.fillStyle = '#fff5dc';
    ctx.font = '800 32px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.title, w * 0.5, 64);

    if (isLeft) {
      // Hero card (countdown / pledge / score / oath / quiet study)
      ctx.fillStyle = isRed ? '#fff0e6' : '#e6f0ec';
      ctx.fillRect(36, 138, w - 72, 230);
      ctx.strokeStyle = isRed ? '#d47c4a' : '#588c82';
      ctx.lineWidth = 3;
      ctx.strokeRect(36, 138, w - 72, 230);

      ctx.fillStyle = isRed ? '#b81d1c' : '#1b4b43';
      ctx.font = '800 72px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(cfg.big, w * 0.5, 224);

      ctx.fillStyle = '#334150';
      ctx.font = '600 23px "PingFang SC",sans-serif';
      ctx.fillText(cfg.sub, w * 0.5, 304);

      ctx.fillStyle = isRed ? '#8f2c22' : '#2f5f56';
      ctx.font = '600 20px "PingFang SC",sans-serif';
      ctx.fillText(cfg.footer, w * 0.5, 344);
    } else {
      // Structured 4-row table (schedule / honor / five-more / ranking / homework)
      ctx.textAlign = 'left';
      (cfg.rows || []).forEach(([k, val], idx) => {
        const y = 140 + idx * 62;
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(0,0,0,0.01)';
        ctx.fillRect(34, y, w - 68, 52);
        ctx.fillStyle = isRed ? '#9e2322' : '#1f4f48';
        ctx.font = '700 21px "PingFang SC",sans-serif';
        ctx.fillText(k, 46, y + 27);
        ctx.fillStyle = '#25313e';
        ctx.font = '500 19px "PingFang SC",sans-serif';
        ctx.fillText(val, 168, y + 27);
      });
    }

    // Lower section
    ctx.fillStyle = isRed ? '#9e2624' : '#2d5c54';
    ctx.fillRect(34, 412, w - 68, 44);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '700 22px "PingFang SC",sans-serif';
    ctx.fillText(cfg.lowerTitle || '', w * 0.5, 434);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#263440';
    ctx.font = '500 22px "PingFang SC",sans-serif';
    (cfg.lowerLines || []).forEach((ln, idx) => {
      ctx.fillText(ln, 44, 502 + idx * 54);
    });
  });
}

function paintRearBoard(theme) {
  return makeCanvasTex(1024, 340, (ctx, w, h) => {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = theme.accent;
    ctx.font = '800 40px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(theme.title, w * 0.5, 92);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(80, 142);
    ctx.lineTo(w - 80, 142);
    ctx.stroke();

    ctx.fillStyle = '#f5f2e8';
    ctx.font = '600 28px "PingFang SC",sans-serif';
    ctx.fillText(theme.note, w * 0.5, 206);

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '500 20px "PingFang SC",sans-serif';
    ctx.fillText('黑板报值日小组 · 淅川一高班级文化园地', w * 0.5, 276);
  });
}

function paintWallClock() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f7f6f1';
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38424a';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#222830';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.arc(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96, i % 3 === 0 ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#1e242b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128, 62); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(176, 144); ctx.stroke();
  });
}

// Build a complete, playable, isolated 3D classroom scene for one of the 5 variants.
// Coordinate system:
//   X: [-4.7, +4.7] (width = 9.4m; +X = corridor wall with front/rear doors, -X = window wall)
//   Z: [-5.6, +5.6] (depth = 11.2m; -Z = front blackboard & podium, +Z = rear wall)
//   Y: [0, 3.28]    (floor = 0, raised podium = 0.18, ceiling = 3.28)
export function buildClassroomVariant({ variantIndex = 0, roomTitle = '高三(1)班', onReady } = {}) {
  const idx = ((variantIndex % CLASSROOM_VARIANTS.length) + CLASSROOM_VARIANTS.length) % CLASSROOM_VARIANTS.length;
  const spec = CLASSROOM_VARIANTS[idx];

  const scene = new T.Scene();
  scene.background = new T.Color(0xc8dae6);
  const disposables = [];
  const obstacles = [];

  const W = 9.4, D = 11.2, H = 3.28;
  const halfW = W / 2, halfD = D / 2;

  // Bright, clean classroom lighting
  scene.add(new T.HemisphereLight(0xfcfaf2, 0xb7c2c4, 1.55));
  const sun = new T.DirectionalLight(0xfff6e5, 1.35);
  sun.position.set(-7, 5.2, 1.8);
  scene.add(sun);
  const fill = new T.PointLight(0xfff6e0, 0.8, 16, 1.4);
  fill.position.set(0.4, 2.85, 0);
  scene.add(fill);

  const track = (x) => { disposables.push(x); return x; };
  const matCache = new Map();
  const stdMat = (color, roughness = 0.78, metalness = 0.05) => {
    const k = `${color}_${roughness}_${metalness}`;
    if (!matCache.has(k)) {
      matCache.set(k, track(new T.MeshStandardMaterial({ color, roughness, metalness })));
    }
    return matCache.get(k);
  };
  const addBox = (w, h, d, x, y, z, color, r = 0.78, m = 0.05) => {
    const geo = track(new T.BoxGeometry(w, h, d));
    const mesh = new T.Mesh(geo, stdMat(color, r, m));
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };
  const addTexPlane = (w, h, x, y, z, rotY, tex, emissive = 0) => {
    track(tex);
    const geo = track(new T.PlaneGeometry(w, h));
    const mat = track(new T.MeshStandardMaterial({
      map: tex,
      roughness: emissive ? 0.45 : 0.72,
      metalness: 0.02,
      emissive: emissive ? 0xffffff : 0x000000,
      emissiveMap: emissive ? tex : null,
      emissiveIntensity: emissive,
    }));
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);
    return mesh;
  };

  // 1. Terrazzo floor tiles & ceiling
  const floorTex = track(makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#cfcfc7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(90,96,94,0.22)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(i * 128, 0); ctx.lineTo(i * 128, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * 128); ctx.lineTo(w, i * 128); ctx.stroke();
    }
    for (let k = 0; k < 600; k++) {
      ctx.fillStyle = k % 3 === 0 ? 'rgba(130,136,132,0.22)' : 'rgba(255,255,255,0.25)';
      ctx.fillRect((k * 73) % w, (k * 131) % h, 3, 3);
    }
  }));
  floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping;
  floorTex.repeat.set(4.5, 5.5);
  const floor = new T.Mesh(
    track(new T.PlaneGeometry(W, D)),
    track(new T.MeshStandardMaterial({ map: floorTex, roughness: 0.56, metalness: 0.04 })),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  addBox(W, 0.14, D, 0, H + 0.07, 0, 0xf2f0e8, 0.9);

  // 2. Perimeter walls + sage-green dado + dark skirting
  // Front wall (-Z), Rear wall (+Z), Corridor wall (+X), Window wall (-X)
  addBox(W, H, 0.16, 0, H / 2, -halfD - 0.08, 0xf3f1e9, 0.88);
  addBox(W, 1.06, 0.02, 0, 0.53, -halfD + 0.01, 0xb8cfca, 0.72);
  addBox(W, H, 0.16, 0, H / 2, halfD + 0.08, 0xf3f1e9, 0.88);
  addBox(W, 1.06, 0.02, 0, 0.53, halfD - 0.01, 0xb8cfca, 0.72);
  addBox(0.16, H, D, halfW + 0.08, H / 2, 0, 0xf3f1e9, 0.88);
  addBox(0.02, 1.06, D, halfW - 0.01, 0.53, 0, 0xb8cfca, 0.72);

  // Left window wall (-X) with 3 sunlit bay windows & pale blue curtains
  addBox(0.18, 0.96, D, -halfW - 0.09, 0.48, 0, 0xb6ccc5, 0.78);
  addBox(0.18, 0.62, D, -halfW - 0.09, H - 0.31, 0, 0xf3f1e9, 0.88);
  for (const wz of [-halfD, -1.85, 1.85, halfD]) {
    addBox(0.24, H, 0.34, -halfW - 0.04, H / 2, wz, 0xeae8df, 0.85);
  }
  const glassMat = track(new T.MeshStandardMaterial({
    color: 0xd9eef8,
    emissive: 0xcbe4f4,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.1,
  }));
  const glass = new T.Mesh(track(new T.PlaneGeometry(D - 0.4, 1.72)), glassMat);
  glass.position.set(-halfW - 0.02, 1.82, 0);
  glass.rotation.y = Math.PI / 2;
  scene.add(glass);
  for (const cz of [-3.4, -0.1, 3.4]) {
    addBox(0.14, 1.82, 0.42, -halfW + 0.09, 1.84, cz, 0x6c88a4, 0.82);
  }
  // Window sill ledge
  addBox(0.26, 0.06, D - 0.2, -halfW + 0.07, 0.96, 0, 0xe0ded6, 0.65);

  // Corridor side doors (+X wall: front door z=-4.1, rear door z=+4.1) + high transom windows
  for (const dz of [-4.1, 4.1]) {
    addBox(0.07, 2.24, 1.06, halfW - 0.03, 1.12, dz, 0xb6854d, 0.68);
    addBox(0.09, 0.86, 0.34, halfW - 0.04, 1.56, dz, 0x62808b, 0.25, 0.1);
    addBox(0.09, 0.06, 1.16, halfW - 0.03, 2.26, dz, 0x424f53, 0.55);
  }
  // Glowing subtle exit ring on floor inside front door so player knows where to return
  const exitRingGeo = track(new T.RingGeometry(0.36, 0.52, 32));
  const exitRingMat = track(new T.MeshBasicMaterial({
    color: 0xdec48d,
    transparent: true,
    opacity: 0.72,
    side: T.DoubleSide,
  }));
  const exitRing = new T.Mesh(exitRingGeo, exitRingMat);
  exitRing.rotation.x = -Math.PI / 2;
  exitRing.position.set(halfW - 0.78, 0.018, 4.1);
  scene.add(exitRing);

  // Ceiling fluorescent light tubes (3 x 3) + 2 authentic white 4-blade ceiling fans (Photos 8, 10, 12)
  for (const lx of [-2.8, 0, 2.8]) {
    for (const lz of [-3.2, 0, 3.2]) {
      addBox(0.16, 0.06, 1.24, lx, H - 0.05, lz, 0x6f777a, 0.5, 0.3);
      const tube = new T.Mesh(
        track(new T.BoxGeometry(0.1, 0.025, 1.18)),
        track(new T.MeshBasicMaterial({ color: 0xfffdf0 })),
      );
      tube.position.set(lx, H - 0.09, lz);
      scene.add(tube);
    }
  }
  const fanMat = stdMat(0xebede9, 0.45, 0.22);
  for (const fx of [-1.85, 1.85]) {
    const stem = new T.Mesh(track(new T.CylinderGeometry(0.022, 0.022, 0.34, 8)), fanMat);
    stem.position.set(fx, H - 0.17, -0.35);
    scene.add(stem);
    const hub = new T.Mesh(track(new T.CylinderGeometry(0.11, 0.11, 0.07, 12)), fanMat);
    hub.position.set(fx, H - 0.35, -0.35);
    scene.add(hub);
    for (let b = 0; b < 4; b++) {
      const ang = (b * Math.PI) / 2 + 0.35;
      const blade = new T.Mesh(track(new T.BoxGeometry(0.54, 0.014, 0.11)), fanMat);
      blade.position.set(fx + Math.cos(ang) * 0.34, H - 0.35, -0.35 + Math.sin(ang) * 0.34);
      blade.rotation.y = -ang;
      scene.add(blade);
    }
  }
  // Photo 13: Vertical steel safety-wire window mesh + stacked window-sill books & small desk globe
  for (let wz = -halfD + 0.45; wz <= halfD - 0.45; wz += 0.28) {
    addBox(0.008, 1.72, 0.008, -halfW + 0.02, 1.82, wz, 0x7b838a, 0.4, 0.6);
  }
  for (let k = 0; k < 10; k++) {
    addBox(0.20, 0.09 + (k % 3) * 0.04, 0.28, -halfW + 0.10, 1.03 + (k % 3) * 0.02, -3.5 + k * 0.72, [0x4c6e8c, 0xd8a356, 0x708f78, 0xb24a3c][k % 4], 0.8);
  }
  const globe = new T.Mesh(track(new T.SphereGeometry(0.10, 14, 12)), stdMat(0x2d86c4, 0.42));
  globe.position.set(-halfW + 0.12, 1.12, -0.65);
  scene.add(globe);

  // 3. Raised concrete podium (dais), teacher oak lectern, blackboard + HD electronic whiteboard
  addBox(5.6, 0.18, 1.48, 0, 0.09, -halfD + 0.74, 0xbfbeb6, 0.74);
  addBox(1.88, 0.86, 0.68, 0, 0.18 + 0.43, -halfD + 1.22, 0x97633a, 0.65);
  addBox(2.02, 0.04, 0.78, 0, 0.18 + 0.88, -halfD + 1.22, 0xd8a356, 0.52);
  obstacles.push([-1.18, 1.18, -halfD + 0.72, -halfD + 1.72]);

  // Front blackboard + center HD electronic whiteboard
  addBox(5.48, 1.56, 0.08, 0, 1.74, -halfD + 0.05, 0x3b4444, 0.6);
  addTexPlane(5.32, 1.42, 0, 1.74, -halfD + 0.10, 0, paintBlackboard(spec.subject), 0.14);

  // Front motto banner above blackboard (DISTINCT per variant!) + centered live HoTai LED calendar (Photo 5!)
  const frontRed = idx === 3 || idx === 0;
  addTexPlane(
    5.1,
    0.52,
    0,
    2.84,
    -halfD + 0.06,
    0,
    paintBanner(spec.frontMotto, frontRed ? '#a81c1c' : '#254f48', '#ffebad', '#e6c16c'),
  );
  const hotaiClock = createHoTaiClock(T, {
    width: 0.84,
    height: 0.54,
    depth: 0.036,
    year: 2026,
    month: 6,
    day: 8,
    countdownDays: 0,
  });
  hotaiClock.group.position.set(0, 2.84, -halfD + 0.095);
  scene.add(hotaiClock.group);
  hotaiClock.sync(gameClock(), 'day');

  // Left & Right blackboard flank boards (DISTINCT content & visual layout per variant!)
  addBox(1.62, 2.02, 0.05, -3.68, 1.74, -halfD + 0.04, 0x5c4632, 0.65);
  addTexPlane(1.52, 1.92, -3.68, 1.74, -halfD + 0.075, 0, paintSideBoard(spec.leftBoard, true));

  addBox(1.62, 2.02, 0.05, 3.68, 1.74, -halfD + 0.04, 0x5c4632, 0.65);
  addTexPlane(1.52, 1.92, 3.68, 1.74, -halfD + 0.075, 0, paintSideBoard(spec.rightBoard, false));

  // Rear motto banner + Rear themed blackboard newspaper (DISTINCT per variant!)
  addTexPlane(
    6.4,
    0.50,
    0,
    2.82,
    halfD - 0.06,
    Math.PI,
    paintBanner(spec.rearMotto, idx === 3 ? '#9f1a1b' : '#a82323', '#ffefc0', '#f0cb6f'),
  );
  addBox(4.3, 1.42, 0.06, 0, 1.74, halfD - 0.04, 0x454c4a, 0.65);
  addTexPlane(4.16, 1.30, 0, 1.74, halfD - 0.08, Math.PI, paintRearBoard(spec.rearTheme));

  // 4. Shared core 48-seat student desk & stool layout (4 dual-desk columns x 6 rows)
  const bookPalette = [0x4c6e8c, 0xb24a3c, 0xdfb46c, 0x708f78, 0xeeeae0, 0x64557a, 0x3c6c78, 0xc96b4b];
  const deskGeoTop = track(new T.BoxGeometry(0.68, 0.032, 0.42));
  const deskGeoShelf = track(new T.BoxGeometry(0.64, 0.20, 0.36));
  const legGeo = track(new T.BoxGeometry(0.035, 0.72, 0.38));
  const stoolGeo = track(new T.BoxGeometry(0.36, 0.038, 0.26));
  const stoolLegGeo = track(new T.BoxGeometry(0.30, 0.39, 0.20));
  const bookGeo = track(new T.BoxGeometry(0.22, 0.055, 0.16));

  const oakMat = stdMat(0xd8a356, 0.62);
  const ironMat = stdMat(0x636e70, 0.45, 0.42);
  const shelfMat = stdMat(0x4b5659, 0.62, 0.25);

  const deskCoords = [];
  const colGroups = [-3.15, -1.05, 1.05, 3.15];
  for (let row = 0; row < 6; row++) {
    const z = -2.85 + row * 1.12;
    for (const gx of colGroups) {
      for (const side of [-0.36, 0.36]) {
        deskCoords.push([gx + side, z, row, gx]);
      }
    }
    // Group collision boxes per 2-desk pair so aisles stay cleanly walkable
    for (const gx of colGroups) {
      obstacles.push([gx - 0.86, gx + 0.86, z - 0.32, z + 0.64]);
    }
  }

  // Optional variant-specific extra seats near podium!
  if (spec.props.extraSeats === 'front-pair') {
    deskCoords.push([-2.45, -3.95, 9, -2.45], [2.45, -3.95, 9, 2.45]);
    obstacles.push([-2.92, -1.98, -4.30, -3.32], [1.98, 2.92, -4.30, -3.32]);
  } else if (spec.props.extraSeats === 'front-wall') {
    deskCoords.push([3.55, -3.65, 9, 3.55]);
    obstacles.push([3.08, 4.02, -4.02, -3.02]);
  }

  const N = deskCoords.length;
  const tops = new T.InstancedMesh(deskGeoTop, oakMat, N);
  const shelves = new T.InstancedMesh(deskGeoShelf, shelfMat, N);
  const legsL = new T.InstancedMesh(legGeo, ironMat, N);
  const legsR = new T.InstancedMesh(legGeo, ironMat, N);
  const stools = new T.InstancedMesh(stoolGeo, oakMat, N);
  const sLegs = new T.InstancedMesh(stoolLegGeo, ironMat, N);
  const dummy = new T.Object3D();

  const bookMatrices = [];
  const bookColors = [];
  deskCoords.forEach(([x, z], i) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(x, 0.74, z); dummy.updateMatrix(); tops.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 0.61, z); dummy.updateMatrix(); shelves.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x - 0.31, 0.36, z); dummy.updateMatrix(); legsL.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x + 0.31, 0.36, z); dummy.updateMatrix(); legsR.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 0.41, z + 0.44); dummy.updateMatrix(); stools.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 0.20, z + 0.44); dummy.updateMatrix(); sLegs.setMatrixAt(i, dummy.matrix);

    // Gaokao book stacks on each desk (height scaled by variant!)
    const stacks = 1 + ((i + idx) % 2);
    for (let s = 0; s < stacks; s++) {
      const cnt = Math.max(2, Math.round((2 + ((i * 5 + s * 3 + idx) % 4)) * spec.props.bookHeight));
      const bx = x + (s === 0 ? -0.17 : 0.16);
      const bz = z - 0.08;
      for (let b = 0; b < cnt; b++) {
        dummy.position.set(bx + ((b % 2) - 0.5) * 0.015, 0.785 + b * 0.056, bz);
        dummy.rotation.set(0, ((i + b) % 5 - 2) * 0.06, 0);
        dummy.scale.set(0.92 + ((b + i) % 3) * 0.08, 1, 0.94 + ((b * 2 + idx) % 3) * 0.06);
        dummy.updateMatrix();
        bookMatrices.push(dummy.matrix.clone());
        bookColors.push(new T.Color(bookPalette[(i * 3 + b + idx) % bookPalette.length]));
      }
    }
  });
  scene.add(tops, shelves, legsL, legsR, stools, sLegs);

  if (bookMatrices.length) {
    const books = new T.InstancedMesh(bookGeo, track(new T.MeshStandardMaterial({ roughness: 0.84 })), bookMatrices.length);
    bookMatrices.forEach((m, i) => { books.setMatrixAt(i, m); books.setColorAt(i, bookColors[i]); });
    scene.add(books);
  }

  // Photos 6, 8, 10, 12: Cluttered exam papers, soft-pack tissue boxes, pen cups, stool cushions & stray floor sheets (NO water cups!)
  const paperGeo = track(new T.BoxGeometry(0.29, 0.004, 0.21));
  const tissueGeo = track(new T.BoxGeometry(0.15, 0.055, 0.095));
  const cushionGeo = track(new T.BoxGeometry(0.32, 0.022, 0.23));
  const paperMats = [], tissueMats = [], cushionMats = [];
  const tissueColors = [0x63b55a, 0x4e99d4, 0xe8d9b8];
  deskCoords.forEach(([x, z], i) => {
    // Open exam sheet / worksheet on most desks
    if ((i + idx) % 5 !== 0) {
      dummy.position.set(x + ((i % 3) - 1) * 0.05, 0.761, z + 0.04);
      dummy.rotation.set(0, ((i * 7 + idx) % 7 - 3) * 0.08, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      paperMats.push(dummy.matrix.clone());
    }
    // Soft-pack tissue box on ~25% of desks
    if ((i * 3 + idx) % 4 === 0) {
      dummy.position.set(x - 0.19, 0.785, z + 0.09);
      dummy.rotation.set(0, ((i % 5) - 2) * 0.14, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tissueMats.push([dummy.matrix.clone(), tissueColors[(i + idx) % tissueColors.length]]);
    }
    // Grey fabric cushion on ~33% of stools
    if ((i + idx) % 3 === 0) {
      dummy.position.set(x, 0.438, z + 0.44);
      dummy.rotation.set(0, ((i % 3) - 1) * 0.06, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cushionMats.push(dummy.matrix.clone());
    }
  });
  if (paperMats.length) {
    const pm = new T.InstancedMesh(paperGeo, stdMat(0xfaf7ee, 0.90), paperMats.length);
    paperMats.forEach((m, i) => pm.setMatrixAt(i, m));
    scene.add(pm);
  }
  if (tissueMats.length) {
    const tm = new T.InstancedMesh(tissueGeo, track(new T.MeshStandardMaterial({ roughness: 0.72 })), tissueMats.length);
    tissueMats.forEach(([m, col], i) => { tm.setMatrixAt(i, m); tm.setColorAt(i, new T.Color(col)); });
    scene.add(tm);
  }
  if (cushionMats.length) {
    const cm = new T.InstancedMesh(cushionGeo, stdMat(0x6c737c, 0.88), cushionMats.length);
    cushionMats.forEach((m, i) => cm.setMatrixAt(i, m));
    scene.add(cm);
  }

  // Photo 6 & 11: Rear-wall pinned white exam/notice sheets, China map, row of 7 blue water jugs, stainless electric boiler & cylindrical tower AC!
  const mapTex = track(makeCanvasTex(384, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f4efe2'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9aa8b2'; ctx.lineWidth = 5; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#e8c4b4';
    ctx.beginPath(); ctx.ellipse(w * 0.52, h * 0.52, w * 0.32, h * 0.28, -0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c4b44'; ctx.font = '700 22px "PingFang SC", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('中 国 地 图', w * 0.5, 34);
  }));
  addTexPlane(1.18, 0.80, 3.05, 2.52, halfD - 0.055, Math.PI, mapTex);
  for (let s = 0; s < 6; s++) {
    addBox(0.26, 0.34, 0.008, -1.35 + s * 0.54, 1.98, halfD - 0.09, 0xf7f5ef, 0.9);
  }
  // Row of 7 wrapped 18.9L blue purified water jugs + stainless electric boiler near back door (+X rear corner, Photo 11!)
  const jugMat = track(new T.MeshStandardMaterial({ color: 0x5baad6, transparent: true, opacity: 0.78, roughness: 0.18 }));
  const capMat = stdMat(0x2b6ba8, 0.45);
  const boilerMat = stdMat(0xd2d7dc, 0.24, 0.78);
  const jugGeo = track(new T.CylinderGeometry(0.135, 0.135, 0.42, 12));
  const neckGeo = track(new T.CylinderGeometry(0.042, 0.068, 0.08, 10));
  for (let j = 0; j < 7; j++) {
    const jx = 0.25 + j * 0.34;
    const jug = new T.Mesh(jugGeo, jugMat);
    jug.position.set(jx, 0.21, halfD - 0.28);
    scene.add(jug);
    const neck = new T.Mesh(neckGeo, capMat);
    neck.position.set(jx, 0.45, halfD - 0.28);
    scene.add(neck);
  }
  // Stainless steel electric hot-water boiler on table right beside back door
  addBox(0.42, 0.68, 0.42, halfW - 0.32, 0.34, halfD - 0.98, 0xc99652, 0.68);
  const boiler = new T.Mesh(track(new T.CylinderGeometry(0.16, 0.16, 0.54, 16)), boilerMat);
  boiler.position.set(halfW - 0.32, 0.95, halfD - 0.98);
  scene.add(boiler);
  // White cylindrical tower AC unit in variants 1, 3, 4 (Photo 11) vs classic square cabinet AC in variants 0, 2!
  const acX = -halfW + 0.44, acZ = halfD - 0.42;
  if (idx === 1 || idx === 3 || idx === 4) {
    const cyl = new T.Mesh(track(new T.CylinderGeometry(0.19, 0.20, 1.78, 18)), stdMat(0xf0f1ee, 0.42, 0.12));
    cyl.position.set(acX, 0.89, acZ);
    scene.add(cyl);
    addBox(0.12, 0.88, 0.04, acX, 1.18, acZ - 0.19, 0x353a40, 0.5);
  } else {
    addBox(0.50, 1.74, 0.32, acX, 0.87, acZ, 0xf0f1ee, 0.45);
    addBox(0.42, 0.36, 0.03, acX, 1.44, acZ - 0.165, 0x353a40, 0.5);
  }
  obstacles.push([acX - 0.32, acX + 0.32, acZ - 0.32, acZ + 0.32]);

  // 5. VARIANT-SPECIFIC INTERIOR PROPS & POSITIONS (摆放的位置和内容各不相同)
  const p = spec.props;

  // 5a. Classroom Bookshelf / Reading Corner (图书角)
  if (p.bookshelf !== 'none') {
    const bx = p.bookshelf === 'back-right' ? 3.25 : -3.55;
    const bz = halfD - 0.34;
    addBox(1.42, 1.56, 0.36, bx, 0.78, bz, 0xb9854a, 0.68);
    for (let lv = 0; lv < 4; lv++) {
      addBox(1.32, 0.03, 0.32, bx, 0.24 + lv * 0.36, bz - 0.02, 0x996b38, 0.65);
      for (let k = 0; k < 10; k++) {
        addBox(0.09, 0.24, 0.20, bx - 0.56 + k * 0.125, 0.38 + lv * 0.36, bz - 0.04, bookPalette[(lv * 7 + k + idx) % bookPalette.length], 0.8);
      }
    }
    obstacles.push([bx - 0.82, bx + 0.82, bz - 0.35, bz + 0.35]);
  }

  // 5b. Water Dispenser (饮水机)
  if (p.waterDispenser !== 'none') {
    const [wx, wz] =
      p.waterDispenser === 'back-right-side' ? [4.22, halfD - 0.42]
      : p.waterDispenser === 'front-podium-left' ? [-4.12, -halfD + 0.56]
      : [-4.15, halfD - 0.44];
    addBox(0.38, 0.96, 0.38, wx, 0.48, wz, 0xf2f4f6, 0.42);
    const jug = new T.Mesh(
      track(new T.CylinderGeometry(0.14, 0.14, 0.44, 16)),
      track(new T.MeshStandardMaterial({ color: 0x73bfe0, transparent: true, opacity: 0.76, roughness: 0.18 })),
    );
    jug.position.set(wx, 1.18, wz);
    scene.add(jug);
    obstacles.push([wx - 0.34, wx + 0.34, wz - 0.34, wz + 0.34]);
  }

  // 5c. Cleaning Tool Corner (卫生工具角: mops, brooms, red bucket, trash bins)
  if (p.cleaningCorner !== 'none') {
    const cx = p.cleaningCorner === 'back-right' ? 3.55 : 4.18;
    const cz = halfD - 0.34;
    // Mop & broom handles leaning against rear wall
    for (let k = 0; k < 4; k++) {
      const pole = new T.Mesh(track(new T.CylinderGeometry(0.016, 0.016, 1.28, 8)), stdMat(k % 2 ? 0xc29356 : 0x5c7c99, 0.55));
      pole.position.set(cx - 0.38 + k * 0.22, 0.66, cz);
      pole.rotation.x = 0.08;
      scene.add(pole);
    }
    // Red bucket & twin recycling bins
    const bucket = new T.Mesh(track(new T.CylinderGeometry(0.16, 0.12, 0.32, 14)), stdMat(0xc4322e, 0.48));
    bucket.position.set(cx - 0.52, 0.16, cz - 0.26);
    scene.add(bucket);
    addBox(0.34, 0.48, 0.28, cx + 0.22, 0.24, cz - 0.18, 0x3b6fa0, 0.52);
    addBox(0.34, 0.48, 0.28, cx - 0.16, 0.24, cz - 0.18, 0x557366, 0.52);
    obstacles.push([cx - 0.75, cx + 0.55, cz - 0.52, cz + 0.3]);
  }

  // 5d. Homework Crates / Blue Storage Bins (作业收集箱 / 蓝色试卷储物箱)
  if (p.homeworkCrate !== 'none') {
    const [kx, kz, stacks] =
      p.homeworkCrate === 'front-podium-right' ? [2.15, -halfD + 0.56, 2]
      : p.homeworkCrate === 'back-left-stack' ? [-3.35, halfD - 0.44, 3]
      : [3.25, halfD - 0.44, 2];
    for (let s = 0; s < stacks; s++) {
      addBox(0.56, 0.32, 0.40, kx, 0.16 + s * 0.33, kz, s % 2 ? 0x2c86c4 : 0x4ca3d9, 0.42);
      addBox(0.58, 0.04, 0.42, kx, 0.32 + s * 0.33, kz, 0xf2f4f7, 0.45);
    }
    obstacles.push([kx - 0.42, kx + 0.42, kz - 0.36, kz + 0.36]);
  }

  // 5e. Potted Plants (绿植盆栽)
  if (p.plants !== 'none') {
    const pots =
      p.plants === 'window-sill' ? [[-halfW + 0.12, 1.08, -2.5], [-halfW + 0.12, 1.08, 0.5], [-halfW + 0.12, 1.08, 2.8]]
      : p.plants === 'back-left-corner' ? [[-4.15, 0.22, halfD - 0.55], [-4.15, 0.22, halfD - 1.15]]
      : [[-4.18, 0.28, halfD - 0.55]];
    for (const [px, py, pz] of pots) {
      const pot = new T.Mesh(track(new T.CylinderGeometry(0.14, 0.11, 0.26, 12)), stdMat(0xc47b52, 0.72));
      pot.position.set(px, py, pz);
      scene.add(pot);
      const foliage = new T.Mesh(track(new T.DodecahedronGeometry(p.plants === 'back-left-tall' ? 0.34 : 0.20, 0)), stdMat(0x3f7d47, 0.76));
      foliage.position.set(px, py + (p.plants === 'back-left-tall' ? 0.48 : 0.24), pz);
      scene.add(foliage);
    }
  }

  // 5f. Umbrella Stand near front door (雨具架)
  if (p.umbrellaRack === 'front-door-inside') {
    addBox(0.54, 0.52, 0.28, halfW - 0.32, 0.26, -3.15, 0x4b5862, 0.45, 0.45);
    obstacles.push([halfW - 0.65, halfW, -3.45, -2.85]);
  }

  // 5g. Honor Certificate Wall (金框奖状墙)
  if (p.certWall) {
    const certTex = track(makeCanvasTex(256, 180, (ctx, w, h) => {
      ctx.fillStyle = '#fff9ec'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c89b3c'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#b42322'; ctx.font = '800 34px "PingFang SC",serif'; ctx.textAlign = 'center';
      ctx.fillText('奖  状', w / 2, 62);
      ctx.fillStyle = '#333'; ctx.font = '600 18px "PingFang SC",sans-serif';
      ctx.fillText('文明先进班集体', w / 2, 114);
      ctx.fillStyle = '#777'; ctx.font = '500 14px "PingFang SC",sans-serif';
      ctx.fillText('淅川一高政教处', w / 2, 148);
    }));
    for (let k = 0; k < 4; k++) {
      addTexPlane(0.56, 0.40, -2.55 + k * 0.72, 2.38, halfD - 0.05, Math.PI, certTex);
    }
  }

  // 5h. Wall Clock (挂钟 positioned differently per variant!)
  const clockTex = paintWallClock();
  if (p.clockWall === 'right') {
    addTexPlane(0.46, 0.46, halfW - 0.05, 2.58, -1.6, -Math.PI / 2, clockTex);
  } else if (p.clockWall === 'left') {
    addTexPlane(0.44, 0.44, -halfW + 0.14, 2.64, -1.85, Math.PI / 2, clockTex);
  } else {
    addTexPlane(0.46, 0.46, 2.75, 2.46, halfD - 0.05, Math.PI, clockTex);
  }

  onReady?.();

  function valid(x, z) {
    if (x < -halfW + 0.34 || x > halfW - 0.34 || z < -halfD + 0.34 || z > halfD - 0.34) return false;
    for (const [x0, x1, z0, z1] of obstacles) {
      if (x > x0 && x < x1 && z > z0 && z < z1) return false;
    }
    return true;
  }

  function altitude(x, z) {
    if (Math.abs(x) < 2.82 && z < -halfD + 1.50) return 0.18;
    return 0;
  }

  return {
    scene,
    name: `${roomTitle} · ${spec.name}`,
    variantIndex: idx,
    variantName: spec.name,
    spawn: [0, 0, 3.95],
    valid,
    altitude,
    title: () => `${roomTitle} · 格局 ${idx + 1}/5`,
    beforeRender(renderer, cam, player, at) {
      // Gentle exit ring pulse + live HoTai LED calendar ticking with in-game clock
      const t = performance.now() * 0.003;
      exitRingMat.opacity = 0.52 + 0.26 * Math.sin(t);
      const s = 0.96 + 0.05 * Math.sin(t);
      exitRing.scale.set(s, s, 1);
      const st = gameClock();
      hotaiClock.sync(st, st.phase);
    },
    dispose() {
      hotaiClock.dispose();
      for (const d of disposables) d.dispose?.();
    },
  };
}

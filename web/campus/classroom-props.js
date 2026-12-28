import { rng } from './daylight.js?v=1224';
import { createHoTaiClock } from './hotai-clock.js?v=1228photo';

// Front & rear classroom mottos, corridor honor rolls, pillar plaques, dense Gaokao desk book stacks,
// hanging desk-side bags, multi-subject matte chalkboards (left & right), and a crisp self-illuminated
// HD electronic whiteboard / multimedia display (center) synchronized to the summer timetable.
const frontMottos = ['求实踏实  落实诚实', '自主自律  自信自强'];
const rearMotto = '要想自己班级更加出彩，所有工作必须坚持姚校长提出的“五更”思想！';
const pillarQuotes = [
  ['博学之 审问之', '慎思之 明辨之 笃行之', '——《礼记·中庸》'],
  ['天行健', '君子以自强不息', '——《周易》'],
  ['业精于勤', '荒于嬉 行成于思', '——韩愈'],
  ['学而不思则罔', '思而不学则殆', '——《论语》'],
  ['锲而不舍', '金石可镂', '——《荀子》'],
  ['志存高远', '脚踏实地 行稳致远', '——淅川一高'],
];
const covers = [0x4c6e8c,0xaec4d2,0x85a99e,0xb24a3c,0xdfb46c,0x2e3e55,0xede0c8,0x708f78,0xeeeae0,0x64557a,0xc96b4b,0x3c6c78];
const papers = [0xf7f2e1,0xe7dec6,0xfffdf4,0xf5ebd8,0xefe5cf];

export function desks(room) {
  const rows=room.desks/8, width=room.dais[0]*2, mid=room.wall+width/2, out=[];
  for(let i=0;i<rows;i++){
    const v=1.63+i*(room.depth-5.68)/(rows-1);
    for(const group of [-.36,-.12,.12,.36]){
      for(const side of [-1,1])out.push([mid+group*width+.37*side,v,side]);
    }
  }
  return out;
}

function printed(T,w,h,paint,opts={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({
    map,
    roughness:opts.roughness??.88,
    metalness:opts.metalness??0,
    transparent:!!opts.transparent,
    alphaTest:opts.alphaTest??.05,
    polygonOffset:true,
    polygonOffsetFactor:-1,
    polygonOffsetUnits:-1,
  });
}

// --- Multi-subject lesson sets (Chalk Left + Chalk Right + HD Electronic Whiteboard Center) ---
const LESSON_ORDER = [
  'math-conic',
  'physics-em',
  'chem-organic',
  'english-read',
  'bio-genetics',
  'math-solid',
  'chinese-essay',
  'math-prob',
  'physics-mech',
  'chem-elec',
];

const LESSONS = {
  'math-conic': {
    subject: '数学',
    tag: '高三一轮 · 圆锥曲线与导数',
    accent: '#1f62b5',
    slideTitle: '专题突破：椭圆焦点三角形与导数单调性',
    slideProblem: [
      '【典例 1】已知椭圆 C: x²/a² + y²/b² = 1 (a > b > 0) 的左、右焦点',
      '分别为 F₁、F₂，离心率 e = √2/2，过 F₂ 的直线交 C 于 A、B 两点。',
      '(1) 若 △ABF₁ 的周长为 4√2，求椭圆 C 的标准方程；',
      '(2) 若向量 AF₂ = 2 F₂B，求直线 AB 的斜率 k。',
    ],
    slideNotes: [
      '思路点拨：|AF₁| + |AF₂| = 2a  ⇒  周长 = 4a = 4√2  ⇒  a = √2',
      '由 e = c/a = √2/2 得 c = 1，故 b² = a² − c² = 1，椭圆方程为 x²/2 + y² = 1',
    ],
    diagram: 'ellipse',
    chalkL: {
      title: '一、导数求极值',
      lines: [
        'f(x) = x³ − 3x² − 9x + 5',
        "f'(x) = 3x² − 6x − 9",
        '     = 3(x − 3)(x + 1)',
        "令 f'(x) = 0  ⇒  x = −1 或 3",
        '增: (−∞,−1), (3,+∞)',
        '极大 f(−1)=10  极小 f(3)=−22',
      ],
      sketch: 'cubic',
    },
    chalkR: {
      title: '二、焦点三角形结论',
      lines: [
        '∠F₁PF₂ = θ',
        'S = b² · tan(θ/2)',
        '当 P 在短轴端点时 θ 最大',
        '联立 y = k(x − 1) 与椭圆:',
        '(1 + 2k²)x² − 4k²x + 2k² − 2 = 0',
        '韦达: x₁+x₂ = 4k²/(1+2k²)',
      ],
      sketch: 'ellipse',
    },
  },
  'physics-em': {
    subject: '物理',
    tag: '高三专题 · 带电粒子在磁场中运动',
    accent: '#0f766e',
    slideTitle: '复合场压轴题：洛伦兹力与圆周运动边界',
    slideProblem: [
      '【例题 2】如图所示，第一象限存在垂直纸面向里的匀强磁场 B。',
      '质量为 m、电荷量为 +q 的粒子从 O 点以速度 v₀ 沿与 x 轴成 30°',
      '角射入磁场（不计重力）。',
      '(1) 求粒子在磁场中做圆周运动的轨道半径 R 及周期 T；',
      '(2) 求粒子从 y 轴射出磁场时的坐标与运动时间 t。',
    ],
    slideNotes: [
      '洛伦兹力提供向心力：qv₀B = mv₀² / R  ⇒  R = mv₀ / (qB)',
      '几何关系：圆心角 α = 120° = 2π/3  ⇒  t = (1/3)T = 2πm / (3qB)',
    ],
    diagram: 'magfield',
    chalkL: {
      title: '洛伦兹力公式总结',
      lines: [
        'F = qvB  (v ⊥ B)',
        'qvB = mv² / R',
        'R = mv / (qB)',
        'T = 2πm / (qB)  (与v无关)',
        '找圆心：两速度垂线交点',
        '定半径：勾股 + 三角函数',
      ],
      sketch: 'magfield',
    },
    chalkR: {
      title: '回旋加速器要点',
      lines: [
        '交变电场周期 = 粒子回旋周期',
        'T_电 = 2πm / (qB)',
        '最大动能 E_km = q²B²R_m² / (2m)',
        '注意：最大速度与加速电压 U 无关！',
        '磁场只改变方向，不做功',
      ],
      sketch: 'pendulum',
    },
  },
  'chem-organic': {
    subject: '化学',
    tag: '有机化学与反应原理 · 高频推断',
    accent: '#7c3aed',
    slideTitle: '官能团转化与氧化还原方程式配平',
    slideProblem: [
      '【综合题】有机物 A (C₂H₄) 是石油化工基础原料，按下列路线合成',
      '具有果香味的酯类化合物 E：',
      'A (乙烯) —[H₂O/催化剂]→ B —[O₂/Cu,△]→ C —[O₂]→ D',
      'B + D —[浓H₂SO₄, △]→ E (乙酸乙酯) + H₂O',
      '问题：写出 B→C 催化氧化方程式及 E 的同分异构体（能与 NaHCO₃ 反应）。',
    ],
    slideNotes: [
      '2CH₃CH₂OH + O₂ —(Cu/△)→ 2CH₃CHO + 2H₂O',
      '含 −COOH 的同分异构体（丁酸类）：CH₃CH₂CH₂COOH、 (CH₃)₂CHCOOH',
    ],
    diagram: 'organic',
    chalkL: {
      title: '氧化还原配平练手',
      lines: [
        '酸性 KMnO₄ + H₂O₂：',
        'Mn(+7→+2) ↓5 × 2',
        'O(−1→0)   ↑2 × 5',
        '2MnO₄⁻ + 5H₂O₂ + 6H⁺ =',
        '  2Mn²⁺ + 5O₂↑ + 8H₂O',
        '口诀：升失氧，降得还',
      ],
      sketch: 'ratecurve',
    },
    chalkR: {
      title: '有机官能团检验',
      lines: [
        '碳碳双键：溴水褪色',
        '醛基 −CHO：银镜反应 / 新制Cu(OH)₂',
        '酚羟基：FeCl₃ 显紫色',
        '羧基 −COOH：NaHCO₃ 冒气泡',
        '酯化反应：酸脱羟基醇脱氢',
      ],
      sketch: 'benzene',
    },
  },
  'english-read': {
    subject: '英语',
    tag: '高考英语 · 阅读理解与长难句精析',
    accent: '#b45309',
    slideTitle: 'Reading Comprehension & Non-Finite Verbs',
    slideProblem: [
      '【真题长难句】Faced with growing pressure from upcoming exams,',
      'many senior students find it rewarding to take a ten-minute walk',
      'beside the campus lake, which clears their minds effectively.',
      'Q: What does the underlined clause mainly emphasize?',
      'A. Academic burden  B. Benefits of brief relaxation  C. Lake scenery',
    ],
    slideNotes: [
      '语法拆解：Faced with... 过去分词作状语；find it + adj. + to do (形式宾语)',
      '定语从句 which 指代前文整件事 ⇒ 正确答案选 B',
    ],
    diagram: 'grammar',
    chalkL: {
      title: '非谓语动词三步法',
      lines: [
        '1. 找逻辑主语（看主句主语）',
        '2. 判主被动：',
        '   doing (主动/进行)',
        '   done  (被动/完成)',
        '   to do (目的/将来)',
        '例: Seen from the hill, ...',
      ],
      sketch: 'underline',
    },
    chalkR: {
      title: '高频熟词生义',
      lines: [
        'address  v. 处理、解决；演讲',
        'course   n. 进程；一道菜',
        'digest   v. 理解、领会',
        'observe  v. 遵守；庆祝；观察',
        'subject  adj. 易遭受…的',
        '背诵打卡：Unit 5–8 听写',
      ],
      sketch: 'none',
    },
  },
  'bio-genetics': {
    subject: '生物',
    tag: '高三生物 · 遗传定律与细胞代谢',
    accent: '#15803d',
    slideTitle: '自由组合定律变式与有氧呼吸过程',
    slideProblem: [
      '【遗传推理】某二倍体植物花色受两对独立遗传的等位基因 (A/a, B/b)',
      '控制。双杂合子 AaBb 自交，F₂ 表现型比例为 紫花 : 粉花 : 白花',
      '= 9 : 6 : 1。',
      '(1) 写出纯合紫花与白花亲本的基因型；',
      '(2) 若 F₂ 中粉花植株测交，后代出现白花的概率是多少？',
    ],
    slideNotes: [
      '9:6:1 是 9:3:3:1 变式 ⇒ A_B_ 紫花，A_bb + aaB_ 粉花，aabb 白花',
      '粉花中杂合子占 4/6 = 2/3，测交产生 aabb 概率 = (2/3) × (1/2) = 1/3',
    ],
    diagram: 'punnett',
    chalkL: {
      title: '有氧呼吸三阶段',
      lines: [
        '第一阶段（细胞质基质）：',
        '  C₆H₁₂O₆ → 2丙酮酸 + 4[H] + 少量ATP',
        '第二阶段（线粒体基质）：',
        '  2丙酮酸+6H₂O → 6CO₂+20[H]+少量',
        '第三阶段（线粒体内膜）：',
        '  24[H] + 6O₂ → 12H₂O + 大量ATP',
      ],
      sketch: 'cell',
    },
    chalkR: {
      title: '9:3:3:1 常见变式',
      lines: [
        '9 : 7   (双显才表现)',
        '9 : 6 : 1 (单显相同)',
        '12 : 3 : 1 (显性上位)',
        '15 : 1  (有显即表现)',
        '9 : 3 : 4 (隐性上位)',
        '解题先看总和是否为 16！',
      ],
      sketch: 'punnett',
    },
  },
  'math-solid': {
    subject: '数学自习',
    tag: '专题训练 · 立体几何与数列求和',
    accent: '#1d4ed8',
    slideTitle: '空间向量法求二面角 & 错位相减求和',
    slideProblem: [
      '【例题】如图，正方体 ABCD-A₁B₁C₁D₁ 棱长为 2，E 为 CC₁ 中点。',
      '(1) 证明：AC ⊥ 平面 BB₁D₁D；',
      '(2) 建立空间直角坐标系，求平面 BDE 与平面 ABCD 夹角的余弦值。',
      '【附加题】已知 aₙ = (2n − 1)·2ⁿ，求前 n 项和 Sₙ。',
    ],
    slideNotes: [
      '建系 D(0,0,0)，B(2,2,0)，E(0,2,1)，求法向量 n = (x, y, z)',
      '错位相减：Sₙ − 2Sₙ ⇒ Sₙ = (2n − 3)·2ⁿ⁺¹ + 6',
    ],
    diagram: 'cube',
    chalkL: {
      title: '立体几何 · 证明',
      lines: [
        '∵ 底面 ABCD 为正方形',
        '∴ AC ⊥ BD',
        '又 BB₁ ⊥ 平面 ABCD',
        '∴ BB₁ ⊥ AC',
        'BD ∩ BB₁ = B',
        '∴ AC ⊥ 平面 BB₁D₁D',
      ],
      sketch: 'cube',
    },
    chalkR: {
      title: '错位相减法模板',
      lines: [
        'Sₙ = 1·2¹ + 3·2² + … + (2n−1)2ⁿ',
        '2Sₙ = 1·2² + … + (2n−3)2ⁿ + (2n−1)2ⁿ⁺¹',
        '两式相减得：',
        '−Sₙ = 2 + 2(2²+…+2ⁿ) − (2n−1)2ⁿ⁺¹',
        '化简得：',
        'Sₙ = (2n − 3)·2ⁿ⁺¹ + 6',
      ],
      sketch: 'none',
    },
  },
  'chinese-essay': {
    subject: '语文',
    tag: '高三语文 · 古诗文默写与议论文写作',
    accent: '#b91c1c',
    slideTitle: '文言实词梳理 & 高考议论文结构升格',
    slideProblem: [
      '【名句情景默写】',
      '1. 杜牧《阿房宫赋》中用“________________，________________”',
      '   提醒后人若不吸取历史教训，终将重蹈覆辙。',
      '2. 苏轼《赤壁赋》中以“________________，________________”',
      '   抒发人生短暂、羡慕长江无穷之感慨。',
    ],
    slideNotes: [
      '答案 1：后人哀之而不鉴之，亦使后人而复哀后人也（注意“鉴”“复”字形）',
      '答案 2：哀吾生之须臾，羡长江之无穷（“须臾”“羡”易写错！）',
    ],
    diagram: 'essay',
    chalkL: {
      title: '古诗文易错字圈注',
      lines: [
        '① 须臾（非“须鱼”）',
        '② 沧海一粟（非“栗”）',
        '③ 赢粮而景从（“景”通“影”）',
        '④ 锲而不舍，金石可镂',
        '⑤ 落霞与孤鹜齐飞',
        '默写务必字字过关！',
      ],
      sketch: 'underline',
    },
    chalkR: {
      title: '议论文“五段三分”',
      lines: [
        '引：简引材料，亮明中心论点',
        '分论点一：是什么 / 个人之维',
        '分论点二：为什么 / 时代之维',
        '分论点三：怎么做 / 思辨升华',
        '联：联系青年担当，回扣开头',
        '标题要亮，首尾要齐！',
      ],
      sketch: 'none',
    },
  },
  'math-prob': {
    subject: '数学',
    tag: '高三数学 · 概率统计与三角函数',
    accent: '#2563eb',
    slideTitle: '独立性检验、正态分布与解三角形',
    slideProblem: [
      '【综合题】在 △ABC 中，内角 A、B、C 所对边分别为 a、b、c，',
      '已知 a·cosC + √3 a·sinC − b − c = 0。',
      '(1) 求角 A 的大小；',
      '(2) 若 a = 2，求 △ABC 面积的最大值。',
    ],
    slideNotes: [
      '正弦定理边化角：sinA cosC + √3 sinA sinC = sin(A+C) + sinC',
      '化简得 √3 sinA − cosA = 1 ⇒ sin(A − π/6) = 1/2 ⇒ A = π/3，S_max = √3',
    ],
    diagram: 'trig',
    chalkL: {
      title: '解三角形常用变形',
      lines: [
        'a/sinA = b/sinB = c/sinC = 2R',
        'a² = b² + c² − 2bc·cosA',
        'S = ½ bc·sinA',
        '当 A = 60°, a = 2:',
        '4 = b² + c² − bc ≥ bc',
        '∴ S ≤ ½·4·(√3/2) = √3',
      ],
      sketch: 'triangle',
    },
    chalkR: {
      title: '概率期望公式',
      lines: [
        '二项分布 X ~ B(n, p):',
        '  E(X) = np,  D(X) = np(1−p)',
        '超几何分布：不放回抽样',
        '条件概率：P(B|A) = P(AB)/P(A)',
        '全概率公式：分情况求和',
        '线性回归必过点 (x̄, ȳ)',
      ],
      sketch: 'normal',
    },
  },
  'physics-mech': {
    subject: '物理',
    tag: '力学综合 · 动量守恒与斜面滑块',
    accent: '#0369a1',
    slideTitle: '板块模型、动量守恒与能量转化',
    slideProblem: [
      '【力学压轴】质量 M = 2 kg 的木板静止在光滑水平面上，质量',
      'm = 1 kg 的小物块以 v₀ = 6 m/s 的初速度从左端滑上木板，',
      '已知动摩擦因数 μ = 0.2，g = 10 m/s²，物块未滑离木板。',
      '(1) 求最终共同速度 v； (2) 求系统产生的内能 Q 与木板最小长度 L。',
    ],
    slideNotes: [
      '动量守恒：mv₀ = (m + M)v ⇒ v = 2 m/s',
      '能量守恒：Q = μmgL = ½mv₀² − ½(m+M)v² = 12 J ⇒ L = 6 m',
    ],
    diagram: 'incline',
    chalkL: {
      title: '斜面受力分析',
      lines: [
        '沿斜面：mg sinθ − f = ma',
        '垂直面：N = mg cosθ',
        '滑动摩擦：f = μN',
        '若 μ = tanθ ⇒ 匀速下滑',
        'a = g(sinθ − μcosθ)',
      ],
      sketch: 'incline',
    },
    chalkR: {
      title: '动量与能量守恒',
      lines: [
        '合外力为零 ⇒ 动量守恒',
        'm₁v₁ + m₂v₂ = m₁v₁′ + m₂v₂′',
        '弹性碰撞（m₁=m₂）：速度交换',
        '摩擦生热：Q = f · Δs_相对',
        '动能定理：W_合 = ΔE_k',
      ],
      sketch: 'none',
    },
  },
  'chem-elec': {
    subject: '化学',
    tag: '电化学专题 · 原电池与电解池',
    accent: '#6d28d9',
    slideTitle: '新型二次电池电极反应式书写技巧',
    slideProblem: [
      '【电化学】某锂离子电池总反应为：',
      'Li₁₋ₓCoO₂ + LiₓC₆  ⇌(放电/充电)  LiCoO₂ + C₆',
      '(1) 放电时，Li⁺ 向哪个电极迁移？写出负极反应式；',
      '(2) 充电时，阳极发生氧化还是还原反应？',
    ],
    slideNotes: [
      '原电池口诀：负失氧、正得还；阳离子向正极移动',
      '放电负极：LiₓC₆ − x e⁻ = C₆ + x Li⁺；充电阳极接电源正极发生氧化反应',
    ],
    diagram: 'battery',
    chalkL: {
      title: '原电池 vs 电解池',
      lines: [
        '原电池（自发）：',
        '  负极：失电子（氧化）',
        '  正极：得电子（还原）',
        '电解池（外接电源）：',
        '  阳极（接正）：失电子氧化',
        '  阴极（接负）：得电子还原',
      ],
      sketch: 'battery',
    },
    chalkR: {
      title: '三大守恒（溶液）',
      lines: [
        '1. 电荷守恒：正电荷 = 负电荷',
        '2. 物料守恒：元素原子数比',
        '3. 质子守恒：得H⁺ = 失H⁺',
        '例 Na₂CO₃ 溶液：',
        'c(OH⁻)=c(H⁺)+c(HCO₃⁻)+2c(H₂CO₃)',
      ],
      sketch: 'none',
    },
  },
};

// Map schedule board ids onto lesson sets or special digital notices (morning reading, meals, breaks, standby)
const BOARD_ALIAS = {
  'chinese-read':   { lesson: 'chinese-essay', banner: '早读 1 · 读励志信与古诗文背诵' },
  'english-vocab':  { lesson: 'english-read',  banner: '早自习 · 高频词汇听写与语篇朗读' },
  'math-func':      { lesson: 'math-conic',    banner: '上午自习 · 函数与导数限时巩固' },
  'chinese-pledge': { lesson: 'chinese-essay', banner: '14:25 全员读励志信 · 凝心聚力冲刺高考' },
  'english-write':  { lesson: 'english-read',  banner: '下午第五节 · 读后续写与作文升格' },
  'morning-prep':   { lesson: 'chinese-essay', notice: '起床进班 · 05:15 读励志信' },
  'meal-breakfast': { lesson: 'math-func',     notice: '早饭时间 · 06:50–07:05 请前往食堂就餐' },
  'break-exercise': { lesson: 'physics-em',    notice: '课间操 · 09:20–09:45 请迅速到大操场集合' },
  'meal-lunch':     { lesson: 'bio-genetics',  notice: '午饭时间 · 12:00–12:20  12:20 准时数学自习' },
  'noon-rest':      { lesson: 'math-solid',    notice: '午休时间 · 13:10–14:00 保持安静，养精蓄锐' },
  'pm-prep':        { lesson: 'chinese-essay', notice: '午休结束 · 14:25 准时进班读励志信' },
  'meal-dinner':    { lesson: 'english-read',  notice: '晚饭时间 · 18:30–19:00  19:00 开始晚自习' },
  'evening-end':    { lesson: 'math-solid',    notice: '22:10 放学跑步回寝 · 22:30 准时熄灯' },
  'standby':        { lesson: 'math-conic',    standby: true },
};

function resolveBoard(boardId, isSouth) {
  const alias = BOARD_ALIAS[boardId];
  let baseKey = alias ? alias.lesson : (LESSONS[boardId] ? boardId : 'math-conic');
  // Give North and South classrooms distinct subjects so both rooms feel genuinely unique!
  if (isSouth && !alias?.standby) {
    const idx = LESSON_ORDER.indexOf(baseKey);
    baseKey = LESSON_ORDER[(idx >= 0 ? idx + 3 : 1) % LESSON_ORDER.length];
  }
  const lesson = LESSONS[baseKey] || LESSONS['math-conic'];
  return {
    key: `${baseKey}:${alias?.notice || alias?.banner || (alias?.standby ? 'standby' : 'class')}`,
    lesson,
    banner: alias?.banner || null,
    notice: alias?.notice || null,
    standby: !!alias?.standby,
  };
}

// --- Hand-drawn matte chalk renderer (Left & Right Slate Chalkboards) ---
function paintChalkBoard(ctx, w, h, data, seedOffset) {
  ctx.clearRect(0, 0, w, h);
  const rnd = rng(4021 + seedOffset * 131);
  // Subtle realistic chalkboard eraser dust streaks (matte, dusty, non-digital!)
  for (let i = 0; i < 16; i++) {
    const x = rnd() * w, y = rnd() * h, rw = 90 + rnd() * 220, rh = 24 + rnd() * 56;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rw * 0.65);
    g.addColorStop(0, 'rgba(235, 240, 232, 0.055)');
    g.addColorStop(1, 'rgba(235, 240, 232, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rw, y - rh, rw * 2, rh * 2);
  }

  // Handwritten title in pale yellow chalk with chalky underline
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(255, 241, 178, 0.88)';
  ctx.font = 'bold 42px "Kaiti SC","STKaiti",KaiTi,serif';
  ctx.fillText(data.title, 34, 68, w - 68);
  ctx.strokeStyle = 'rgba(255, 236, 165, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(34, 82);
  ctx.quadraticCurveTo(w * 0.4, 86, Math.min(w - 40, 38 + data.title.length * 42), 80);
  ctx.stroke();

  // Body equations / notes in matte dusty white & chalk-blue/pink accents
  const chalkColors = ['rgba(246,245,232,0.86)', 'rgba(246,245,232,0.84)', 'rgba(198,236,245,0.82)', 'rgba(248,246,232,0.85)', 'rgba(255,212,196,0.84)', 'rgba(245,244,230,0.82)'];
  ctx.font = '32px "Kaiti SC","STKaiti",KaiTi,serif';
  data.lines.forEach((line, i) => {
    ctx.fillStyle = chalkColors[i % chalkColors.length];
    ctx.fillText(line, 34, 138 + i * 52, w - 64);
  });

  // Hand-drawn chalk diagram in lower section
  const y0 = 460;
  ctx.strokeStyle = 'rgba(245, 243, 224, 0.80)';
  ctx.fillStyle = 'rgba(245, 243, 224, 0.80)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const sk = data.sketch;
  if (sk === 'cubic') {
    // Axes + cubic curve
    ctx.beginPath();
    ctx.moveTo(90, y0 + 170); ctx.lineTo(660, y0 + 170);
    ctx.moveTo(310, y0 + 250); ctx.lineTo(310, y0 + 15);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 236, 248, 0.85)';
    ctx.beginPath();
    ctx.moveTo(140, y0 + 240);
    ctx.bezierCurveTo(230, y0 + 20, 390, y0 + 300, 560, y0 + 35);
    ctx.stroke();
    ctx.font = '24px "Kaiti SC",KaiTi,serif';
    ctx.fillText('x', 666, y0 + 178); ctx.fillText('y', 320, y0 + 28);
    ctx.fillText('−1', 238, y0 + 196); ctx.fillText('3', 442, y0 + 196);
  } else if (sk === 'ellipse') {
    ctx.beginPath();
    ctx.moveTo(80, y0 + 140); ctx.lineTo(680, y0 + 140);
    ctx.moveTo(380, y0 + 255); ctx.lineTo(380, y0 + 20);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 238, 170, 0.86)';
    ctx.beginPath(); ctx.ellipse(380, y0 + 140, 210, 108, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 194, 180, 0.82)';
    ctx.beginPath();
    ctx.moveTo(235, y0 + 140); ctx.lineTo(440, y0 + 38); ctx.lineTo(525, y0 + 140);
    ctx.stroke();
    ctx.font = '26px "Kaiti SC",KaiTi,serif';
    ctx.fillText('F₁', 222, y0 + 174); ctx.fillText('F₂', 515, y0 + 174); ctx.fillText('P', 446, y0 + 34);
  } else if (sk === 'magfield') {
    ctx.strokeStyle = 'rgba(188, 232, 248, 0.55)';
    ctx.font = '28px serif';
    for (let gx = 120; gx <= 620; gx += 84) for (let gy = y0 + 35; gy <= y0 + 225; gy += 62) ctx.fillText('×', gx, gy);
    ctx.strokeStyle = 'rgba(255, 232, 160, 0.88)';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(380, y0 + 225, 165, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.font = '26px "Kaiti SC",KaiTi,serif';
    ctx.fillText('B (向里)', 520, y0 + 48); ctx.fillText('R = mv/qB', 300, y0 + 125);
  } else if (sk === 'cube') {
    ctx.strokeRect(185, y0 + 82, 195, 175);
    ctx.strokeRect(275, y0 + 25, 195, 175);
    ctx.beginPath();
    [[185,y0+82,275,y0+25],[380,y0+82,470,y0+25],[185,y0+257,275,y0+200],[380,y0+257,470,y0+200]].forEach(([a,b,c,d])=>{ctx.moveTo(a,b);ctx.lineTo(c,d)});
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 210, 175, 0.88)';
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(185, y0 + 257); ctx.lineTo(470, y0 + 112); ctx.lineTo(380, y0 + 257); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '24px "Kaiti SC",KaiTi,serif';
    ctx.fillText('A', 162, y0 + 266); ctx.fillText('B', 388, y0 + 266); ctx.fillText('E', 480, y0 + 120);
  } else if (sk === 'incline') {
    ctx.beginPath(); ctx.moveTo(120, y0 + 235); ctx.lineTo(620, y0 + 235); ctx.lineTo(620, y0 + 45); ctx.closePath(); ctx.stroke();
    ctx.save(); ctx.translate(390, y0 + 122); ctx.rotate(-0.36);
    ctx.strokeStyle = 'rgba(255, 235, 165, 0.9)'; ctx.strokeRect(-44, -36, 88, 36);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 190, 175, 0.88)';
    ctx.beginPath(); ctx.moveTo(390, y0 + 122); ctx.lineTo(390, y0 + 210); ctx.stroke();
    ctx.font = '26px "Kaiti SC",KaiTi,serif';
    ctx.fillText('θ', 210, y0 + 225); ctx.fillText('mg', 402, y0 + 205);
  } else if (sk === 'triangle') {
    ctx.beginPath(); ctx.moveTo(150, y0 + 230); ctx.lineTo(590, y0 + 230); ctx.lineTo(310, y0 + 35); ctx.closePath(); ctx.stroke();
    ctx.font = '28px "Kaiti SC",KaiTi,serif';
    ctx.fillText('A (60°)', 318, y0 + 46); ctx.fillText('B', 120, y0 + 238); ctx.fillText('C', 602, y0 + 238);
    ctx.fillText('a = 2', 350, y0 + 262);
  } else if (sk === 'normal') {
    ctx.beginPath(); ctx.moveTo(90, y0 + 225); ctx.lineTo(660, y0 + 225); ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 236, 248, 0.86)';
    ctx.beginPath();
    for (let x = 110; x <= 640; x += 6) {
      const z = (x - 375) / 92;
      const y = y0 + 225 - 175 * Math.exp(-0.5 * z * z);
      if (x === 110) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.font = '24px "Kaiti SC",KaiTi,serif';
    ctx.fillText('μ', 368, y0 + 255); ctx.fillText('P(μ−σ<X<μ+σ)≈0.6827', 215, y0 + 45);
  } else if (sk === 'ratecurve') {
    ctx.beginPath(); ctx.moveTo(120, y0 + 230); ctx.lineTo(620, y0 + 230); ctx.moveTo(120, y0 + 230); ctx.lineTo(120, y0 + 25); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 232, 160, 0.85)';
    ctx.beginPath(); ctx.moveTo(120, y0 + 55); ctx.quadraticCurveTo(290, y0 + 150, 600, y0 + 155); ctx.stroke();
    ctx.strokeStyle = 'rgba(182, 240, 210, 0.85)';
    ctx.beginPath(); ctx.moveTo(120, y0 + 220); ctx.quadraticCurveTo(290, y0 + 158, 600, y0 + 155); ctx.stroke();
    ctx.font = '24px "Kaiti SC",KaiTi,serif';
    ctx.fillText('v正', 155, y0 + 75); ctx.fillText('v逆', 155, y0 + 215); ctx.fillText('化学平衡 t₁', 370, y0 + 135);
  } else if (sk === 'benzene') {
    const cx = 360, cy = y0 + 130, r = 82;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + i * Math.PI / 3;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.stroke();
    ctx.font = '26px "Kaiti SC",KaiTi,serif';
    ctx.fillText('—OH', cx + r + 8, cy - 36); ctx.fillText('苯酚结构简式', cx - 78, y0 + 250);
  } else if (sk === 'battery') {
    ctx.strokeRect(140, y0 + 55, 165, 175); ctx.strokeRect(435, y0 + 55, 165, 175);
    ctx.strokeStyle = 'rgba(255, 232, 160, 0.88)';
    ctx.beginPath(); ctx.moveTo(222, y0 + 145); ctx.lineTo(222, y0 + 22); ctx.lineTo(518, y0 + 22); ctx.lineTo(518, y0 + 145); ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 236, 248, 0.82)';
    ctx.beginPath(); ctx.moveTo(275, y0 + 110); ctx.lineTo(275, y0 + 48); ctx.lineTo(465, y0 + 48); ctx.lineTo(465, y0 + 110); ctx.stroke();
    ctx.font = '24px "Kaiti SC",KaiTi,serif';
    ctx.fillText('e⁻ →', 342, y0 + 18); ctx.fillText('盐桥', 345, y0 + 78);
    ctx.fillText('Zn(负)', 178, y0 + 210); ctx.fillText('Cu(正)', 476, y0 + 210);
  } else if (sk === 'punnett') {
    const gx = 200, gy = y0 + 35, s = 72;
    for (let i = 0; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(gx, gy + i * s); ctx.lineTo(gx + 3 * s, gy + i * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx + i * s, gy); ctx.lineTo(gx + i * s, gy + 3 * s); ctx.stroke();
    }
    ctx.font = '24px "Kaiti SC",KaiTi,serif';
    ctx.fillText('9 A_B_ (紫)', 455, y0 + 95);
    ctx.fillText('6 单显 (粉)', 455, y0 + 148);
    ctx.fillText('1 aabb (白)', 455, y0 + 201);
  } else if (sk === 'cell') {
    ctx.beginPath(); ctx.ellipse(370, y0 + 135, 210, 95, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(182, 242, 206, 0.82)';
    ctx.beginPath();
    ctx.moveTo(210, y0 + 135);
    for (let x = 210; x <= 530; x += 40) {
      ctx.lineTo(x + 15, y0 + 75); ctx.lineTo(x + 30, y0 + 195);
    }
    ctx.stroke();
    ctx.font = '25px "Kaiti SC",KaiTi,serif';
    ctx.fillText('线粒体结构示意（嵴增大膜面积）', 175, y0 + 260);
  } else if (sk === 'pendulum') {
    ctx.beginPath(); ctx.moveTo(210, y0 + 30); ctx.lineTo(540, y0 + 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(375, y0 + 30); ctx.lineTo(275, y0 + 195); ctx.stroke();
    ctx.beginPath(); ctx.arc(275, y0 + 195, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.moveTo(375, y0 + 30); ctx.lineTo(375, y0 + 225); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '24px "Kaiti SC",KaiTi,serif';
    ctx.fillText('T = 2π√(L/g)', 415, y0 + 155);
  } else if (sk === 'underline') {
    ctx.strokeStyle = 'rgba(255, 194, 180, 0.85)';
    ctx.beginPath();
    for (let x = 44; x <= 690; x += 24) {
      ctx.quadraticCurveTo(x + 6, y0 + 42, x + 12, y0 + 52);
      ctx.quadraticCurveTo(x + 18, y0 + 62, x + 24, y0 + 52);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 236, 172, 0.88)';
    ctx.font = '32px "Kaiti SC",KaiTi,serif';
    ctx.fillText('★ 限时 8 分钟完成，核对红笔订正', 56, y0 + 135);
    ctx.fillStyle = 'rgba(244, 244, 232, 0.78)';
    ctx.font = '28px "Kaiti SC",KaiTi,serif';
    ctx.fillText('晚自习前交学科代表抽查', 56, y0 + 195);
  }
}

// --- Crisp HD Electronic Whiteboard / Multimedia Screen renderer (Center LCD Display) ---
function paintElectronicBoard(ctx, w, h, resolved, clockState, roomLabel) {
  ctx.clearRect(0, 0, w, h);

  // Standby screen after 22:30 lights-out
  if (resolved.standby) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0d121a'); bg.addColorStop(1, '#141c27');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#253244'; ctx.lineWidth = 4; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#64748b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '600 44px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('希沃教学一体机 · 已进入熄灯待机', w / 2, h / 2 - 22);
    ctx.font = '500 26px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`当前校园时间 ${clockState?.label || '22:30'} · 明日 05:00 起床`, w / 2, h / 2 + 38);
    // Subtle standby amber LED in bottom-right bezel
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(w - 36, h - 28, 7, 0, Math.PI * 2); ctx.fill();
    return;
  }

  const { lesson, notice, banner } = resolved;
  const accent = lesson.accent || '#1f62b5';

  // Crisp backlit LCD light-slate PPT slide background (high legibility under ACES tone mapping)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#eef5fd');
  bg.addColorStop(1, '#e1ecf9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle digital coordinate grid pattern on LCD slide
  ctx.strokeStyle = 'rgba(30, 64, 175, 0.045)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < w; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 84); ctx.lineTo(gx, h - 62); ctx.stroke(); }
  for (let gy = 100; gy < h - 62; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

  // Top digital header bar (sharp vector UI)
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 82);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(28, 18, 126, 46);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 28px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(lesson.subject, 91, 42);

  ctx.textAlign = 'left';
  ctx.font = '700 30px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(banner || lesson.tag, 176, 42, 690);

  // Live digital clock & schedule period chip on top-right of the smartboard
  const timeText = clockState ? `${clockState.label}  ${clockState.slot.short}` : '07:50  上午一节';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fillRect(w - 320, 16, 294, 50);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'right';
  ctx.font = '700 26px "SF Mono","Menlo","PingFang SC",monospace';
  ctx.fillText(timeText, w - 42, 42);

  if (notice) {
    // Break / Meal / Exercise Multimedia Notice Banner + Summer Timetable + Daily Challenge
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(42, 108, w - 84, 118);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 108, w - 84, 118);
    ctx.fillStyle = accent;
    ctx.fillRect(42, 108, 14, 118);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 38px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(notice, 78, 152, w - 140);
    ctx.fillStyle = '#475569';
    ctx.font = '500 24px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(`${roomLabel} · 淅川县第一高级中学 · 夏季作息时间表自动播报`, 78, 198);

    // Left card: Summer Timetable quick table
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(42, 248, 578, 386);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(42, 248, 578, 386);
    ctx.fillStyle = '#1e293b'; ctx.font = '700 26px "PingFang SC",sans-serif';
    ctx.fillText('夏季作息时间表（节选）', 66, 286);
    const rows = [
      ['05:15–06:50', '早读1 / 早自习'],
      ['06:50–07:05', '早饭（食堂）'],
      ['07:50–12:00', '上午五节（09:20 课间操）'],
      ['12:00–13:10', '午饭 / 数学自习'],
      ['13:10–14:00', '午休（14:25 读励志信）'],
      ['14:30–18:30', '下午五节（18:30 晚饭）'],
      ['19:00–22:10', '晚自习三节（22:30 熄灯）'],
    ];
    rows.forEach(([tm, nm], idx) => {
      const y = 330 + idx * 42;
      ctx.fillStyle = idx % 2 ? '#f8fafc' : '#eff6ff';
      ctx.fillRect(58, y - 18, 546, 36);
      ctx.fillStyle = accent; ctx.font = '700 22px monospace'; ctx.fillText(tm, 72, y + 2);
      ctx.fillStyle = '#334155'; ctx.font = '500 22px "PingFang SC",sans-serif'; ctx.fillText(nm, 246, y + 2);
    });

    // Right card: Featured "每日一题"
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(646, 248, 592, 386);
    ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(646, 248, 592, 386);
    ctx.fillStyle = '#dc2626'; ctx.font = '700 26px "PingFang SC",sans-serif';
    ctx.fillText(`课间思考 · ${lesson.subject}每日一题`, 670, 286);
    ctx.fillStyle = '#1e293b'; ctx.font = '500 22px "PingFang SC",sans-serif';
    lesson.slideProblem.forEach((line, i) => ctx.fillText(line, 670, 336 + i * 44, 548));
    ctx.fillStyle = '#0f766e'; ctx.font = '600 20px "PingFang SC",sans-serif';
    ctx.fillText(lesson.slideNotes[0], 670, 566, 548);
  } else {
    // Active Class Slide Layout: Crisp Title + Problem Box + Stylus Annotations + Vector Diagram Card
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 34px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(lesson.slideTitle, 44, 126, w - 88);

    // Left main problem card (sharp crisp white card with drop-shadow feel)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(40, 158, 780, 305);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(40, 158, 780, 305);
    ctx.fillStyle = accent; ctx.fillRect(40, 158, 8, 305);

    ctx.fillStyle = '#0b1324';
    ctx.font = '600 26px "PingFang SC","Microsoft YaHei",sans-serif';
    lesson.slideProblem.forEach((line, i) => {
      ctx.fillText(line, 68, 204 + i * 54, 730);
    });

    // Digital red/blue stylus annotation card underneath
    ctx.fillStyle = '#fef2f2';
    ctx.fillRect(40, 482, 780, 150);
    ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = 2; ctx.strokeRect(40, 482, 780, 150);
    ctx.fillStyle = '#dc2626';
    ctx.font = '700 23px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('【名师批注 · 关键步骤】', 64, 518);
    ctx.fillStyle = '#991b1b';
    ctx.font = '600 22px "PingFang SC","Microsoft YaHei",sans-serif';
    lesson.slideNotes.forEach((line, i) => ctx.fillText(line, 64, 558 + i * 42, 736));

    // Right crisp vector diagram card
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(844, 158, 396, 474);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(844, 158, 396, 474);
    ctx.fillStyle = '#f1f5f9'; ctx.fillRect(844, 158, 396, 46);
    ctx.fillStyle = '#334155'; ctx.font = '700 22px "PingFang SC",sans-serif';
    ctx.fillText('多媒体图解演示', 868, 182);
    paintElectronicDiagram(ctx, 844, 208, 396, 420, lesson.diagram, accent);
  }

  // Bottom interactive whiteboard toolbar (Seewo / 希沃 style — unmistakably electronic!)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, h - 56, w, 56);
  const tools = ['↖ 选择', '✎ 批注', '▬ 荧光笔', '⌫ 橡皮', '↶ 撤销', '⊞ 几何工具'];
  ctx.font = '600 20px "PingFang SC",sans-serif';
  ctx.textAlign = 'center';
  tools.forEach((t, i) => {
    const bx = 92 + i * 142;
    ctx.fillStyle = i === 1 ? accent : 'rgba(255,255,255,0.09)';
    ctx.fillRect(bx - 60, h - 46, 120, 36);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(t, bx, h - 27);
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 20px monospace';
  ctx.fillText(`${roomLabel}   14 / 28`, w - 28, h - 27);

  // Subtle LCD screen anti-glare sheen diagonal highlight
  const sheen = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.65);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
}

function paintElectronicDiagram(ctx, x, y, w, h, kind, accent) {
  const cx = x + w / 2, cy = y + h / 2;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'ellipse') {
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 28, cy); ctx.lineTo(x + w - 28, cy); ctx.moveTo(cx, y + 36); ctx.lineTo(cx, y + h - 36); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, cy, 140, 88, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 95, cy); ctx.lineTo(cx + 58, cy - 80); ctx.lineTo(cx + 95, cy); ctx.closePath(); ctx.stroke();
    for (const [px, py, lbl] of [[cx - 95, cy, 'F₁'], [cx + 95, cy, 'F₂'], [cx + 58, cy - 80, 'A']]) {
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 22px sans-serif'; ctx.fillText(lbl, px - 10, py + (py < cy ? -14 : 26));
    }
  } else if (kind === 'magfield') {
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(x + 36, y + 36, w - 72, h - 96);
    ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2; ctx.strokeRect(x + 36, y + 36, w - 72, h - 96);
    ctx.fillStyle = '#0369a1'; ctx.font = '700 24px monospace';
    for (let gx = x + 64; gx < x + w - 50; gx += 62) for (let gy = y + 74; gy < y + h - 70; gy += 60) ctx.fillText('×', gx, gy);
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(x + 175, y + h - 60, 128, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.font = '700 22px sans-serif';
    ctx.fillText('v₀ (30°)', x + 76, y + h - 22); ctx.fillText('R = mv / qB', x + 150, y + 148);
  } else if (kind === 'organic') {
    const steps = ['C₂H₄ (乙烯)', 'CH₃CH₂OH (乙醇)', 'CH₃CHO (乙醛)', 'CH₃COOH (乙酸)', 'CH₃COOC₂H₅'];
    steps.forEach((s, i) => {
      const sy = y + 34 + i * 76;
      ctx.fillStyle = i === 4 ? '#f3e8ff' : '#f8fafc';
      ctx.fillRect(x + 48, sy, w - 96, 48);
      ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.strokeRect(x + 48, sy, w - 96, 48);
      ctx.fillStyle = '#1e293b'; ctx.textAlign = 'center'; ctx.font = '700 21px sans-serif';
      ctx.fillText(s, cx, sy + 26);
      if (i < 4) {
        ctx.fillStyle = accent; ctx.font = '700 22px sans-serif'; ctx.fillText('↓', cx, sy + 64);
      }
    });
    ctx.textAlign = 'left';
  } else if (kind === 'punnett') {
    const gx = x + 64, gy = y + 48, s = 88;
    const labels = [['AB', 'Ab', 'aB'], ['紫', '紫', '紫'], ['紫', '粉', '紫'], ['紫', '粉', '白']];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      ctx.fillStyle = r === 2 && c === 2 ? '#f8fafc' : (r === 2 || c === 2) ? '#fce7f3' : '#ede9fe';
      ctx.fillRect(gx + c * s, gy + r * s, s, s);
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(gx + c * s, gy + r * s, s, s);
      ctx.fillStyle = '#1e293b'; ctx.textAlign = 'center'; ctx.font = '700 24px sans-serif';
      ctx.fillText(labels[r + 1][c], gx + c * s + s / 2, gy + r * s + 52);
    }
    ctx.fillStyle = '#15803d'; ctx.font = '700 24px sans-serif';
    ctx.fillText('F₂ 比例 = 9 : 6 : 1', cx, y + h - 32);
    ctx.textAlign = 'left';
  } else if (kind === 'cube') {
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
    ctx.strokeRect(x + 76, y + 135, 165, 165);
    ctx.strokeRect(x + 150, y + 72, 165, 165);
    ctx.beginPath();
    [[x+76,y+135,x+150,y+72],[x+241,y+135,x+315,y+72],[x+76,y+300,x+150,y+237],[x+241,y+300,x+315,y+237]].forEach(([a,b,c,d])=>{ctx.moveTo(a,b);ctx.lineTo(c,d)});
    ctx.stroke();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.20)';
    ctx.beginPath(); ctx.moveTo(x + 241, y + 300); ctx.lineTo(x + 150, y + 237); ctx.lineTo(x + 315, y + 155); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.font = '700 22px sans-serif';
    ctx.fillText('平面 BDE', x + 152, y + 360);
  } else if (kind === 'trig') {
    ctx.strokeStyle = accent; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 56, y + 310); ctx.lineTo(x + 340, y + 310); ctx.lineTo(x + 170, y + 72); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.12)'; ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = '700 24px sans-serif';
    ctx.fillText('A = 60°', x + 150, y + 54); ctx.fillText('B', x + 36, y + 320); ctx.fillText('C', x + 348, y + 320);
    ctx.fillStyle = '#dc2626'; ctx.fillText('S_max = √3', x + 136, y + 368);
  } else if (kind === 'incline') {
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x + 36, y + 246, w - 72, 26);
    ctx.fillStyle = '#2563eb'; ctx.fillRect(x + 74, y + 188, 76, 58);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 22px sans-serif'; ctx.fillText('m', x + 102, y + 222);
    ctx.fillStyle = '#dc2626'; ctx.font = '700 24px sans-serif'; ctx.fillText('v₀ = 6 m/s →', x + 162, y + 216);
    ctx.fillStyle = '#334155'; ctx.fillText('光滑水平面 · 动量守恒', x + 76, y + 324);
  } else if (kind === 'battery') {
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
    ctx.strokeRect(x + 56, y + 115, 110, 170); ctx.strokeRect(x + 230, y + 115, 110, 170);
    ctx.fillStyle = '#dbeafe'; ctx.fillRect(x + 58, y + 185, 106, 98); ctx.fillRect(x + 232, y + 185, 106, 98);
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 110, y + 140); ctx.lineTo(x + 110, y + 60); ctx.lineTo(x + 286, y + 60); ctx.lineTo(x + 286, y + 140); ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.font = '700 22px sans-serif';
    ctx.fillText('e⁻ 外电路 →', x + 136, y + 48);
    ctx.fillStyle = '#1e293b'; ctx.fillText('负极', x + 86, y + 316); ctx.fillText('正极', x + 260, y + 316);
  } else {
    // Clean structured mind-map box for Chinese / English
    const boxes = kind === 'grammar'
      ? ['状语: Faced with...', '主干: students find it...', '定从: which clears...']
      : ['审题立意 · 紧扣关键词', '分论点并列 / 递进', '例证 + 思辨 + 回扣'];
    boxes.forEach((label, i) => {
      const by = y + 52 + i * 112;
      ctx.fillStyle = i === 0 ? '#eff6ff' : i === 1 ? '#fefce8' : '#f0fdf4';
      ctx.fillRect(x + 36, by, w - 72, 74);
      ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.strokeRect(x + 36, by, w - 72, 74);
      ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.font = '700 22px "PingFang SC",sans-serif';
      ctx.fillText(label, cx, by + 40);
    });
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function stationery(T){
  const signs=frontMottos.map(text=>printed(T,1024,128,c=>{
    c.fillStyle='#fffdf4';c.fillRect(0,0,1024,128);c.fillStyle='#be1622';
    c.textAlign='center';c.textBaseline='middle';c.font='900 106px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText(text,512,68,988);c.strokeStyle=c.fillStyle;c.lineWidth=2;c.strokeText(text,512,68,988);
  }));
  const rearBanner=printed(T,1536,160,c=>{
    const g=c.createLinearGradient(0,0,1536,0);
    g.addColorStop(0,'#f6ebd8');g.addColorStop(.5,'#fff9ec');g.addColorStop(1,'#f4e5ce');
    c.fillStyle=g;c.fillRect(0,0,1536,160);
    c.strokeStyle='#b8322a';c.lineWidth=6;c.strokeRect(8,8,1520,144);
    c.fillStyle='#b81d25';c.textAlign='center';c.textBaseline='middle';
    c.font='900 54px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText(rearMotto,768,84,1460);
  });
  const pkPoster=printed(T,384,320,c=>{
    const g=c.createLinearGradient(0,0,0,320);g.addColorStop(0,'#9e181b');g.addColorStop(1,'#c92927');
    c.fillStyle=g;c.fillRect(0,0,384,320);c.strokeStyle='#f5c95c';c.lineWidth=8;c.strokeRect(10,10,364,300);
    c.fillStyle='#ffe27a';c.textAlign='center';c.font='900 52px sans-serif';c.fillText('2135 vs 2136',192,108);
    c.fillStyle='#fff5d6';c.font='900 72px sans-serif';c.fillText('P K',192,196);
    c.fillStyle='#ffd570';c.font='700 28px sans-serif';c.fillText('比学赶超 · 共创佳绩',192,268);
  });
  const coreValues=printed(T,448,280,c=>{
    c.fillStyle='#fffaf0';c.fillRect(0,0,448,280);c.strokeStyle='#be2526';c.lineWidth=10;c.strokeRect(8,8,432,264);
    c.fillStyle='#be2526';c.fillRect(24,22,400,48);c.fillStyle='#fff';c.textAlign='center';c.font='bold 30px sans-serif';
    c.fillText('社会主义核心价值观',224,56);
    c.fillStyle='#9b1e21';c.font='bold 29px sans-serif';
    ['富强 · 民主 · 文明 · 和谐','自由 · 平等 · 公正 · 法治','爱国 · 敬业 · 诚信 · 友善'].forEach((s,i)=>c.fillText(s,224,118+i*54));
  });
  const rulesBoard=printed(T,768,384,c=>{
    c.fillStyle='#f8fbff';c.fillRect(0,0,768,384);
    const titles=['高中生日常行为规范','班级量化考核细则','自习纪律公约'];
    for(let p=0;p<3;p++){
      const x=12+p*252;
      c.fillStyle='#fff';c.fillRect(x,10,238,364);c.strokeStyle='#2f69ad';c.lineWidth=4;c.strokeRect(x,10,238,364);
      c.fillStyle='#245c9e';c.fillRect(x,10,238,54);
      c.fillStyle='#fff';c.textAlign='center';c.font='bold 21px sans-serif';c.fillText(titles[p],x+119,44);
      c.fillStyle='#3c4a58';c.textAlign='left';c.font='15px sans-serif';
      for(let l=0;l<10;l++)c.fillRect(x+18,84+l*27,185-((l*37+p*29)%55),6);
    }
  });
  const poster=printed(T,384,512,c=>{
    c.fillStyle='#fffdf7';c.fillRect(0,0,384,512);c.strokeStyle='#ba4239';c.lineWidth=9;c.strokeRect(6,6,372,500);
    c.font='bold 30px sans-serif';c.fillStyle='#ac2825';c.fillText('夏季作息时间表',84,56);c.lineWidth=2;c.strokeStyle='#896962';
    c.fillStyle='#484842';c.font='16px sans-serif';
    const items=[
      '05:15 早读1（读励志信）',
      '06:05 早自习  06:50 早饭',
      '07:05 进班自习',
      '07:50 上午一、二节',
      '09:20 课间操（25分）',
      '09:45 上午三至五节',
      '12:00 午饭  12:20 数自',
      '13:10 午休  14:25 励志信',
      '14:30 下午一至五节',
      '18:30 晚饭  19:00 晚自习',
      '22:10 跑步回寝  22:30 熄灯',
    ];
    items.forEach((s,i)=>{
      c.fillStyle=i%2?'#f7f1e6':'#fffdf7';c.fillRect(18,74+i*38,348,36);
      c.fillStyle='#3a3834';c.fillText(s,28,98+i*38,330);
    });
  });
  const chalkRear=printed(T,1024,256,c=>{
    c.fillStyle='#edf4e8c4';c.font='30px "Kaiti SC",KaiTi,serif';
    c.fillText('违纪榜',34,48);c.font='23px "Kaiti SC",KaiTi,serif';
    ['1. 晚自习说话 -2','2. 桌兜杂乱 -1','3. 跑操迟到 -1'].forEach((s,i)=>c.fillText(s,32,96+40*i));
    c.strokeStyle='#eef4e688';c.lineWidth=2;c.beginPath();c.moveTo(235,20);c.lineTo(235,236);c.stroke();
    c.fillStyle='#fff6d2d0';c.font='32px "Kaiti SC",KaiTi,serif';
    c.fillText('距高考倒计时 · 脚踏实地 步步为营',275,54);
    c.fillStyle='#eaf3e6b8';c.font='24px "Kaiti SC",KaiTi,serif';
    ['语文：整理文言实词 120 讲，默写《阿房宫赋》','数学：完成圆锥曲线专题卷（二）并订正错题','英语：高频词汇表 Unit 5-8 听写准备','理综：晚自习二节限时训练 45 分钟'].forEach((s,i)=>c.fillText(s,275,104+36*i));
  },{transparent:true});
  const rearSheets=printed(T,1024,128,c=>{
    const rnd=rng(2135);
    for(let i=0;i<11;i++){
      const x=14+i*92;
      c.fillStyle='#fbf9f1';c.fillRect(x,8+(i%2)*6,74,104);
      c.strokeStyle='#cbc4b5';c.lineWidth=2;c.strokeRect(x,8+(i%2)*6,74,104);
      c.fillStyle='#59616a';
      for(let l=0;l<8;l++)c.fillRect(x+8,22+(i%2)*6+l*10,48+rnd()*14,3);
    }
  },{transparent:true});
  const hallChalk=printed(T,1280,280,c=>{
    c.fillStyle='#fff9d6d0';c.font='30px "Kaiti SC",KaiTi,serif';
    c.fillText('班级黑板报 · 青春正当时',42,50);
    c.fillStyle='#b8f0d8c8';c.font='24px "Kaiti SC",KaiTi,serif';
    ['本周值日：第一组   早读领读：语文科代表','每日格言：星光不问赶路人，时光不负有心人','午休安静入室，严禁走廊喧哗'].forEach((s,i)=>c.fillText(s,42,102+44*i));
    c.strokeStyle='#f5c4a89c';c.lineWidth=2;c.beginPath();c.moveTo(575,24);c.lineTo(575,256);c.stroke();
    c.fillStyle='#ffd9c2cc';c.font='28px "Kaiti SC",KaiTi,serif';
    c.fillText('本周作业与安排',610,50);
    c.fillStyle='#f0f5ecc4';c.font='22px "Kaiti SC",KaiTi,serif';
    ['周一：数学周测讲评  周二：英语听力专项','周三：理综限时套卷  周四：语文作文素材积累','周五：错题本复盘检查  周六：月考总结'].forEach((s,i)=>c.fillText(s,610,98+42*i));
    c.strokeStyle='#ffe78fa8';c.lineWidth=2;c.beginPath();c.arc(1180,145,56,0,Math.PI*2);c.stroke();
    c.fillStyle='#ffe78fc0';c.textAlign='center';c.font='24px "Kaiti SC",KaiTi,serif';c.fillText('冲刺',1180,140);c.fillText('高三',1180,172);
  },{transparent:true});
  const awardBoard=printed(T,768,256,c=>{
    c.fillStyle='#f2efe7';c.fillRect(0,0,768,256);
    for(let i=0;i<6;i++){
      const x=14+i*124;
      c.fillStyle='#fff0a8';c.fillRect(x,14,112,82);
      c.strokeStyle='#c9342b';c.lineWidth=4;c.strokeRect(x+4,18,104,74);
      c.fillStyle='#be2222';c.textAlign='center';c.font='bold 20px sans-serif';c.fillText('奖 状',x+56,48);
      c.fillStyle='#6c5234';c.font='11px sans-serif';c.fillText('学习标兵',x+56,74);
    }
    for(let i=0;i<7;i++){
      const x=16+i*106;
      c.fillStyle='#fffef9';c.fillRect(x,110,96,132);
      c.strokeStyle='#b8b2a6';c.lineWidth=2;c.strokeRect(x,110,96,132);
      c.fillStyle='#c43c35';c.fillRect(x,110,96,18);
      c.fillStyle='#555e66';
      for(let r=0;r<9;r++)c.fillRect(x+8,136+r*11,78,4);
    }
  });
  const honorRoll=printed(T,384,480,c=>{
    c.fillStyle='#fff9f0';c.fillRect(0,0,384,480);
    c.fillStyle='#c12227';c.fillRect(0,0,384,78);
    c.strokeStyle='#e8b84b';c.lineWidth=5;c.strokeRect(8,8,368,464);
    c.fillStyle='#ffe89c';c.textAlign='center';c.font='900 34px "PingFang SC",sans-serif';c.fillText('班级光荣榜',192,52);
    const titles=[['榜眼',74,148,'#d78a2f'],['状元',192,130,'#d42b28'],['探花',310,148,'#2e6fa8']];
    for(const [label,cx,cy,badge] of titles){
      c.fillStyle='#e8edf2';c.fillRect(cx-44,cy,88,108);
      c.strokeStyle=badge;c.lineWidth=4;c.strokeRect(cx-44,cy,88,108);
      c.fillStyle='#d4a66a';c.fillRect(cx-20,cy+18,40,34);
      c.fillStyle='#1f252c';c.fillRect(cx-10,cy+30,5,5);c.fillRect(cx+5,cy+30,5,5);c.fillRect(cx-6,cy+42,12,3);
      c.fillStyle='#243652';c.fillRect(cx-24,cy+56,48,38);
      c.fillStyle=badge;c.fillRect(cx-34,cy+92,68,24);
      c.fillStyle='#fff';c.font='bold 18px sans-serif';c.fillText(label,cx,cy+110);
    }
    c.fillStyle='#9b2323';c.font='bold 20px sans-serif';c.fillText('月考进步之星 · 学科单科王',192,292);
    c.fillStyle='#5c564e';
    for(let r=0;r<6;r++){
      c.fillStyle=r%2?'#f4ece0':'#fffdf7';c.fillRect(24,310+r*24,336,22);
      c.fillStyle='#4a4c52';c.fillRect(36,318+r*24,70,6);c.fillRect(140,318+r*24,104,6);c.fillRect(284,318+r*24,56,6);
    }
  });
  const plaques=pillarQuotes.map(([l1,l2,src])=>printed(T,256,512,c=>{
    c.fillStyle='#f8f3e6';c.fillRect(0,0,256,512);
    c.strokeStyle='#5a3b2c';c.lineWidth=14;c.strokeRect(10,10,236,492);
    c.strokeStyle='#9b7654';c.lineWidth=3;c.strokeRect(24,24,208,464);
    c.fillStyle='#5a3b2c';c.fillRect(24,24,208,34);
    c.fillStyle='#f5e4c2';c.textAlign='center';c.font='bold 18px serif';c.fillText('名 贤 雅 言',128,47);
    c.strokeStyle='#7a5c46';c.lineWidth=3;c.beginPath();c.arc(128,136,48,0,Math.PI*2);c.stroke();
    c.fillStyle='#6d5a4b';c.beginPath();c.arc(128,124,18,0,Math.PI*2);c.fill();
    c.beginPath();c.arc(128,170,28,Math.PI,0);c.fill();
    c.fillStyle='#3d2e24';c.font='bold 26px "Kaiti SC",KaiTi,serif';
    c.fillText(l1,128,262,190);c.fillText(l2,128,314,190);
    c.fillStyle='#786250';c.font='20px "Kaiti SC",KaiTi,serif';c.fillText(src,128,392,186);
    c.fillStyle='#5a3b2c';c.fillRect(58,438,140,26);
    c.fillStyle='#f6e9cc';c.font='15px sans-serif';c.fillText('淅川县第一高级中学',128,456);
  }));
  const page=printed(T,512,360,c=>{
    const rnd=rng(613),paper=c.createLinearGradient(0,0,512,0);
    for(const [t,col] of [[0,'#faf7ed'],[.43,'#fffdf3'],[.5,'#b7b2a2'],[.56,'#f9f6e8'],[1,'#fffef9']])paper.addColorStop(t,col);
    c.fillStyle=paper;c.fillRect(0,0,512,360);
    for(const x of [21,280]){
      c.fillStyle='#608390';c.fillRect(x,21,206,3);c.fillRect(x,34,92,10);
      for(let j=0;j<19;j++){
        c.fillStyle=j%5?'#656563':'#333739';
        for(let k=0;k<(j%5===4?11:21);k++)c.fillRect(x+10*k,61+j*14,4+rnd()*5,2+rnd()*4);
      }
      c.fillStyle='#bd514a';c.fillRect(x+33,141,74,2);c.fillRect(x+87,267,100,2);
    }
  });
  const shaftCanvas=document.createElement('canvas');shaftCanvas.width=128;shaftCanvas.height=256;
  const sc=shaftCanvas.getContext('2d');
  const img=sc.createImageData(128,256);
  for(let y=0;y<256;y++){
    const v=y/255;
    const fy=Math.sin(Math.min(1,v*4.5)*Math.PI*.5)*Math.pow(1-v,1.65);
    for(let x=0;x<128;x++){
      const u=Math.abs(x/127-.5)*2;
      const fx=Math.pow(Math.max(0,1-u*u),2.2);
      const a=Math.round(255*0.095*fx*fy);
      const idx=(y*128+x)*4;
      img.data[idx]=255;img.data[idx+1]=186;img.data[idx+2]=92;img.data[idx+3]=a;
    }
  }
  sc.putImageData(img,0,0);
  const shaftTex=new T.CanvasTexture(shaftCanvas);shaftTex.colorSpace=T.SRGBColorSpace;
  const sunShaft=new T.MeshBasicMaterial({map:shaftTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  return {signs,rearBanner,pkPoster,coreValues,rulesBoard,poster,chalkRear,rearSheets,hallChalk,awardBoard,honorRoll,plaques,page,sunShaft};
}

function createDynamicBoards(T, isSouth, roomLabel) {
  // Left & right matte chalk canvases (non-emissive, rough chalk look)
  const makeChalk = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 768;
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.94,
      metalness: 0,
      transparent: true,
      alphaTest: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    return { canvas, ctx: canvas.getContext('2d'), tex, mat };
  };
  // Center HD backlit electronic whiteboard (glossy glass LCD + emissive glow)
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1280; screenCanvas.height = 720;
  const screenTex = new T.CanvasTexture(screenCanvas);
  screenTex.colorSpace = T.SRGBColorSpace;
  screenTex.anisotropy = 8;
  const screenMat = new T.MeshStandardMaterial({
    map: screenTex,
    emissive: new T.Color(0xffffff),
    emissiveMap: screenTex,
    emissiveIntensity: 0.78,
    roughness: 0.14,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const left = makeChalk();
  const right = makeChalk();
  const screen = { canvas: screenCanvas, ctx: screenCanvas.getContext('2d'), tex: screenTex, mat: screenMat };
  let lastChalkKey = '';
  let lastScreenKey = '';

  function sync(clockState, phase) {
    const boardId = clockState?.slot?.board || 'math-conic';
    const resolved = resolveBoard(boardId, isSouth);
    const chalkKey = `${resolved.lesson.subject}:${resolved.lesson.chalkL.title}`;
    if (chalkKey !== lastChalkKey) {
      lastChalkKey = chalkKey;
      paintChalkBoard(left.ctx, left.canvas.width, left.canvas.height, resolved.lesson.chalkL, isSouth ? 7 : 1);
      paintChalkBoard(right.ctx, right.canvas.width, right.canvas.height, resolved.lesson.chalkR, isSouth ? 11 : 3);
      left.tex.needsUpdate = true;
      right.tex.needsUpdate = true;
    }
    const screenKey = `${resolved.key}:${clockState?.label || ''}`;
    if (screenKey !== lastScreenKey) {
      lastScreenKey = screenKey;
      paintElectronicBoard(screen.ctx, screen.canvas.width, screen.canvas.height, resolved, clockState, roomLabel);
      screen.tex.needsUpdate = true;
    }
    // Electronic LCD glows distinctly vs matte chalkboards without blowing out text under ACES tone mapping
    screen.mat.emissiveIntensity = resolved.standby ? 0.14 : (phase === 'night' ? 0.74 : phase === 'dusk' ? 0.66 : 0.50);
  }

  return { left, right, screen, sync };
}

function dressRoom(T,r,assets,lite){
  const root=new T.Group(), D=r.depth, wide=r.dais[0]*2, mid=r.wall+r.dais[0];
  root.name='书香 · '+r.name;
  root.position.set(r.origin[0],r.height,r.origin[1]);root.rotation.y=Math.atan2(r.forward[0],r.forward[1]);
  const random=rng(r.desks*31+7),pick=a=>a[Math.floor(random()*a.length)];
  const boxes=[],pages=[],dummy=new T.Object3D();
  function box(u,v,base,w,d,h,color,yaw=0){boxes.push([u,base+h/2,v,w,h,d,color,yaw])}
  function stack(u,v,base,n,scale=1,maxH=9){
    const start=base;
    for(let k=0;k<n;k++){
      const x=u+(random()-.5)*.024,z=v+(random()-.5)*.023,rot=(random()-.5)*.30;
      const w=scale*(.182+.044*random()),d=scale*(.238+.048*random()),h=.011+.017*random();
      if(base-start+h>maxH)break;
      box(x,z,base,w,d,h,pick(papers),rot);base+=h;
      box(x,z,base,w+.004,d+.005,.0026,pick(covers),rot);base+=.0026;
    }
    return base;
  }
  for(const [u,v,aisleSide] of desks(r)){
    const side=random()<.5?1:-1;
    stack(u-.155,v-.024,.50,lite?5:8+Math.floor(random()*4),.94,.225);
    stack(u+.152,v-.026,.50,lite?5:7+Math.floor(random()*5),.94,.225);
    const tall=lite?3+Math.floor(random()*5):5+Math.floor(random()*8);
    stack(u+.205*side,v+.035,.779,tall,1.0,.34);
    if(random()<.62){
      stack(u-.215*side,v+.055,.779,2+Math.floor(random()*(lite?3:6)),.95,.22);
    }
    // Photo 6/8/10/12: NO water cups on desks! Instead add cluttered exam papers, tissue packs, pen cups & cushions.
    const x=u-side*.05,z=v-.032;
    if(random()<.86){
      const rot=(random()-.5)*.26;
      box(x,z,.779,.36,.26,.009,pick(papers),rot);
      pages.push([x,.791,z,.362,1,.262,0xffffff,rot]);
      // Second overlapping exam sheet / worksheet
      if(random()<.64){
        const r2=rot+(random()-.5)*.45;
        pages.push([x+(random()-.5)*.11,.795,z+(random()-.5)*.07,.28,1,.21,0xfaf6ec,r2]);
      }
      if(random()<.55)box(x+.042,z-.036,.799,.009,.146,.009,pick([0x253954,0x962924,0x282835]),rot+.55);
    }else stack(x,z,.779,2+Math.floor(random()*3),.96,.12);
    // Soft-pack tissue box (green / blue pack) or compact pen holder instead of water cup
    if(random()<.26){
      box(u-side*.24,v-.07,.779,.16,.095,.058,pick([0x63b55a,0x4e99d4,0xe8d9b8]),(random()-.5)*.35);
    }else if(!lite&&random()<.42){
      box(u-side*.295,v-.01,.779,.068,.068,.095,pick([0x4d5966,0x7d8c99,0x3c5d78]),.08);
    }
    // Desk-corner pink/white name sticker
    if(random()<.55){
      box(u+.26*side,v-.17,.780,.072,.042,.002,pick([0xf4a8bc,0xf6f3ea]),0);
    }
    // Grey fabric cushion on some student stools
    if(random()<.30){
      box(u,v-.465,.428,.33,.24,.024,pick([0x6d747c,0x58626e,0x828890]),(random()-.5)*.12);
    }
    // Occasional stray white sheet on floor
    if(random()<.08){
      pages.push([u+(random()-.5)*.35,.008,v-.32,.21,1,.15,0xf7f4eb,random()*3.14]);
    }
    if(!lite&&random()<.38)stack(u+side*.19,v-.01,.005,6+Math.floor(random()*8),1.0,.32);
    if(aisleSide!==0&&random()<.38){
      const hx=u+aisleSide*.392,hz=v-.05;
      box(hx,hz,.36,.075,.22,.24,pick([0x1d2129,0x263142,0x3a3d42,0xc7892e,0x584a40]),.04*aisleSide);
      box(hx,hz,.59,.014,.09,.065,0x282d36,0);
    }
  }
  for(const k of [.25,.75]){
    const v=D*k;
    for(let i=0;i<7;i++)stack(r.width-.19,v+(i-3)*.28,.93,4+Math.floor(random()*8),1.0,.30);
    for(let i=0;i<9;i++)box(r.width-.19,v+1.06+i*.028,.93,.207,.025,.23+random()*.064,pick(covers));
  }
  const deskV=D-r.lecternDepth;
  stack(mid-.64,deskV,1.021,6);stack(mid+.57,deskV+.025,1.021,8);
  box(mid-.08,deskV+.03,1.021,.404,.276,.023,0xe6e0cd);
  pages.push([mid-.08,1.045,deskV+.03,.404,1,.276,0xffffff,0]);
  const cabU=mid+wide*.33;
  stack(cabU-.24,.42,.954,6);stack(cabU+.20,.42,.954,5);

  const paint=new T.MeshStandardMaterial({roughness:.84});
  function batch(list,geo,material,shadows){
    if(!list.length)return;
    const mesh=new T.InstancedMesh(geo,material,list.length);
    mesh.castShadow=shadows;mesh.receiveShadow=true;
    list.forEach(([x,y,z,w,h,d,color,angle],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.y=angle;dummy.scale.set(w,h,d);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(color));
    });
    mesh.computeBoundingSphere();root.add(mesh);
  }
  batch(boxes,new T.BoxGeometry(),paint,!lite);
  const spread=new T.PlaneGeometry(1,1,12,1).rotateX(-Math.PI/2).rotateY(Math.PI);
  const attr=spread.attributes.position;
  for(let i=0;i<attr.count;i++)attr.setY(i,.010*Math.abs(Math.sin(attr.getX(i)*2*Math.PI)));
  spread.computeVertexNormals();batch(pages,spread,assets.page,false);

  function pin(mat,x,y,z,w,h,rotY){
    const sheet=new T.Mesh(new T.PlaneGeometry(w,h),mat);sheet.rotation.y=rotY;
    sheet.position.set(x,y,z);sheet.receiveShadow=true;root.add(sheet);return sheet;
  }

  const isNorth=r.origin[0]>80;
  const boards = createDynamicBoards(T, !isNorth, r.name);
  const hotaiClock = createHoTaiClock(T, { width: 0.86, height: 0.54, depth: 0.036, year: 2026, month: 6, day: 8, countdownDays: 0 });
  hotaiClock.group.position.set(mid, 2.795, D - 0.165);
  hotaiClock.group.rotation.y = Math.PI;
  root.add(hotaiClock.group);

  // Front wall (facing -v, rotY = PI) — mottos flank the centered HoTai LED calendar cleanly.
  pin(assets.signs[0],mid+1.72,2.795,D-.176,2.22,.32,Math.PI);
  pin(assets.signs[1],mid-1.72,2.795,D-.176,2.22,.32,Math.PI);
  pin(assets.poster,mid-3.33,2.16,D-.176,.57,.76,Math.PI);
  // Left & right matte slate chalkboards (hand-drawn chalk problems)
  pin(boards.left.mat, mid+2.035, 1.78, D-.293, 1.44, 1.40, Math.PI);
  pin(boards.right.mat, mid-2.035, 1.78, D-.293, 1.44, 1.40, Math.PI);
  // Center HD backlit electronic whiteboard / multimedia display (distinct glossy glowing digital quality)
  const screenMesh = pin(boards.screen.mat, mid, 1.777, D-.295, 2.34, 1.30, Math.PI);
  screenMesh.receiveShadow = false;

  // Rear wall (facing +v, rotY = 0)
  const rearU=mid-wide*.03, rearW=wide*.54;
  pin(assets.chalkRear,rearU,1.02,.202,rearW*.94,.80,0);
  pin(assets.rearSheets,rearU,1.59,.176,rearW*.94,.34,0);
  pin(assets.rearBanner,rearU,2.14,.176,3.85,.40,0);
  pin(assets.pkPoster,mid-wide*.34,2.40,.176,.88,.72,0);
  pin(assets.coreValues,mid-wide*.38,1.76,.176,.96,.58,0);
  pin(assets.rulesBoard,mid+wide*.29,2.14,.176,1.85,.92,0);

  // Photos 6, 8, 10, 11: Real classroom ceiling fans (2 white 4-blade fans), back-door row of 7 blue water jugs,
  // stainless steel electric water boiler + compact dispenser, and cylindrical tower AC in south/corner room!
  const fanMat=new T.MeshStandardMaterial({color:0xebede9,roughness:.45,metalness:.22});
  for(const fu of [mid-1.75,mid+1.75]){
    const fan=new T.Group();fan.position.set(fu,3.18,D*.46);
    const stem=new T.Mesh(new T.CylinderGeometry(.022,.022,.36,8),fanMat);stem.position.y=.18;fan.add(stem);
    const hub=new T.Mesh(new T.CylinderGeometry(.11,.11,.07,12),fanMat);fan.add(hub);
    for(let b=0;b<4;b++){
      const blade=new T.Mesh(new T.BoxGeometry(.54,.014,.11),fanMat);
      const ang=(b*Math.PI)/2+.35;
      blade.position.set(Math.cos(ang)*.34,0,Math.sin(ang)*.34);
      blade.rotation.y=-ang;fan.add(blade);
    }
    root.add(fan);
  }
  // Row of 7 wrapped 18.9L blue purified water jugs + stainless electric boiler along rear wall (Photo 11!)
  const jugMat=new T.MeshStandardMaterial({color:0x5baad6,transparent:true,opacity:.78,roughness:.18,metalness:.06});
  const capMat=new T.MeshStandardMaterial({color:0x2b6ba8,roughness:.45});
  const boilerMat=new T.MeshStandardMaterial({color:0xd2d7dc,roughness:.24,metalness:.78});
  const jugGeo=new T.CylinderGeometry(.135,.135,.42,12);
  const neckGeo=new T.CylinderGeometry(.042,.068,.08,10);
  for(let j=0;j<6;j++){
    const ju=r.wall+.62+j*.33;
    const jug=new T.Mesh(jugGeo,jugMat);jug.position.set(ju,.21,.34);root.add(jug);
    const neck=new T.Mesh(neckGeo,capMat);neck.position.set(ju,.45,.34);root.add(neck);
  }
  // Compact white tabletop dispenser + stainless electric water boiler beside back door
  const dispStand=new T.Mesh(new T.BoxGeometry(.34,.68,.34),fanMat);dispStand.position.set(r.wall+.28,.34,.36);root.add(dispStand);
  const topJug=new T.Mesh(jugGeo,jugMat);topJug.position.set(r.wall+.28,.90,.36);root.add(topJug);
  const boiler=new T.Mesh(new T.CylinderGeometry(.16,.16,.54,16),boilerMat);boiler.position.set(r.wall+.28,.96,.82);root.add(boiler);
  const boilerTable=new T.Mesh(new T.BoxGeometry(.42,.68,.42),new T.MeshStandardMaterial({color:0xc99652,roughness:.68}));
  boilerTable.position.set(r.wall+.28,.34,.82);root.add(boilerTable);

  // Cylindrical white tower AC unit in the rear-window corner of South/Corner classroom (Photo 11!)
  if(!isNorth||r.corner){
    const acCyl=new T.Mesh(new T.CylinderGeometry(.19,.20,1.76,18),fanMat);
    acCyl.position.set(r.width-.38,.88,.38);root.add(acCyl);
    const acVent=new T.Mesh(new T.BoxGeometry(.12,.88,.04),new T.MeshStandardMaterial({color:0x363b42,roughness:.5}));
    acVent.position.set(r.width-.38,1.18,.57);root.add(acVent);
  }

  // Corridor exterior wall of this classroom (facing -u into corridor, rotY = -PI/2)
  const exLen=D-2*(1.015+.575)-.34;
  pin(assets.hallChalk,r.wall-.131,.775,D/2,exLen*.94,.84,-Math.PI/2);
  pin(assets.awardBoard,r.wall-.139,1.675,D*.31,2.24,.60,-Math.PI/2);
  pin(assets.awardBoard,r.wall-.139,1.675,D*.69,2.24,.60,-Math.PI/2);
  pin(assets.honorRoll,r.wall-.141,1.81,D*.50,.74,.86,-Math.PI/2);

  if(!r.corner&&isNorth){
    for(let b=0;b<2;b++){
      const bv=-11.6*(b+1)+5.8;
      pin(assets.hallChalk,r.wall-.118,.775,bv,7.8,.84,-Math.PI/2);
      pin(assets.awardBoard,r.wall-.124,1.675,bv-2.2,2.16,.59,-Math.PI/2);
      pin(assets.awardBoard,r.wall-.124,1.675,bv+2.2,2.16,.59,-Math.PI/2);
      pin(assets.honorRoll,r.wall-.126,1.81,bv,.72,.84,-Math.PI/2);
    }
    const northPillarU=101.702-r.origin[0];
    for(let j=0;j<=10;j++){
      const pz=197.679+j*(232.581-197.679)/10-r.origin[1];
      pin(assets.plaques[j%assets.plaques.length],northPillarU,1.91,pz,.38,.92,Math.PI/2);
    }
  }else if(!r.corner){
    for(const [idx,pv] of [[0,0.0],[1,9.482]]){
      pin(assets.plaques[idx%assets.plaques.length],-1.812,1.91,pv,.38,.92,Math.PI/2);
    }
  }

  const shafts=new T.Group();
  for(const k of [.25,.75]){
    const v=D*k;
    const beam=new T.Mesh(new T.PlaneGeometry(3.2,6.2),assets.sunShaft);
    beam.position.set(r.width-2.75,1.52,v-.52);
    beam.rotation.set(0,Math.PI/2-.28,1.34);
    shafts.add(beam);
  }
  shafts.visible=false;root.add(shafts);
  return {root,shafts,boards,hotaiClock};
}

function disposeRoomEntry(entry) {
  entry.hotaiClock?.dispose?.();
  const seenGeo = new Set();
  const seenMat = new Set();
  entry.root.traverse((node) => {
    if (node.geometry && !seenGeo.has(node.geometry)) {
      seenGeo.add(node.geometry);
      node.geometry.dispose();
    }
    if (node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        if (m && !seenMat.has(m)) seenMat.add(m);
      }
    }
  });
  for (const board of [entry.boards?.left, entry.boards?.right, entry.boards?.screen]) {
    if (board?.mat) {
      board.mat.map?.dispose?.();
      board.mat.emissiveMap?.dispose?.();
      board.mat.dispose?.();
    }
  }
}

function disposeSharedAssets(assets) {
  if (!assets) return;
  const disposeMat = (m) => {
    if (!m) return;
    m.map?.dispose?.();
    m.dispose?.();
  };
  for (const v of Object.values(assets)) {
    if (Array.isArray(v)) v.forEach(disposeMat);
    else disposeMat(v);
  }
}

export function furnish(T,scene,rooms,lite){
  const groups=new Map();
  let assets=null,emptySince=0;
  return (position,hidden,phase,clockState,predicted)=>{
    const now=performance.now();
    for(const r of Object.values(rooms)){
      const dNow=Math.hypot(position.x-r.origin[0],position.z-r.origin[1]);
      const dPred=predicted?Math.hypot(predicted.x-r.origin[0],predicted.z-r.origin[1]):dNow;
      const dMin=Math.min(dNow,dPred);
      const near=!hidden && Math.abs(position.y-r.height)<5.5 && dMin<48;
      if(near&&!groups.has(r)){
        const entry=dressRoom(T,r,assets??=stationery(T),lite);
        entry.lastSeen=now;
        scene.add(entry.root);
        groups.set(r,entry);
      }
      if(groups.has(r)){
        const entry=groups.get(r);
        const {root,shafts,boards,hotaiClock}=entry;
        if(near){
          entry.lastSeen=now;
          root.visible=true;
          shafts.visible=phase==='dusk';
          boards.sync(clockState,phase);
          hotaiClock?.sync(clockState,phase);
        }else{
          root.visible=false;
          shafts.visible=false;
          // Reclaim GPU geometries & dynamic chalkboard/whiteboard textures after leaving with hysteresis.
          if(dMin>72 && now-entry.lastSeen>15000){
            scene.remove(root);
            disposeRoomEntry(entry);
            groups.delete(r);
          }
        }
      }
    }
    if(groups.size===0&&assets){
      if(!emptySince)emptySince=now;
      else if(now-emptySince>22000){
        disposeSharedAssets(assets);
        assets=null;
        emptySince=0;
      }
    }else{
      emptySince=0;
    }
  };
}

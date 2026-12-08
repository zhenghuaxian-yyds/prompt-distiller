(() => {
  "use strict";

  const messages = document.querySelector("#messages");
  const chatScroll = document.querySelector("#chatScroll");
  const form = document.querySelector("#chatForm");
  const input = document.querySelector("#questionInput");
  const sendButton = document.querySelector("#sendButton");
  const resetButton = document.querySelector("#resetButton");
  const aboutButton = document.querySelector("#aboutButton");
  const aboutDialog = document.querySelector("#aboutDialog");
  const closeAboutButton = document.querySelector("#closeAboutButton");
  const randomQuestionButton = document.querySelector("#randomQuestionButton");
  const voiceButton = document.querySelector("#voiceButton");
  const toast = document.querySelector("#toast");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STORAGE_KEY = "ji-xiaozhu-campus-assistant-v3";
  const LEGACY_STORAGE_KEYS = [
    "ji-xiaozhu-campus-assistant-v2",
    "zcst-campus-assistant-v1"
  ];
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const inputPlaceholder = input?.placeholder || "";
  const WEATHER_CACHE = new Map();
  let lastWeatherCity = "珠海";
  let recognition = null;
  let voiceListening = false;
  let voiceTranscript = "";
  let voiceInterim = "";
  let voiceBaseText = "";
  let voiceHadError = false;
  let voiceShouldSubmit = false;
  if (voiceButton) {
    voiceButton.dataset.voiceFeature = SpeechRecognition ? "supported" : "unsupported";
  }

  const CITY_COORDS = {
    "珠海": [22.2707, 113.5767],
    "北京": [39.9042, 116.4074],
    "上海": [31.2304, 121.4737],
    "广州": [23.1291, 113.2644],
    "深圳": [22.5431, 114.0579],
    "香港": [22.3193, 114.1694],
    "澳门": [22.1987, 113.5439],
    "佛山": [23.0215, 113.1214],
    "东莞": [23.0207, 113.7518],
    "中山": [22.5176, 113.3926],
    "江门": [22.5787, 113.0819],
    "惠州": [23.1115, 114.4152],
    "汕头": [23.3535, 116.6822],
    "湛江": [21.2707, 110.3594],
    "杭州": [30.2741, 120.1551],
    "宁波": [29.8683, 121.5440],
    "南京": [32.0603, 118.7969],
    "苏州": [31.2989, 120.5853],
    "无锡": [31.4912, 120.3119],
    "武汉": [30.5928, 114.3055],
    "成都": [30.5728, 104.0668],
    "重庆": [29.5630, 106.5516],
    "西安": [34.3416, 108.9398],
    "天津": [39.3434, 117.3616],
    "青岛": [36.0671, 120.3826],
    "济南": [36.6512, 117.1201],
    "厦门": [24.4798, 118.0894],
    "福州": [26.0745, 119.2965],
    "长沙": [28.2282, 112.9388],
    "郑州": [34.7466, 113.6254],
    "合肥": [31.8206, 117.2272],
    "南昌": [28.6829, 115.8582],
    "南宁": [22.8170, 108.3665],
    "海口": [20.0440, 110.1983],
    "三亚": [18.2528, 109.5119],
    "昆明": [25.0389, 102.7183],
    "贵阳": [26.6470, 106.6302],
    "沈阳": [41.8057, 123.4315],
    "大连": [38.9140, 121.6147],
    "长春": [43.8171, 125.3235],
    "哈尔滨": [45.8038, 126.5349],
    "石家庄": [38.0428, 114.5149],
    "太原": [37.8706, 112.5489],
    "呼和浩特": [40.8426, 111.7492],
    "乌鲁木齐": [43.8256, 87.6168],
    "拉萨": [29.6520, 91.1721],
    "西宁": [36.6171, 101.7782],
    "银川": [38.4872, 106.2309],
    "兰州": [36.0611, 103.8343]
  };

  const WEATHER_CODES = {
    0: "晴朗",
    1: "大部晴朗",
    2: "局部多云",
    3: "阴天",
    45: "有雾",
    48: "雾凇",
    51: "轻微毛毛雨",
    53: "毛毛雨",
    55: "较强毛毛雨",
    56: "轻微冻雨",
    57: "冻雨",
    61: "小雨",
    63: "中雨",
    65: "大雨",
    66: "轻微冻雨",
    67: "强冻雨",
    71: "小雪",
    73: "中雪",
    75: "大雪",
    77: "米雪",
    80: "小阵雨",
    81: "阵雨",
    82: "强阵雨",
    85: "小阵雪",
    86: "强阵雪",
    95: "雷暴",
    96: "雷暴伴小冰雹",
    99: "雷暴伴冰雹"
  };

  const official = {
    home: "https://www.zcst.edu.cn/",
    intro: "https://www.zcst.edu.cn/xxjj/list.htm",
    majors: "https://www.zcst.edu.cn/zyjs/list.htm",
    admissions: "https://zsb.zcst.edu.cn/",
    faq: "https://zsb.zcst.edu.cn/cjwd/list.htm",
    scores: "https://zsb.zcst.edu.cn/wnfs/list.htm",
    plan: "https://zsb.zcst.edu.cn/zsjh/list.htm",
    scholarship: "https://zsb.zcst.edu.cn/2021/0617/c4655a161739/page.htm",
    transfer: "https://zsb.zcst.edu.cn/2021/0617/c4655a161740/page.htm",
    freshman: "https://zsb.zcst.edu.cn/2026/0713/c4470a193167/page.htm",
    campus: "https://www.zcst.edu.cn/xyfg_4603/list.htm",
    international: "https://iec.zcst.edu.cn/"
  };

  const randomQuestions = [
    "你好呀",
    "今天珠海天气怎么样？",
    "现在几点？",
    "你能做什么？",
    "珠海科技学院在哪？",
    "珠科是一所怎样的学校？",
    "学校有哪些国家级一流专业？",
    "转专业真的零门槛吗？",
    "校园里有哪些学习和生活设施？",
    "珠海机场离学校近吗？",
    "新生报到要看哪份官方通知？",
    "学校的奖助学金有哪些？",
    "珠科有哪些国际合作项目？",
    "计算机相关专业值得关注吗？",
    "招生办电话是多少？"
  ];

  const knowledge = [
    {
      id: "overview",
      title: "认识珠科",
      keywords: [
        "珠海科技学院是一所怎样的学校",
        "珠科怎么样",
        "学校怎么样",
        "什么学校",
        "学校简介",
        "简介",
        "认识珠科",
        "公办",
        "民办",
        "历史",
        "吉林大学",
        "规模",
        "排名",
        "办学定位"
      ],
      body: `
        <p><strong>珠海科技学院</strong>的前身是吉林大学珠海学院，2004 年成立，2021 年转设为独立建制的全日制普通本科高校。学校位于广东珠海，是一所民办本科院校，也是广东省硕士学位授予立项建设单位。</p>
        <ul>
          <li>现有 <mark>18 个二级学院、71 个本科专业</mark>，覆盖 9 大学科门类。</li>
          <li>全日制本科在校生约 <strong>31,000 人</strong>，校园占地约 <strong>2,421 亩</strong>。</li>
          <li>坚持“地方性、应用型”办学定位，重点布局大健康、集成电路与工业软件、低空经济等方向。</li>
        </ul>
        <p>如果你在意的是“适合什么样的学生”，可以继续问专业、升学、就业或校园生活。</p>
      `,
      links: [
        ["学校简介", official.intro],
        ["学校官网", official.home]
      ],
      source: "珠海科技学院官网《学校简介》，数据截至 2026 年 9 月",
      followups: ["学校有哪些王牌专业？", "珠科的升学就业怎么样？", "校园生活方便吗？"]
    },
    {
      id: "strengths",
      title: "优势专业",
      keywords: [
        "王牌专业",
        "优势专业",
        "强势专业",
        "一流专业",
        "国家级",
        "省级一流",
        "特色专业",
        "好专业",
        "专业推荐",
        "哪些专业"
      ],
      body: `
        <p>如果按官方认定来选，珠科目前比较值得关注的专业大致可以分成三档：</p>
        <ul>
          <li><strong>国家级一流本科专业建设点：</strong>旅游管理、计算机科学与技术、制药工程。</li>
          <li><strong>省级一流本科专业建设点：</strong>制药工程、应用化学、计算机科学与技术、机械设计制造及其自动化、旅游管理、电子信息科学与技术、工商管理、金融学。</li>
          <li><strong>特色方向：</strong>学校重点打造大健康与康养教育、集成电路与工业软件、低空经济三类特色专业集群。</li>
        </ul>
        <p>“王牌”不等于适合每个人。选专业时还要一起看课程内容、城市产业、升学和就业路径。</p>
      `,
      links: [
        ["全部专业", official.majors],
        ["招生常见问答", official.faq]
      ],
      source: "珠海科技学院官网《学校简介》及招生网《常见问答》",
      followups: ["计算机专业有什么特色？", "我喜欢医药方向，怎么选？", "商科专业怎么选？"]
    },
    {
      id: "tech-major",
      title: "计算机与工科",
      keywords: [
        "计算机",
        "软件工程",
        "软件",
        "人工智能",
        "大数据",
        "数据科学",
        "电子信息",
        "集成电路",
        "机器人",
        "工业软件",
        "自动化",
        "智能制造",
        "低空",
        "无人机",
        "飞行器"
      ],
      body: `
        <p>计算机与智能制造是珠科很有辨识度的方向。相关专业分布在计算机学院、电子信息工程学院、大数据学院、智能制造与航空学院等。</p>
        <ul>
          <li>计算机学院开设计算机科学与技术、软件工程、网络工程、智能科学与技术、工业软件等专业。</li>
          <li>计算机科学与技术同时是<strong>国家级一流本科专业建设点</strong>；软件工程为省级特色专业。</li>
          <li>智能制造与航空学院覆盖机械、机器人、智能制造工程、无人驾驶航空器系统工程、飞行器设计与工程。</li>
          <li>学校还布局集成电路、工业软件、低空经济等特色班和微专业，但选拔方式与开班安排要以当年通知为准。</li>
        </ul>
      `,
      links: [
        ["专业介绍", official.majors],
        ["特色班介绍", "https://www.zcst.edu.cn/tsbjs/list.htm"]
      ],
      source: "珠海科技学院官网专业介绍与招生网 2026 常见问答",
      followups: ["工业软件专业学什么？", "低空经济方向有哪些专业？", "转专业有什么限制？"]
    },
    {
      id: "health-major",
      title: "医药与健康",
      keywords: [
        "制药",
        "药学",
        "护理",
        "康复",
        "中药",
        "药物",
        "生命科学",
        "食品",
        "健康",
        "医学"
      ],
      body: `
        <p>医药与大健康是珠科重点发展的学科方向之一，专业主要集中在生命科学学院和健康学院。</p>
        <ul>
          <li>制药工程为<strong>国家级一流本科专业建设点</strong>，也是省级一流专业和省级特色专业。</li>
          <li>生命科学学院还开设药物制剂、中药学、药物分析、食品质量与安全、应用化学、新能源材料与器件等专业。</li>
          <li>健康学院覆盖护理学、健康服务与管理、康复治疗学等方向。</li>
        </ul>
        <p>不同医药类专业的选科和身体条件要求可能不同，报考时请查看当年招生专业目录。</p>
      `,
      links: [
        ["专业介绍", official.majors],
        ["招生计划", official.plan]
      ],
      source: "珠海科技学院官网专业介绍与招生常见问答",
      followups: ["制药工程的特色是什么？", "护理学好就业吗？", "招生计划在哪里看？"]
    },
    {
      id: "business-major",
      title: "商科与经管",
      keywords: [
        "会计",
        "金融",
        "工商管理",
        "财务",
        "国际贸易",
        "国贸",
        "经济",
        "商科",
        "人力资源",
        "市场营销",
        "物流",
        "电子商务",
        "旅游管理"
      ],
      body: `
        <p>珠科的商科覆盖会计、金融、工商管理、国际贸易、物流、电子商务与旅游管理等多个方向。</p>
        <ul>
          <li>工商管理、金融学为<strong>省级一流本科专业建设点</strong>；旅游管理为<strong>国家级一流本科专业建设点</strong>。</li>
          <li>学校开设金融学、国际经济与贸易、会计学、工商管理、英语、计算机科学与技术等“2+2”中外学分互认项目。</li>
          <li>商科也常与学校的大健康、低空经济、跨境服务等产业方向结合，选择时可关注特色班。</li>
        </ul>
      `,
      links: [
        ["专业介绍", official.majors],
        ["特色班介绍", "https://www.zcst.edu.cn/tsbjs/list.htm"]
      ],
      source: "珠海科技学院官网专业介绍与招生常见问答",
      followups: ["会计学和金融学怎么选？", "2+2 项目是什么？", "珠科就业情况怎么样？"]
    },
    {
      id: "admission-plan",
      title: "招生计划",
      keywords: [
        "招生计划",
        "计划招生",
        "招多少人",
        "多少人",
        "广东计划",
        "省外计划",
        "7300",
        "招生人数",
        "招生范围"
      ],
      body: `
        <p>根据学校招生网公开的 2026 年信息，学校计划面向全国 <strong>31 个省（自治区、直辖市）</strong>招收本科生 <mark>7,300 人</mark>。</p>
        <ul>
          <li>广东省计划 5,208 人，省外计划 2,019 人。</li>
          <li>广东省普通类计划按历史、物理等不同选科组合分别安排。</li>
          <li>最终招生计划、专业组与选科要求，应以生源省份教育考试院公布的数据为准。</li>
        </ul>
      `,
      links: [
        ["2026 招生计划", official.plan],
        ["招生网", official.admissions]
      ],
      source: "珠海科技学院招生网《常见问答》，2026 年招生信息",
      followups: ["广东招多少人？", "往年录取分数在哪里看？", "服从调剂会退档吗？"]
    },
    {
      id: "scores",
      title: "录取分数",
      keywords: [
        "多少分",
        "分数线",
        "录取线",
        "录取分数",
        "往年分数",
        "排位",
        "位次",
        "本科线",
        "能上吗",
        "调剂",
        "退档"
      ],
      body: `
        <p>录取分数会随<strong>省份、年份、选科、专业组</strong>变化，不能只用一个数字判断。最有效的方式是查你所在省份过去几年的最低分和最低位次。</p>
        <ul>
          <li>学校官方公开信息提到：近年来在广东省录取最低分超过本科控制线 50 分以上，平均分超过本科控制线 60 分以上。</li>
          <li>在平行志愿批次，投档到学校且符合录取条件、服从专业调剂的考生，学校公开表述为“不退档”。</li>
          <li>分数线只能用作参考，最终还要结合当年计划、专业组和专业热度。</li>
        </ul>
        <p>告诉我你的<strong>省份、选科和位次</strong>，我可以帮你整理下一步该查什么；具体结论仍建议到招生网核对。</p>
      `,
      links: [
        ["往年分数", official.scores],
        ["招生章程", "https://zsb.zcst.edu.cn/2021/0619/c4655a161844/page.htm"]
      ],
      source: "珠海科技学院招生网《常见问答》与往年分数栏目",
      followups: ["广东物理类怎么查？", "服从调剂有什么作用？", "招生办电话是多少？"]
    },
    {
      id: "transfer",
      title: "转专业",
      keywords: [
        "转专业",
        "换专业",
        "调专业",
        "零门槛",
        "不喜欢专业",
        "专业调剂",
        "转出",
        "转入"
      ],
      body: `
        <p>根据珠科招生网公开的 2026 年说明，普通类学生入学一个学期后，转入转出普通类专业实行<strong>“零门槛”</strong>：不面试、不考试，也不设高考成绩、期末成绩或单科成绩要求，提出申请即可转入其他普通类专业。</p>
        <ul>
          <li>艺术类、体育类、音乐类只能在同类别专业内互转；舞蹈编导不可转入或转出。</li>
          <li>“零门槛”不代表随时办理，仍需遵守学校当学期的申请时间、名额与学籍管理流程。</li>
          <li>特殊类型招生、专升本或中外合作项目可能另有规则，应以教务处和当年通知为准。</li>
        </ul>
      `,
      links: [
        ["转专业政策", official.transfer],
        ["招生常见问答", official.faq]
      ],
      source: "珠海科技学院招生网《常见问答》，2026 年",
      followups: ["大一什么时候可以申请？", "艺术类能转普通专业吗？", "转专业后宿舍会调整吗？"]
    },
    {
      id: "scholarship",
      title: "奖助与费用",
      keywords: [
        "奖学金",
        "助学金",
        "资助",
        "贫困",
        "困难",
        "贷款",
        "学费",
        "费用",
        "新生奖学金",
        "筑梦计划",
        "勤工助学"
      ],
      body: `
        <p>学校公开介绍了两项值得新生关注的资助安排：</p>
        <ul>
          <li><strong>新生奖学金：</strong>符合生源省份特殊类型招生控制线等条件的学生，有机会获得四年 100% 学费奖励；后续学年还需满足在校表现、学分、GPA 与无补考等要求。</li>
          <li><strong>筑梦计划：</strong>面向家庭经济困难学生，在满额申请国家助学贷款后仍无法缴纳剩余学费的，学校可提供仅用于缴纳学费的校内无息助学贷款。</li>
        </ul>
        <p>各专业学费、住宿费和当年奖助细则差异较大，应以学校财务、招生网或录取通知书中的正式说明为准。</p>
      `,
      links: [
        ["奖助学金政策", official.scholarship],
        ["招生常见问答", official.faq]
      ],
      source: "珠海科技学院招生网奖助政策与 2026 年常见问答",
      followups: ["新生奖学金怎么评？", "可以申请助学贷款吗？", "各专业学费在哪里看？"]
    },
    {
      id: "campus",
      title: "校园生活",
      keywords: [
        "校园生活",
        "校园环境",
        "环境",
        "宿舍",
        "寝室",
        "食堂",
        "饭堂",
        "图书馆",
        "住宿",
        "校园",
        "风景",
        "面积",
        "生活设施",
        "自习"
      ],
      body: `
        <p>珠科校园位于珠海金湾，按滨海建筑风格整体规划，海风、绿地和开阔的公共空间是校园环境的主要特点。</p>
        <ul>
          <li>校园占地约 <strong>2,421 亩</strong>，官方简介称其为“国内最美大学校园之一”。</li>
          <li>共有 <strong>42 栋宿舍楼</strong>、两大食堂共 8 个饭厅，以及 7 栋教学楼和 2 栋实验楼。</li>
          <li>图书馆建筑面积 5 万余平方米，馆藏文献资源超过 351 万册。</li>
          <li>宿舍具体房型、空调配置、住宿费和热水计费方式会随楼栋及年度安排变化，请以当年的新生入学须知和后勤通知为准。</li>
        </ul>
      `,
      links: [
        ["校园风光", official.campus],
        ["2026 新生入学须知", official.freshman]
      ],
      source: "珠海科技学院官网《学校简介》与招生网新生入学须知",
      followups: ["宿舍情况怎么查？", "学校地址在哪里？", "图书馆有什么资源？"]
    },
    {
      id: "transport",
      title: "地址与交通",
      keywords: [
        "怎么去",
        "交通",
        "地址",
        "在哪",
        "在哪里",
        "在什么地方",
        "学校位置",
        "什么位置",
        "哪个区",
        "哪个城市",
        "高铁",
        "机场",
        "珠海机场",
        "金湾",
        "三灶",
        "导航",
        "接站",
        "到校"
      ],
      body: `
        <p>学校地址是：<strong>广东省珠海市金湾区三灶镇安基东路 8 号</strong>，位于金湾航空新城及珠海机场片区。</p>
        <ul>
          <li>自驾或打车可以直接以“珠海科技学院”或上述地址作为目的地导航。</li>
          <li>从珠海机场前往学校的路面距离较短，但具体接驳公交与班次仍需按当天查询结果安排。</li>
          <li>新生集中报到期间的接站、校园交通与入校安排，请查看当年的《新生入学须知》。</li>
        </ul>
      `,
      links: [
        ["2026 新生入学须知", official.freshman],
        ["在地图中查看", "https://uri.amap.com/search?keyword=%E7%8F%A0%E6%B5%B7%E7%A7%91%E6%8A%80%E5%AD%A6%E9%99%A2"]
      ],
      source: "珠海科技学院官网联系地址与 2026 新生入学须知",
      followups: ["学校周边方便吗？", "新生报到要带什么？", "招生办联系方式？"]
    },
    {
      id: "contact",
      title: "联系方式",
      keywords: [
        "电话",
        "联系",
        "联系方式",
        "招生办",
        "咨询电话",
        "邮箱",
        "官网",
        "地址",
        "客服"
      ],
      body: `
        <p>如果你需要确认录取、专业、报到等具体事项，直接联系学校最可靠：</p>
        <ul>
          <li><strong>招生咨询：</strong>0756-7626272、0756-7626296</li>
          <li><strong>学校党政办：</strong>0756-7626292</li>
          <li><strong>地址：</strong>广东省珠海市金湾区三灶镇安基东路 8 号</li>
        </ul>
        <p>招生高峰期电话可能比较忙，也可以先查看招生网常见问答或在线咨询入口。</p>
      `,
      links: [
        ["学校官网", official.home],
        ["招生网", official.admissions]
      ],
      source: "珠海科技学院官网与招生网公开联系方式",
      followups: ["招生办几点上班？", "录取结果在哪里查？", "新生入学须知在哪里？"]
    },
    {
      id: "freshman",
      title: "新生入学",
      keywords: [
        "新生",
        "入学",
        "报到",
        "录取通知书",
        "新生须知",
        "开学",
        "军训",
        "入学须知",
        "大一",
        "携带"
      ],
      body: `
        <p>新生最重要的资料是学校当年发布的<strong>《新生入学须知》</strong>，里面通常会说明报到时间、缴费方式、档案与党团组织关系、住宿安排和入校流程。</p>
        <ul>
          <li>网络上的“往年攻略”可以参考，但涉及时间、费用和材料时，一定以你当年的通知书和入学须知为准。</li>
          <li>不要通过非官方个人账号缴纳学费或提交身份证、银行卡等敏感信息。</li>
          <li>招生网的“录取查询”可查看录取结果；“常见问答”适合核对通用政策。</li>
        </ul>
      `,
      links: [
        ["2026 新生入学须知", official.freshman],
        ["招生信息", "https://zsb.zcst.edu.cn/4470/list.htm"],
        ["招生常见问答", official.faq]
      ],
      source: "珠海科技学院招生网 2026 年新生入学须知",
      followups: ["军训怎么安排？", "报到需要带什么？", "可以提前寄行李吗？"]
    },
    {
      id: "career",
      title: "升学与就业",
      keywords: [
        "就业",
        "工作",
        "考研",
        "升学",
        "读研",
        "保研",
        "校企",
        "实习",
        "就业率",
        "研究生",
        "毕业"
      ],
      body: `
        <p>珠科的公开资料把升学与产业合作作为重要亮点：</p>
        <ul>
          <li>近四届毕业生超过 <strong>3,200 人</strong>考取国内外研究生，学校公开表述中升学率超过 10%。</li>
          <li>学校与格力电器、汤臣倍健等大量湾区企业开展合作，并建设特色产业学院与实习实践基地。</li>
          <li>2024 届有 618 人、2025 届有 523 人进入 500 强企业就业，签约地区集中在珠海、广州、深圳等大湾区城市。</li>
          <li>学校已与多所高校开展联合培养研究生合作，但“联合培养”不等于本校独立硕士点，报考时需要区分。</li>
        </ul>
      `,
      links: [
        ["招生常见问答", official.faq],
        ["就业网", "https://job.zcst.edu.cn/"]
      ],
      source: "珠海科技学院招生网 2026 年常见问答与学校官网",
      followups: ["哪些专业升学表现好？", "学校有硕士点吗？", "实习机会多吗？"]
    },
    {
      id: "international",
      title: "国际合作",
      keywords: [
        "国际",
        "留学",
        "2+2",
        "港澳",
        "硕士保荐",
        "交换",
        "海外",
        "出国",
        "中外合作",
        "国际项目"
      ],
      body: `
        <p>学校已与 20 个国家和地区、100 多所高校建立交流合作，项目形式包括“2+2”双学位、交换生、3+X 本硕项目、硕士项目和短期交流。</p>
        <ul>
          <li>金融学、国际经济与贸易、会计学、工商管理、英语、计算机科学与技术等专业开设“2+2”中外学分互认项目。</li>
          <li>学校与香港教育大学、香港岭南大学、澳门科技大学等多所港澳高校开展硕士保荐或合作。</li>
          <li>具体合作院校、语言要求、费用和当年名额会变化，请以国际交流与合作处最新通知为准。</li>
        </ul>
      `,
      links: [
        ["国际交流与合作处", official.international],
        ["招生常见问答", official.faq]
      ],
      source: "珠海科技学院官网与招生网 2026 年国际项目信息",
      followups: ["2+2 项目怎么申请？", "港澳硕士保荐有哪些学校？", "国际项目费用多少？"]
    },
    {
      id: "graduate",
      title: "硕士培养",
      keywords: [
        "硕士点",
        "研究生",
        "硕士",
        "博士",
        "联合培养",
        "硕士授予"
      ],
      body: `
        <p>需要区分三个概念：珠科目前是<strong>广东省硕士学位授予立项建设单位</strong>；它与多所高校开展联合培养研究生；这不等同于学校已经拥有全部独立硕士学位授权点。</p>
        <ul>
          <li>学校与吉林大学、华南师范大学、广州中医药大学等开展联合培养合作。</li>
          <li>学校公开信息称，联合培养硕士研究生累计招生 399 名，并建设了“双导师制”。</li>
          <li>如果你准备报考珠科研究生，请以教育部最新学位授权名单和学校研究生招生公告为准。</li>
        </ul>
      `,
      links: [
        ["学校简介", official.intro],
        ["招生常见问答", official.faq]
      ],
      source: "珠海科技学院官网《学校简介》与招生网常见问答",
      followups: ["联合培养是什么意思？", "珠科学生考研情况如何？", "有哪些合作高校？"]
    }
  ];

  let busy = false;
  let toastTimer = null;

  function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = value;
    return div.innerHTML;
  }

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[\s\u3000，。！？、,.!?;；:："'“”‘’（）()【】[\]<>《》]/g, "");
  }

  function findStaticAnswer(question) {
    const text = normalize(question);
    let best = null;
    let bestScore = 0;

    knowledge.forEach((entry) => {
      let score = 0;
      entry.keywords.forEach((keyword) => {
        const needle = normalize(keyword);
        if (needle && text.includes(needle)) {
          score += Math.max(2, needle.length * 1.25);
        }
      });
      if (normalize(entry.title).length && text.includes(normalize(entry.title))) {
        score += 8;
      }
      if (score > bestScore) {
        best = entry;
        bestScore = score;
      }
    });

    if (best && bestScore >= 2) {
      return best;
    }

    return {
      id: "fallback",
      title: "换个问法也可以",
      body: `
        <p>这个问题超出了我目前能可靠回答的范围，我不想编一个看起来像答案的答案。</p>
        <p>不过下面这些我可以直接帮你：</p>
        <ul>
          <li>日常问候、日期时间、天气与简单计算</li>
          <li>珠科的学校概况、专业、招生、转专业与校园生活</li>
          <li>根据已整理的公开资料查找官方信息入口</li>
        </ul>
        <p>如果你问的是录取、缴费或学籍等个人事项，直接联系招生办或查看你的录取通知书最稳妥。</p>
      `,
      links: [
        ["招生网", official.admissions],
        ["学校官网", official.home]
      ],
      source: "吉小珠问答范围说明",
      followups: ["学校有哪些王牌专业？", "招生办电话是多少？", "新生要准备什么？"]
    };
  }

  function answer(id, title, body, source, options = {}) {
    return {
      id,
      title,
      body,
      source,
      links: options.links || [],
      followups: options.followups || []
    };
  }

  function detectCity(text) {
    return Object.keys(CITY_COORDS)
      .sort((a, b) => b.length - a.length)
      .find((city) => text.includes(city)) || null;
  }

  function getForecastOffset(text) {
    if (text.includes("后天")) return 2;
    if (text.includes("明天")) return 1;
    return 0;
  }

  function getDressingAdvice(temperature) {
    if (temperature >= 30) return "天气偏热，短袖、透气和防晒都要安排上。";
    if (temperature >= 24) return "适合轻薄衣物，室内空调环境可以带一件薄外套。";
    if (temperature >= 18) return "早晚可能偏凉，建议薄外套或长袖。";
    if (temperature >= 12) return "建议穿外套，怕冷的话再加一层。";
    return "天气偏冷，注意保暖，外套和长裤更稳妥。";
  }

  function getDateTimeAnswer(text) {
    const now = new Date();
    const asksTime = /几点|现在时间|当前时间|什么时候了/.test(text);
    const asksDate = /几号|几月几|日期|星期几|礼拜几|周几|今天是/.test(text);
    if (!asksTime && !asksDate) return null;

    const dateText = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "long"
    }).format(now);
    const timeText = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(now);

    return answer(
      "date-time",
      "日期与时间",
      `<p>现在是 <strong>${timeText}</strong>，${dateText}。</p><p>时间按中国标准时间（Asia/Shanghai）显示。</p>`,
      "设备时间 · 中国标准时间",
      { followups: ["今天天气怎么样？", "你能做什么？", "珠科在哪里？"] }
    );
  }

  function getMathAnswer(question) {
    const expression = String(question)
      .replace(/[？?。]/g, "")
      .replace(/请|帮我|计算|算一下|等于多少|等于几|结果/g, "")
      .trim();

    if (
      !expression ||
      expression.length > 60 ||
      !/[+\-*/%]/.test(expression) ||
      !/^[\d\s.+\-*/()%]+$/.test(expression)
    ) {
      return null;
    }

    try {
      const value = Function(`"use strict"; return (${expression});`)();
      if (typeof value !== "number" || !Number.isFinite(value)) return null;
      const formatted = Number.isInteger(value)
        ? String(value)
        : value.toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
      return answer(
        "math",
        "简单计算",
        `<p><strong>${escapeHtml(expression)} = ${escapeHtml(formatted)}</strong></p><p>这是本地计算的简单四则运算结果。</p>`,
        "吉小珠 · 本地计算",
        { followups: ["现在几点？", "你能做什么？", "今天天气怎么样？"] }
      );
    } catch {
      return null;
    }
  }

  function getBasicAnswer(question, text) {
    const identityPattern = /你是谁|你叫什么|介绍(一下)?你自己|你的名字/;
    const abilityPattern = /你能做什么|你会什么|有什么功能|怎么用你|可以问你什么/;
    const thankPattern = /谢谢|感谢|辛苦|太好了|帮大忙/;
    const goodbyePattern = /再见|拜拜|下次见|晚安/;
    const moodPattern = /心情不好|不开心|难过|焦虑|好累|有点累|压力大|无聊/;
    const affectionPattern = /喜欢你|爱你|你好可爱|你真棒/;
    const eatingPattern = /吃了吗|吃饭了吗/;
    const doingPattern = /你在干嘛|你在做什么|在吗/;
    const greetingPattern = /^(你好吗|你好|您好|嗨|哈喽|hello|hi|hey|早上好|上午好|中午好|下午好|晚上好|有人吗)(呀|啊|哈|呢|哦|喔|喵)?$/;

    if (identityPattern.test(text)) {
      return answer(
        "identity",
        "认识吉小珠",
        `<p>我是 <strong>吉小珠</strong>，一个属于珠海科技学院的校园问答助手。</p><p>我会整理珠科官网和招生网的公开信息，也能陪你打招呼、查日期时间、看天气和做简单计算。遇到不确定的校园政策，我会直接提醒你去核对官方通知。</p>`,
        "吉小珠 · 助手介绍",
        { followups: ["你能做什么？", "今天珠海天气怎么样？", "珠海科技学院是一所怎样的学校？"] }
      );
    }

    if (abilityPattern.test(text)) {
      return answer(
        "abilities",
        "我能帮你什么",
        `<p>现在可以直接问我这些：</p><ul><li><strong>珠科资料：</strong>学校概况、专业、招生、转专业、奖助、校园生活、交通。</li><li><strong>日常问题：</strong>问候、致谢、日期、时间、心情聊天、简单笑话。</li><li><strong>实用小工具：</strong>珠海及常见城市实时天气、简单四则运算。</li></ul><p>超出资料范围的问题，我会说明边界，不硬编答案。</p>`,
        "吉小珠 · 能力说明",
        { followups: ["你好", "今天珠海天气怎么样？", "现在几点？"] }
      );
    }

    if (thankPattern.test(text)) {
      return answer(
        "thanks",
        "不用客气",
        `<p>不用客气！能帮上忙就好。还要继续问珠科，或者想让我查一下天气？</p>`,
        "吉小珠 · 日常对话",
        { followups: ["继续介绍珠科", "今天天气怎么样？", "你能做什么？"] }
      );
    }

    if (goodbyePattern.test(text)) {
      const isNight = text.includes("晚安");
      return answer(
        "goodbye",
        isNight ? "晚安" : "下次见",
        `<p>${isNight ? "晚安，今天辛苦了。祝你睡个好觉。" : "好呀，下次见。需要珠科资料或者看天气时，再来找吉小珠。"}</p>`,
        "吉小珠 · 日常对话",
        { followups: ["晚安", "明天天气怎么样？", "谢谢你"] }
      );
    }

    if (moodPattern.test(text)) {
      return answer(
        "mood",
        "先缓一缓",
        `<p>听起来你现在有点累。先不用急着把所有事情都解决，给自己几分钟喘口气。</p><p>如果只是想放空，可以去操场或图书馆旁边走走；如果想聊聊，也可以告诉我发生了什么。我不一定能替你解决，但会认真听。</p>`,
        "吉小珠 · 日常对话",
        { followups: ["给我讲个笑话", "学校哪里适合散步？", "今天天气怎么样？"] }
      );
    }

    if (affectionPattern.test(text)) {
      return answer(
        "affection",
        "谢谢你",
        `<p>谢谢你这么说。我会继续认真回答，也会在不确定的时候明确告诉你。</p>`,
        "吉小珠 · 日常对话",
        { followups: ["你能做什么？", "你好", "今天天气怎么样？"] }
      );
    }

    if (eatingPattern.test(text)) {
      return answer(
        "eating",
        "我不吃饭，但我关心你的饭点",
        `<p>我不用吃饭，不过你记得按时吃饭呀。珠科有两大食堂、8 个饭厅，选择还挺多。</p>`,
        "吉小珠 · 日常对话",
        { followups: ["珠科食堂怎么样？", "校园生活怎么样？", "今天天气怎么样？"] }
      );
    }

    if (doingPattern.test(text)) {
      return answer(
        "doing",
        "我在",
        `<p>我在值班。现在可以帮你查珠科资料、看天气、查日期时间，也可以随便聊两句。</p>`,
        "吉小珠 · 日常对话",
        { followups: ["你能做什么？", "今天珠海天气怎么样？", "珠科是什么学校？"] }
      );
    }

    if (/讲个笑话|说个笑话|逗我笑/.test(text)) {
      return answer(
        "joke",
        "珠科限定冷笑话",
        `<p>同学问：“为什么图书馆里不能大声讲笑话？”</p><p>因为大家都怕知识被“笑”掉了……还是去操场笑吧，海风会把尴尬吹走。</p>`,
        "吉小珠 · 日常对话",
        { followups: ["再来一个", "给我一点学习动力", "今天天气怎么样？"] }
      );
    }

    if (greetingPattern.test(text)) {
      const greeting = text.includes("晚上好") ? "晚上好" : text.includes("早上好") ? "早上好" : "你好";
      return answer(
        "greeting",
        greeting,
        `<p>${greeting}，我是 <strong>吉小珠</strong>。我在，今天想了解珠科，还是想先看看天气？</p>`,
        "吉小珠 · 日常对话",
        { followups: ["今天珠海天气怎么样？", "珠海科技学院是一所怎样的学校？", "你能做什么？"] }
      );
    }

    return null;
  }

  async function getWeatherAnswer(question) {
    const text = normalize(question);
    const city = detectCity(text) || lastWeatherCity || "珠海";
    const offset = getForecastOffset(text);
    const cacheKey = `${city}-${offset}`;
    const cached = WEATHER_CACHE.get(cacheKey);

    if (cached && Date.now() - cached.fetchedAt < 10 * 60 * 1000) {
      return cached.value;
    }

    lastWeatherCity = city;
    const [latitude, longitude] = CITY_COORDS[city];
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      timezone: "auto",
      forecast_days: "3"
    });

    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`Weather request failed: ${response.status}`);
      const data = await response.json();
      const daily = data.daily;
      const current = data.current;
      if (!daily?.temperature_2m_max?.length || !daily?.temperature_2m_min?.length) {
        throw new Error("Weather data is incomplete");
      }

      const dayNames = ["今天", "明天", "后天"];
      const dayName = dayNames[offset];
      const code = offset === 0 ? current.weather_code : daily.weather_code?.[offset];
      const condition = WEATHER_CODES[code] || "天气状况暂不明确";
      const high = Math.round(daily.temperature_2m_max[offset]);
      const low = Math.round(daily.temperature_2m_min[offset]);
      const rainChance = daily.precipitation_probability_max?.[offset];
      const rainText = Number.isFinite(rainChance) ? `${rainChance}%` : "暂未提供";
      const source = "Open-Meteo 实时天气预报";

      let details;
      if (offset === 0 && current) {
        const temperature = Math.round(current.temperature_2m);
        const feelsLike = Math.round(current.apparent_temperature);
        details = `
          <p><strong>${city} · ${dayName}</strong> ${condition}，当前 <mark>${temperature}°C</mark>，体感 ${feelsLike}°C。</p>
          <ul>
            <li>今日温度：${low}°C ～ ${high}°C</li>
            <li>降雨概率：${rainText}</li>
            <li>相对湿度：${Math.round(current.relative_humidity_2m)}%</li>
            <li>风速：${Math.round(current.wind_speed_10m)} km/h</li>
          </ul>
          <p>${getDressingAdvice(temperature)}</p>
        `;
      } else {
        details = `
          <p><strong>${city} · ${dayName}</strong>预计${condition}。</p>
          <ul>
            <li>温度：${low}°C ～ ${high}°C</li>
            <li>降雨概率：${rainText}</li>
          </ul>
          <p>${getDressingAdvice(Math.round((high + low) / 2))}</p>
        `;
      }

      const value = answer(
        "weather",
        `${city}天气`,
        `${details}<p>没有说城市时，我会优先按珠海查询；也可以直接问“北京天气”“明天会下雨吗”。</p>`,
        `${source} · 仅作生活参考`,
        {
          links: [
            ["Open-Meteo", "https://open-meteo.com/"],
            ["中国天气网", "https://www.weather.com.cn/"]
          ],
          followups: ["明天会下雨吗？", "适合穿什么？", "后天天气怎么样？"]
        }
      );
      WEATHER_CACHE.set(cacheKey, { value, fetchedAt: Date.now() });
      return value;
    } catch {
      return answer(
        "weather-unavailable",
        "天气暂时没连上",
        `<p>我暂时没有拿到 <strong>${city}</strong> 的实时天气，所以先不猜温度。</p><p>你可以稍后再试，或直接打开天气服务查看最新情况。</p>`,
        "实时天气服务当前不可用",
        {
          links: [
            ["中国天气网", "https://www.weather.com.cn/"],
            ["Open-Meteo", "https://open-meteo.com/"]
          ],
          followups: ["现在几点？", "你能做什么？", "学校在哪里？"]
        }
      );
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async function findAnswer(question) {
    const text = normalize(question);
    if (
      /(珠海科技学院|珠科|学校).*(在哪|哪里|地址|位置|哪个区|哪个城市)/.test(text) ||
      /(在哪|地址|位置).*(珠海科技学院|珠科)/.test(text)
    ) {
      return findStaticAnswer("珠海科技学院地址在哪里");
    }

    if (/天气|气温|几度|下雨|冷不冷|热不热|穿什么/.test(text)) {
      return getWeatherAnswer(question);
    }

    const basic = getBasicAnswer(question, text);
    if (basic) return basic;

    const dateTime = getDateTimeAnswer(text);
    if (dateTime) return dateTime;

    const math = getMathAnswer(question);
    if (math) return math;

    return findStaticAnswer(question);
  }

  function scrollToLatest(behavior = "smooth") {
    requestAnimationFrame(() => {
      chatScroll.scrollTo({
        top: chatScroll.scrollHeight,
        behavior: reduceMotion ? "auto" : behavior
      });
    });
  }

  function adjustTextarea() {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 128)}px`;
    sendButton.disabled = !input.value.trim() || busy;
  }

  function setBusy(value) {
    busy = value;
    sendButton.disabled = value || !input.value.trim();
  }

  function formatTime() {
    return new Intl.DateTimeFormat("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(new Date());
  }

  function createUserMessage(question) {
    const article = document.createElement("article");
    article.className = "message message--user";
    article.innerHTML = `
      <div class="message-content">
        <div class="message-meta">
          <span>${formatTime()}</span>
          <strong>你</strong>
        </div>
        <div class="message-bubble"><p>${escapeHtml(question)}</p></div>
      </div>
    `;
    messages.appendChild(article);
  }

  function createTypingMessage() {
    const article = document.createElement("article");
    article.className = "message message--assistant typing";
    article.innerHTML = `
      <div class="avatar" aria-hidden="true">珠</div>
      <div class="message-content">
        <div class="message-meta">
          <strong>吉小珠</strong>
          <span>正在整理</span>
        </div>
        <div class="message-bubble" aria-label="正在生成回答">
          <i class="typing-dot"></i><i class="typing-dot"></i><i class="typing-dot"></i>
        </div>
      </div>
    `;
    messages.appendChild(article);
    scrollToLatest();
    return article;
  }

  function createAssistantMessage(entry) {
    const article = document.createElement("article");
    article.className = "message message--assistant";
    article.dataset.intent = entry.id;
    const links = (entry.links || [])
      .map(([label, url]) => `<a href="${url}" target="_blank" rel="noreferrer">${label}<span aria-hidden="true">↗</span></a>`)
      .join("");
    const followups = (entry.followups || [])
      .map((label) => `<button class="followup-button" type="button" data-question="${escapeHtml(label)}">${escapeHtml(label)}</button>`)
      .join("");

    article.innerHTML = `
      <div class="avatar" aria-hidden="true">珠</div>
      <div class="message-content">
        <div class="message-meta">
          <strong>吉小珠</strong>
          <span>${formatTime()}</span>
        </div>
        <div class="message-bubble">
          ${entry.body}
          ${links ? `<div class="answer-links">${links}</div>` : ""}
          <div class="answer-source">${escapeHtml(entry.source)}</div>
        </div>
        <div class="message-tools">
          <button class="message-tool" type="button" data-copy>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="8" y="8" width="11" height="11" rx="2"/>
              <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>
            </svg>
            复制回答
          </button>
        </div>
        ${followups ? `<div class="followups" aria-label="继续提问">${followups}</div>` : ""}
      </div>
    `;
    messages.appendChild(article);
    return article;
  }

  function saveHistory(question, intent) {
    try {
      const old = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      const entry = { question, intent, at: Date.now() };
      const next = [...old, entry].slice(-8);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The assistant remains fully usable when storage is unavailable.
    }
  }

  function setIntroVisible(visible) {
    const welcome = messages.querySelector("[data-welcome]");
    const suggestions = messages.querySelector(".suggestion-block");
    if (welcome) welcome.hidden = !visible;
    if (suggestions) suggestions.hidden = !visible;
  }

  async function restoreHistory() {
    try {
      const history = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(history) || !history.length) return;

      setIntroVisible(false);
      for (const item of history.slice(-2)) {
        if (!item || typeof item.question !== "string") continue;
        createUserMessage(item.question);
        createAssistantMessage(await findAnswer(item.question));
      }
      scrollToLatest("auto");
    } catch {
      setIntroVisible(true);
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 1700);
  }

  function setVoiceListening(value) {
    voiceListening = value;
    voiceButton.classList.toggle("is-listening", value);
    voiceButton.setAttribute("aria-label", value ? "结束语音输入" : "语音输入");
    form.classList.toggle("is-listening", value);
    input.placeholder = value ? "正在听，说完会自动发送…" : inputPlaceholder;
  }

  function cancelVoiceInput() {
    voiceShouldSubmit = false;
    voiceHadError = true;
    if (recognition && voiceListening) {
      recognition.abort();
    }
    voiceTranscript = "";
    voiceInterim = "";
    setVoiceListening(false);
  }

  function speechErrorMessage(code) {
    const messages = {
      "not-allowed": "需要允许麦克风权限才能语音输入",
      "service-not-allowed": "浏览器未允许使用语音识别服务",
      "audio-capture": "没有检测到可用的麦克风",
      "no-speech": "没有听清，请再说一次",
      network: "语音识别网络暂时不可用，请稍后再试"
    };
    return messages[code] || "语音输入没有成功，请再试一次";
  }

  function initializeVoiceInput() {
    if (!voiceButton) return;

    if (!SpeechRecognition) {
      voiceButton.classList.add("is-unsupported");
      return;
    }

    try {
      recognition = new SpeechRecognition();
    } catch {
      voiceButton.classList.add("is-unsupported");
      return;
    }
    recognition.lang = "zh-CN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      voiceBaseText = input.value.trim();
      voiceTranscript = "";
      voiceInterim = "";
      voiceHadError = false;
      voiceShouldSubmit = false;
      if (voiceBaseText) input.value = `${voiceBaseText} `;
      setVoiceListening(true);
      adjustTextarea();
      showToast("正在听，说完会自动发送");
    };

    recognition.onresult = (event) => {
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const phrase = event.results[index][0].transcript.trim();
        if (event.results[index].isFinal) {
          voiceTranscript += phrase;
        } else {
          interim += phrase;
        }
      }
      voiceInterim = interim;
      const detected = [voiceBaseText, voiceTranscript, voiceInterim].filter(Boolean).join(" ");
      input.value = detected.replace(/\s+/g, " ").trim();
      adjustTextarea();
      if (voiceTranscript.trim()) voiceShouldSubmit = true;
    };

    recognition.onerror = (event) => {
      voiceHadError = true;
      voiceShouldSubmit = false;
      setVoiceListening(false);
      if (event.error !== "aborted") {
        showToast(speechErrorMessage(event.error));
      }
    };

    recognition.onend = () => {
      setVoiceListening(false);
      const spoken = [voiceBaseText, voiceTranscript || voiceInterim]
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      const shouldSend = Boolean(spoken && voiceShouldSubmit && !voiceHadError);
      voiceShouldSubmit = false;
      voiceTranscript = "";
      voiceInterim = "";

      if (shouldSend) {
        input.value = spoken;
        adjustTextarea();
        showToast("语音已识别，正在发送");
        window.setTimeout(() => ask(spoken), 180);
      } else if (!voiceHadError) {
        input.value = spoken || voiceBaseText;
        adjustTextarea();
        showToast("没有听清，再试一次");
      }
    };

    voiceButton.addEventListener("click", () => {
      if (busy) {
        showToast("我正在回答，请稍等再语音提问");
        return;
      }
      if (voiceListening) {
        recognition.stop();
        return;
      }
      try {
        recognition.start();
      } catch {
        showToast("语音输入暂时无法启动，请稍后再试");
      }
    });
  }

  async function ask(question) {
    const trimmed = question.trim();
    if (!trimmed || busy) return;

    setBusy(true);
    createUserMessage(trimmed);
    input.value = "";
    adjustTextarea();
    scrollToLatest();

    const typing = createTypingMessage();
    const answer = await findAnswer(trimmed);
    const delay = reduceMotion ? 60 : Math.min(1000, 520 + trimmed.length * 8);

    await new Promise((resolve) => window.setTimeout(resolve, delay));
    typing.remove();
    createAssistantMessage(answer);
    saveHistory(trimmed, answer.id);
    setBusy(false);
    scrollToLatest();
  }

  function clearConversation() {
    cancelVoiceInput();
    messages.querySelectorAll(".message:not([data-welcome]), .fallback-note").forEach((element) => element.remove());
    setIntroVisible(true);
    input.value = "";
    adjustTextarea();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage restrictions.
    }
    showToast("已经开启新的对话");
    chatScroll.scrollTo({ top: 0, behavior: "auto" });
    window.setTimeout(() => input.focus({ preventScroll: true }), 50);
  }

  async function copyMessage(button) {
    const message = button.closest(".message-content");
    const bubble = message?.querySelector(".message-bubble");
    if (!bubble) return;
    const links = Array.from(bubble.querySelectorAll(".answer-links a"))
      .map((link) => `${link.textContent.trim()}：${link.href}`)
      .join("\n");
    const text = `${bubble.innerText.trim()}${links ? `\n\n${links}` : ""}`;
    try {
      await navigator.clipboard.writeText(text);
      const oldText = button.innerHTML;
      button.textContent = "已复制";
      window.setTimeout(() => {
        button.innerHTML = oldText;
      }, 1400);
    } catch {
      showToast("当前浏览器未允许复制");
    }
  }

  function handleQuestionButton(button) {
    const question = button.dataset.question;
    if (!question) return;
    ask(question);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask(input.value);
  });

  input.addEventListener("input", adjustTextarea);

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!sendButton.disabled) {
        form.requestSubmit();
      }
    }
  });

  document.addEventListener("click", (event) => {
    const questionButton = event.target.closest("[data-question]");
    if (questionButton) {
      handleQuestionButton(questionButton);
      return;
    }

    const copyButton = event.target.closest("[data-copy]");
    if (copyButton) {
      copyMessage(copyButton);
    }
  });

  resetButton.addEventListener("click", clearConversation);

  randomQuestionButton.addEventListener("click", () => {
    const available = randomQuestions.filter((question) => question !== input.value.trim());
    const nextQuestion = available[Math.floor(Math.random() * available.length)];
    input.value = nextQuestion;
    adjustTextarea();
    input.focus();
  });

  aboutButton.addEventListener("click", () => {
    if (typeof aboutDialog.showModal === "function") {
      aboutDialog.showModal();
    } else {
      window.alert("吉小珠依据珠海科技学院官网和招生网公开资料整理校园问题，也可以回答问候、日期、时间和天气。具体政策以学校官方发布为准。");
    }
  });

  closeAboutButton.addEventListener("click", () => aboutDialog.close());
  aboutDialog.addEventListener("click", (event) => {
    if (event.target === aboutDialog) aboutDialog.close();
  });

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Offline support is an enhancement; the assistant works without it.
      });
    });
  }

  try {
    LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage restrictions.
  }

  voiceButton?.addEventListener("click", () => {
    if (!recognition) {
      showToast("当前浏览器暂不支持语音输入，请使用 Chrome、Edge 或键盘输入");
    }
  });
  initializeVoiceInput();
  adjustTextarea();
  restoreHistory().catch(() => setIntroVisible(true));
  if (window.matchMedia("(min-width: 821px)").matches) {
    window.setTimeout(() => input.focus({ preventScroll: true }), 700);
  }
})();

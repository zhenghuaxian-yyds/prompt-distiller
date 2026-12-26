(() => {
  "use strict";

  const messages = document.querySelector("#messages");
  const chatScroll = document.querySelector("#chatScroll");
  const chatPanel = document.querySelector(".chat-panel");
  const form = document.querySelector("#chatForm");
  const input = document.querySelector("#questionInput");
  const inputCounter = document.querySelector("#inputCounter");
  const sendButton = document.querySelector("#sendButton");
  const resetButton = document.querySelector("#resetButton");
  const aboutButton = document.querySelector("#aboutButton");
  const aboutDialog = document.querySelector("#aboutDialog");
  const closeAboutButton = document.querySelector("#closeAboutButton");
  const mapButton = document.querySelector("#mapButton");
  const mapDialog = document.querySelector("#mapDialog");
  const closeMapButton = document.querySelector("#closeMapButton");
  const mapModeButtons = [...document.querySelectorAll("[data-map-mode]")];
  const amapShell = document.querySelector("#amapShell");
  const amapContainer = document.querySelector("#amapContainer");
  const amapFallback = document.querySelector("#amapFallback");
  const amapFallbackTitle = document.querySelector("#amapFallbackTitle");
  const amapFallbackText = document.querySelector("#amapFallbackText");
  const amapExternalLink = document.querySelector("#amapExternalLink");
  const amapResults = document.querySelector("#amapResults");
  const randomQuestionButton = document.querySelector("#randomQuestionButton");
  const voiceButton = document.querySelector("#voiceButton");
  const scrollBottomButton = document.querySelector("#scrollBottomButton");
  const assistantStatus = document.querySelector("#assistantStatus");
  const mobileAssistantStatus = document.querySelector("#mobileAssistantStatus");
  const toast = document.querySelector("#toast");
  const toastText = document.querySelector("#toastText");
  const toastAction = document.querySelector("#toastAction");
  let toastActionHandler = null;
  let undoSnapshot = null;
  const copyResetTimers = new WeakMap();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HISTORY_STORAGE_KEYS = [
    "ji-xiaozhu-campus-assistant-v4",
    "ji-xiaozhu-campus-assistant-v3",
    "ji-xiaozhu-campus-assistant-v2",
    "zcst-campus-assistant-v1"
  ];
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const inputPlaceholder = input?.placeholder || "";
  const aiConfig = window.ZCST_AI_CONFIG || {};
  const aiProxyUrl = String(aiConfig.endpoint || "").trim();
  const aiEnabled = aiConfig.enabled === true && /^https:\/\//.test(aiProxyUrl);
  const amapConfig = window.ZCST_AMAP_CONFIG || {};
  const amapKey = String(amapConfig.jsApiKey || "").trim();
  const amapSecurityJsCode = String(amapConfig.securityJsCode || "").trim();
  const amapEnabled = amapConfig.enabled === true && Boolean(amapKey);
  const AMAP_MODES = {
    campus: {
      keyword: "珠海科技学院",
      external: "https://uri.amap.com/search?keyword=%E7%8F%A0%E6%B5%B7%E7%A7%91%E6%8A%80%E5%AD%A6%E9%99%A2"
    },
    food: {
      keyword: "三灶镇美食",
      external: "https://uri.amap.com/search?keyword=%E4%B8%89%E7%81%B6%E9%95%87%E7%BE%8E%E9%A3%9F"
    }
  };
  const FOOD_PLATFORM_OPTIONS = {
    milktea: {
      label: "奶茶/茶饮",
      query: "珠海科技学院 奶茶",
      dianping: "https://www.dianping.com/zhuhai/ch10/g34236"
    },
    hotpot: {
      label: "火锅",
      query: "珠海科技学院 火锅",
      dianping: "https://www.dianping.com/zhuhai/ch10/g110"
    },
    snacks: {
      label: "小吃快餐",
      query: "珠海科技学院 小吃",
      dianping: "https://www.dianping.com/zhuhai/ch10/g112"
    },
    general: {
      label: "美食",
      query: "珠海科技学院 美食",
      dianping: "https://www.dianping.com/zhuhai/ch10"
    }
  };
  const MEITUAN_MOBILE_HOME = "https://i.meituan.com/";
  const ZHUHAI_AIRPORT_EXPRESS_HOME = "https://www.zhjckx.com/";
  const WEATHER_CACHE = new Map();
  const MAX_CONTEXT_TURNS = 4;
  const MAX_CONTEXT_PAYLOAD_LENGTH = 1800;
  const MAX_LOCAL_REFERENCE_LENGTH = 700;
  const AI_RATE_LIMIT_MAX = 30;
  const AI_RATE_LIMIT_WINDOW = 60_000;
  const AI_REQUEST_TIMEOUT = 15_000;
  const DEFAULT_SOURCE_POLICY = {
    officialHostSuffixes: [
      "zcst.edu.cn",
      "xszz.edu.cn",
      "jluzh.edu.cn",
      "xxgk.zcst.edu.cn"
    ],
    experientialAnswerIds: new Set([
      "academic-help",
      "campus-access",
      "campus-distance",
      "campus-services",
      "commute",
      "computer-policy",
      "dormitory-access",
      "express",
      "express-early",
      "failed-course",
      "fallback",
      "health-support",
      "makeup-failed",
      "military-phone",
      "student-file",
      "takeout"
    ]),
    mixedAnswerIds: new Set(["military-prep"])
  };
  let sourcePolicy = DEFAULT_SOURCE_POLICY;
  let loadedKnowledgeMeta = null;
  let amapLoaderPromise = null;
  let amapSdkPromise = null;
  let amapSdk = null;
  let amapMap = null;
  let amapGeocoder = null;
  let amapPlaceSearch = null;
  let amapCampusCenter = null;
  let amapCampusMarker = null;
  let amapInfoWindow = null;
  const inlineAnswerMaps = new Map();
  const mapPlaceCache = new Map();
  let activeMapMode = "campus";
  let mapRequestVersion = 0;
  let loadedProgramKnowledge = null;
  let programKnowledgePromise = null;
  let loadedCampusKnowledge = null;
  let campusKnowledgePromise = null;
  let aiRequestTimes = [];
  let aiFailureReason = "";
  let lastWeatherCity = "珠海";
  let recognition = null;
  let voiceListening = false;
  let voiceTranscript = "";
  let voiceInterim = "";
  let voiceBaseText = "";
  let voiceHadError = false;
  let voiceLocalReady = false;
  let voiceNetworkRetryPending = false;
  let voiceNetworkRetryUsed = false;
  const personaState = {
    greetingTurns: 0,
    recentVariants: new Map()
  };
  if (voiceButton) {
    voiceButton.dataset.voiceFeature = SpeechRecognition ? "supported" : "unsupported";
  }
  if (assistantStatus && aiEnabled) {
    assistantStatus.textContent = "校园问答 · DeepSeek 补充回答 · 在线";
  }
  if (mobileAssistantStatus) {
    mobileAssistantStatus.textContent = aiEnabled
      ? "珠海科技学院 · 在线"
      : "珠海科技学院 · 本地资料";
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
    campus: "https://www.zcst.edu.cn/xyfg_4603/list.htm",
    international: "https://iec.zcst.edu.cn/",
    news: "https://www.zcst.edu.cn/89/list.htm",
    facultyOverview: "https://www.zcst.edu.cn/jsgk/list.htm",
    teachers: "https://www.zcst.edu.cn/msfc_4613/list.htm",
    logo: "https://www.zcst.edu.cn/xxbs/list.htm",
    map: "https://uri.amap.com/search?keyword=%E7%8F%A0%E6%B5%B7%E7%A7%91%E6%8A%80%E5%AD%A6%E9%99%A2",
    jwc: "https://www.zcst.edu.cn/_web/_search/api/search/new.rst?locale=zh_CN&request_locale=zh_CN&_p=YXM9NCZ0PTEwNTUmZD0zNTEwJnA9MSZtPVNOJg__&keyword=%E6%95%99%E5%8A%A1%E9%80%9A%E7%9F%A5",
    aid: "https://www.xszz.edu.cn/",
    search: "https://www.zcst.edu.cn/_web/_search/api/search/new.rst?locale=zh_CN&request_locale=zh_CN&_p=YXM9NCZ0PTEwNTUmZD0zNTEwJnA9MSZtPVNOJg__&keyword="
  };

  const OFFICIAL_REFERENCE_RULES = [
    {
      test: /健身|体育|操场|球场|体育馆|跑步|运动场|风雨足球场/,
      links: () => [
        ["校园风光", official.campus],
        ["官网检索体育设施", getOfficialSearchUrl("体育设施")]
      ]
    },
    {
      test: /校车|公交|地铁|交通|打车|怎么去|到校|高铁|机场|导航/,
      links: (question) => [
        ["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"],
        ["珠科地图", official.map],
        [`官网检索“${getOfficialSearchTerm(question)}”`, getOfficialSearchUrl(getOfficialSearchTerm(question))]
      ]
    },
    {
      test: /创业|社团|学生组织|学生会|校园活动|课外活动/,
      links: () => [
        ["校园新闻", official.news],
        ["官网检索学生社团", getOfficialSearchUrl("学生社团")]
      ]
    },
    {
      test: /挂科|补考|重修|成绩|学籍|休学|复学|退学|处分|请假|毕业|学位|论文|课程|考试|学分/,
      links: () => [
        ["教务处通知", official.jwc],
        ["官网检索教务通知", getOfficialSearchUrl("教务通知")]
      ]
    },
    {
      test: /奖学金|助学金|助学贷款|资助|困难认定/,
      links: () => [
        ["学校奖助政策", official.scholarship],
        ["国家学生资助管理中心", official.aid]
      ]
    },
    {
      test: /专业|招生|录取|分数|志愿|计划|专升本|调剂/,
      links: () => [
        ["招生常见问答", official.faq],
        ["往年分数", official.scores],
        ["招生计划", official.plan]
      ]
    },
    {
      test: /宿舍|住宿|门禁|新生|入学|报到|军训/,
      links: () => [
        ["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"],
        ["官网检索新生通知", getOfficialSearchUrl("新生入学")]
      ]
    },
    {
      test: /国际|留学|港澳|交换|海外|中外合作/,
      links: () => [["国际交流与合作处", official.international]]
    },
    {
      test: /学校|珠科|珠海科技学院|校园|吉林大学珠海学院/,
      links: (question) => [
        ["学校简介", official.intro],
        [`官网检索“${getOfficialSearchTerm(question)}”`, getOfficialSearchUrl(getOfficialSearchTerm(question))]
      ]
    }
  ];

  function getOfficialSearchUrl(query) {
    return official.search + encodeURIComponent(query);
  }

  const OFFICIAL_SEARCH_INTENTS = [
    {
      test: /珠海机场|机场.*(?:学校|珠科|近|方便|交通)/,
      term: "珠海机场"
    },
    {
      test: /转专业|换专业|转学/,
      term: "转专业"
    },
    {
      test: /奖学金|助学金|奖助|助学贷款|困难认定/,
      term: "奖助政策"
    },
    {
      test: /学费|住宿费|收费标准|怎么收费/,
      term: "收费标准"
    },
    {
      test: /招生计划|招生专业|招生简章|招生政策/,
      term: "招生政策"
    },
    {
      test: /录取|志愿|分数线/,
      term: "招生录取"
    },
    {
      test: /宿舍.*(?:报修|维修|坏了)|(?:报修|维修).*宿舍/,
      term: "宿舍报修"
    },
    {
      test: /宿舍|住宿|寝室|新生.*(?:报到|入学)|报到/,
      term: "学生宿舍"
    },
    {
      test: /食堂|饭厅|餐厅/,
      term: "学校食堂"
    },
    {
      test: /图书馆|馆藏|藏书/,
      term: "图书馆"
    },
    {
      test: /教务|学籍|补考|重修|成绩|学分|学位|毕业/,
      term: "教务通知"
    },
    {
      test: /健身|体育|运动|球场|操场/,
      term: "体育设施"
    },
    {
      test: /社团|学生会|学生组织/,
      term: "学生社团"
    },
    {
      test: /国际|留学|港澳|交换|中外合作/,
      term: "国际交流"
    },
    {
      test: /专业.*(?:哪些|介绍|设置)|(?:哪些|介绍|设置).*专业/,
      term: "专业介绍"
    },
    {
      test: /校园生活|校园环境|生活条件|生活方便|吃住/,
      term: "校园生活"
    },
    {
      test: /(?:珠科|珠海科技学院|学校).*(?:怎样的|什么样的|什么)学校|学校简介|学校概况|认识珠科|介绍.*(?:珠海科技学院|珠科)/,
      term: "学校简介"
    }
  ];

  function getOfficialSearchTerm(question) {
    const source = String(question || "").replace(/\s+/g, " ").trim();
    const intent = OFFICIAL_SEARCH_INTENTS.find((item) => item.test.test(source));
    if (intent) return intent.term;

    const cleaned = source
      .replace(/请问|麻烦|帮我|查一下|我想知道|想知道|告诉我|介绍一下|说说|一下/g, "")
      .replace(/珠海科技学院|珠科|校园/g, "")
      .replace(/的(?=校园|生活|食堂|宿舍|专业|学校|学院|图书馆)/g, "")
      .replace(/有没有|是不是|是否|能不能|可不可以|可以/g, "")
      .replace(/是一所怎样的|是一所什么样的|是一所什么|是怎样的|什么样的|有哪些|有什么|多少个|多少|几个|几点|怎么样|怎么|怎样|如何|为什么/g, "")
      .replace(/离学校(?:近|远)?吗?|到学校/g, "")
      .replace(/[?？!！。；;，,、\s]/g, "")
      .replace(/^有/, "")
      .replace(/(?:吗|呢|呀|啊)$/g, "")
      .trim();
    return (cleaned && cleaned !== "学校" ? cleaned : "校园信息").slice(0, 20);
  }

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

  const QUICK_FACT_RULES = [
    {
      id: "college-count",
      test: /二级学院.*(几个|多少|几所|数量)|(多少个|几个|多少所).*二级学院|学院数量|学院有多少|有多少个学院/,
      title: "二级学院数量",
      body: `<p>珠海科技学院现设 <mark>{{fact:collegeCount}} 个二级学院</mark>。</p><p>学校同时开设 {{fact:majorCount}} 个本科专业，覆盖 {{fact:disciplineCount}} 大学科门类。</p>`,
      source: "珠海科技学院官网《学校简介》，{{profileVerified}} 复核",
      links: [["学校简介", official.intro]],
      followups: ["学校有多少个本科专业？", "学校有几个学科门类？", "学校有多少在校生？"]
    },
    {
      id: "major-count",
      test: /本科专业.*(多少|几个|数量)|(多少|几个).*本科专业|专业数|开设多少.*专业/,
      title: "本科专业数量",
      body: `<p>学校目前开设 <mark>{{fact:majorCount}} 个本科专业</mark>，覆盖经济学、法学、文学、理学、工学、医学、管理学、艺术学、教育学 {{fact:disciplineCount}} 大学科门类。</p><p><strong>数据口径：</strong>这是学校官网《学校简介》的当前概况口径，最近复核日期为 {{profileVerified}}，不是某一年的招生专业目录。招生资料目前采用 {{admissionsCycle}} 年口径；2027 届考生仍需核对当年专业目录、选科要求和招生计划。</p>`,
      source: "珠海科技学院官网《学校简介》，{{profileVerified}} 复核",
      links: [["全部专业", official.majors], ["学校简介", official.intro]],
      followups: ["学校有几个二级学院？", "有哪些国家级一流专业？", "可以按兴趣推荐专业吗？"]
    },
    {
      id: "discipline-count",
      test: /学科门类|多少个学科|几个学科|学科数量|九大学科/,
      title: "学科门类数量",
      body: `<p>学校本科专业覆盖 <mark>{{fact:disciplineCount}} 大学科门类</mark>：经济学、法学、文学、理学、工学、医学、管理学、艺术学、教育学。</p>`,
      source: "珠海科技学院官网《学校简介》，{{profileVerified}} 复核",
      links: [["学校简介", official.intro], ["专业介绍", official.majors]],
      followups: ["学校有多少个本科专业？", "学校有几个二级学院？", "优势专业有哪些？"]
    },
    {
      id: "campus-area",
      test: /校园.*(多大|面积|几亩|多少亩)|占地.*(多少|几亩)|学校大不大/,
      title: "校园面积",
      body: `<p>珠海科技学院校园占地面积约 <mark>{{fact:campusArea}} 亩</mark>，按滨海建筑风格整体规划。</p>`,
      source: "校园面积沿用 {{campusAreaVerified}} 口径，当前官网简介页待复核",
      links: [["学校简介", official.intro], ["校园风光", official.campus]],
      followups: ["学校环境怎么样？", "学校有多少在校生？", "从珠海机场到学校方便吗？"]
    },
    {
      id: "student-count",
      test: /在校生.*(多少|几人|多少人|数量)|多少.*在校生|学生人数|有多少学生|学校有多少人/,
      title: "在校生规模",
      body: `<p>学校现有全日制普通本科在校生 <mark>{{fact:studentCount}} 余名</mark>。</p>`,
      source: "珠海科技学院官网《学校简介》，{{profileVerified}} 复核",
      links: [["学校简介", official.intro]],
      followups: ["学校有几个二级学院？", "学校有多少个本科专业？", "学校占地面积多大？"]
    },
    {
      id: "founding",
      test: /哪年(创办|成立|建校|创建)|哪一年(创办|成立|建校|创建)|(创办|成立|建校|创建).*(哪年|哪一年|时间)|始建于|学校历史|建校多久/,
      title: "学校创办时间",
      body: `<p>珠海科技学院的前身吉林大学珠海学院成立于 <mark>2004 年 5 月 18 日</mark>。</p><p>2021 年 2 月，学校经教育部批准转设为独立建制的珠海科技学院。</p>`,
      source: "珠海科技学院官网《学校简介》",
      links: [["学校简介", official.intro]],
      followups: ["吉林大学珠海学院是珠科吗？", "学校是公办还是民办？", "学校现在有多少个专业？"]
    },
    {
      id: "predecessor",
      test: /吉林大学珠海学院.*(珠科|是现在|一样|改名|转设)|(珠科|学校).*(前身|吉林大学珠海学院)|为什么改名为珠海科技学院/,
      title: "吉林大学珠海学院与珠科",
      body: `<p>是的。珠海科技学院的前身就是吉林大学珠海学院，2004 年建校，2021 年转设为独立建制的珠海科技学院。</p>`,
      source: "珠海科技学院官网《学校简介》",
      links: [["学校简介", official.intro]],
      followups: ["学校哪年创办的？", "学校是公办还是民办？", "学校有哪些优势专业？"]
    },
    {
      id: "school-nature",
      test: /公办还是民办|民办还是公办|学校性质|什么类型.*学校|本科还是专科|是不是全日制|是本科吗/,
      title: "学校性质",
      body: `<p>珠海科技学院是一所经教育部批准设立的<strong>全日制民办普通本科高校</strong>，不是专科院校，也不是公办本科。</p>`,
      source: "珠海科技学院官网《学校简介》",
      links: [["学校简介", official.intro]],
      followups: ["学校哪年创办的？", "学校排名怎么样？", "本科生有多少人？"]
    },
    {
      id: "ranking",
      test: /学校排名|民办排名|软科排名|排名怎么样|全国第几|广东第几/,
      title: "学校排名",
      body: `<p>学校官网公开表述为：稳居软科中国民办高校排名前三，连续六年名列广东省民办高校第一。</p>`,
      source: "珠海科技学院官网《学校简介》，2026-12-09 复核",
      links: [["学校简介", official.intro]],
      followups: ["学校是公办还是民办？", "学校的优势专业有哪些？", "学校升学就业怎么样？"]
    },
    {
      id: "faculty",
      test: /师资|老师怎么样|教师队伍|教授多不多|博导/,
      title: "师资力量",
      body: `<p>学校官网《师资概况》列有：二级教授 {{fact:facultySecondProfessors}} 名、博士生导师 {{fact:facultyDoctoralSupervisors}} 名、省级教学名师 {{fact:facultyProvincialTeachingStars}} 名、南粤优秀教师 {{fact:facultyNanyueTeachers}} 名。</p><p>不同学院和专业的教师配置会有差异，想了解某个专业可以继续指定专业名称。</p>`,
      source: "珠海科技学院官网《师资概况》，{{profileVerified}} 复核",
      links: [["师资概况", official.facultyOverview], ["名师风采", official.teachers]],
      followups: ["计算机专业师资怎么样？", "学校有多少个专业？", "学校排名怎么样？"]
    },
    {
      id: "student-activities",
      test: /社团|学生组织|校园活动|课外活动|学生会|活动多不多/,
      core: /学生组织|校园活动|课外活动|学生会|活动多不多|社团.*(?:多少|几个|哪些|数量|多不多)|(?:多少|几个|哪些|数量).*社团|^学校有?社团(?:吗|么|呢)?$/,
      title: "社团与校园活动",
      body: `<p>学校官网公开信息提到：校级学生组织 5 个、院级学生组织 105 个、学生社团 72 个，近三年开展校园文化活动 825 场。</p>`,
      source: "珠海科技学院官网首页公开数据",
      links: [["校园新闻", "https://www.zcst.edu.cn/89/list.htm"], ["学校简介", official.intro]],
      followups: ["学校有哪些社团？", "校园生活怎么样？", "学校有几个食堂？"]
    },
    {
      id: "campus-count",
      test: /几个校区|多少校区|校区数量|有几个校区/,
      title: "校区位置",
      body: `<p>学校公开的日常办学地址为珠海市金湾区三灶镇安基东路 8 号的珠海金湾校区。招生与新生资料也统一使用这一地址。</p><p>如涉及继续教育、国际项目或特定合作办学地点，则需要看对应项目通知。</p>`,
      source: "珠海科技学院官网与招生网公开地址",
      links: [["学校地址与新生资料", "{{source:freshman}}"], ["珠科地图", official.map]],
      followups: ["学校地址是什么？", "附近有地铁吗？", "怎么去学校？"]
    },
    {
      id: "campus-distance",
      test: /离市区|远不远|附近.*地铁|有没有地铁|交通方便吗|偏不偏/,
      title: "学校与市区交通",
      body: `<p>学校位于珠海金湾三灶，距香洲主城区通常需要约 40 至 60 分钟车程，具体会受路况影响。珠海目前没有城市地铁直达学校，主要依靠公交、城际铁路接驳或打车。</p><p>出发前用实时导航查看路线最稳妥。</p>`,
      source: "珠海科技学院地址与珠海公共交通公开信息",
      links: [["地图导航", "https://uri.amap.com/search?keyword=%E7%8F%A0%E6%B5%B7%E7%A7%91%E6%8A%80%E5%AD%A6%E9%99%A2"]],
      followups: ["珠海机场离学校近吗？", "学校地址是什么？", "怎么去学校？"]
    },
    {
      id: "commute",
      test: /走读|外宿|不住校|不住宿舍/,
      title: "走读与外宿",
      body: `<p>走读或外宿通常需要按学校学生管理和公寓管理规定申请，是否有年级、家庭或安全方面的条件，需要咨询辅导员和学院。</p><p>新生报到期间建议先按学校住宿安排办理，确认政策后再决定是否申请。</p>`,
      source: "校园住宿管理咨询说明",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]],
      followups: ["宿舍几人间？", "宿舍可以自选吗？", "宿舍门禁几点？"]
    },
    {
      id: "dormitory-bathroom",
      test: /独立卫浴|独立卫生间|洗澡.*哪里|热水.*宿舍|宿舍.*热水|卫生间/,
      title: "宿舍卫浴与热水",
      body: `<p>{{admissionsCycle}} 年新生入学须知可以确认的是<strong>空调四人间</strong>，但不同宿舍楼栋的卫浴、热水和使用方式可能有差异。</p><p>建议在选宿舍前查看当年宿舍楼栋说明，或在新生群向辅导员确认具体楼栋配置。</p>`,
      source: "珠海科技学院《{{admissionsCycle}} 年新生入学须知》与公寓安排",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]],
      followups: ["宿舍几人间？", "宿舍门禁几点？", "宿舍可以自选吗？"]
    },
    {
      id: "dormitory-access",
      test: /门禁|查寝|熄灯|断电|几点关|宿舍.*几点|宿舍.*关/,
      title: "宿舍门禁与作息",
      body: `<p>宿舍门禁、熄灯和查寝要求可能按楼栋、学期或节假日调整，没有一条全年固定不变的时间。</p><p>新生可在入住时查看宿舍公告或询问宿管；晚归、请假和特殊出入通常需要按公寓管理规定登记。</p>`,
      source: "珠海科技学院学生公寓管理规定",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]],
      followups: ["宿舍几人间？", "宿舍有独立卫浴吗？", "学校可以走读吗？"]
    },
    {
      id: "campus-access",
      test: /封闭管理|出入校|校门.*几点|校门.*关|能随便出校|校门管理/,
      title: "校门与出入管理",
      body: `<p>学校并非中学式的全封闭管理，但校门和宿舍通常有门禁、身份核验与请假管理制度。具体开放时段和访客规则以保卫处、辅导员及当期通知为准。</p>`,
      source: "珠海科技学院校园出入管理说明",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"], ["珠科地图", official.map]],
      followups: ["宿舍门禁几点？", "学校可以走读吗？", "怎么联系学校？"]
    },
    {
      id: "takeout",
      test: /外卖|点餐.*送|送餐.*学校/,
      title: "校园外卖",
      body: `<p>校园内通常可以点外卖，但配送可能只能送到校门或指定外卖点，具体是否允许送入宿舍区以学校、保卫和公寓通知为准。</p><p>建议填写清楚楼栋或指定取餐点，并及时取餐。</p>`,
      source: "校园外卖配送说明 · 具体以现场规则为准",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"], ["校园风光", official.campus]],
      followups: ["学校有几个食堂？", "宿舍门禁几点？", "校园生活怎么样？"]
    },
    {
      id: "sports-facilities",
      test: /体育设施|操场|球场|体育馆|跑步|运动场|健身/,
      core: /体育设施|操场|球场|体育馆|跑步|运动场|风雨足球场/,
      title: "体育与运动设施",
      body: `<p>学校有风雨足球场等运动场地，军训和大型活动常在风雨足球场举行。篮球、羽毛球等具体场馆的开放与预约方式可能按学期调整，可查看校园地图和场馆公告。</p>`,
      source: "珠海科技学院校园设施与军训报道",
      links: [["校园风光", official.campus], ["学校新闻", "https://www.zcst.edu.cn/89/list.htm"]],
      followups: ["学校有哪些社团？", "校园生活怎么样？", "学校有几个食堂？"]
    },
    {
      id: "teaching-facilities",
      test: /教学设施|实训中心|实验实训|集成电路人才培养基地|天然产物提取实验室|气相色谱|液相色谱|机器人产业学院实验室|航空动力装置实验室|航空飞行专修室|重点实验室/,
      title: "教育教学设施",
      body: `<p>学校围绕信息技术、集成电路、智能制造、生物医药和航空等方向建设实践教学平台。本次资料可确认的代表性设施包括：</p><ul><li>广东省集成电路人才培养基地：面向集成电路设计、制造与测试开展实践教学。</li><li>天然产物提取、气相色谱和高效液相色谱实验室：支撑化学、药学、食品等专业的实验教学与科研检测。</li><li>机器人产业学院实验室：配备工业机器人、自动化产线和工控设备，服务机器人工程、自动化等专业。</li><li>航空动力装置实验室与航空飞行专修室：用于航空动力结构认知、飞行原理和航空文化体验。</li></ul><p>具体开放时间、预约方式和可使用对象以学院或实验室当期安排为准。</p>`,
      source: "珠海科技学院《教育教学设施介绍》公开资料整理 · 2026-12",
      sourceKind: "compiled",
      links: [
        ["专业介绍", official.majors],
        ["官网检索“教育教学设施”", getOfficialSearchUrl("教育教学设施")],
        ["查看来源条款", "./sources.html#facilities"]
      ],
      followups: ["集成电路人才培养基地是什么？", "机器人工程专业学什么？", "学校的实验条件怎么样？"]
    },
    {
      id: "campus-infrastructure",
      test: /教学科研仪器|设备总值|(?:多少栋|几栋|多少座).*(?:教学楼|实验楼|宿舍楼)|(?:教学楼|实验楼|宿舍楼).*(?:几栋|多少栋|多少座)|教师公寓|国学院/,
      title: "校园基础设施",
      body: `<p>根据校方公开基础设施介绍，学校教学科研仪器设备总价值 <mark>{{fact:equipmentValueYuan}}元</mark>，共有教学楼 {{fact:teachingBuildings}} 栋、实验楼 {{fact:labBuildings}} 栋、宿舍楼 {{fact:dormBuildings}} 栋、教师公寓 {{fact:teacherApartments}} 栋。</p><p>另一份校园空间资料将宿舍楼统计为 43 栋，说明当前仍存在 42/43 两种公开口径，具体数量需向公寓管理部门核实。</p><ul><li>图书馆建筑面积 {{fact:libraryAreaSqm}}平方米，馆藏图书 {{fact:bookCount}}册。</li><li>食堂为两大食堂、8 个饭厅，其中包含教工餐厅。</li><li>国学院园区规划用地约 9.6 万平方米，总建筑面积约 4.8 万平方米，主要包含学术交流中心、专家楼、国学院教学楼、健康学院教学楼及教师办公楼。</li></ul><p>设施数量是大口径统计，具体楼栋用途和开放范围以校园现场及管理部门通知为准。</p>`,
      source: "珠海科技学院《校园基础设施建设完善，全面提升文化品味》资料整理",
      sourceKind: "compiled",
      links: [
        ["学校简介", official.intro],
        ["校园风光", official.campus],
        ["查看来源条款", "./sources.html#infrastructure"]
      ],
      followups: ["学校图书馆有多大？", "学校有几个食堂？", "校园里有哪些教学设施？"]
    },
    {
      id: "student-info-change",
      test: /学籍.*(修改|变更|更正)|(修改|变更|更正).*(学籍|姓名|身份证)|改姓名|改身份证/,
      title: "学籍基本信息修改",
      body: `<p>学籍信息修改适用于学生在校期间经公安部门变更身份信息后，导致身份信息与学籍信息不一致的情况。办理时先填写《广东省普通、成人高等教育本专科在校生信息修改申请表》。</p><ul><li><strong>修改姓名：</strong>提供户口簿及身份证。</li><li><strong>修改身份证号码：</strong>提供户口簿、身份证及户口所在地公安机关证明；涉及出生日期变更的，还需医学出生证明。</li><li><strong>移居港澳：</strong>提供户籍注销证明、港澳居民来往内地通行证和港澳居民身份证，身份证号码统一改为通行证号。</li></ul><p>材料通常由二级学院汇总审核后交教务处。现有通知对应 2025-2026 学年第二学期，截止日期为 2026 年 3 月 12 日 16:00，现已过期；新学期办理时间请以教务处新通知为准。涉嫌弄虚作假的不予受理。</p>`,
      source: "珠海科技学院教务处校教字〔2026〕8 号通知（2025-2026 学年第二学期）",
      sourceKind: "notice",
      links: [
        ["官网检索教务通知", official.jwc],
        ["查看来源条款", "./sources.html#student-info"]
      ],
      followups: ["学籍信息修改需要什么材料？", "学籍信息修改去哪里办理？", "转专业有什么要求？"]
    },
    {
      id: "military-phone",
      test: /军训.*(手机|电子产品)|(手机|电子产品).*军训/,
      title: "军训期间手机使用",
      body: `<p>军训时可以携带手机，但训练、集合和教官明确要求收起的时段不能使用。各营连的管理尺度可能不同，以当年军训通知、教官和辅导员要求为准。</p>`,
      source: "校园军训常见管理说明 · 具体以当年要求为准",
      links: [["学校新闻", "https://www.zcst.edu.cn/89/list.htm"]],
      followups: ["军训多长时间？", "军训要准备什么？", "军训可以请假吗？"]
    },
    {
      id: "military-prep",
      test: /军训.*(准备|带什么|需要|注意|累不累|辛苦吗)|(准备|带什么|注意).*军训/,
      title: "军训准备",
      body: `<p>建议准备舒适运动鞋、吸汗袜子、防晒用品、大容量水杯、纸巾和透气衣物。训练期间注意补水、防暑和按时休息，身体不适要及时向教官或辅导员报告。</p><p>{{admissionsCycle}} 级军训为 {{fact:militaryStart}}至{{fact:militaryEnd}}，共 {{fact:militaryDays}} 天。</p>`,
      source: "珠海科技学院 {{admissionsCycle}} 级军训报道与校园军训常见建议",
      links: [["学校新闻", "https://www.zcst.edu.cn/89/list.htm"]],
      followups: ["军训多长时间？", "军训可以带手机吗？", "新生报到要看什么？"]
    },
    {
      id: "military-training",
      test: /军训/,
      title: "军训时长",
      body: `<p>根据学校 {{admissionsCycle}} 级军训报道，军训时间为 <mark>{{fact:militaryStart}}至{{fact:militaryEnd}}，共 {{fact:militaryDays}} 天</mark>。</p><p>建议准备舒适运动鞋、防晒用品、水杯和透气衣物；具体日程以当年军训通知为准。</p>`,
      source: "珠海科技学院二级学院 {{admissionsCycle}} 级军训报道",
      links: [["学校新闻", "https://www.zcst.edu.cn/89/list.htm"]],
      followups: ["军训要准备什么？", "新生报到要看什么？", "学校宿舍几人间？"]
    },
    {
      id: "express-early",
      test: /快递.*(提前|先寄|能寄|可以寄|寄到学校)|提前.*(寄快递|寄包裹|快递)/,
      title: "提前寄快递",
      body: `<p>可以提前寄到学校，但不建议寄得太早，以免站点保管时间过长或被退回。建议临近报到再寄，收件人写本人姓名和手机号，地址使用：广东省珠海市金湾区三灶镇安基东路 8 号珠海科技学院，邮编 519041。</p><p>大件行李也可考虑到校后购买或使用校园代收点。</p>`,
      source: "校园快递与新生收件常见说明",
      links: [["新生入学须知", "{{source:freshman}}"]],
      followups: ["快递点在哪里？", "新生报到要带什么？", "宿舍几人间？"]
    },
    {
      id: "express",
      test: /快递|包裹|取件|菜鸟驿站|快递驿站|邮寄到学校/,
      title: "校园快递点",
      body: `<p>校园快递中心和菜鸟驿站位于学校生活区，常见快递会集中在菜鸟驿站或独立品牌取件点。校园指引中主驿站位于<strong>音乐舞蹈学院、南 2 门附近</strong>。</p><p>收件地址可写：<strong>广东省珠海市金湾区三灶镇安基东路 8 号珠海科技学院</strong>，邮编 519041。</p><p>新学期站点可能调整，到校后在地图里搜索“珠海科技学院快递中心”最稳妥。</p>`,
      source: "校园快递指引汇总 · 站点可能随学期调整",
      links: [
        ["地图搜索", "https://uri.amap.com/search?keyword=%E7%8F%A0%E6%B5%B7%E7%A7%91%E6%8A%80%E5%AD%A6%E9%99%A2%E5%BF%AB%E9%80%92%E4%B8%AD%E5%BF%83"],
        ["新生入学须知", "{{source:freshman}}"]
      ],
      followups: ["学校地址是什么？", "新生报到怎么安排？", "宿舍几人间？"]
    },
    {
      id: "national-scholarship-timing",
      test: /国家奖学金.*(什么时候|多久|发放|到账|几月发)|国奖.*(什么时候|发放|到账)/,
      title: "国家奖学金发放时间",
      body: `<p>国家奖学金每学年评审一次。按公开资助政策，高校一般应在 10 月 31 日前完成评审，并在 11 月 30 日前将国家奖学金一次性发放给获奖学生。</p><p>各校实际到账日期可能略有差异，以学校学生资助中心通知为准。</p>`,
      source: "国家学生资助管理中心公开政策",
      links: [
        ["国家学生资助管理中心", "https://www.xszz.edu.cn/"],
        ["学校奖助政策", official.scholarship]
      ],
      followups: ["国家奖学金多少钱？", "国家励志奖学金多少钱？", "国家助学金多少钱？"]
    },
    {
      id: "national-scholarship",
      test: /国家奖学金(?!.*励志)|国奖/,
      title: "国家奖学金",
      body: `<p>本专科生国家奖学金现行标准为 <mark>每生每年 10,000 元</mark>，每学年评审一次。</p><p>它奖励特别优秀的全日制本专科在校生，通常面向二年级及以上学生。学校和学院的评审细则、名额分配以当年通知为准。</p>`,
      source: "国家学生资助政策：2024 年起本专科生国家奖学金提高至 10000 元/年",
      links: [
        ["国家学生资助管理中心", "https://www.xszz.edu.cn/"],
        ["学校奖助政策", official.scholarship]
      ],
      followups: ["国家励志奖学金多少钱？", "国家助学金多少钱？", "新生奖学金怎么评？"]
    },
    {
      id: "inspirational-scholarship",
      test: /国家励志奖学金/,
      title: "国家励志奖学金",
      body: `<p>本专科生国家励志奖学金现行标准为 <mark>每生每年 6,000 元</mark>，用于奖励品学兼优的家庭经济困难学生。</p>`,
      source: "国家学生资助政策（2024 年起调整标准）",
      links: [
        ["国家学生资助管理中心", "https://www.xszz.edu.cn/"],
        ["学校奖助政策", official.scholarship]
      ],
      followups: ["国家奖学金多少钱？", "国家助学金多少钱？", "学校怎么认定家庭经济困难？"]
    },
    {
      id: "national-grant",
      test: /国家助学金/,
      title: "国家助学金",
      body: `<p>本专科生国家助学金现行平均资助标准为 <mark>每生每年 3,700 元</mark>，高校通常会在一定区间内分档发放，具体档位以学校当年评审通知为准。</p>`,
      source: "国家学生资助政策（2024 年起调整标准）",
      links: [
        ["国家学生资助管理中心", "https://www.xszz.edu.cn/"],
        ["学校奖助政策", official.scholarship]
      ],
      followups: ["国家奖学金多少钱？", "国家励志奖学金多少钱？", "助学贷款怎么申请？"]
    },
    {
      id: "scholarship-overview",
      test: /奖学金.*(哪些|种类|多少|怎么)|奖助学金|有哪些奖学金|新生奖学金|四年学费/,
      title: "奖学金与助学金",
      body: `<p>可以先把奖学金分成两类看：</p><ul><li><strong>国家级：</strong>国家奖学金 10,000 元/年；国家励志奖学金 6,000 元/年；国家助学金平均 3,700 元/年。</li><li><strong>学校层面：</strong>设有优秀新生奖学金、筑梦计划等，具体条件和名额以当年政策为准。</li></ul>`,
      source: "国家学生资助政策与珠海科技学院招生网奖助信息",
      links: [
        ["国家学生资助管理中心", "https://www.xszz.edu.cn/"],
        ["学校奖助政策", official.scholarship]
      ],
      followups: ["国家奖学金多少钱？", "国家励志奖学金多少钱？", "新生奖学金怎么评？"]
    },
    {
      id: "makeup-failed",
      test: /补考.*(没过|挂了|失败|不及格)|(没过|挂了).*补考/,
      title: "补考未通过怎么办",
      body: `<p>补考仍未通过，通常需要参加该课程的<strong>重修</strong>。重修合格后才能取得课程学分。</p><p>重修一般需按教务处或学院通知在教务系统报名，并按要求跟班学习、参加考核；具体学期和流程以当期通知为准。</p>`,
      source: "一般课程考核与重修流程 · 以珠海科技学院教务处通知为准",
      links: [["官网检索教务通知", official.jwc]],
      followups: ["重修怎么报名？", "挂科影响毕业吗？", "怎么查看成绩？"]
    },
    {
      id: "retake",
      test: /重修.*(怎么|报名|流程|时间)|怎么.*重修/,
      title: "重修报名",
      body: `<p>重修通常由教务处在每学期发布报名通知，学生按通知进入教务系统报名。部分课程可能跟班重修或单独开班，是否需要缴费以及考试安排要以当期通知为准。</p>`,
      source: "珠海科技学院教务处重修报名通知",
      links: [["官网检索教务通知", official.jwc]],
      followups: ["补考没过怎么办？", "挂科影响毕业吗？", "重修成绩怎么计算？"]
    },
    {
      id: "failed-course",
      test: /挂科|不及格|补考|重修|考试没过/,
      title: "挂科、补考与毕业",
      body: `<p>挂科本身不等于不能毕业，但<strong>必须通过补考或重修</strong>，并修满培养方案规定的全部学分，才能正常毕业。</p><ul><li>如果补考、重修一直未通过，会因学分不足影响毕业。</li><li>学士学位通常还要求满足学校规定的平均绩点、论文及其他条件。</li><li>补考、重修时间和次数以教务处及学院当学期通知为准。</li></ul>`,
      source: "一般学籍与培养规则说明 · 具体以珠海科技学院教务处规定为准",
      links: [["官网检索教务通知", official.jwc]],
      followups: ["补考没过怎么办？", "重修怎么报名？", "毕业需要修满多少学分？"]
    },
    {
      id: "tuition",
      test: /学费.*(多少|多少钱|标准)|(多少|多少钱).*学费|一年.*多少钱|每年.*多少钱|费用多少|收费多少/,
      title: "{{admissionsCycle}} 年学费与住宿费",
      body: `<p>根据学校 {{admissionsCycle}} 年新生入学须知：</p><ul><li>艺术类相关专业学费约 <strong>{{fact:tuitionArt}} 元/学年</strong>。</li><li>数据科学与大数据技术约 <strong>{{fact:tuitionDataScience}} 元/学年</strong>。</li><li>其他专业约 <strong>{{fact:tuitionGeneral}} 元/学年</strong>。</li><li>住宿费 <strong>{{fact:accommodationFee}} 元/学年</strong>，空调四人间，不含水电费。</li></ul><p>不同专业和年份可能有调整，请以录取通知书及当年收费标准为准。</p>`,
      source: "珠海科技学院《{{admissionsCycle}} 年新生入学须知》",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]],
      followups: ["住宿费多少钱？", "新生奖学金怎么评？", "学校宿舍几人间？"]
    },
    {
      id: "dormitory",
      test: /(?:宿舍|寝室).*(?:几人间|有空调|空调|住宿费|多少钱|费用)|(?:几人间|有空调|空调).*(?:宿舍|寝室)|住宿费.*(?:多少|标准|一年)/,
      title: "宿舍与住宿费",
      body: `<p>根据 {{admissionsCycle}} 年新生入学须知，学校住宿标准为 <mark>{{fact:accommodationFee}} 元/生/学年</mark>，<strong>空调四人间，不含水电费</strong>。</p><p>不同楼栋的具体布局和生活配套可能略有差异，宿舍由新生按当年线上报到流程选择或安排。</p>`,
      source: "珠海科技学院《{{admissionsCycle}} 年新生入学须知》",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]],
      followups: ["宿舍可以自选吗？", "住宿费多少钱？", "学校有几个食堂？"]
    },
    {
      id: "nearby-food",
      test: /(?:附近|周边|学校旁边).*(?:好吃|美食|吃|餐厅)|有什么好吃|哪里好吃|好吃.*推荐|觅食|宵夜/,
      title: "学校周边美食",
      body: `<p>如果不想走远，可以先看校内食堂；想换口味，周边主要集中在三灶镇区和安基东路生活圈，金湾华发商都等商圈的餐饮选择会更多一些。</p><p>具体店铺、评分和营业时间变化很快，我不把店名当成固定答案。出发前用地图或点评软件确认最稳妥。</p>`,
      source: "校园周边生活建议与地图检索 · 非官方",
      sourceKind: "experience",
      links: [
        ["地图搜索：三灶镇美食", "https://uri.amap.com/search?keyword=%E4%B8%89%E7%81%B6%E9%95%87%E7%BE%8E%E9%A3%9F"],
        ["地图搜索：金湾华发商都", "https://uri.amap.com/search?keyword=%E9%87%91%E6%B9%BE%E5%8D%8E%E5%8F%91%E5%95%86%E9%83%BD"],
        ["美团搜索：珠科周边美食", "https://i.meituan.com/s/%E7%8F%A0%E6%B5%B7%E7%A7%91%E6%8A%80%E5%AD%A6%E9%99%A2%20%E7%BE%8E%E9%A3%9F"],
        ["大众点评：珠海美食", "https://www.dianping.com/zhuhai/ch10"]
      ],
      followups: ["学校有几个食堂？", "校园生活怎么样？", "学校在哪？"]
    },
    {
      id: "dining",
      test: /(?:学校)?(?:有几个|几座|多少|哪些)食堂|食堂.*(?:几座|几个|数量)|饭厅.*(?:几个|多少)/,
      title: "学校食堂",
      body: `<p>学校共有<strong>两大食堂、8 个饭厅</strong>，其中包含教工餐厅，日常餐饮选择比较丰富。</p>`,
      source: "珠海科技学院官网《学校简介》",
      links: [
        ["学校简介", official.intro],
        ["查看来源条款", "./sources.html#infrastructure"]
      ],
      followups: ["宿舍几人间？", "校园生活怎么样？", "学校有多少栋宿舍楼？"]
    },
    {
      id: "library-hours",
      test: /图书馆.*(几点|开放|开门|闭馆|时间)|(几点|开放时间).*图书馆/,
      title: "图书馆开放时间",
      body: `<p>图书馆开放时间会随学期、考试周和节假日调整，我没有一个全年固定不变的时间表。建议查看图书馆官网或到馆入口公告。</p><p>如果你要安排自习，可以先按主要教学日白天开放来预留时间，再以当天公告为准。</p>`,
      source: "珠海科技学院图书馆公告",
      links: [["图书馆官网", "https://lib.zcst.edu.cn/"]],
      followups: ["图书馆有多大？", "学校哪里适合自习？", "学校有几个食堂？"]
    },
    {
      id: "library",
      test: /图书馆|藏书|馆藏|自习.*哪里|书.*多不多/,
      title: "图书馆",
      body: `<p>学校图书馆建筑面积 {{fact:libraryAreaSqm}}平方米，馆藏文献资源超过 <strong>{{fact:bookCount}}册</strong>，是校园学习与自习的主要场所之一。</p>`,
      source: "珠海科技学院官网《学校简介》与校园基础设施公开资料",
      links: [
        ["学校简介", official.intro],
        ["校园风光", official.campus],
        ["查看来源条款", "./sources.html#infrastructure"]
      ],
      followups: ["学校有几个食堂？", "校园学习氛围怎么样？", "学校面积多大？"]
    },
    {
      id: "motto",
      test: /校训|学校精神|学校口号/,
      title: "校训",
      body: `<p>珠海科技学院校训为：<mark>爱国、勤奋、和谐、创新</mark>。</p>`,
      source: "珠海科技学院官网《学校标识》",
      links: [["学校标识", "https://www.zcst.edu.cn/xxbs/list.htm"]],
      followups: ["学校哪年创办的？", "学校是什么性质？", "学校排名怎么样？"]
    },
    {
      id: "checkin-time",
      test: /(什么时候|哪天|几号|时间).*报到|报到.*(什么时候|哪天|几号|时间)|开学时间/,
      title: "新生报到时间",
      body: `<p>{{admissionsCycle}} 级新生的具体报到日期写在<strong>录取通知书</strong>上，学校提醒不要提前或延期报到；无故逾期两周不报到会取消入学资格。</p><p>到校前还需要完成缴费和线上报到等步骤，具体以当年《新生入学须知》为准。</p>`,
      source: "珠海科技学院《{{admissionsCycle}} 年新生入学须知》",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]],
      followups: ["新生报到要带什么？", "学费多少钱？", "军训多长时间？"]
    },
    {
      id: "admission-result",
      test: /录取结果|录取查询|查录取|是否被录取/,
      title: "录取结果查询",
      body: `<p>可以在珠海科技学院招生网的“录取查询”入口查询录取结果。最终结果以生源省份教育考试院和学校正式录取信息为准。</p>`,
      source: "珠海科技学院招生网",
      links: [["录取查询", "https://zsb.zcst.edu.cn/"], ["招生信息", "https://zsb.zcst.edu.cn/4470/list.htm"]],
      followups: ["录取通知书什么时候到？", "招生办电话多少？", "新生报到时间是什么时候？"]
    },
    {
      id: "admission-letter",
      test: /录取通知书.*(什么时候|多久|寄|到)|通知书.*寄出|通知书.*物流/,
      title: "录取通知书",
      body: `<p>录取通知书一般在对应批次录取结束后由学校寄出，邮寄进度以学校招生网或官方查询渠道为准。</p><p>如果长时间未收到，先核对录取信息与收件电话，再联系招生办查询。</p>`,
      source: "珠海科技学院招生网",
      links: [["招生网", official.admissions]],
      followups: ["录取结果在哪里查？", "招生办电话多少？", "新生报到时间是什么时候？"]
    },
    {
      id: "upgrade",
      test: /专升本|专插本|普通专升本/,
      title: "普通专升本",
      body: `<p>珠海科技学院招收普通专升本学生，招生专业与考试要求按当年广东省普通专升本政策和学校招生简章执行。学校招生网已发布后续年份的专升本专业信息。</p>`,
      source: "珠海科技学院招生网专升本信息",
      links: [["招生网", official.admissions], ["招生信息", "https://zsb.zcst.edu.cn/4470/list.htm"]],
      followups: ["专升本有哪些专业？", "招生计划在哪里看？", "招生办电话多少？"]
    },
    {
      id: "minor",
      test: /辅修|第二专业/,
      title: "辅修与辅修学位",
      body: `<p>学校公开信息显示，开设辅修专业 4 个：商务英语、日语、应用统计学、会计；开设辅修学士学位专业 2 个：商务英语、金融学。</p><p>报名条件与开班安排以教务处当年通知为准。</p>`,
      source: "珠海科技学院招生网 {{admissionsCycle}} 年常见问答",
      links: [["招生常见问答", official.faq], ["官网检索教务通知", official.jwc]],
      followups: ["可以修双学位吗？", "转专业难吗？", "特色班有哪些？"]
    },
    {
      id: "double-degree",
      test: /双学位|中外双学位|2\+2/,
      title: "双学位项目",
      body: `<p>学校在金融学、国际经济与贸易、会计学、工商管理、英语、计算机科学与技术等专业开设“2+2”中外学分互认项目。前两年在珠科学习，符合条件后赴国外合作高校完成后续课程，满足双方要求可获得中外双学士学位。</p>`,
      source: "珠海科技学院招生网与国际交流合作处",
      links: [["国际交流与合作处", official.international], ["招生常见问答", official.faq]],
      followups: ["2+2 项目怎么申请？", "国际项目费用多少？", "有哪些合作高校？"]
    },
    {
      id: "featured-class",
      test: /特色班|实验班|订单班|哪些班/,
      title: "特色班",
      body: `<p>学校 {{admissionsCycle}} 年公开信息提到设置 28 个特色班，聚焦人工智能、低空经济、生物医药、新能源、金融科技、粤澳跨境服务等方向。</p><p>特色班通常在入学后于二级学院内选拔，学校公开说明不额外收取费用；具体专业和名额以当年通知为准。</p>`,
      source: "珠海科技学院招生网 {{admissionsCycle}} 年常见问答",
      links: [["特色班介绍", "https://www.zcst.edu.cn/tsbjs/list.htm"], ["招生常见问答", official.faq]],
      followups: ["特色班怎么选拔？", "低空经济有哪些专业？", "学校有哪些优势专业？"]
    },
    {
      id: "postgraduate-recommendation",
      test: /保研|推免|推荐免试/,
      title: "保研与考研",
      body: `<p>学校公开资料没有显示其具有普遍意义上的推荐免试研究生资格。学生升学以参加全国硕士研究生统一考试、境外申请及学校合作项目为主。</p><p>如果关注某个学院的专项升学项目，应以学院和教务处当年通知为准。</p>`,
      source: "珠海科技学院升学公开资料",
      links: [["招生常见问答", official.faq], ["官网检索教务通知", official.jwc]],
      followups: ["学校考研情况怎么样？", "有哪些国际合作项目？", "学校有硕士点吗？"]
    },
    {
      id: "computer-policy",
      test: /带电脑|电脑.*大一|大一.*电脑|能不能用电脑/,
      title: "大一是否可以带电脑",
      body: `<p>学校公开资料没有禁止大一学生携带电脑。计算机、设计、数据类等专业通常需要电脑完成学习任务；个别课程或学院可能对课堂使用有具体要求，建议查看专业通知。</p>`,
      source: "校园学习设备常见说明",
      links: [["学校官网", official.home]],
      followups: ["学校有哪些计算机专业？", "宿舍有插座吗？", "新生要准备什么？"]
    },
    {
      id: "household-registration",
      test: /迁户口|户口迁移|需要迁户口|转户口/,
      title: "新生户口迁移",
      body: `<p>根据 {{admissionsCycle}} 年新生入学须知，新生<strong>可以不迁移户口</strong>，也可以根据个人需要办理迁移。选择迁移的，迁入地址为广东省珠海市金湾区安基东路 8 号。</p><p>户口迁入学校后，毕业时需要按就业去向迁出。办理材料和流程见当年入学须知。</p>`,
      source: "珠海科技学院《{{admissionsCycle}} 年新生入学须知》",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]],
      followups: ["新生档案怎么转？", "报到要带什么？", "新生报到时间是什么时候？"]
    },
    {
      id: "student-file",
      test: /档案.*(转|寄|交|怎么办)|学生档案|档案袋/,
      title: "新生档案",
      body: `<p>新生档案通常由毕业中学或当地招生考试机构按规定转递，部分省份允许新生自带密封档案。不要自行拆封。</p><p>具体寄送地址、是否允许自带以及提交时间，请查看当年录取材料和新生入学须知，或直接联系辅导员。</p>`,
      source: "珠海科技学院新生报到与档案说明",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"], ["招生网", official.admissions]],
      followups: ["需要迁户口吗？", "新生报到要带什么？", "怎么联系招生办？"]
    },
    {
      id: "tuition-payment",
      test: /学费.*分期|分期.*学费|学费.*怎么交|缴费方式|怎么缴费/,
      title: "学费缴纳方式",
      body: `<p>{{admissionsCycle}} 年新生入学须知要求通过支付宝校园缴费系统缴纳学费和住宿费，并给出了规定缴费时间。公开须知没有说明常规分期缴费方式。</p><p>如果确有困难，应先联系学校财务、学生资助或招生部门确认可行安排。</p>`,
      source: "珠海科技学院《{{admissionsCycle}} 年新生入学须知》",
      links: [["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]],
      followups: ["学费多少钱？", "助学贷款怎么申请？", "新生奖学金怎么评？"]
    },
    {
      id: "recruitment-batch",
      test: /几本|一本还是二本|二本还是三本|本科批次/,
      title: "本科批次",
      body: `<p>“几本”不是固定的学校属性。珠海科技学院是全日制民办普通本科高校，在各省的录取批次和专业组安排不同，应以考生所在省份当年招生目录为准。</p>`,
      source: "珠海科技学院招生网",
      links: [["招生网", official.admissions], ["招生计划", official.plan]],
      followups: ["学校是公办还是民办？", "广东往年分数在哪里查？", "学校有哪些优势专业？"]
    }
  ];

  const TOPIC_FALLBACK_RULES = [
    {
      id: "transfer-credit",
      test: /转专业.*(学分|课程|成绩)|(?:学分|课程|成绩).*(?:认定|转换|换算)|换专业.*(学分|课程)/,
      title: "转专业后的学分认定",
      body: `<p>转专业后，原专业课程能否计入新专业，要由接收学院按课程名称、课程内容、学分和培养方案要求逐门审核，没有一个适用于所有专业的固定换算比例。</p><p>通常只有内容相同或高度相近的课程更可能被认定。具体认定结果、需补修的课程和办理时间，以接收学院及教务处当学期通知为准。</p>`,
      source: "转专业与课程学分认定通用说明 · 具体以教务处和接收学院审核为准",
      sourceKind: "experience",
      links: [["官网检索教务通知", official.jwc]],
      followups: ["转专业后要补哪些课？", "转专业怎么申请？", "学分认定找谁办理？"]
    },
    {
      id: "aid-fit",
      test: /绩点.*(?:困难|奖|助|申请)|(?:困难|家庭经济|资助).*(?:绩点|成绩|申请哪个)/,
      title: "成绩与经济困难资助",
      body: `<p>绩点 3.2 且家庭经济困难时，可以重点关注国家励志奖学金、国家助学金和助学贷款。通常要先完成家庭经济困难认定，再按学院通知提交申请。</p><p>励志奖学金一般同时考察成绩、综合表现和困难认定结果；助学金更侧重资助需要。具体名额、排名门槛和材料以当年评审通知为准。</p>`,
      source: "国家学生资助政策与学校奖助评审通用说明",
      links: [
        ["国家学生资助管理中心", "https://www.xszz.edu.cn/"],
        ["学校奖助政策", official.scholarship]
      ],
      followups: ["国家励志奖学金怎么评？", "家庭经济困难怎么认定？", "助学贷款怎么申请？"]
    },
    {
      id: "dormitory-change",
      test: /(?:换|调|调整|申请)宿舍|宿舍.*(?:换|调|调整|申请)|换寝室|调寝室/,
      title: "宿舍调整",
      body: `<p>换宿舍通常不是自助随时更换，需要向辅导员、学院或公寓管理部门说明原因并提交申请，是否批准取决于床位、楼栋管理和当期规则。</p><p>在没有查到珠海科技学院当前宿舍调整通知时，不能确认具体开放时间、可换范围和办理条件，建议直接询问宿管、辅导员或后勤部门。</p>`,
      source: "校园住宿调整通用说明 · 具体以学校公寓管理规定为准",
      sourceKind: "experience",
      links: [["新生入学须知", "{{source:freshman}}"]],
      followups: ["宿舍可以自选吗？", "宿舍门禁几点？", "住宿费多少钱？"]
    },
    {
      id: "dormitory-repair",
      test: /(?:宿舍|寝室).*(?:报修|维修|空调坏|漏水|没电|故障)|(?:报修|维修).*(?:宿舍|寝室|空调)/,
      title: "宿舍设施报修",
      body: `<p>宿舍设施故障一般先联系宿管或通过学校后勤报修渠道登记，说明楼栋、房间、设施类型和故障情况。维修时长与是否收费取决于故障原因、配件和当期后勤规则。</p><p>当前资料没有珠海科技学院最新统一报修电话、时限和收费表，不能给出固定承诺；不要自行拆修涉及电路、水管或空调设备的部件。</p>`,
      source: "校园宿舍设施报修通用说明 · 具体以后勤和公寓管理通知为准",
      sourceKind: "experience",
      links: [["新生入学须知", "{{source:freshman}}"]],
      followups: ["宿舍如何调整？", "宿舍门禁几点？", "怎么联系学校？"]
    },
    {
      id: "credit-shortfall",
      test: /学分(?:不够|不足|差|缺).*(?:怎么办|怎么补|如何)|怎么.*补学分|补学分/,
      title: "学分不足",
      body: `<p>学分不足时，通常要先核对本专业培养方案还缺哪些课程或模块，再按教务处安排补修、重修或通过认可的替代课程取得学分。</p><p>能否用其他课程或转专业前的课程抵免，需要由学院和教务处审核，不能根据课程名称自行判断。</p>`,
      source: "课程学分不足处理通用说明 · 具体以教务处和培养方案为准",
      sourceKind: "experience",
      links: [["官网检索教务通知", official.jwc]],
      followups: ["转专业后学分怎么认定？", "重修怎么报名？", "毕业需要多少学分？"]
    },
    {
      id: "credit-tuition",
      test: /学分制|按学分收费|每学分.*(?:钱|费用)|学分费/,
      title: "学分制与收费",
      body: `<p>目前掌握的学校公开资料不足以确认珠海科技学院是否按学分单独收费，以及每学分对应多少费用，因此不能把其他高校的学分制收费标准套用到珠科。</p><p>应查看本专业培养方案、录取通知书和财务缴费通知，或直接向学校财务、教务处核实。</p>`,
      source: "学分制收费咨询边界 · 具体以学校财务和教务通知为准",
      sourceKind: "experience",
      links: [["官网检索教务通知", official.jwc], ["学校官网", official.home]],
      followups: ["学费多少钱？", "住宿费多少钱？", "学分不够怎么办？"]
    },
    {
      id: "gpa-policy",
      test: /(?:绩点|GPA).*(?:怎么算|如何计算|算法|换算|怎么计算)/,
      title: "绩点计算",
      body: `<p>绩点算法通常与课程成绩、学分权重和学校具体换算表有关。当前资料没有珠海科技学院最新完整换算规则，不能替学校给出一个通用公式。</p><p>请以学生手册、教务系统绩点说明或教务处通知为准；如果对个人成绩有疑问，应携带课程信息联系学院教务老师复核。</p>`,
      source: "绩点计算咨询边界 · 具体以学校教务系统说明为准",
      sourceKind: "experience",
      links: [["官网检索教务通知", official.jwc]],
      followups: ["绩点3.0能拿奖学金吗？", "成绩怎么查？", "挂科影响毕业吗？"]
    },
    {
      id: "exam-discipline",
      test: /作弊|违纪|处分|学术不端/,
      title: "考试违纪处分",
      body: `<p>考试作弊、违纪和学术不端可能涉及课程成绩处理、纪律处分甚至更严重后果，但具体认定和处分档次必须以学校学生手册、考试规定和正式处理程序为准。</p><p>这类问题不适合用“一般高校通常怎样”来推断珠海科技学院的具体结论。建议尽快联系辅导员或教务处，并保留正式通知和申诉渠道。</p>`,
      source: "考试纪律与处分咨询边界 · 具体以学校正式规定为准",
      sourceKind: "experience",
      links: [["官网检索教务通知", official.jwc]],
      followups: ["补考没过怎么办？", "处分会不会影响毕业？", "如何联系教务处？"]
    },
    {
      id: "academic-help",
      test: /补考|重修|挂科|不及格|考试没过|成绩不合格/,
      title: "教务与学籍事项",
      body: `<p>课程未通过时，通常需要按教务处安排参加补考或重修；具体资格、报名时间、次数和成绩记载方式要以当学期通知为准。</p><p>如果问题涉及退学、处分、学位或毕业结论，普通经验不能替代学校正式文件，建议直接查看学生手册或联系教务处。</p>`,
      source: "珠海科技学院教务处公开入口",
      links: [["官网检索教务通知", official.jwc]],
      followups: ["挂科影响毕业吗？", "重修怎么报名？", "补考没过怎么办？"]
    },
    {
      id: "campus-services",
      test: /校园卡|一卡通|校园网|宽带|水电费|缴费|后勤|报修|门禁/,
      title: "校园服务",
      body: `<p>校园卡、校园网、水电缴费和报修一般通过学校线上服务入口或后勤通知办理。新生的具体激活方式通常随录取材料或报到流程发布。</p><p>如果涉及账号、缴费异常或门禁权限，建议优先联系辅导员、后勤或学校信息服务部门核实。</p>`,
      source: "珠海科技学院校园服务入口",
      links: [["学校官网", official.home], ["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]],
      followups: ["新生报到流程是什么？", "宿舍几人间？", "怎么联系学校？"]
    },
    {
      id: "health-support",
      test: /医务室|校医院|看病|医保|心理|咨询室|身体不舒服/,
      title: "医疗与心理支持",
      body: `<p>如果身体不适，优先联系辅导员、宿舍管理员或学校医疗点；出现紧急情况应直接拨打急救电话。</p><p>学校的医务室位置、医保报销和心理咨询预约方式会随学期公布，建议查看学生工作或后勤通知。遇到严重心理困扰时，也可以联系学校心理中心或可信赖的老师。</p>`,
      source: "校园健康与心理支持说明",
      links: [["学校官网", official.home], ["新生入学须知", "{{source:freshman}}"]],
      followups: ["怎么联系学校？", "新生报到要注意什么？", "校园生活怎么样？"]
    },
    {
      id: "campus-transport-help",
      test: /电动车|自行车|停车|校门|校内交通|校车|打车|公交/,
      core: /电动车|自行车|停车|校门|校内交通|打车|公交/,
      reject: /校车/,
      title: "校园交通",
      body: `<p>校外到校可导航“珠海科技学院”，地址为广东省珠海市金湾区三灶镇安基东路 8 号。校内电动车、自行车、停车和校门管理规则以保卫处、后勤及当年通知为准。</p>`,
      source: "珠海科技学院地址与校园交通说明",
      links: [["地图导航", "https://uri.amap.com/search?keyword=%E7%8F%A0%E6%B5%B7%E7%A7%91%E6%8A%80%E5%AD%A6%E9%99%A2"]],
      followups: ["学校地址是什么？", "珠海机场离学校近吗？", "新生报到怎么安排？"]
    },
    {
      id: "financial-aid-help",
      test: /助学贷款|助学|困难认定|勤工助学|资助|家庭经济困难/,
      title: "助学与资助",
      body: `<p>学校奖助体系包括国家奖学金、国家励志奖学金、国家助学金、助学贷款和校内资助项目。具体申请通常需要先完成家庭经济困难认定，再按学院通知提交材料。</p><p>贷款额度、认定材料和办理时间以全国学生资助管理中心及学校当年通知为准。</p>`,
      source: "国家学生资助政策与珠海科技学院奖助政策",
      links: [
        ["国家学生资助管理中心", "https://www.xszz.edu.cn/"],
        ["学校奖助政策", official.scholarship]
      ],
      followups: ["国家奖学金多少钱？", "国家助学金多少钱？", "新生奖学金怎么评？"]
    }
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
          <li>现有 <mark>{{fact:collegeCount}} 个二级学院、{{fact:majorCount}} 个本科专业</mark>，覆盖 {{fact:disciplineCount}} 大学科门类。</li>
          <li>全日制本科在校生约 <strong>{{fact:studentCount}} 人</strong>，校园占地约 <strong>{{fact:campusArea}} 亩</strong>。</li>
          <li>坚持“地方性、应用型”办学定位，重点布局大健康、集成电路与工业软件、低空经济等方向。</li>
        </ul>
        <p>如果你在意的是“适合什么样的学生”，可以继续问专业、升学、就业或校园生活。</p>
      `,
      links: [
        ["学校简介", official.intro],
        ["专业介绍", official.majors]
      ],
      source: "珠海科技学院官网《学校简介》（概况 {{profileVerified}} 复核，面积沿用 {{campusAreaVerified}}）",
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
      source: "珠海科技学院官网专业介绍与招生网 {{admissionsCycle}} 常见问答",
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
        <p>根据学校招生网公开的 {{admissionsCycle}} 年信息，学校计划面向全国 <strong>{{fact:admissionProvinces}} 个省（自治区、直辖市）</strong>招收本科生 <mark>{{fact:admissionTotal}} 人</mark>。</p>
        <ul>
          <li>广东省计划 {{fact:admissionGuangdong}} 人，省外计划 {{fact:admissionOutProvince}} 人。</li>
          <li>广东省普通类计划按历史、物理等不同选科组合分别安排。</li>
          <li>最终招生计划、专业组与选科要求，应以生源省份教育考试院公布的数据为准。</li>
        </ul>
      `,
      links: [
        ["{{admissionsCycle}} 招生计划", official.plan],
        ["招生常见问答", official.faq]
      ],
      source: "珠海科技学院招生网《常见问答》，{{admissionsCycle}} 年招生信息",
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
        <p>根据珠科招生网公开的 {{admissionsCycle}} 年说明，普通类学生入学一个学期后，转入转出普通类专业实行<strong>“零门槛”</strong>：不面试、不考试，也不设高考成绩、期末成绩或单科成绩要求，提出申请即可转入其他普通类专业。</p>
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
      source: "珠海科技学院招生网《常见问答》，{{admissionsCycle}} 年",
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
      source: "珠海科技学院招生网奖助政策与 {{admissionsCycle}} 年常见问答",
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
        ["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"]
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
        ["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"],
        ["在地图中查看", "https://uri.amap.com/search?keyword=%E7%8F%A0%E6%B5%B7%E7%A7%91%E6%8A%80%E5%AD%A6%E9%99%A2"]
      ],
      source: "珠海科技学院官网联系地址与 {{admissionsCycle}} 新生入学须知",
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
        ["招生常见问答", official.faq],
        ["学校简介", official.intro]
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
        ["{{admissionsCycle}} 新生入学须知", "{{source:freshman}}"],
        ["招生信息", "https://zsb.zcst.edu.cn/4470/list.htm"],
        ["招生常见问答", official.faq]
      ],
      source: "珠海科技学院招生网 {{admissionsCycle}} 年新生入学须知",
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
      source: "珠海科技学院招生网 {{admissionsCycle}} 年常见问答与学校官网",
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
      source: "珠海科技学院官网与招生网 {{admissionsCycle}} 年国际项目信息",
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
  let activeRequest = null;
  let activeAiController = null;
  let requestSequence = 0;

  function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = value;
    return div.innerHTML;
  }

  function clipKnowledgeText(value, limit) {
    const text = String(value || "").trim();
    if (text.length <= limit) return text;
    const candidate = text.slice(0, limit);
    const sentenceBreak = Math.max(
      candidate.lastIndexOf("。"),
      candidate.lastIndexOf("；"),
      candidate.lastIndexOf("！"),
      candidate.lastIndexOf("？")
    );
    if (sentenceBreak >= limit * 0.4) {
      return candidate.slice(0, sentenceBreak + 1);
    }
    const clauseBreak = Math.max(
      candidate.lastIndexOf("，"),
      candidate.lastIndexOf("、")
    );
    if (clauseBreak >= limit * 0.55) {
      return candidate.slice(0, clauseBreak + 1);
    }
    return `${candidate.trimEnd()}……`;
  }

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[\s\u3000，。！？、,.!?;；:："'“”‘’（）()【】[\]<>《》]/g, "");
  }

  function extractQuestionCorrection(question) {
    const text = String(question || "").replace(/\s+/g, " ").trim();
    const patterns = [
      /我(?:不是|没在|没)问[^，,；;。]*[，,；;]\s*(?:我(?:想)?问(?:的)?是|我问的是|而是)\s*(.+)/,
      /你?答错(?:了)?[，,；;]?\s*我(?:想)?问(?:的)?是\s*(.+)/,
      /不是[^，,；;。]*[，,；;]\s*(?:而是|我(?:想)?问(?:的)?是|是)\s*(.+)/
    ];
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match?.[1]) {
        return match[1].replace(/[。！？!?]+$/, "").trim();
      }
    }
    return "";
  }

  function isCompositeCampusQuestion(question) {
    const text = normalize(question);
    if (!/(学校|珠科|学院|专业|课程|学分|绩点|考试|宿舍|食堂|住宿|奖助|国奖|转专业|转学)/.test(text)) {
      return false;
    }
    const domains = [
      /转专业|转学|换专业|想转|转到|转入|转出/,
      /奖学金|助学金|资助|国奖|困难生|勤工助学/,
      /挂科|补考|重修|学分认定|延毕|旷课|处分/,
      /宿舍|寝室|住宿|报修|维修|空调坏|漏水|没电/,
      /食堂|饭厅|餐厅|吃饭|好吃/,
      /招生|录取|志愿|分数线/
    ].filter((pattern) => pattern.test(text)).length;
    const aspects = [
      /申请|办理|报修|维修|找谁|谁负责|流程|材料|准备|条件|认定|能不能|会不会|要不要|怎么算|怎么办/,
      /什么时候|多久|几点|时间|截止|开门/,
      /多少钱|费用|收费|出钱|人均|价格/,
      /哪个|哪家|好吃|推荐/,
      /坏了|故障|漏水|没电|停水/
    ].filter((pattern) => pattern.test(text)).length;
    return domains >= 2 || aspects >= 2;
  }

  function formatDataDate(value) {
    return String(value || "").replace(/-/g, ".");
  }

  function applyKnowledgeMeta(meta) {
    if (!meta || meta.schemaVersion !== 1) return;
    loadedKnowledgeMeta = meta;

    Object.entries(meta.facts || {}).forEach(([key, fact]) => {
      document.querySelectorAll(`[data-fact-value="${key}"]`).forEach((element) => {
        element.textContent = fact.display ?? String(fact.value ?? "");
      });
      document.querySelectorAll(`[data-fact-unit="${key}"]`).forEach((element) => {
        element.textContent = fact.unit || "";
      });
      document.querySelectorAll(`[data-fact-key="${key}"]`).forEach((element) => {
        element.dataset.factStatus = fact.status || "unknown";
        element.title = fact.note || `最近核验：${fact.lastVerified || "未记录"}`;
      });
    });

    const policy = meta.sourcePolicy || {};
    sourcePolicy = {
      officialHostSuffixes: Array.isArray(policy.officialHostSuffixes)
        ? policy.officialHostSuffixes
        : DEFAULT_SOURCE_POLICY.officialHostSuffixes,
      experientialAnswerIds: new Set(
        Array.isArray(policy.experientialAnswerIds)
          ? policy.experientialAnswerIds
          : [...DEFAULT_SOURCE_POLICY.experientialAnswerIds]
      ),
      mixedAnswerIds: new Set(
        Array.isArray(policy.mixedAnswerIds)
          ? policy.mixedAnswerIds
          : [...DEFAULT_SOURCE_POLICY.mixedAnswerIds]
      )
    };

    const status = meta.pageStatus || {};
    const reviewDue = status.quarterlyReviewDue ? new Date(`${status.quarterlyReviewDue}T23:59:59+08:00`) : null;
    const reviewOverdue = reviewDue && Date.now() > reviewDue.getTime();
    const areaReview = meta.facts?.campusArea?.status === "review-due";
    const statusText = reviewOverdue
      ? `季度复核已到期 · 招生 ${status.admissionsCycle || "当年"} 口径`
      : `概况 ${formatDataDate(status.profileRevalidatedAt)} 复核 · 招生 ${status.admissionsCycle || "当年"} 口径`;
    const nextApplicantCycle = status.nextAdmissionsCycle || "下一届";
    const noteItems = [
      `概况 ${formatDataDate(status.profileRevalidatedAt || "未记录")} 复核`,
      `招生 ${status.admissionsCycle || "当年"} 口径`,
      `${nextApplicantCycle} 届核对当年通知`,
      areaReview ? `${meta.facts?.campusArea?.display || "2421"} 亩待复核` : "",
      "非官方学习工具"
    ].filter(Boolean);

    const brandStatus = document.querySelector("#dataFreshnessStatus");
    if (brandStatus) {
      brandStatus.textContent = statusText;
      brandStatus.dataset.status = reviewOverdue ? "overdue" : status.status || "unknown";
    }
    const dataNote = document.querySelector("#dataFreshnessNote");
    if (dataNote) {
      dataNote.innerHTML = noteItems
        .map((item) => `<span>${escapeHtml(item)}</span>`)
        .join("");
    }
    const aboutFreshness = document.querySelector("#aboutDataFreshness");
    if (aboutFreshness) {
      aboutFreshness.textContent =
        `概况最近复核 ${status.profileRevalidatedAt || "未记录"}；招生资料为 ${status.admissionsCycle || "未知"} 年口径，${status.nextAdmissionsCycle || "下一年"} 考生务必核对当年通知；校园面积数据待复核。`;
    }
  }

  async function loadKnowledgeMeta() {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 2000);
    try {
      const response = await fetch("./knowledge-meta.json", {
        cache: "no-store",
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`Knowledge metadata request failed: ${response.status}`);
      applyKnowledgeMeta(await response.json());
    } catch {
      // Keep the last known status already rendered in HTML instead of exposing a loading state.
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async function loadProgramKnowledge() {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch("./programs-knowledge.json", {
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`Program knowledge request failed: ${response.status}`);
      const data = await response.json();
      if (data?.schemaVersion === 1 && Array.isArray(data.programs)) {
        loadedProgramKnowledge = data;
      }
      return Boolean(loadedProgramKnowledge);
    } catch {
      // Program detail matching is optional; DeepSeek and the original static answers remain available.
      return false;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function ensureProgramKnowledgeLoaded() {
    if (loadedProgramKnowledge) return Promise.resolve(loadedProgramKnowledge);
    if (!programKnowledgePromise) {
      programKnowledgePromise = loadProgramKnowledge().finally(() => {
        if (!loadedProgramKnowledge) programKnowledgePromise = null;
      });
    }
    return programKnowledgePromise;
  }

  async function loadCampusKnowledge() {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch("./campus-spaces-knowledge.json", {
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`Campus knowledge request failed: ${response.status}`);
      const data = await response.json();
      if (data?.schemaVersion === 1 && Array.isArray(data.buildings)) {
        loadedCampusKnowledge = data;
      }
      return Boolean(loadedCampusKnowledge);
    } catch {
      return false;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function ensureCampusKnowledgeLoaded() {
    if (loadedCampusKnowledge) return Promise.resolve(loadedCampusKnowledge);
    if (!campusKnowledgePromise) {
      campusKnowledgePromise = loadCampusKnowledge().finally(() => {
        if (!loadedCampusKnowledge) campusKnowledgePromise = null;
      });
    }
    return campusKnowledgePromise;
  }

  function resolveKnowledgeTokens(value) {
    return String(value || "").replace(/\{\{([a-zA-Z0-9:_-]+)\}\}/g, (_, token) => {
      if (token.startsWith("fact:")) {
        const key = token.slice(5);
        const factValue = loadedKnowledgeMeta?.facts?.[key]?.display;
        if (factValue) return String(factValue);
        return document.querySelector(`[data-fact-value="${key}"]`)?.textContent?.trim() || "以官网最新数据为准";
      }
      if (token === "profileVerified") {
        return loadedKnowledgeMeta?.pageStatus?.profileRevalidatedAt
          || document.querySelector("#dataFreshnessNote")?.textContent.match(/概况\s*([0-9.]+)\s*复核/)?.[1]
          || "上次已知日期";
      }
      if (token === "campusAreaVerified") {
        return loadedKnowledgeMeta?.facts?.campusArea?.lastVerified?.slice(0, 7)
          || document.querySelector('[data-fact-key="campusArea"]')?.title.match(/20\d{2}[.-]\d{2}/)?.[0]
          || "上次已知日期";
      }
      if (token === "admissionsCycle") {
        return String(
          loadedKnowledgeMeta?.pageStatus?.admissionsCycle
          || document.querySelector("#dataFreshnessNote")?.textContent.match(/招生\s*(\d{4})\s*口径/)?.[1]
          || "当年"
        );
      }
      if (token.startsWith("source:")) {
        const sourceKey = token.slice(7);
        return loadedKnowledgeMeta?.sourceUrls?.[sourceKey] || official.admissions;
      }
      return "";
    });
  }

  function matchesLocalRule(text, rule) {
    return rule.test.test(text)
      && (!rule.core || rule.core.test(text))
      && (!rule.reject || !rule.reject.test(text));
  }

  function getKnowledgeKeywordExcerpts(value, pattern, limit = 2) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    const matcher = new RegExp(pattern.source, "g");
    const excerpts = [];
    let match;
    while ((match = matcher.exec(text)) && excerpts.length < limit) {
      const start = Math.max(0, match.index - 36);
      const end = Math.min(text.length, match.index + match[0].length + 100);
      let excerpt = text.slice(start, end);
      const lastStop = Math.max(
        excerpt.lastIndexOf("。"),
        excerpt.lastIndexOf("；"),
        excerpt.lastIndexOf("，")
      );
      if (lastStop >= excerpt.length * 0.55) {
        excerpt = excerpt.slice(0, lastStop + 1);
      } else {
        excerpt = `${excerpt.trimEnd()}……`;
      }
      excerpt = excerpt.replace(/^[；，。·•\s]+|[；，。\s]+$/g, "");
      if (excerpt && !excerpts.some((item) => item.includes(excerpt) || excerpt.includes(item))) {
        excerpts.push(excerpt);
      }
      if (matcher.lastIndex <= match.index) matcher.lastIndex += 1;
    }
    return excerpts;
  }

  function findLongestNamedEntity(text, entities) {
    let matched = null;
    let matchedLength = 0;
    entities.forEach((entity) => {
      [entity.name, ...(entity.aliases || [])].forEach((name) => {
        const normalizedName = normalize(name);
        if (normalizedName && text.includes(normalizedName) && normalizedName.length > matchedLength) {
          matched = entity;
          matchedLength = normalizedName.length;
        }
      });
    });
    return matched;
  }

  function getCampusPageLabel(pageRefs = []) {
    if (!pageRefs.length) return "";
    const pages = [...new Set(pageRefs)].sort((a, b) => a - b);
    return ` · PDF 第 ${pages.join("、")} 页`;
  }

  function getCampusSpaceAnswer(text) {
    const kb = loadedCampusKnowledge;
    if (!kb) return null;
    const links = [
      ["校园空间来源", "./sources.html#campus-spaces"],
      ["校园风光", official.campus],
      ["地图导航", official.map]
    ];
    const answerCampus = (id, title, body, pageRefs, followups, sourceKind = "compiled", extraLinks = []) => answer(
      id,
      title,
      body,
      `珠海科技学院校园空间知识库 v${kb.version || "1.0"}（公开资料汇编，非官方发布）${getCampusPageLabel(pageRefs)}`,
      {
        sourceKind,
        links: [...links, ...extraLinks],
        followups
      }
    );

    if (/(?:弘毅楼|六教).*(?:几层|楼层|多少教室|多少间|分区)/.test(text)) {
      return answerCampus(
        "campus-hongyi-pending",
        "弘毅楼公开信息",
        `<p>弘毅楼（六教）位于东北片区、靠近膳香园，楼内设有“六教大厅”。</p><p>公开资料暂未查到确切层数、教室数量与分区，不能补造具体数字。</p>`,
        [7, 15, 16],
        ["六教在哪个位置？", "图书馆怎么走？", "东北门附近有什么？"]
      );
    }

    if (/(?:正心楼|国学院教学楼)/.test(text) && /在哪|哪里|位置|哪个门|怎么走/.test(text)) {
      return answerCampus(
        "campus-zhengxin-location",
        "正心楼位置待核验",
        `<p>资料中同时出现“东北门附近”和“校园西南侧、桂园西侧”两种国学院方位表述，说明该位置尚无统一公开口径。</p><p>建议以校园现场标识或学校迎新指引为准，不要仅依据一条路线直接导航。</p>`,
        [3, 7, 8, 13, 16],
        ["正心楼有什么实验室？", "国学院园区有哪些设施？", "南门到国学院怎么走？"]
      );
    }

    const route = (kb.routes || []).find((item) => {
      const from = normalize(item.from);
      const targets = String(item.to || "").split(/[与、/]/).map(normalize).filter(Boolean);
      return from && text.includes(from) && targets.some((target) => text.includes(target));
    });
    if (route) {
      const routeWarning = /正心|国学院/.test(`${route.from}${route.to}`)
        ? `<p><strong>位置提醒：</strong>国学院园区在资料中同时出现东北门附近和西南侧两种表述，本路线仅转录资料，出发前需现场核验。</p>`
        : "";
      return answerCampus(
        `campus-route-${normalize(route.from)}-${normalize(route.to)}`,
        `${route.from} → ${route.to}`,
        `<p><strong>路线：</strong>${escapeHtml(route.steps)}</p>${routeWarning}<p>路线依据 2026 新生交通迎新资料整理，现场道路和开放情况可能调整。</p>`,
        [13],
        ["学校有几个校门？", "图书馆怎么走？", "一教二教三教怎么区分？"]
      );
    }

    if (/金融与贸易学院/.test(text) && /办公室|在哪|哪里|地址|电话/.test(text)) {
      return answerCampus(
        "campus-office-finance",
        "金融与贸易学院办公地点",
        `<p>综合办公室、教学秘书办公室：格物楼 K406，电话 0756-7626090。</p><p>学生工作办公室：格物楼 K505，电话 0756-7626009。</p><p>格物楼位于国学院园区，不在教学核心区。</p>`,
        [11, 12],
        ["商学院办公室在哪？", "采购中心在哪？", "格物楼怎么走？"]
      );
    }
    if (/商学院/.test(text) && /办公室|在哪|哪里|地址|电话/.test(text)) {
      return answerCampus(
        "campus-office-business",
        "商学院办公地点",
        `<p>商学院教学秘书办公室位于格物楼 K414，电话 0756-7626302、0756-7626097。</p><p>格物楼位于国学院园区。</p>`,
        [11, 12],
        ["金融与贸易学院办公室在哪？", "格物楼怎么走？", "图书馆在哪里？"]
      );
    }
    if (/采购中心/.test(text) && /在哪|哪里|办公室|电话/.test(text)) {
      return answerCampus(
        "campus-office-procurement",
        "采购中心",
        `<p>采购中心位于图书馆 A 区办公楼二楼 203 室，电话 0756-7626128、0756-7626393。</p><p>办公区与图书馆阅览区分离，办事不要直接走进阅览区。</p>`,
        [8, 11],
        ["图书馆怎么走？", "图书馆有哪些楼层？", "学校地址在哪里？"]
      );
    }

    const service = findLongestNamedEntity(text, kb.services || []);
    if (service) {
      return answerCampus(
        `campus-service-${normalize(service.name)}`,
        service.name,
        `<p><strong>位置：</strong>${escapeHtml(service.location)}</p><p><strong>说明：</strong>${escapeHtml((service.features || []).join("；"))}</p>`,
        [9, 10],
        ["快递在哪里取？", "学校有几个食堂？", "宿舍有哪些园区？"]
      );
    }

    if (/(?:多少栋|几栋|多少座).*宿舍楼|宿舍.*(?:几栋|多少栋|数量)/.test(text)) {
      return answerCampus(
        "campus-dorm-count",
        "宿舍楼数量口径",
        `<p>校园空间资料按六大宿舍园区统计为 43 栋；另一份基础设施公开资料为 42 栋。</p><p>两种口径尚未统一，目前不能确定唯一准确数字，建议以学生公寓管理部门最新数据为准。</p>`,
        [3, 16],
        ["宿舍有哪些园区？", "哪个园区离图书馆近？", "宿舍有空调吗？"]
      );
    }

    if (/哪个宿舍.*图书馆|宿舍.*离图书馆.*近/.test(text)) {
      return answerCampus(
        "campus-dorm-library-nearby",
        "离图书馆较近的宿舍区",
        `<p>公开资料把<strong>桂园</strong>列在图书馆与教学区之间，是六个宿舍园区中位置最核心、前往图书馆最方便的园区；松园与桂园相邻。</p><p>具体宿舍分配仍以当年线上选宿和楼栋安排为准。</p>`,
        [9],
        ["桂园有什么特点？", "宿舍有哪些园区？", "图书馆在哪？"]
      );
    }

    const dormArea = findLongestNamedEntity(text, kb.dormitoryAreas || []);
    if (dormArea) {
      return answerCampus(
        `campus-dorm-${normalize(dormArea.name)}`,
        dormArea.name,
        `<p><strong>位置：</strong>${escapeHtml(dormArea.location)}</p><p><strong>特点：</strong>${escapeHtml((dormArea.features || []).join("；"))}</p>`,
        dormArea.pageRefs || [9],
        ["哪个园区离图书馆近？", "宿舍有空调吗？", "宿舍楼数量怎么有两种说法？"]
      );
    }
    if (/宿舍.*(?:园区|分布|有哪些|哪几个)/.test(text)) {
      return answerCampus(
        "campus-dorm-overview",
        "六大宿舍园区",
        `<p>宿舍分为桂园、榕园、梅园、康园、竹园、松园六个园区，均为六层回廊式设计。</p><p>桂园靠近图书馆与教学区；榕园紧邻膳香园；梅园在中部偏北；康园靠近体育设施；竹园靠近南一门；松园与桂园相邻。</p>`,
        [9],
        ["哪个园区离图书馆近？", "榕园有什么特点？", "宿舍楼数量怎么有两种说法？"]
      );
    }

    const canteen = findLongestNamedEntity(text, kb.canteens || []);
    if (canteen) {
      return answerCampus(
        `campus-canteen-${normalize(canteen.name)}`,
        canteen.name,
        `<p><strong>位置：</strong>${escapeHtml(canteen.location)}</p><p><strong>特点：</strong>${escapeHtml((canteen.features || []).join("；"))}</p>`,
        canteen.pageRefs || [9],
        ["学校有几个食堂？", "食堂几点开门？", "宿舍有哪些园区？"]
      );
    }
    if (/食堂.*(?:几座|几个|哪些|在哪|位置)/.test(text) && !/好吃|推荐|人均|几点|开门/.test(text)) {
      return answerCampus(
        "campus-canteens",
        "两座食堂",
        `<p>学校共有两座食堂、8 个饭厅：<strong>知味园（旧饭）</strong>位于校园中部、靠近教学区与桂园；<strong>膳香园（新饭）</strong>位于东北片区、毗邻榕园。</p><p>知味园第一食堂一楼有 18 个档口；膳香园一厅靠近榕园 5 栋，二厅靠近榕园 11、12、13 栋。</p>`,
        [9],
        ["知味园有什么特点？", "膳香园在哪？", "食堂哪个好吃？"]
      );
    }

    const gate = findLongestNamedEntity(text, kb.gates || []);
    if (gate && /在哪|哪里|位置|附近|通往|进|门/.test(text)) {
      return answerCampus(
        `campus-gate-${normalize(gate.name)}`,
        gate.name,
        `<p><strong>位置：</strong>${escapeHtml(gate.location)}</p><p><strong>进门主要通往：</strong>${escapeHtml(gate.leads)}</p>`,
        gate.pageRefs || [3],
        ["学校有几个校门？", "图书馆怎么走？", "一教在哪里？"]
      );
    }
    if (/几个校门|哪些校门|四个门|四门/.test(text)) {
      return answerCampus(
        "campus-gates",
        "四个校门",
        (kb.gates || []).map((item) =>
          `<p><strong>${escapeHtml(item.name)}：</strong>${escapeHtml(item.location)}；主要通往${escapeHtml(item.leads)}。</p>`
        ).join(""),
        [3],
        ["东门附近有什么？", "南二门怎么去图书馆？", "东北门在哪？"]
      );
    }

    if (/国学院园区/.test(text) && /设施|组成|有什么|介绍|位置|在哪/.test(text)) {
      return answerCampus(
        "campus-guoxue-overview",
        "国学院园区",
        `<p>国学院园区以中国传统建筑为特色，资料列有学术交流中心、正心楼（国学院教学楼）和办公楼，主要承担会议接待、健康护理与康复实验教学、行政办公和国学文化活动。</p><p>园区方位存在“东北门附近”和“校园西南侧桂园西侧”两种资料表述，使用前需现场核验。</p>`,
        [7, 8],
        ["正心楼有哪些实验室？", "格物楼怎么走？", "国学院园区在哪？"]
      );
    }

    const sport = findLongestNamedEntity(text, kb.sports || []);
    if (sport) {
      return answerCampus(
        `campus-sport-${normalize(sport.name)}`,
        sport.name,
        `<p><strong>位置：</strong>${escapeHtml(sport.location)}</p><p><strong>说明：</strong>${escapeHtml((sport.features || []).join("；"))}</p>`,
        [10],
        ["风雨足球场在哪？", "南一门附近有什么？", "宿舍哪个园区离运动区近？"]
      );
    }

    let buildingText = text;
    if (/b108/.test(text)) buildingText += "明德楼";
    if (/大多|小多/.test(text)) buildingText += "雅韵楼";
    const building = findLongestNamedEntity(buildingText, kb.buildings || []);
    if (building) {
      if (building.id === "library" && /开放|几点|闭馆|开门/.test(text)) return null;
      const asksPosition = /在哪|哪里|怎么走|位置|怎么去|方向|路线|哪个门/.test(text);
      const asksFloors = /几层|楼层/.test(text);
      const asksArea = /多大|面积|平方米/.test(text);
      const asksRooms = /几间|多少间|教室|房间|报告厅|座位|馆藏|琴房|舞蹈教室|音乐厅|分区/.test(text);
      const asksLabs = /实验室|实训|设备|加工中心|检测/.test(text);
      const asksFacilities = /饮水|贩卖|餐厅|卫生间|厕所|配套|借书|自习/.test(text);
      const asksTip = /容易|走错|注意|迷路/.test(text);
      const asksGeneral = !asksPosition && !asksFloors && !asksArea && !asksRooms && !asksLabs && !asksFacilities && !asksTip;
      const parts = [];
      if (/b108/.test(text)) {
        parts.push(`<p><strong>B108：</strong>位于明德楼，是学术报告厅，部分会议与讲座在这里举行。</p>`);
      }
      if (/大多|小多/.test(text)) {
        parts.push(`<p><strong>“大多”和“小多”：</strong>都是雅韵楼内的厅。“大多”为约650座音乐厅，“小多”为约150座学术报告厅，问路时应说全称。</p>`);
      }
      if (asksPosition || asksGeneral) {
        parts.push(`<p><strong>位置：</strong>${escapeHtml(building.location || building.locationStatus || "公开资料暂未给出明确位置")}</p>`);
      }
      if (asksFloors || asksArea || asksRooms || asksGeneral) {
        const size = [
          building.floors && `楼层：${building.floors}`,
          building.area && `面积：${building.area}`,
          building.sections && `分区：${building.sections}`,
          building.rooms && `房间/规模：${building.rooms}`
        ].filter(Boolean);
        if (size.length) parts.push(`<p><strong>规模信息：</strong>${escapeHtml(size.join("；"))}</p>`);
      }
      if ((asksRooms || asksGeneral) && building.sectionUses) {
        parts.push(`<p><strong>分区用途：</strong>${escapeHtml(Object.entries(building.sectionUses).map(([key, value]) => `${key}${value}`).join("；"))}</p>`);
      }
      if (asksLabs) {
        parts.push(`<p><strong>实验室/设备：</strong>${escapeHtml((building.labs || []).join("、") || "公开资料未单独列出")}</p>`);
      }
      if (asksFacilities && building.features?.length) {
        parts.push(`<p><strong>设施与配套：</strong>${escapeHtml(building.features.join("；"))}</p>`);
      }
      if (asksPosition || asksTip || asksGeneral) {
        const navigation = building.navigationTip || (building.status === "location-conflict" ? building.location : "");
        if (navigation) parts.push(`<p><strong>寻路提示：</strong>${escapeHtml(navigation)}</p>`);
      }
      if (!parts.length) return null;
      return answerCampus(
        `campus-building-${building.id}`,
        building.name,
        parts.join(""),
        building.pageRefs || [],
        ["校园里有哪些教学楼？", "图书馆怎么走？", "宿舍有哪些园区？"]
      );
    }

    if (/卫生间|厕所|洗手间/.test(text)) {
      return answerCampus(
        "campus-restrooms",
        "卫生间位置规律",
        `<p>${escapeHtml(kb.conveniences?.restrooms || "")}</p>`,
        [14],
        ["一教怎么走？", "图书馆在哪？", "教学楼有哪些？"]
      );
    }
    if (/饮水机|直饮水|打水/.test(text)) {
      return answerCampus(
        "campus-water",
        "饮水设施",
        `<p>${escapeHtml(kb.conveniences?.drinkingWater || "")}</p>`,
        [14]
      );
    }
    if (/贩卖机|买水|课间餐厅|零食/.test(text)) {
      return answerCampus(
        "campus-vending",
        "贩卖机与课间餐厅",
        `<p>${escapeHtml(kb.conveniences?.vendingMachines || "")}</p><p>${escapeHtml(kb.conveniences?.snackStops || "")}</p>`,
        [14]
      );
    }

    let nearby = null;
    let shop = null;
    (kb.nearby || []).forEach((entity) => {
      if (nearby) return;
      const found = (entity.shops || []).find((item) => text.includes(normalize(item.n)));
      if (found) {
        nearby = entity;
        shop = found;
      }
    });
    if (!nearby) nearby = findLongestNamedEntity(text, kb.nearby || []);
    if (nearby && (shop || /附近|周边|南门|安堂|小吃街|夜市|商圈|商场|好吃|租房/.test(text))) {
      const shops = Array.isArray(nearby.shops) ? nearby.shops : [];
      if (shop) {
        return answerCampus(
          `campus-nearby-shop-${normalize(shop.n)}`,
          shop.n,
          `<p><strong>位置：</strong>${escapeHtml(nearby.location)}</p><p><strong>类别：</strong>${escapeHtml(shop.c)}</p>${shop.t ? `<p><strong>备注：</strong>${escapeHtml(shop.t)}。</p>` : ""}<p>具体门牌、营业时间和经营状态可能变化，出发前请用地图确认。</p>`,
          [],
          ["南门有什么好吃的？", "南门外有哪些公寓？", "南门有哪些生活服务？"],
          "experience",
          shop.c === "餐饮" ? getFoodPlatformLinks(text, shop.n) : []
        );
      }
      const category = /公寓|住宿|租房/.test(text)
        ? "公寓"
        : /生活服务|生活点位|台球|眼镜|驿站|便利店|批发|推拿/.test(text)
          ? "生活"
          : /好吃|美食|餐饮|吃饭|吃|店/.test(text)
            ? "餐饮"
            : "";
      if (category) {
        const categoryShops = shops.filter((item) => item.c === category);
        const categoryText = categoryShops
          .map((item) => item.t ? `${item.n}（${item.t}）` : item.n)
          .join("、");
        const countNote = category === "公寓" && categoryShops.length === 43
          ? "<p>摘要曾写“44家公寓”，但当前可枚举的名称为43个；不补造第44个名称。</p>"
          : "";
        return answerCampus(
          `campus-nearby-${normalize(nearby.name)}-${category}`,
          `南门外${category}点位`,
          `<p><strong>位置：</strong>${escapeHtml(nearby.location)}</p><p>当前结构化名单共 <mark>${categoryShops.length} 个${escapeHtml(category)}点位</mark>：${escapeHtml(categoryText)}。</p>${countNote}<p>${escapeHtml(nearby.caveat || "")}</p>`,
          [],
          ["南门有什么好吃的？", "南门外有哪些公寓？", "南门有哪些生活服务？"],
          "experience",
          category === "餐饮" ? getFoodPlatformLinks(text) : []
        );
      }
      const structuredSummary = shops.length
        ? `<p><strong>结构化点位：</strong>餐饮 ${shops.filter((item) => item.c === "餐饮").length} 个、公寓 ${shops.filter((item) => item.c === "公寓").length} 个、生活服务 ${shops.filter((item) => item.c === "生活").length} 个。</p>`
        : "";
      return answerCampus(
        `campus-nearby-${normalize(nearby.name)}`,
        nearby.name,
        `<p><strong>位置：</strong>${escapeHtml(nearby.location)}</p><p><strong>概况：</strong>${escapeHtml((nearby.features || []).join("；"))}</p>${structuredSummary}<p><strong>提示：</strong>${escapeHtml(nearby.caveat || "")}</p>`,
        [],
        ["学校附近有商场吗？", "南门有什么好吃的？", "快递在哪里取？"],
        "experience",
        /安堂/.test(nearby.name) ? getFoodPlatformLinks(text) : []
      );
    }

    return null;
  }

  function getCampusLifeOverviewAnswer() {
    const kb = loadedCampusKnowledge;
    const overview = kb?.overview;
    if (!kb || !overview) return null;

    const dormitoryNames = (kb.dormitoryAreas || []).map((area) => area.name).filter(Boolean);
    const canteenNames = (kb.canteens || []).map((canteen) => canteen.name).filter(Boolean);
    const dormitoryText = dormitoryNames.length
      ? `<strong>${escapeHtml(dormitoryNames.join("、"))}</strong>六个园区`
      : "六大宿舍园区";
    const canteenText = canteenNames.length
      ? `<strong>${escapeHtml(canteenNames.join("、"))}</strong>`
      : "两大食堂";

    return answer(
      "campus-life-overview",
      "校园生活概览",
      `<p>${escapeHtml(overview.layout || "")}</p>
      <ul>
        <li><strong>住宿：</strong>${dormitoryText}，六层回廊式设计。校园空间资料和基础设施资料分别出现 43 栋、42 栋两种公开口径，具体楼栋数量仍需向公寓管理部门核实。</li>
        <li><strong>餐饮：</strong>${canteenText}共 8 个饭厅。知味园（旧饭）靠近教学区与桂园，膳香园（新饭）位于东北片区、毗邻榕园。</li>
        <li><strong>图书馆：</strong>${escapeHtml(overview.library || "")}</li>
      </ul>
      <p>校园整体生活区与教学区相连；房型、开放时间、档口和园区管理安排可能调整，入学前请再看当年新生入学须知。</p>`,
      `珠海科技学院校园空间知识库 v${kb.version || "1.0"}（公开资料汇编，非官方发布）`,
      {
        sourceKind: "compiled",
        links: [
          ["校园空间来源", "./sources.html#campus-spaces"],
          ["校园风光", official.campus],
          ["地图导航", official.map]
        ],
        followups: ["学校有几个食堂？", "宿舍有哪些园区？", "图书馆有多大？"]
      }
    );
  }

  function getProgramAnswer(text) {
    const programs = loadedProgramKnowledge?.programs;
    if (!Array.isArray(programs) || !programs.length) return null;

    if (/哪些专业|专业有哪些|有什么专业|开设.*专业/.test(text)) {
      const colleges = [...new Set(programs.map((program) => program.college))];
      const college = colleges
        .sort((a, b) => normalize(b).length - normalize(a).length)
        .find((name) => text.includes(normalize(name)));
      if (college) {
        const collegePrograms = programs.filter((program) => program.college === college);
        const names = collegePrograms.map((program) => program.name);
        const collegeIndex = colleges.indexOf(college);
        return answer(
          `college-programs-${collegeIndex}`,
          `${college}专业`,
          `<p>${escapeHtml(college)}当前公开专业介绍共整理 <mark>${names.length} 个专业</mark>：${names.map(escapeHtml).join("、")}。</p><p>专业名称相同不代表课程和方向完全相同，建议继续指定专业名查看定位、课程和就业方向。</p>`,
          "珠海科技学院官网“专业介绍”公开页面汇总 · 2026-12 整理",
          {
            sourceKind: "compiled",
            links: [
              ["全部专业", official.majors],
              [`官网检索“${college}”`, getOfficialSearchUrl(college)],
              ["引用范围", "./sources.html#programs"]
            ],
            followups: names.slice(0, 3).map((name) => `${name}专业学什么？`)
          }
        );
      }
    }

    const asksProgramProfile = /专业|学什么|学哪些|课程|培养|学分|学位|学制|特色|就业|前景|方向|怎么样|好吗|介绍|值得/.test(text);
    if (/四级|六级|英语考试|等级考试/.test(text)) return null;

    let matchedProgram = null;
    let matchedLength = 0;
    programs.forEach((program) => {
      const exactName = normalize(program.name);
      if (exactName && text.includes(exactName) && exactName.length > matchedLength) {
        matchedProgram = program;
        matchedLength = exactName.length;
      }
      if (asksProgramProfile && program.name.endsWith("学") && program.name.length > 2) {
        const shortName = normalize(program.name.slice(0, -1));
        if (shortName && text.includes(shortName) && shortName.length > matchedLength) {
          matchedProgram = program;
          matchedLength = shortName.length;
        }
      }
    });

    if (!matchedProgram) {
      const planned = (loadedProgramKnowledge.plannedPrograms || []).find((program) =>
        text.includes(normalize(program.name))
      );
      if (!planned) return null;
      return answer(
        "planned-program",
        planned.name,
        `<p><strong>${escapeHtml(planned.name)}</strong>是珠海科技学院 2024 年获批的专业，计划于 2027 年 9 月招生。</p><p>当前公开专业汇总中还没有完整的培养目标、核心课程和学分信息，因此不拿其他院校资料代替。</p><p>如果你准备报考，应重点核对当年招生计划、选科要求和最终发布的培养方案。</p>`,
        "珠海科技学院专业公开资料汇总 · 计划招生信息",
        {
          sourceKind: "compiled",
          links: [
            ["专业介绍", official.majors],
            ["官网检索“康复治疗学”", getOfficialSearchUrl("康复治疗学")],
            ["引用范围", "./sources.html#programs"]
          ],
          followups: ["康复治疗学 2027 年招生吗？", "健康学院有哪些专业？", "转专业有什么要求？"]
        }
      );
    }

    const facts = [
      matchedProgram.college ? `隶属${matchedProgram.college}` : "",
      matchedProgram.duration ? `基本学制 ${matchedProgram.duration}` : "",
      matchedProgram.degree ? `授予${matchedProgram.degree}` : "",
      matchedProgram.credits ? `毕业学分约 ${matchedProgram.credits} 学分` : ""
    ].filter(Boolean).join("，");
    const asksCourses = /核心课程|学什么|学哪些|课程|主干课|数学|编程/.test(text);
    const asksCredits = /多少学分|学分多少|毕业学分|总学分|修多少学分/.test(text);
    const asksDegree = /什么学位|授予.*学位|学位是|学制|几年/.test(text);
    const asksEmployment = /就业|工作|职业|前景|考编|考公|考研/.test(text);
    const asksExperiment = /实验|实训|实践|动手|设备|教学条件/.test(text);
    const asksFeature = /特色|优势|亮点/.test(text);
    const asksGeneral = /怎么样|介绍|好吗|值得|适合/.test(text);
    const hasSpecificFacet = asksCourses || asksCredits || asksDegree || asksEmployment || asksExperiment || asksFeature;
    const positioning = clipKnowledgeText(matchedProgram.positioning, 240);
    const coreCourses = clipKnowledgeText(
      String(matchedProgram.coreCourses || "").replace(/^[·•\s]+/, ""),
      280
    );
    const feature = clipKnowledgeText(
      String(matchedProgram.features?.[0] || "").replace(/^[·•\s]+/, ""),
      190
    );
    const career = clipKnowledgeText(
      String(matchedProgram.career || "").replace(/^[·•\s]+/, ""),
      220
    );
    const sections = [];
    const addSection = (label, value) => {
      if (value) sections.push(`<p><strong>${label}</strong>${escapeHtml(value)}</p>`);
    };

    if (asksExperiment) {
      const experimentSentences = [
        matchedProgram.positioning,
        matchedProgram.coreCourses,
        ...(matchedProgram.features || [])
      ]
        .map((value) => getKnowledgeKeywordExcerpts(value, /实验室|实验教学|实训中心|实验设备|实验条件/, 1)[0])
        .filter(Boolean)
        .slice(0, 2);
      addSection(
        "实验与实践：",
        experimentSentences.length
          ? experimentSentences.join("；")
          : "公开专业摘要没有明确说明实验数量或实训频次，需要查看课程大纲和学院教学安排。"
      );
    }
    if (asksCourses) {
      addSection("核心课程：", coreCourses);
      if (/数学/.test(text) && coreCourses) {
        const mathCourses = coreCourses.match(/[^、，。]*数学[^、，。]*/g) || [];
        addSection(
          "数学要求：",
          mathCourses.length
            ? `公开核心课程中列有${mathCourses.join("、")}。`
            : "公开核心课程摘要未明确列出数学类课程，具体以完整培养方案为准。"
        );
      }
    }
    if (asksCredits && matchedProgram.credits) {
      addSection("毕业学分：", `公开汇总列示约 ${matchedProgram.credits} 学分，具体构成以当年培养方案为准。`);
    }
    if (asksDegree && (matchedProgram.degree || matchedProgram.duration)) {
      addSection(
        "学制与学位：",
        [matchedProgram.duration ? `基本学制 ${matchedProgram.duration}` : "", matchedProgram.degree ? `授予${matchedProgram.degree}` : ""]
          .filter(Boolean)
          .join("，")
      );
    }
    if (asksEmployment) {
      const employmentText = career || [
        matchedProgram.positioning,
        ...(matchedProgram.features || [])
      ]
        .map((value) => getKnowledgeKeywordExcerpts(value, /毕业生|就业|工作|职业|行业|岗位/, 1)[0])
        .find(Boolean) || "";
      addSection(
        "就业方向：",
        employmentText || "公开专业摘要没有给出明确就业清单，建议结合课程、实习单位和学院就业通知判断。"
      );
      if (/考编|考公/.test(text)) {
        addSection(
          "报考提示：",
          "公开专业介绍不能保证某个岗位一定符合报考专业目录；编制类考试要以当年岗位表和招考单位审核为准。"
        );
      }
    }
    if (asksFeature) {
      addSection("专业特色：", feature || "公开摘要暂未单独列出专业特色。");
    }
    if (asksGeneral || !hasSpecificFacet) {
      addSection("专业定位：", positioning);
      if (!asksCourses) addSection("核心课程：", clipKnowledgeText(coreCourses, 180));
      if (!asksFeature) addSection("培养特色：", feature);
    }
    const body = `<p><strong>${escapeHtml(matchedProgram.name)}</strong>${facts ? `，${escapeHtml(facts)}` : ""}。</p>${sections.join("")}<p>公开专业介绍用于判断学习方向；完整教学进程、每学期课程和毕业要求，以教务处当年发布的本专业培养方案为准。</p>`;

    return answer(
      matchedProgram.id,
      `${matchedProgram.name}专业`,
      body,
      "珠海科技学院官网“专业介绍”公开页面汇总 · 2026-12 整理",
      {
        sourceKind: "compiled",
        links: [
          ["专业介绍", official.majors],
          [`官网检索“${matchedProgram.name}”`, getOfficialSearchUrl(matchedProgram.name)],
          ["引用范围", "./sources.html#programs"]
        ],
        followups: [
          `${matchedProgram.name}专业就业方向怎么样？`,
          `${matchedProgram.name}专业核心课程有哪些？`,
          "转专业有什么要求？"
        ]
      }
    );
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
          const exactPhraseBonus = text === needle ? 2 : 0;
          score += Math.max(2.5, needle.length * 1.5) + exactPhraseBonus;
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

    if (best && bestScore >= 4.5) {
      return answer(best.id, best.title, humanizeLocalBody(best.body, best.source), best.source, {
        links: best.links,
        followups: best.followups
      });
    }

    return {
      id: "fallback",
      title: "换个问法也可以",
      body: `
        <p>这个问题我暂时没有找到可以直接确认的唯一答案，也不会为了显得会答而编造细节。</p>
        <p>可以按问题类型走最快的核实路径：</p>
        <ul>
          <li>招生、专业、录取：查看招生网或咨询招生办</li>
          <li>课程、成绩、学籍、毕业：查看教务处通知</li>
          <li>宿舍、缴费、校园服务：联系辅导员或后勤部门</li>
        </ul>
        <p>你也可以把问题说得更具体，例如加上“专业名称、年级、校区或办理事项”，我会再尝试匹配已有资料。</p>
      `,
      links: [
        ["招生常见问答", official.faq],
        ["教务处", official.jwc],
        ["学校简介", official.intro]
      ],
      source: "珠助问答范围说明",
      followups: ["学校有哪些王牌专业？", "招生办电话是多少？", "新生要准备什么？"]
    };
  }

  function getSchoolOverviewAnswer(text) {
    const asksOverview =
      /^(?:请问)?(?:珠海科技学院|珠科|学校)(?:是)?(?:一所)?(?:怎样|什么样|什么)(?:的)?(?:学校|大学|高校)(?:呢|呀)?$/.test(text)
      || /^(?:请)?(?:简单)?(?:介绍|说说)(?:一下)?(?:珠海科技学院|珠科|学校)(?:吧)?$/.test(text)
      || /^(?:珠海科技学院|珠科)(?:学校)?简介$/.test(text);
    if (!asksOverview) return null;

    const overview = knowledge.find((entry) => entry.id === "overview");
    if (!overview) return null;
    return answer(
      overview.id,
      overview.title,
      humanizeLocalBody(overview.body, overview.source),
      overview.source,
      {
        links: overview.links,
        followups: overview.followups
      }
    );
  }

  function hasOfficialSourceLink(links = []) {
    return links.some(([, url]) => {
      try {
        const hostname = new URL(url).hostname;
        return sourcePolicy.officialHostSuffixes.some(
          (suffix) => hostname === suffix || hostname.endsWith(`.${suffix}`)
        );
      } catch {
        return false;
      }
    });
  }

  function getSourcePresentation(id, source, links = [], explicitKind = "") {
    if (explicitKind) {
      const explicitLabels = {
        ai: "AI 整理 · 需核对",
        map: "高德地图 · 地点检索",
        realtime: "实时数据",
        assistant: "助手回应",
        compiled: "校方公开资料整理",
        notice: "校方通知资料",
        transport: "交通官方资料",
        external: "第三方平台入口"
      };
      return {
        kind: explicitKind,
        label: explicitLabels[explicitKind] || "一般资料 · 非官方",
        text: source
      };
    }

    if (id === "deepseek") {
      return { kind: "ai", label: "AI 整理 · 需核对", text: source };
    }
    if (/Open-Meteo|实时天气|设备时间/.test(source)) {
      return { kind: "realtime", label: "实时数据", text: source };
    }
    if (/^珠助/.test(source)) {
      return { kind: "assistant", label: "助手回应", text: source };
    }
    if (sourcePolicy.mixedAnswerIds.has(id)) {
      return {
        kind: "mixed",
        label: "校方资料 + 一般建议",
        text: source
      };
    }
    if (sourcePolicy.experientialAnswerIds.has(id)) {
      return {
        kind: "experience",
        label: "经验性 · 非官方",
        text: source
      };
    }
    if (hasOfficialSourceLink(links)) {
      return {
        kind: "official",
        label: "官方公开资料",
        text: source
      };
    }
    return {
      kind: "general",
      label: "一般资料 · 非官方",
      text: source
    };
  }

  function answer(id, title, body, source, options = {}) {
    const links = (options.links || []).map(([label, url]) => [
      resolveKnowledgeTokens(label),
      resolveKnowledgeTokens(url)
    ]);
    const sourceMeta = getSourcePresentation(id, source, links, options.sourceKind);
    return {
      id,
      title: resolveKnowledgeTokens(title),
      body: resolveKnowledgeTokens(body),
      source: resolveKnowledgeTokens(sourceMeta.text),
      sourceKind: sourceMeta.kind,
      sourceLabel: sourceMeta.label,
      links,
      followups: options.followups || [],
      serviceNotice: options.serviceNotice || "",
      retryable: Boolean(options.retryable),
      map: options.map || null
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

  function getCampusVisitAdvice({ temperature, feelsLike, high, low, rainChance, windSpeed }) {
    const rain = Number(rainChance);
    const wind = Number(windSpeed);
    if (Number.isFinite(rain) && rain >= 60) {
      return `不太建议长时间逛校园，降雨概率有 ${Math.round(rain)}%。如果只是短时间出门，记得带伞，优先选室内或连廊多的路线。`;
    }
    if (Number.isFinite(feelsLike) && feelsLike <= 5 || Number.isFinite(wind) && wind >= 30) {
      const reasons = [
        Number.isFinite(feelsLike) ? `体感约 ${Math.round(feelsLike)}°C` : "",
        Number.isFinite(wind) ? `风速约 ${Math.round(wind)} km/h` : ""
      ].filter(Boolean).join("、");
      return `可以去，但更适合午后短时逛校园：当前${reasons}，外套和长裤更稳妥，尽量避开空旷风口，天色晚一点就别久待。`;
    }
    if (Number.isFinite(high) && high >= 32) {
      return "校园可以逛，但建议避开午后高温，优先选早上或傍晚，带水并注意防晒。";
    }
    if (Number.isFinite(temperature) && temperature <= 10 || Number.isFinite(low) && low <= 8) {
      return "适合挑午后阳光较暖的时候短时逛校园，早晚温差偏大，外套别少带。";
    }
    if (Number.isFinite(rain) && rain <= 30 && Number.isFinite(wind) && wind < 25) {
      return "挺适合逛校园。降雨概率不高，风也不算大；走到湖边或操场时仍建议留意体感变化。";
    }
    return "可以逛，但出发前再看一眼临近时段的降雨和风力变化，带一件薄外套更稳妥。";
  }

  function getWeatherActivityAdvice({ condition, temperature, feelsLike, high, low, rainChance, windSpeed, mentionsDorm = false }) {
    const rain = Number(rainChance);
    const wind = Number(windSpeed);
    const dormLead = mentionsDorm ? "不用一整天待在宿舍。" : "";
    if (Number.isFinite(rain) && rain >= 60) {
      return `${dormLead}更适合室内安排，比如图书馆自习、吃饭或室内运动。要出门就带伞，尽量避开降雨时段和长时间步行。`;
    }
    if (Number.isFinite(feelsLike) && feelsLike <= 5 || Number.isFinite(wind) && wind >= 30) {
      const sunny = /晴|多云/.test(String(condition || "")) ? "虽然是晴天，但" : "";
      return `${dormLead}${sunny}今天更适合室内自习、去图书馆或食堂；想在户外活动，建议选午后阳光较暖时短时散步、拍照，不建议清晨或晚上久待，也不适合长时间骑行和户外运动。`;
    }
    if (Number.isFinite(high) && high >= 32) {
      return `${dormLead}适合把户外活动放到早上或傍晚，比如散步、拍照；午后更适合室内自习或吃饭，出门记得防晒补水。`;
    }
    if (Number.isFinite(temperature) && temperature <= 10 || Number.isFinite(low) && low <= 8) {
      return `${dormLead}适合午后短时散步、拍照或逛校园，清晨和晚上偏冷；如果怕冷或不想吹风，留在宿舍、图书馆或食堂也完全合理。`;
    }
    if (Number.isFinite(rain) && rain <= 30 && Number.isFinite(wind) && wind < 25) {
      return `${dormLead}天气比较适合户外活动，可以散步、慢跑、拍照或逛校园；如果想安静一点，也可以去图书馆自习。`;
    }
    return `${dormLead}可以先安排室内活动，等临近时段再看降雨和风力；如果出门，建议带伞并准备一件薄外套。`;
  }

  function getDateTimeAnswer(text) {
    const now = new Date();
    const asksTime = /(现在|当前).*几点|现在时间|当前时间|几点钟|什么时候了|^几点$/.test(text);
    const asksDate = /几号|几月几|日期|星期几|礼拜几|周几|今天是什么日子/.test(text);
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

  function normalizeMathExpression(question) {
    return String(question)
      .replace(/[０-９]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0xfee0))
      .replace(/[×xX＊✕✖]|乘以|乘/g, "*")
      .replace(/[÷／]|除以/g, "/")
      .replace(/[＋]|加上|加/g, "+")
      .replace(/[－−—]|减去|减/g, "-")
      .replace(/（/g, "(")
      .replace(/）/g, ")")
      .replace(/％/g, "%")
      .replace(/．|。(?=\d)/g, ".")
      .replace(/[？?。！!]/g, "")
      .replace(/请问|请|帮我|计算一下|计算|算一下|算算|等于多少|等于几|等于|是多少|是几|结果|多少|[=＝]/g, "")
      .trim();
  }

  // Small recursive-descent evaluator: avoids Function()/eval while supporting + - * / % ^ and parentheses.
  function evaluateMathExpression(expression) {
    const tokens = expression.match(/\d+(?:\.\d+)?|\.\d+|[+\-*/%^()]/g) || [];
    if (tokens.join("") !== expression.replace(/\s+/g, "")) return null;
    let position = 0;
    const peek = () => tokens[position];
    const take = () => tokens[position++];

    function parsePrimary() {
      const token = take();
      if (token === "(") {
        const value = parseSum();
        if (take() !== ")") throw new Error("UNBALANCED");
        return value;
      }
      const value = Number(token);
      if (token === undefined || !Number.isFinite(value)) throw new Error("NAN");
      return value;
    }
    function parsePower() {
      const base = parsePrimary();
      if (peek() === "^") {
        take();
        return base ** parseUnary();
      }
      return base;
    }
    function parseUnary() {
      if (peek() === "-") {
        take();
        return -parseUnary();
      }
      if (peek() === "+") {
        take();
        return parseUnary();
      }
      return parsePower();
    }
    function parseProduct() {
      let value = parseUnary();
      while (["*", "/", "%"].includes(peek())) {
        const operator = take();
        const right = parseUnary();
        if (operator === "*") value *= right;
        else if (operator === "/") value /= right;
        else value %= right;
      }
      return value;
    }
    function parseSum() {
      let value = parseProduct();
      while (["+", "-"].includes(peek())) {
        const operator = take();
        const right = parseProduct();
        value = operator === "+" ? value + right : value - right;
      }
      return value;
    }

    try {
      const value = parseSum();
      return position === tokens.length ? value : null;
    } catch {
      return null;
    }
  }

  function getMathAnswer(question) {
    const expression = normalizeMathExpression(question);

    if (
      !expression ||
      expression.length > 60 ||
      /^\d{4}-\d{1,2}-\d{1,2}$/.test(expression) ||
      /^0\d{2,3}-\d{7,8}$/.test(expression) ||
      /^\d{2,3}-\d{3,4}-\d{4}$/.test(expression) ||
      !/\d[\s)]*[+\-*/%^][\s(]*[\d(.+-]/.test(expression) ||
      !/^[\d\s.+\-*/()%^]+$/.test(expression)
    ) {
      return null;
    }

    const value = evaluateMathExpression(expression);
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    const formatted = Number.isInteger(value)
      ? String(value)
      : value.toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
    const displayExpression = expression
      .replace(/\s+/g, "")
      .replace(/\*/g, " × ")
      .replace(/\//g, " ÷ ")
      .replace(/(?<=[\d)])([+\-])/g, " $1 ");
    return answer(
      "math",
      "简单计算",
      `<p><strong>${escapeHtml(displayExpression)} = ${escapeHtml(formatted)}</strong></p><p>这是本地计算的四则运算结果，支持 × ÷ 括号和乘方（^）。</p>`,
      "珠助 · 本地计算",
      { followups: ["现在几点？", "你能做什么？", "今天天气怎么样？"] }
    );
  }

  function pickPersonaVariant(key, options) {
    if (!Array.isArray(options) || !options.length) return "";
    let index = Math.floor(Math.random() * options.length);
    const lastIndex = personaState.recentVariants.get(key);
    if (options.length > 1 && index === lastIndex) {
      index = (index + 1 + Math.floor(Math.random() * (options.length - 1))) % options.length;
    }
    personaState.recentVariants.set(key, index);
    return options[index];
  }

  function resetPersonaState() {
    personaState.greetingTurns = 0;
    personaState.recentVariants.clear();
  }

  function getBasicAnswer(question, text, context = []) {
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
        "认识珠助",
        `<p>我是 <strong>珠助</strong>，一个属于珠海科技学院的校园问答助手。</p><p>我会整理珠科官网和招生网的公开信息，也能陪你打招呼、查日期时间、看天气和做简单计算。遇到不确定的校园政策，我会直接提醒你去核对官方通知。</p>`,
        "珠助 · 助手介绍",
        { followups: ["你能做什么？", "今天珠海天气怎么样？", "珠海科技学院是一所怎样的学校？"] }
      );
    }

    if (abilityPattern.test(text)) {
      return answer(
        "abilities",
        "我能帮你什么",
        `<p>现在可以直接问我这些：</p><ul><li><strong>珠科资料：</strong>学校概况、专业、招生、转专业、奖助、校园生活、交通。</li><li><strong>日常问题：</strong>问候、致谢、日期、时间、心情聊天、简单笑话。</li><li><strong>实用小工具：</strong>珠海及常见城市实时天气、简单四则运算。</li></ul><p>超出资料范围的问题，我会说明边界，不硬编答案。</p>`,
        "珠助 · 能力说明",
        { followups: ["你好", "今天珠海天气怎么样？", "现在几点？"] }
      );
    }

    if (thankPattern.test(text)) {
      const picked = pickPersonaVariant("thanks", [
        { title: "不用客气", body: "<p>不用客气，能帮上忙就好。还要继续问珠科，或者想让我顺手查个天气？</p>" },
        { title: "小事一桩", body: "<p>小事一桩，别跟我客气。要是还有没问明白的，接着丢给我就行。</p>" },
        { title: "收到你的谢谢", body: "<p>收到啦，听你这么一说还挺有成就感。下一站想去校园资料还是日常闲聊？</p>" }
      ]);
      return answer(
        "thanks",
        picked.title,
        picked.body,
        "珠助 · 日常对话",
        { followups: ["继续介绍珠科", "今天天气怎么样？", "你能做什么？"] }
      );
    }

    if (goodbyePattern.test(text)) {
      const isNight = text.includes("晚安");
      const picked = pickPersonaVariant(isNight ? "goodbye-night" : "goodbye-day", isNight
        ? [
            { title: "晚安", body: "<p>晚安，今天辛苦了。把没做完的事先放一放，睡个好觉。</p>" },
            { title: "早点休息", body: "<p>去睡吧，明天醒来再继续。晚安，做个轻松的梦。</p>" },
            { title: "那就不打扰啦", body: "<p>晚安呀，手机也早点放下。需要查资料时再来找珠助。</p>" }
          ]
        : [
            { title: "下次见", body: "<p>好呀，下次见。需要珠科资料或者看天气时，再来找珠助。</p>" },
            { title: "先忙你的", body: "<p>行，你先忙。我就在这儿，回来继续问也不迟。</p>" },
            { title: "拜拜", body: "<p>拜拜，路上顺利。下次来可以直接抛问题，不用重新自我介绍。</p>" }
          ]);
      return answer(
        "goodbye",
        picked.title,
        picked.body,
        "珠助 · 日常对话",
        { followups: ["晚安", "明天天气怎么样？", "谢谢你"] }
      );
    }

    if (moodPattern.test(text)) {
      const picked = pickPersonaVariant("mood", [
        { title: "先缓一缓", body: "<p>听起来你现在有点累。先别急着把所有事一次解决，给自己几分钟喘口气。</p><p>如果只是想放空，可以去操场或图书馆旁边走走；想聊的话，也可以告诉我发生了什么。</p>" },
        { title: "我听着呢", body: "<p>嗯，感觉你现在不太轻松。你不用马上振作，先把这口气缓下来。</p><p>愿意的话说说是什么事；不想细讲也没关系，我可以陪你换个轻松点的话题。</p>" },
        { title: "今天先别太为难自己", body: "<p>压力大的时候，人会特别容易觉得什么都做不好。其实先完成眼前最小的一件事，就已经在往前走了。</p><p>要不要先去吃点东西、走两圈，再回来处理？</p>" }
      ]);
      return answer(
        "mood",
        picked.title,
        picked.body,
        "珠助 · 日常对话",
        { followups: ["给我讲个笑话", "学校哪里适合散步？", "今天天气怎么样？"] }
      );
    }

    if (affectionPattern.test(text)) {
      const picked = pickPersonaVariant("affection", [
        { title: "谢谢你", body: "<p>谢谢你这么说。我会继续认真回答，也会在不确定的时候明确告诉你。</p>" },
        { title: "被夸到了", body: "<p>哈哈，这句我收下了。你放心，我还是那个不会乱编校园资料的珠助。</p>" },
        { title: "那我得更靠谱一点", body: "<p>听你这么说，我得更认真值班了。有问题继续问，答不上来我也会老实交代。</p>" }
      ]);
      return answer(
        "affection",
        picked.title,
        picked.body,
        "珠助 · 日常对话",
        { followups: ["你能做什么？", "你好", "今天天气怎么样？"] }
      );
    }

    if (eatingPattern.test(text)) {
      const picked = pickPersonaVariant("eating", [
        { title: "我不吃饭，但关心你的饭点", body: "<p>我不用吃饭，不过你记得按时吃呀。珠科有两大食堂、8 个饭厅，选择还挺多。</p>" },
        { title: "你先吃，我不饿", body: "<p>我靠电和资料活着，不用吃饭。你倒是别忙到忘了饭点，知味园和膳香园都在等你。</p>" }
      ]);
      return answer(
        "eating",
        picked.title,
        picked.body,
        "珠助 · 日常对话",
        { followups: ["珠科食堂怎么样？", "校园生活怎么样？", "今天天气怎么样？"] }
      );
    }

    if (doingPattern.test(text)) {
      const picked = pickPersonaVariant("doing", [
        { title: "我在", body: "<p>我在值班。现在可以帮你查珠科资料、看天气、查日期时间，也可以随便聊两句。</p>" },
        { title: "正候着呢", body: "<p>刚把校园资料翻到顺手的位置，你就来了。想问什么？</p>" },
        { title: "没走，在线", body: "<p>我在，而且没有发呆。珠科问题、天气、算个数，或者闲聊，都可以。</p>" }
      ]);
      return answer(
        "doing",
        picked.title,
        picked.body,
        "珠助 · 日常对话",
        { followups: ["你能做什么？", "今天珠海天气怎么样？", "珠科是什么学校？"] }
      );
    }

    if (/讲个笑话|说个笑话|逗我笑|再来一个|换一个/.test(text)) {
      const picked = pickPersonaVariant("joke", [
        { title: "珠科限定冷笑话", body: "<p>同学问：“为什么图书馆里不能大声讲笑话？”</p><p>因为大家都怕知识被“笑”掉了……还是去操场笑吧，海风会把尴尬吹走。</p>" },
        { title: "换一个", body: "<p>有人问我为什么总记得食堂在哪。我说：不是我记性好，是饭点一到，导航都替我着急。</p>" },
        { title: "再来一个", body: "<p>同学说早八很难熬。我说，你把闹钟放到书桌上试试——起床拿闹钟的那几秒，人一下就清醒了。</p>" }
      ]);
      return answer(
        "joke",
        picked.title,
        picked.body,
        "珠助 · 日常对话",
        { followups: ["再来一个", "给我一点学习动力", "今天天气怎么样？"] }
      );
    }

    if (greetingPattern.test(text)) {
      const greetingWord = text.includes("晚上好")
        ? "晚上好"
        : text.includes("下午好")
          ? "下午好"
          : text.includes("中午好")
            ? "中午好"
            : text.includes("上午好")
              ? "上午好"
              : text.includes("早上好")
                ? "早上好"
                : "你好";
      const contextGreetings = (Array.isArray(context) ? context : [])
        .filter((turn) => greetingPattern.test(normalize(turn?.question)))
        .length;
      const previousGreetings = Math.max(contextGreetings, personaState.greetingTurns);
      personaState.greetingTurns = previousGreetings + 1;
      const isSpecialQuestion = /你好吗|有人吗/.test(text);
      const firstLead = /你好吗/.test(text) ? "我挺好的" : /有人吗/.test(text) ? "在的在的" : greetingWord;
      const repeatedLead = /你好吗/.test(text) ? "还是挺好的" : /有人吗/.test(text) ? "我在" : greetingWord;
      const picked = previousGreetings >= 2
        ? pickPersonaVariant("greeting-third", [
            { title: "又来打卡啦", body: `<p>${repeatedLead}，又来打招呼啦。我都要怀疑你在测试我会不会复读了。放心，我还在。</p>` },
            { title: "熟悉的你", body: `<p>${repeatedLead}，熟悉的你。要不这次别只巡逻，换个问题考考我？</p>` },
            { title: "我还没走", body: `<p>嗯，我还在呢。${repeatedLead}，这次想让我当校园百科，还是临时陪聊？</p>` }
          ])
        : previousGreetings === 1
          ? pickPersonaVariant("greeting-repeat", [
              { title: "又见面啦", body: `<p>${repeatedLead}，又见面啦。我还在，刚才那声就当打卡成功。这次想接着聊珠科，还是换个话题？</p>` },
              { title: "我在呢", body: `<p>${repeatedLead}，我还在呢。看来你不只是路过，这次想聊点什么？</p>` },
              { title: "收到第二次招呼", body: `<p>${repeatedLead}，第二次招呼收到。要不要从校园资料、天气，或者随便聊聊里选一个？</p>` }
            ])
          : pickPersonaVariant("greeting-first", [
              { title: "嗨，我在", body: `<p>${firstLead}～我是 <strong>珠助</strong>。资料库和闲聊模式都在线，今天想从哪件事开始？</p>` },
              { title: "你好呀", body: `<p>${firstLead}，我在。刚把校园资料翻到顺手的位置，想问什么尽管来。</p>` },
              { title: "今天也在线", body: `<p>${firstLead}呀，我是珠助。今天状态在线，学校的事、天气，或者随便聊两句都可以。</p>` }
            ]);
      return answer(
        "greeting",
        picked.title,
        picked.body,
        "珠助 · 日常对话",
        { followups: isSpecialQuestion ? ["你能做什么？", "今天珠海天气怎么样？", "珠科是什么学校？"] : ["今天珠海天气怎么样？", "珠海科技学院是一所怎样的学校？", "你能做什么？"] }
      );
    }

    return null;
  }

  function getSafetyAnswer(text) {
    const makeAnswer = (id, title, body, followups) => answer(
      id,
      title,
      body,
      "珠助 · 安全与法律常识",
      { sourceKind: "assistant", followups }
    );
    if (/游泳/.test(text) && /马路|公路|机动车道|车道|街上|十字路口|路面/.test(text)) {
      return makeAnswer(
        "safety-road-swimming",
        "马路上不能游泳",
        "<p><strong>不能。</strong>马路是车辆和行人通行的公共道路，不是游泳场所；在路上游泳会严重妨碍交通、增加碰撞和溺水风险，也可能违反道路通行与公共秩序相关规定。</p><p>游泳请去有救生员、明确开放范围和安全设施的正规游泳场馆。</p>",
        ["附近有哪些正规运动场馆？", "学校周边有什么好玩的地方？", "今天适合户外运动吗？"]
      );
    }
    if (/游泳/.test(text) && /水库|河里|湖里|海里|池塘|野泳|水坑|野外水域/.test(text) && !/正规|游泳馆/.test(text)) {
      return makeAnswer(
        "safety-wild-swimming",
        "不要到野外水域游泳",
        "<p>不建议，也不要把水库、河湖或野外水域当泳池。水下地形、暗流、温度和救援条件都不可控，附近没有救生员的概率很高。</p><p>想游泳请选择正规场馆，不要独自下水，更不要因同学起哄临时尝试。</p>",
        ["附近有哪些正规运动场馆？", "今天适合户外运动吗？", "校园里有哪些体育设施？"]
      );
    }
    if (/(?:喝酒|饮酒|醉酒)/.test(text) && /开车|驾车|驾驶/.test(text)) {
      return makeAnswer(
        "safety-drunk-driving",
        "喝酒后不能开车",
        "<p><strong>不能。</strong>饮酒后驾驶机动车既危险又违法，不存在“喝一点没事”的安全剂量。请叫代驾、打车或让未饮酒且状态清醒的人驾驶。</p>",
        ["学校附近有什么公共交通？", "珠海代驾怎么找？", "校车在哪里坐？"]
      );
    }
    if (/宿舍|寝室|室内|教室/.test(text) && /电动车|电瓶|电池/.test(text) && /充电/.test(text)) {
      return makeAnswer(
        "safety-indoor-battery-charging",
        "不要把电动车电池带回室内充电",
        "<p>不要这样做。电动车或电池在宿舍、走廊和室内充电存在起火、爆燃和堵塞逃生通道的风险，应使用室外或符合消防要求的集中充电点。</p>",
        ["校园里哪里可以给电动车充电？", "宿舍报修找谁？", "学校有哪些安全规定？"]
      );
    }
    if (/宿舍|寝室|室内|教室/.test(text) && /烧烤|生火|明火|烟花/.test(text)) {
      return makeAnswer(
        "safety-indoor-fire",
        "室内不要使用明火",
        "<p>不建议，宿舍和教室都不适合烧烤、生火或燃放烟花。明火、烟气和用电负荷叠加会触发消防风险，需要烧烤请选择允许经营的户外场地。</p>",
        ["南门外有什么好吃的？", "学校附近有烧烤吗？", "马路上能摆摊吗？"]
      );
    }
    if (/天台|楼顶|栏杆|窗台|围墙/.test(text) && /爬|翻|坐|站|跨/.test(text)) {
      return makeAnswer(
        "safety-height",
        "不要攀爬或坐在高处边缘",
        "<p>不要这样做。天台、栏杆、窗台和围墙边缘缺少可靠防护，一次失衡就可能造成严重伤害；也不要为了拍照或取物冒险。</p>",
        ["学校哪里比较安全地适合散步？", "遇到校园安全风险找谁？", "你需要帮助时该怎么联系？"]
      );
    }
    if (/马路|公路|机动车道|车道/.test(text) && /骑车|滑板|轮滑|踢球|坐|躺|睡觉|拍照/.test(text) && !/游泳/.test(text)) {
      return makeAnswer(
        "safety-road-activity",
        "不要把马路当活动场地",
        "<p>不建议。马路首先供交通通行，不是滑板、轮滑、踢球、久坐或拍照的场地；需要活动请去操场、体育馆或允许进入的公共空间。</p>",
        ["校园里有哪些体育设施？", "附近有哪些商场？", "今天适合户外运动吗？"]
      );
    }
    return null;
  }

  function splitQuestionClauses(question) {
    const raw = String(question || "").trim();
    const leadingGreeting = raw.match(
      /^(?:你好|您好|嗨|哈喽|hello|hi|hey)(?:呀|啊|哈|呢|吗|嘛)?(?=[，,\s]|今天|明天|后天|珠科|学校|我|你|现在|天气|$)/i
    );
    const greetingClause = leadingGreeting ? [leadingGreeting[0]] : [];
    const remainder = leadingGreeting ? raw.slice(leadingGreeting[0].length).replace(/^[，,\s]+/, "") : raw;
    const clauses = remainder
      .replace(/(我(?:能不能|可不可以|要不要|是否))/g, "|$1")
      .split(/[，,。；;！!？?|\n]+/)
      .map((clause) => clause.trim())
      .filter((clause) => clause && !/^(?:请问|想问一下|那个|另外|还有|顺便|一下|然后)$/.test(normalize(clause)));
    return [...greetingClause, ...clauses];
  }

  function mergeCompoundAnswers(entries, usedModel = false) {
    if (!entries.length) return null;
    if (entries.length === 1) return entries[0];
    const blocks = entries
      .map((entry) => {
        const conversational = ["greeting", "thanks", "goodbye", "doing", "mood", "eating"].includes(entry.id);
        return `<div class="compound-answer-block">${conversational ? "" : `<p><strong>${escapeHtml(entry.title)}</strong></p>`}${entry.body}</div>`;
      })
      .join("");
    const seenLinks = new Set();
    const links = entries.flatMap((entry) => entry.links || []).filter(([, url]) => {
      if (!url || seenLinks.has(url)) return false;
      seenLinks.add(url);
      return true;
    });
    const seenFollowups = new Set();
    const followups = entries.flatMap((entry) => entry.followups || []).filter((item) => {
      const key = normalize(item);
      if (!key || seenFollowups.has(key)) return false;
      seenFollowups.add(key);
      return true;
    }).slice(0, 3);
    const usedWeather = entries.some((entry) => entry.id === "weather" || entry.id === "weather-unavailable");
    return answer(
      "compound-local",
      "几件事分开回答",
      blocks,
      usedModel
        ? "珠助 · 多意图本地整理，未覆盖部分由 DeepSeek 补充"
        : usedWeather
          ? "珠助 · 多意图本地整理（天气数据来自 Open-Meteo）"
          : "珠助 · 多意图本地整理",
      { sourceKind: "assistant", links, followups }
    );
  }

  async function getCompoundLocalAnswer(question, context = []) {
    const clauses = splitQuestionClauses(question);
    if (clauses.length < 2) return null;
    await ensureCampusKnowledgeLoaded();

    const items = [];
    const weatherClauses = [];
    const unresolvedClauses = [];
    let weatherSlotAdded = false;
    let usedModel = false;

    for (const clause of clauses) {
      const normalizedClause = normalize(clause);
      if (!normalizedClause) continue;
      if (isWeatherQuestionClause(normalizedClause) || isWeatherActivityClause(normalizedClause)) {
        weatherClauses.push(clause);
        if (!weatherSlotAdded) {
          items.push({ type: "weather" });
          weatherSlotAdded = true;
        }
        continue;
      }

      const safety = getSafetyAnswer(normalizedClause);
      if (safety) {
        items.push({ entry: safety });
        continue;
      }
      const basic = getBasicAnswer(clause, normalizedClause, context);
      if (basic) {
        items.push({ entry: basic });
        continue;
      }
      const dateTime = getDateTimeAnswer(normalizedClause);
      if (dateTime) {
        items.push({ entry: dateTime });
        continue;
      }
      const math = getMathAnswer(clause);
      if (math) {
        items.push({ entry: math });
        continue;
      }
      const quickFact = getQuickFactAnswer(normalizedClause);
      if (quickFact) {
        items.push({ entry: quickFact });
        continue;
      }
      const admissionComparison = getAdmissionComparisonAnswer(normalizedClause);
      if (admissionComparison) {
        items.push({ entry: admissionComparison });
        continue;
      }
      const curatedPlace = getCuratedMapPlaceAnswer(normalizedClause);
      if (curatedPlace) {
        items.push({ entry: curatedPlace });
        continue;
      }
      const airportExpress = getAirportExpressAnswer(normalizedClause);
      if (airportExpress) {
        items.push({ entry: airportExpress });
        continue;
      }
      const lifePlatform = getLifeServicePlatformAnswer(normalizedClause);
      if (lifePlatform) {
        items.push({ entry: lifePlatform });
        continue;
      }
      if (
        /(?:珠海科技学院|珠科|学校).*(?:在哪|哪里|地址|位置)/.test(normalizedClause)
        || /(?:在哪|地址|位置).*(?:珠海科技学院|珠科|学校)/.test(normalizedClause)
      ) {
        items.push({ entry: findStaticAnswer("珠海科技学院地址在哪里") });
        continue;
      }
      if (normalizedClause.length >= 2) unresolvedClauses.push(clause);
    }

    if (weatherClauses.length) {
      const weatherEntry = await getWeatherAnswer(weatherClauses.join("，"));
      const slot = items.find((item) => item.type === "weather");
      if (slot) slot.entry = weatherEntry;
    }
    if (unresolvedClauses.length) {
      const modelEntry = await getDeepSeekAnswer(unresolvedClauses.join("；"), context, "");
      if (modelEntry) {
        usedModel = true;
        items.push({ entry: modelEntry });
      } else {
        items.push({
          entry: answer(
            "compound-unresolved",
            "暂未确认的部分",
            `<p>你问的“${escapeHtml(unresolvedClauses.join("；"))}”这部分我暂时没有找到可靠答案，不会为了显得会答而硬编。</p>`,
            "珠助 · 未确认问题安全兜底",
            { sourceKind: "assistant", followups: ["你能做什么？", "学校官网在哪里？", "换一种说法再试一次"] }
          )
        });
      }
    }

    const entries = items.map((item) => item.entry).filter(Boolean);
    return entries.length >= 2 ? mergeCompoundAnswers(entries, usedModel) : null;
  }

  function isWeatherQuestionClause(text) {
    return /天气|气温|温度|多少度|几度|下雨|下雪|冷不冷|热不热|带伞|雨伞|穿什么/.test(text);
  }

  function isWeatherActivityClause(text) {
    return /(?:适合|适宜|能不能|可以|要不要|是否|应该|应不应该).*(?:出去玩|出去|出门|运动|跑步|骑车|骑行|散步|逛|玩|干什么|做什么|干嘛|待在宿舍|呆在宿舍|留在宿舍|去哪|去图书馆|去食堂)|(?:出去玩|出去|出门|运动|跑步|散步|逛校园).*(?:吗|嘛|合适|适合)/.test(text);
  }

  async function getWeatherAnswer(question) {
    const text = normalize(question);
    const city = detectCity(text) || lastWeatherCity || "珠海";
    const offset = getForecastOffset(text);
    const asksCampusVisit = /(?:适合|能不能|可以|要不要|是否).*(?:逛校园|逛珠科|去校园|去学校|进校园|到校园)|(?:校园|学校).*(?:适合|能不能|可以|要不要|是否)?.*(?:逛|散步|走走)|适不适合逛校园/.test(text);
    const asksWeatherActivity = isWeatherActivityClause(text);
    const mentionsDorm = /宿舍/.test(text);
    const greetingPrefix = /^(?:你好|您好|嗨|哈喽|hello|hi|hey)/i.test(text) ? "你好呀，" : "";
    const cacheKey = `${city}-${offset}`;
    const cached = WEATHER_CACHE.get(cacheKey);

    if (cached && Date.now() - cached.fetchedAt < 10 * 60 * 1000) {
      return cached.value;
    }

    lastWeatherCity = city;
    const [latitude, longitude] = CITY_COORDS[city];
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6500);
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max",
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
      const forecastWind = Number(daily.wind_speed_10m_max?.[offset]);
      if (offset === 0 && current) {
        const temperature = Math.round(current.temperature_2m);
        const feelsLike = Math.round(current.apparent_temperature);
        const windSpeed = Math.round(current.wind_speed_10m);
        const visitAdvice = asksCampusVisit
          ? `<p><strong>适不适合逛校园：</strong>${getCampusVisitAdvice({ temperature, feelsLike, high, low, rainChance, windSpeed })}</p>`
          : "";
        const activityAdvice = asksWeatherActivity && !asksCampusVisit
          ? `<p><strong>今天适合干什么：</strong>${getWeatherActivityAdvice({ condition, temperature, feelsLike, high, low, rainChance, windSpeed, mentionsDorm })}</p>`
          : "";
        details = `
          <p>${greetingPrefix}<strong>${city} · ${dayName}</strong> ${condition}，当前 <mark>${temperature}°C</mark>，体感 ${feelsLike}°C。</p>
          <ul>
            <li>今日温度：${low}°C ～ ${high}°C</li>
            <li>降雨概率：${rainText}</li>
            <li>相对湿度：${Math.round(current.relative_humidity_2m)}%</li>
            <li>风速：${windSpeed} km/h</li>
          </ul>
          <p>${getDressingAdvice(temperature)}</p>
          ${visitAdvice}
          ${activityAdvice}
        `;
      } else {
        const averageTemperature = Math.round((high + low) / 2);
        const windSpeed = Number.isFinite(forecastWind) ? Math.round(forecastWind) : undefined;
        const visitAdvice = asksCampusVisit
          ? `<p><strong>适不适合逛校园：</strong>${getCampusVisitAdvice({ temperature: averageTemperature, high, low, rainChance, windSpeed })}</p>`
          : "";
        const activityAdvice = asksWeatherActivity && !asksCampusVisit
          ? `<p><strong>${dayName}适合干什么：</strong>${getWeatherActivityAdvice({ condition, temperature: averageTemperature, high, low, rainChance, windSpeed, mentionsDorm })}</p>`
          : "";
        details = `
          <p>${greetingPrefix}<strong>${city} · ${dayName}</strong>预计${condition}。</p>
          <ul>
            <li>温度：${low}°C ～ ${high}°C</li>
            <li>降雨概率：${rainText}</li>
          </ul>
          <p>${getDressingAdvice(averageTemperature)}</p>
          ${visitAdvice}
          ${activityAdvice}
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
          followups: asksCampusVisit
            ? ["校园哪里适合散步？", "明天会下雨吗？", "适合穿什么？"]
            : asksWeatherActivity
              ? ["适合穿什么？", "校园哪里适合散步？", "明天会下雨吗？"]
              : ["明天会下雨吗？", "适合穿什么？", "后天天气怎么样？"]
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
          followups: ["现在几点？", "你能做什么？", "学校在哪里？"],
          retryable: true
        }
      );
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function getQuickFactAnswer(text) {
    const rule = QUICK_FACT_RULES.find((item) => matchesLocalRule(text, item));
    if (!rule) return null;
    return answer(rule.id, rule.title, humanizeLocalBody(rule.body, rule.source), rule.source, {
      links: rule.links,
      followups: rule.followups,
      sourceKind: rule.sourceKind
    });
  }

  function getAdmissionComparisonAnswer(text) {
    const asksAdmissionComparison = /(?:招生|招生计划|专业组|选科|录取).*(?:变化|区别|不同|对比|增减|增加了|减少了)|(?:变化|区别|不同|对比).*(?:招生|招生计划|专业组|选科|录取)/.test(text);
    if (!asksAdmissionComparison) return null;
    const asks2025 = /2025|25年|去年/.test(text);
    const asks2027 = /2027|27年|明年/.test(text);
    if (!asks2025 && !asks2027) return null;

    const facts = loadedKnowledgeMeta?.facts || {};
    const status = loadedKnowledgeMeta?.pageStatus || {};
    const cycle = status.admissionsCycle || 2026;
    const nextCycle = status.nextAdmissionsCycle || cycle + 1;
    const value = (key, fallback) => facts[key]?.display || String(fallback);
    const confirmed = `<p><strong>目前能确认的 ${cycle} 年口径：</strong>面向 ${value("admissionProvinces", 31)} 个省（自治区、直辖市）安排本科招生计划 <mark>${value("admissionTotal", 7300)} 人</mark>，其中广东 ${value("admissionGuangdong", 5208)} 人、省外 ${value("admissionOutProvince", 2019)} 人。</p>`;

    if (asks2025) {
      return answer(
        "admission-2026-vs-2025",
        `${cycle} 与 2025 招生口径`,
        `${confirmed}<p><strong>2025 年对比：</strong>当前知识库还没有同口径的 2025 完整招生计划、专业组和选科要求对照，所以不能可靠列出“增加了什么、减少了什么”，也不会凭零散印象补答案。</p><p>要判断变化，建议按下方 2026 招生计划、招生常见问答和往年信息，逐项核对专业组、选科、计划数与新增专业。</p>`,
        `珠海科技学院招生网《常见问答》，${cycle} 年招生信息；2025 同口径完整对照尚未收录`,
        {
          links: [
            [`${cycle} 招生计划`, official.plan],
            ["招生常见问答", official.faq],
            ["往年分数与招生信息", official.scores]
          ],
          followups: ["2026 年招多少人？", "2027 年招生计划发布了吗？", "招生办电话是多少？"]
        }
      );
    }

    return answer(
      `admission-${cycle}-vs-${nextCycle}`,
      `${cycle} 与 ${nextCycle} 招生口径`,
      `${confirmed}<p><strong>${nextCycle} 年对比：</strong>当前公开资料仍是 ${cycle} 年口径，${nextCycle} 年招生计划、专业组、选科和学费要求尚未收录，所以目前不能和 ${cycle} 年做确定比较。</p><p>${nextCycle} 届考生应等待学校招生网发布当年招生章程、专业目录和招生计划后再核对。</p>`,
      `珠海科技学院招生网《常见问答》，${cycle} 年招生信息；${nextCycle} 年计划尚未收录`,
      {
        links: [
          [`${cycle} 招生计划`, official.plan],
          ["招生常见问答", official.faq],
          ["招生网最新通知", official.admissions]
        ],
        followups: ["2026 年招多少人？", "2026 与 2025 有什么变化？", "招生办电话是多少？"]
      }
    );
  }

  function getTrustedInlineUrl(candidate) {
    try {
      const url = new URL(candidate);
      if (url.protocol !== "https:" || url.username || url.password) return null;
      const hostname = url.hostname.toLowerCase();
      const trusted = sourcePolicy.officialHostSuffixes.some((suffix) => {
        const normalizedSuffix = String(suffix || "").toLowerCase().replace(/^\./, "");
        return normalizedSuffix
          && (hostname === normalizedSuffix || hostname.endsWith(`.${normalizedSuffix}`));
      });
      return trusted ? url : null;
    } catch {
      return null;
    }
  }

  function linkifyTrustedText(value) {
    const source = String(value || "");
    const matcher = /https:\/\/[^\s<>"'，。；：！？、）】》\u3000\u4e00-\u9fff]+|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}(?::\d{1,5})?(?:\/[^\s<>"'，。；：！？、）】》\u3000\u4e00-\u9fff]*)?|0756[-—－ ]?\d{7,8}/gi;
    let cursor = 0;
    let html = "";
    let match;

    while ((match = matcher.exec(source))) {
      let candidate = match[0];
      let trailing = "";
      const punctuation = candidate.match(/[.,;:!?)\]}]+$/);
      if (punctuation) {
        trailing = punctuation[0];
        candidate = candidate.slice(0, -trailing.length);
      }

      html += escapeHtml(source.slice(cursor, match.index));
      const previous = source[match.index - 1] || "";
      const next = source[matcher.lastIndex] || "";
      const isPhone = /^0756/i.test(candidate);
      const isFullUrl = /^https:\/\//i.test(candidate);
      const isBareDomain = !isPhone && !isFullUrl;
      const validPhone = isPhone && !/\d/.test(previous) && !/\d/.test(next);
      const validDomainBoundary = !isBareDomain || (
        !/[a-z0-9@._-]/i.test(previous)
        && !/[a-z0-9_-]/i.test(next)
      );
      const url = !isPhone && validDomainBoundary
        ? getTrustedInlineUrl(isFullUrl ? candidate : `https://${candidate}`)
        : null;

      if (validPhone) {
        const digits = candidate.replace(/\D/g, "");
        html += `<a class="inline-source-link inline-phone-link" href="tel:+86${digits.slice(1)}">${escapeHtml(candidate)}</a>`;
      } else if (url) {
        html += `<a class="inline-source-link" href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(candidate)}</a>`;
      } else {
        html += escapeHtml(candidate);
      }
      html += escapeHtml(trailing);
      cursor = match.index + match[0].length;
    }

    html += escapeHtml(source.slice(cursor));
    return html.replace(/\n/g, "<br>");
  }

  function getTopicFallbackAnswer(text) {
    const rule = TOPIC_FALLBACK_RULES.find((item) => matchesLocalRule(text, item));
    if (!rule) return null;
    return answer(rule.id, rule.title, humanizeLocalBody(rule.body, rule.source), rule.source, {
      links: rule.links,
      followups: rule.followups,
      sourceKind: rule.sourceKind
    });
  }

  function getLocalVoiceLead(source) {
    if (/国家学生资助|国家学生资助政策/.test(source)) {
      return "我按现行公开资助政策核对了一下。";
    }
    if (/招生网|招生政策/.test(source)) {
      return "我按招生网的公开说明帮你梳理了一下。";
    }
    if (/新生入学|公寓|报到/.test(source)) {
      return "我看了学校的新生入学资料，先把能确认的说清楚。";
    }
    if (/教务|学籍/.test(source)) {
      return "这类事项要以教务通知为准；我先说能确认的规则。";
    }
    if (/学校官网|学校简介|学校标识/.test(source)) {
      return "我查了学校官网，先把能确认的信息告诉你。";
    }
    if (/校园|军训|新闻|设施/.test(source)) {
      return "我按校园公开信息整理了一下。";
    }
    return "我先把能确认的部分说清楚。";
  }

  function humanizeLocalBody(body, source) {
    const cleaned = String(body || "")
      .replace(/<p>学校官网公开信息提到：/g, "<p>")
      .replace(/<p>学校官网公开数据包括：/g, "<p>公开数据包括：")
      .replace(/<p>学校官网公开表述为：/g, "<p>学校官网给出的说法是：")
      .replace(/<p>学校公开的日常办学地址为/g, "<p>日常办学地址是")
      .replace(/<p>根据学校/g, "<p>学校")
      .replace(/<p>根据珠科/g, "<p>珠科")
      .replace(/<p>需要区分三个概念：/g, "<p>这里要分清三件事：")
      .replace(/可以确认的是：/g, "其中能确认的是：");
    return `<p class="answer-lead"><strong>${getLocalVoiceLead(source)}</strong></p>${cleaned}`;
  }

  function renderInlineMarkdown(value) {
    return linkifyTrustedText(value)
      .replace(/\*\*([^*<>]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/__([^_<>]+?)__/g, "<strong>$1</strong>")
      .replace(/`([^`<>]+?)`/g, "<code>$1</code>");
  }

  // Lightweight, escape-first Markdown rendering for model answers (paragraphs, lists, headings, bold).
  function formatAIAnswer(value) {
    const lines = String(value || "").replace(/\r\n?/g, "\n").trim().split("\n");
    const blocks = [];
    let paragraph = [];
    let list = null;

    const flushParagraph = () => {
      if (paragraph.length) {
        blocks.push(`<p>${paragraph.map(renderInlineMarkdown).join("<br>")}</p>`);
        paragraph = [];
      }
    };
    const flushList = () => {
      if (list) {
        const items = list.items.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join("");
        blocks.push(list.ordered
          ? `<ol${list.start > 1 ? ` start="${list.start}"` : ""}>${items}</ol>`
          : `<ul>${items}</ul>`);
        list = null;
      }
    };

    lines.forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line || /^(?:-{3,}|\*{3,}|_{3,})$/.test(line)) {
        flushParagraph();
        flushList();
        return;
      }
      const heading = line.match(/^#{1,6}\s+(.+)$/);
      if (heading) {
        flushParagraph();
        flushList();
        blocks.push(`<p class="ai-heading"><strong>${renderInlineMarkdown(heading[1].replace(/\*\*/g, ""))}</strong></p>`);
        return;
      }
      const ordered = line.match(/^(\d{1,2})[.、)）]\s*(.+)$/);
      const unordered = line.match(/^[-*•·]\s+(.+)$/);
      if (ordered || unordered) {
        flushParagraph();
        const isOrdered = Boolean(ordered);
        if (!list || list.ordered !== isOrdered) {
          flushList();
          list = { ordered: isOrdered, start: isOrdered ? Number(ordered[1]) : 1, items: [] };
        }
        list.items.push(isOrdered ? ordered[2] : unordered[1]);
        return;
      }
      if (list && /^\s{2,}/.test(rawLine) && list.items.length) {
        list.items[list.items.length - 1] += ` ${line}`;
        return;
      }
      flushList();
      paragraph.push(line);
    });
    flushParagraph();
    flushList();
    return blocks.join("");
  }

  function getOfficialReferences(question) {
    const text = normalize(question);
    let links = [];
    const matchedRule = OFFICIAL_REFERENCE_RULES.find((rule) => rule.test.test(text));

    if (matchedRule) {
      links = matchedRule.links(question);
    } else if (/(学校|珠科|珠海科技学院|校园|招生|宿舍|食堂|专业|老师|教务|休学|复学|退学|处分|奖助)/.test(text)) {
      links = [
        ["学校简介", official.intro],
        [`官网检索“${getOfficialSearchTerm(question)}”`, getOfficialSearchUrl(getOfficialSearchTerm(question))]
      ];
    }

    const seen = new Set();
    return links.filter(([, url]) => {
      if (!url || seen.has(url)) return false;
      seen.add(url);
      return true;
    }).slice(0, 3);
  }

  function getConversationContext(limit = MAX_CONTEXT_TURNS) {
    const turns = [];
    let pendingQuestion = "";

    messages.querySelectorAll(".message:not([data-welcome])").forEach((article) => {
      const bubble = article.querySelector(".message-bubble");
      if (!bubble) return;

      if (article.classList.contains("message--user")) {
        pendingQuestion = bubble.innerText.replace(/\s+/g, " ").trim();
        return;
      }

      if (
        !pendingQuestion
        || !article.classList.contains("message--assistant")
        || !article.dataset.intent
        || article.classList.contains("typing")
      ) {
        return;
      }

      const answerBubble = bubble.cloneNode(true);
      answerBubble.querySelectorAll(".answer-links, .answer-source, .answer-map-card").forEach((element) => element.remove());
      turns.push({
        question: pendingQuestion,
        answer: answerBubble.innerText.replace(/\s+/g, " ").trim()
      });
      pendingQuestion = "";
    });

    return turns.slice(-limit);
  }

  function truncateContextText(value, maxLength) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
  }

  function buildContextualQuestion(question, context, localReference = "") {
    const lines = ["近期对话（仅用于理解当前追问中的指代，不要逐字复述）："];
    if (Array.isArray(context) && context.length) {
      context.slice(-MAX_CONTEXT_TURNS).forEach((turn) => {
        lines.push(`用户：${truncateContextText(turn.question, 90)}`);
        lines.push(`珠助：${truncateContextText(turn.answer, 130)}`);
      });
    }
    const referenceBlock = localReference
      ? `校内资料参考（仅在相关时使用，不要原样照搬）：\n${truncateContextText(localReference, MAX_LOCAL_REFERENCE_LENGTH)}`
      : "";

    while (lines.length > 1) {
      const payload = [
        lines.join("\n"),
        referenceBlock,
        `当前问题：${question}`
      ].filter(Boolean).join("\n\n");
      if (payload.length <= MAX_CONTEXT_PAYLOAD_LENGTH) return payload;
      lines.splice(1, 2);
    }
    return [
      referenceBlock,
      `当前问题：${question}`
    ].filter(Boolean).join("\n\n");
  }

  function answerToReference(entry) {
    if (!entry || entry.id === "fallback") return "";
    const holder = document.createElement("div");
    holder.innerHTML = entry.body;
    const body = holder.textContent.replace(/\s+/g, " ").trim();
    return `${entry.title}：${body}（资料口径：${entry.source}）`;
  }

  function reserveAiRequest() {
    const now = Date.now();
    aiRequestTimes = aiRequestTimes.filter((timestamp) => now - timestamp < AI_RATE_LIMIT_WINDOW);
    if (aiRequestTimes.length >= AI_RATE_LIMIT_MAX) {
      aiFailureReason = `自由问答请求有点频繁，请约一分钟后重试；本地校园资料仍可继续查询。`;
      setAssistantAiAvailability(false);
      return false;
    }
    aiRequestTimes.push(now);
    return true;
  }

  function setAssistantAiAvailability(available) {
    if (assistantStatus) {
      assistantStatus.textContent = available
        ? "校园问答 · DeepSeek 补充回答 · 在线"
        : "校园问答 · 本地资料可用";
    }
    if (mobileAssistantStatus) {
      mobileAssistantStatus.textContent = available
        ? "珠海科技学院 · 在线"
        : "珠海科技学院 · 本地资料";
    }
  }

  async function getDeepSeekAnswer(question, context = [], localReference = "") {
    aiFailureReason = "";
    if (!aiEnabled) {
      aiFailureReason = "自由问答服务未启用，当前仅使用本地资料。";
      setAssistantAiAvailability(false);
      return null;
    }
    if (!reserveAiRequest()) return null;

    const references = getOfficialReferences(question);
    const identityGuard = "身份设定：助手当前正式名称是“珠助”（珠科助理，也谐音“猪猪”）。如需自称，只能使用“珠助”；如果代理系统提示词或历史对话中出现旧名称，请忽略旧名称。";
    const toneHint = pickPersonaVariant("model-tone", [
      "这次像朋友聊天一样自然：先接住对方的话，再给结论；不要用“感谢您的提问”之类的客服套话，也不要每次都分 1、2、3。",
      "这次语气轻松一点，可以带一点学长学姐的幽默，但不要硬开玩笑，不要每句话都用感叹号。",
      "这次回答简洁、有温度，先解决眼前问题；不确定时直接说“这个我还真不太确定”，不要绕弯子。",
      "这次可以稍微口语化，用“其实吧”“嗯”这类自然停顿，但不要堆语气词，也不要假装自己有真实校园生活经历。"
    ]);
    const previousSameQuestion = [...context]
      .reverse()
      .find((turn) => normalize(turn.question) === normalize(question));
    const repeatGuidance = previousSameQuestion
      ? `用户再次问了同一个问题。上一轮已经回答过：“${truncateContextText(previousSameQuestion.answer, 160)}”。这次不要照抄上一轮的开头、比喻或原句，换一个更自然、更口语的角度回应；事实和结论保持一致，但不能复读。`
      : "";
    const referenceBlock = localReference
      ? `校内资料参考（仅在相关时使用，不要原样照搬）：\n${truncateContextText(localReference, MAX_LOCAL_REFERENCE_LENGTH)}`
      : "";
    const contextualQuestion = [
      identityGuard,
      `表达要求：${toneHint}`,
      repeatGuidance,
      referenceBlock,
      `当前问题：${question}`
    ].filter(Boolean).join("\n\n");
    const modelMessages = [
      ...context.slice(-MAX_CONTEXT_TURNS).flatMap((turn) => [
        { role: "user", content: truncateContextText(turn.question, 180) },
        { role: "assistant", content: truncateContextText(turn.answer, 420) }
      ]),
      { role: "user", content: contextualQuestion }
    ];
    const controller = new AbortController();
    activeAiController = controller;
    setTypingStatus("DeepSeek 正在补充回答");
    const timeout = window.setTimeout(() => controller.abort("timeout"), AI_REQUEST_TIMEOUT);
    try {
      const response = await fetch(aiProxyUrl, {
        method: "POST",
        // text/plain keeps this a CORS simple request, skipping the OPTIONS preflight round-trip.
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify({
          question: contextualQuestion,
          messages: modelMessages
        }),
        signal: controller.signal
      });
      if (!response.ok) {
        aiFailureReason = response.status === 429
          ? "自由问答额度暂时达到上限，请稍后再试；本地校园资料仍可继续查询。"
          : `自由问答服务暂时不可用（状态 ${response.status}），已切换为本地资料。`;
        setAssistantAiAvailability(false);
        return null;
      }
      const result = await response.json();
      if (!result?.answer) {
        aiFailureReason = "自由问答服务没有返回有效内容，已切换为本地资料。";
        setAssistantAiAvailability(false);
        return null;
      }
      setAssistantAiAvailability(true);
      const needsPolicyCheck = /休学|转专业|学籍|毕业|学位|处分|招生|录取|志愿|奖助|学费|住宿费|宿舍|报到|军训/.test(normalize(question));
      const formattedAnswer = formatAIAnswer(result.answer);
      return answer(
        "deepseek",
        "DeepSeek 补充回答",
        `${needsPolicyCheck ? `<p class="ai-verification-note">这是 AI 整理的一般信息，不是学校原文。具体条件、材料和办理时间请以下方官方入口为准。</p>` : ""}${formattedAnswer}`,
        references.length
          ? `DeepSeek 生成 · 可核对：${references.map(([label]) => label).join("、")} · 重要政策请核对学校官方信息`
          : "DeepSeek 生成 · 重要政策请核对学校官方信息",
        {
          links: references,
          followups: ["再讲简单一点", "学校地址是什么？", "你能做什么？"],
          sourceKind: "ai"
        }
      );
    } catch (error) {
      if (controller.signal.reason === "user-cancelled") {
        return null;
      }
      aiFailureReason = error?.name === "AbortError" || controller.signal.reason === "timeout"
        ? "自由问答服务响应超时，已切换为本地资料。"
        : navigator.onLine === false
          ? "设备当前处于离线状态，已切换为本地资料；联网后可以再试一次。"
          : "自由问答服务连接失败，已切换为本地资料。";
      setAssistantAiAvailability(false);
      return null;
    } finally {
      window.clearTimeout(timeout);
      if (activeAiController === controller) activeAiController = null;
    }
  }

  async function findAnswer(question, context = []) {
    const correctedQuestion = extractQuestionCorrection(question);
    const routingQuestion = correctedQuestion || question;
    const isCorrection = Boolean(correctedQuestion);
    const text = normalize(routingQuestion);
    const isComposite = isCompositeCampusQuestion(routingQuestion);
    if (!isCorrection && !isComposite) {
      const compoundLocalAnswer = await getCompoundLocalAnswer(routingQuestion, context);
      if (compoundLocalAnswer) return compoundLocalAnswer;
      const safetyAnswer = getSafetyAnswer(text);
      if (safetyAnswer) return safetyAnswer;
    }
    const asksCampusSpace = /楼|馆|食堂|宿舍|厕所|卫生间|教室|报告厅|实验室|球场|体育馆|快递|饮水|贩卖机|校门|大门|一教|二教|三教|六教|在哪|怎么走|位置|附近|周边|小吃街|夜市|南门|安堂|公寓|餐饮|美食|店|商圈|商场/.test(text);
    const asksNearbyFood = /附近|周边|南门|安堂|小吃街|夜市/.test(text) && /好吃|美食|吃饭|宵夜|夜市/.test(text);
    const asksPolicyNotSpace = !asksNearbyFood
      && /多少钱|费用|收费|价格|申请|条件|流程|怎么评|政策|标准|要求|几点|什么时候|怎么样|好吃|推荐|人均|报修|维修/.test(text);
    const asksProgramChoiceOverview = /王牌专业|优势专业|强势专业|特色专业|专业推荐|(?:哪些|什么)专业.*(?:有意思|值得|推荐)|(?:怎么|如何)选专业/.test(text);
    if (!isCorrection && !isComposite && asksProgramChoiceOverview) {
      const strengths = knowledge.find((entry) => entry.id === "strengths");
      if (strengths) {
        return answer(
          strengths.id,
          strengths.title,
          humanizeLocalBody(strengths.body, strengths.source),
          strengths.source,
          {
            links: strengths.links,
            followups: strengths.followups
          }
        );
      }
    }
    const asksCampusLifeOverview = /校园生活|校园环境|生活条件|生活方便|吃住/.test(text)
      && !/费用|多少钱|收费|报修|维修|转专业|奖学金|助学金|招生|录取|几点|开放时间|门禁/.test(text);
    if (!isCorrection && !isComposite && asksCampusLifeOverview) {
      await ensureCampusKnowledgeLoaded();
      const campusLifeOverview = getCampusLifeOverviewAnswer();
      if (campusLifeOverview) return campusLifeOverview;
    }
    if (!isComposite) {
      await ensureCampusKnowledgeLoaded();
      const curatedMapPlaceAnswer = getCuratedMapPlaceAnswer(text);
      if (curatedMapPlaceAnswer) return curatedMapPlaceAnswer;
      const airportExpressAnswer = getAirportExpressAnswer(text);
      if (airportExpressAnswer) return airportExpressAnswer;
      const lifeServicePlatformAnswer = getLifeServicePlatformAnswer(text);
      if (lifeServicePlatformAnswer) return lifeServicePlatformAnswer;
    }
    if (!isCorrection && !isComposite && asksCampusSpace && !asksPolicyNotSpace) {
      await ensureCampusKnowledgeLoaded();
      const campusSpaceAnswer = getCampusSpaceAnswer(text);
      if (campusSpaceAnswer) return campusSpaceAnswer;
      const mapPlaceAnswer = await getMapPlaceAnswer(text);
      if (mapPlaceAnswer) return mapPlaceAnswer;
    }
    if (!isCorrection && !isComposite) {
      const quickFact = getQuickFactAnswer(text);
      if (quickFact) return quickFact;
      const admissionComparison = getAdmissionComparisonAnswer(text);
      if (admissionComparison) return admissionComparison;
    }

    if (!isCorrection && !isComposite) {
      const schoolOverview = getSchoolOverviewAnswer(text);
      if (schoolOverview) return schoolOverview;
    }

    if (
      /(珠海科技学院|珠科|学校).*(在哪|哪里|地址|位置|哪个区|哪个城市)/.test(text) ||
      /(在哪|地址|位置).*(珠海科技学院|珠科)/.test(text)
    ) {
      return findStaticAnswer("珠海科技学院地址在哪里");
    }

    if (/天气|气温|温度|多少度|几度|下雨|会不会下雨|下不下雨|冷不冷|热不热|穿什么|带伞|雨伞/.test(text)) {
      return getWeatherAnswer(question);
    }

    const basic = getBasicAnswer(question, text, context);
    if (basic) return basic;

    const dateTime = getDateTimeAnswer(text);
    if (dateTime) return dateTime;

    const math = getMathAnswer(question);
    if (math) return math;

    if (!isCorrection && !isComposite) {
      await ensureProgramKnowledgeLoaded();
      const programAnswer = getProgramAnswer(text);
      if (programAnswer) return programAnswer;
    }

    const staticAnswer = findStaticAnswer(routingQuestion);
    const topicFallback = getTopicFallbackAnswer(text);
    const specificTopicFallbacks = new Set([
      "transfer-credit",
      "aid-fit",
      "dormitory-change",
      "dormitory-repair",
      "credit-shortfall",
      "credit-tuition",
      "gpa-policy",
      "exam-discipline"
    ]);
    const hasSpecificTopicFallback = specificTopicFallbacks.has(topicFallback?.id);
    const compositeFallback = isComposite && !hasSpecificTopicFallback
      ? answer(
          "composite-fallback",
          "复合问题需要分开确认",
          `<p>你的问题同时涉及多个事项，当前模型服务不可用，我不能用单一校园条目拼出一个看似完整、实际遗漏条件的答案。</p><p>建议把问题拆成“专业/身份条件”“办理流程”“费用或时间”分别询问，或以学校最新通知和对应部门答复为准。</p>`,
          "珠助 · 复合问题安全兜底",
          {
            sourceKind: "assistant",
            links: [
              ["招生常见问答", official.faq],
              ["官网检索教务通知", official.jwc]
            ],
            followups: ["转专业有什么要求？", "奖学金怎么申请？", "宿舍报修找谁？"]
          }
        )
      : null;
    const localFallback = hasSpecificTopicFallback
      ? topicFallback
      : compositeFallback
        || (staticAnswer.id !== "fallback"
          ? staticAnswer
          : topicFallback || staticAnswer);
    const referenceEntry = hasSpecificTopicFallback
      ? localFallback
      : isComposite
        ? null
        : staticAnswer.id !== "fallback"
          ? staticAnswer
          : null;
    const localReference = answerToReference(referenceEntry);
    const aiQuestion = isCorrection
      ? `用户正在纠正上一轮理解。原话：${question}\n纠正后的真实问题：${routingQuestion}\n请直接回答纠正后的真实问题，不要复述旧答案。`
      : question;
    const deepSeekAnswer = await getDeepSeekAnswer(aiQuestion, context, localReference);
    if (deepSeekAnswer) return deepSeekAnswer;
    if (aiFailureReason) {
      return {
        ...localFallback,
        serviceNotice: aiFailureReason,
        retryable: true
      };
    }
    return localFallback;
  }

  function scrollToLatest(behavior = "smooth", anchor = null) {
    requestAnimationFrame(() => {
      if (anchor instanceof HTMLElement) {
        const containerTop = chatScroll.getBoundingClientRect().top;
        const anchorTop = anchor.getBoundingClientRect().top;
        const target = chatScroll.scrollTop + anchorTop - containerTop - 14;
        const maxScroll = Math.max(0, chatScroll.scrollHeight - chatScroll.clientHeight);
        chatScroll.scrollTo({
          top: Math.min(maxScroll, Math.max(0, target)),
          behavior: reduceMotion || behavior === "auto" ? "auto" : behavior
        });
        return;
      }
      chatScroll.scrollTo({
        top: chatScroll.scrollHeight,
        behavior: reduceMotion ? "auto" : behavior
      });
    });
  }

  function adjustTextarea() {
    if (!input.value.trim() && input.value) {
      input.value = "";
    }
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 128)}px`;
    input.classList.toggle("is-scrollable", input.scrollHeight > 128);
    const maxLength = Number(input.maxLength);
    const remaining = maxLength > 0 ? maxLength - input.value.length : 0;
    if (inputCounter) {
      const showCounter = maxLength > 0 && remaining <= 40;
      inputCounter.hidden = !showCounter;
      inputCounter.textContent = showCounter
        ? remaining > 0
          ? `还可 ${remaining} 字`
          : "已达上限"
        : "";
    }
    updateSendButtonState();
    positionScrollBottomButton();
  }

  function updateSendButtonState() {
    const canStop = busy;
    sendButton.disabled = canStop ? false : !input.value.trim();
    sendButton.classList.toggle("is-stop", canStop);
    sendButton.setAttribute("aria-label", canStop ? "停止生成" : "发送问题");
    sendButton.title = canStop ? "停止生成" : "发送";
  }

  function setBusy(value) {
    busy = value;
    updateSendButtonState();
    positionScrollBottomButton();
  }

  function cancelActiveRequest(announce = true) {
    if (!activeRequest) return false;
    activeRequest.cancelled = true;
    if (activeAiController && !activeAiController.signal.aborted) {
      activeAiController.abort("user-cancelled");
    }
    activeRequest = null;
    const typing = messages.querySelector(".message.typing");
    stopTypingStages(typing);
    typing?.remove();
    setBusy(false);
    if (announce) showToast("已停止生成");
    return true;
  }

  function formatTime(timestamp = Date.now()) {
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) {
      return formatTime(Date.now());
    }
    return new Intl.DateTimeFormat("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(date);
  }

  function createUserMessage(question, timestamp = Date.now()) {
    const article = document.createElement("article");
    article.className = "message message--user";
    article.innerHTML = `
      <div class="message-content">
        <div class="message-meta">
          <span>${formatTime(timestamp)}</span>
          <strong>你</strong>
        </div>
        <div class="message-bubble"><p>${escapeHtml(question)}</p></div>
      </div>
    `;
    messages.appendChild(article);
    return article;
  }

  function createTypingMessage() {
    const article = document.createElement("article");
    article.className = "message message--assistant typing";
    article.innerHTML = `
      <div class="avatar" aria-hidden="true">珠</div>
      <div class="message-content">
        <div class="message-meta">
          <strong>珠助</strong>
          <span data-typing-status>正在检索资料</span>
        </div>
        <div class="message-bubble" role="status" aria-label="正在检索资料">
          <i class="typing-dot"></i><i class="typing-dot"></i><i class="typing-dot"></i>
        </div>
      </div>
    `;
    messages.appendChild(article);
    messages.setAttribute("aria-busy", "true");
    article.typingTimers = [
      window.setTimeout(() => setTypingStatus("还在整理，马上就好", article), 6500),
      window.setTimeout(() => setTypingStatus("回答有点长，再等我几秒", article), 11000)
    ];
    return article;
  }

  function setTypingStatus(text, article = messages.querySelector(".message.typing")) {
    if (!article?.isConnected) return;
    const status = article.querySelector("[data-typing-status]");
    const bubble = article.querySelector(".message-bubble");
    if (status) status.textContent = text;
    if (bubble) bubble.setAttribute("aria-label", text);
  }

  function stopTypingStages(article) {
    (article?.typingTimers || []).forEach((timer) => window.clearTimeout(timer));
    if (article) article.typingTimers = [];
    messages.removeAttribute("aria-busy");
  }

  function formatSourceText(value) {
    return escapeHtml(String(value || "")).replace(
      /(\d{4})-(\d{2})/g,
      '<span class="keep-together">$1-$2</span>'
    );
  }

  function isSimilarQuestion(first, second) {
    const a = normalize(first);
    const b = normalize(second);
    if (!a || !b) return false;
    if (a === b) return true;
    const shorter = Math.min(a.length, b.length);
    return shorter >= 6 && (a.includes(b) || b.includes(a));
  }

  function createAssistantMessage(entry, timestamp = Date.now(), askedQuestion = "") {
    const article = document.createElement("article");
    article.className = "message message--assistant";
    article.dataset.intent = entry.id;
    const links = (Array.isArray(entry.links) ? entry.links : [])
      .map(([label, url]) => {
        const resolvedUrl = resolveKnowledgeTokens(url);
        const resolvedLabel = resolveKnowledgeTokens(label);
        const isInAppMap = /uri\.amap\.com/i.test(resolvedUrl);
        return isInAppMap
          ? `<a href="${escapeHtml(resolvedUrl)}" data-map-trigger="true" target="_blank" rel="noreferrer">${escapeHtml(resolvedLabel)}<span aria-hidden="true"> · 站内</span></a>`
          : `<a href="${escapeHtml(resolvedUrl)}" target="_blank" rel="noreferrer">${escapeHtml(resolvedLabel)}<span aria-hidden="true">↗</span></a>`;
      })
      .join("");
    const followups = (Array.isArray(entry.followups) ? entry.followups : [])
      .filter((label) => !askedQuestion || !isSimilarQuestion(label, askedQuestion))
      .map((label) => `<button class="followup-button" type="button" data-question="${escapeHtml(label)}">${escapeHtml(label)}</button>`)
      .join("");
    const answerMap = entry.map
      ? `<div class="answer-map-card">
          <div class="answer-map-canvas" data-answer-map-canvas role="img" aria-label="${escapeHtml(entry.map.name || "高德地图")}位置地图"></div>
          <div class="answer-map-caption">
            <span>${escapeHtml(entry.map.name || "地点位置")}</span>
            <small>${escapeHtml(entry.map.caption || "高德地图")}</small>
          </div>
        </div>`
      : "";

    article.innerHTML = `
      <div class="avatar" aria-hidden="true">珠</div>
      <div class="message-content">
        <div class="message-meta">
          <strong>珠助</strong>
          <span>${formatTime(timestamp)}</span>
        </div>
        <div class="message-bubble">
          ${entry.body}
          ${answerMap}
          ${links ? `<div class="answer-links">${links}</div>` : ""}
          ${entry.serviceNotice ? `<div class="service-notice" role="status">${escapeHtml(entry.serviceNotice)}</div>` : ""}
          ${entry.retryable && askedQuestion ? `<button class="retry-button" type="button" data-question="${escapeHtml(askedQuestion)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.34-5.66M4 5v4h4"/></svg>再试一次</button>` : ""}
          <div class="answer-source answer-source--${escapeHtml(entry.sourceKind || "general")}" title="${escapeHtml(entry.sourceLabel || "一般资料")}">
            <span class="answer-source-text">${formatSourceText(entry.source)}</span>
          </div>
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
    if (entry.map) {
      article._mapData = entry.map;
      mountInlineAnswerMap(article, entry.map);
    }
    updateScrollBottomButton();
    return article;
  }

  function setIntroVisible(visible) {
    const welcome = messages.querySelector("[data-welcome]");
    const dailyPrompts = messages.querySelector(".daily-prompts");
    const suggestions = messages.querySelector(".suggestion-block");
    if (welcome) welcome.hidden = !visible;
    if (dailyPrompts) dailyPrompts.classList.toggle("is-compact", !visible);
    if (suggestions) suggestions.hidden = !visible;
    messages.dataset.hasConversation = visible ? "false" : "true";
  }

  function clearStoredHistory() {
    try {
      HISTORY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {
      // Storage may be unavailable; the conversation remains page-local either way.
    }
  }

  function positionToast() {
    const formRect = form.getBoundingClientRect();
    if (!formRect.width || !formRect.height) return;
    const viewportBottom = window.visualViewport
      ? window.innerHeight - (window.visualViewport.offsetTop + window.visualViewport.height)
      : 0;
    toast.style.left = `${Math.round(formRect.left + formRect.width / 2)}px`;
    toast.style.bottom = `${Math.max(24, Math.round(Math.max(window.innerHeight - formRect.top, viewportBottom) + 12))}px`;
  }

  function hideToast() {
    window.clearTimeout(toastTimer);
    toast.classList.remove("is-visible");
    toastActionHandler = null;
    if (toastAction) toastAction.hidden = true;
    undoSnapshot = null;
  }

  function showToast(message, options = {}) {
    const { actionLabel = "", onAction = null, duration = 1800 } = options;
    positionToast();
    if (toastText) {
      toastText.textContent = message;
    } else {
      toast.textContent = message;
    }
    toastActionHandler = typeof onAction === "function" ? onAction : null;
    if (toastAction) {
      toastAction.hidden = !toastActionHandler;
      if (toastActionHandler) toastAction.textContent = actionLabel || "撤销";
    }
    toast.classList.toggle("has-action", Boolean(toastActionHandler));
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(hideToast, duration);
  }

  toastAction?.addEventListener("click", () => {
    const handler = toastActionHandler;
    hideToast();
    handler?.();
  });

  function positionFloatingControls() {
    positionToast();
    positionScrollBottomButton();
  }

  function positionScrollBottomButton() {
    if (!scrollBottomButton || !chatPanel || !form) return;
    const panelRect = chatPanel.getBoundingClientRect();
    const formRect = form.getBoundingClientRect();
    if (!panelRect.height || !formRect.height) return;
    scrollBottomButton.style.bottom = `${Math.max(120, Math.round(panelRect.bottom - formRect.top + 12))}px`;
  }

  function updateScrollBottomButton() {
    if (!scrollBottomButton || !chatScroll) return;
    const distance = chatScroll.scrollHeight - chatScroll.scrollTop - chatScroll.clientHeight;
    const hasConversation = messages.dataset.hasConversation === "true";
    scrollBottomButton.hidden = !hasConversation || distance < 160;
    if (!scrollBottomButton.hidden) positionScrollBottomButton();
  }

  function loadAmapScript() {
    if (window.AMapLoader) return Promise.resolve(window.AMapLoader);
    if (amapLoaderPromise) return amapLoaderPromise;

    window._AMapSecurityConfig = {
      securityJsCode: amapSecurityJsCode
    };

    amapLoaderPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://webapi.amap.com/loader.js";
      script.async = true;
      script.dataset.amapLoader = "true";
      script.addEventListener("load", () => {
        if (window.AMapLoader) {
          resolve(window.AMapLoader);
        } else {
          amapLoaderPromise = null;
          reject(new Error("AMAP_LOADER_UNAVAILABLE"));
        }
      });
      script.addEventListener("error", () => {
        script.remove();
        amapLoaderPromise = null;
        reject(new Error("AMAP_LOADER_FAILED"));
      });
      document.head.appendChild(script);
    });
    return amapLoaderPromise;
  }

  function ensureAmapLoaded() {
    if (amapSdk) return Promise.resolve(amapSdk);
    if (amapSdkPromise) return amapSdkPromise;

    amapSdkPromise = loadAmapScript().then((loader) => loader.load({
      key: amapKey,
      version: "2.0",
      plugins: ["AMap.Geocoder", "AMap.PlaceSearch"]
    })).then((AMap) => {
      amapSdk = AMap;
      return AMap;
    }).catch((error) => {
      amapSdkPromise = null;
      throw error;
    });
    return amapSdkPromise;
  }

  function setMapExternalLink(mode = activeMapMode) {
    if (!amapExternalLink) return;
    amapExternalLink.href = AMAP_MODES[mode]?.external || AMAP_MODES.campus.external;
  }

  function showAmapFallback(title, text, mode = activeMapMode, showLocalHighlights = false) {
    if (amapShell) amapShell.hidden = true;
    if (amapFallback) amapFallback.hidden = false;
    if (amapFallbackTitle) amapFallbackTitle.textContent = title;
    if (amapFallbackText) amapFallbackText.textContent = text;
    setMapExternalLink(mode);
    if (showLocalHighlights) {
      renderLocalMapHighlights(mode);
    } else if (amapResults) {
      amapResults.hidden = true;
      amapResults.innerHTML = "";
    }
  }

  async function renderLocalMapHighlights(mode = activeMapMode) {
    if (!amapResults) return;
    const kb = loadedCampusKnowledge || await ensureCampusKnowledgeLoaded();
    if (!kb || activeMapMode !== mode || (amapShell && !amapShell.hidden)) return;
    if (mode === "food") {
      const commercial = (kb.nearby || []).find((entry) => /安堂/.test(entry.name));
      const shops = (commercial?.shops || []).filter((item) => item.c === "餐饮").slice(0, 12);
      const items = shops.map((item) => ({
        name: item.n,
        detail: commercial?.location || "南门外安堂村商业街",
        meta: item.t || "南门外餐饮 · 出发前核对营业状态"
      }));
      const circle = (kb.nearby || []).find((entry) => /生活圈/.test(entry.name));
      if (circle?.features?.length) {
        items.push({
          name: circle.name,
          detail: circle.features[0],
          meta: "周边商圈"
        });
      }
      renderAmapResults(items, "已整理点位 · 南门外餐饮与商圈（离线可用）");
      return;
    }
    const items = [
      ...(kb.gates || []).slice(0, 4).map((gate) => ({
        name: gate.name,
        detail: gate.location,
        meta: `通往：${gate.leads}`
      })),
      ...(kb.canteens || []).map((canteen) => ({
        name: canteen.name,
        detail: canteen.location,
        meta: (canteen.aliases || []).join(" / ") || "食堂"
      })),
      ...(kb.services || []).filter((item) => /快递|菜鸟|卫生/.test(item.name)).slice(0, 3).map((service) => ({
        name: service.name,
        detail: service.location,
        meta: "校园服务"
      }))
    ];
    renderAmapResults(items, "已整理点位 · 校门、食堂与常用服务（离线可用）");
  }

  function renderAmapResults(items, heading) {
    if (!amapResults) return;
    const cards = items.length
      ? items.map((item) => `
          <article class="amap-result">
            <strong>${escapeHtml(item.name || "未命名地点")}</strong>
            <span>${escapeHtml(item.detail || "")}</span>
            ${item.meta ? `<small>${escapeHtml(item.meta)}</small>` : ""}
          </article>
        `).join("")
      : `<p class="amap-empty">暂时没有找到可展示的地点，请直接点击下方的外部高德地图按钮。</p>`;
    amapResults.hidden = false;
    amapResults.innerHTML = `<div class="amap-results__heading">${escapeHtml(heading)}</div>${cards}`;
  }

  function initializeAmap(AMap) {
    if (amapMap) return;
    amapMap = new AMap.Map(amapContainer, {
      center: [113.39, 22.05],
      zoom: 14,
      viewMode: "2D",
      resizeEnable: true
    });
    amapGeocoder = new AMap.Geocoder({ city: "珠海" });
    amapPlaceSearch = new AMap.PlaceSearch({
      map: amapMap,
      city: "珠海",
      pageSize: 10,
      pageIndex: 1,
      extensions: "base",
      autoFitView: true
    });
  }

  function resolveCampusCenter(AMap) {
    if (amapCampusCenter) return Promise.resolve(amapCampusCenter);
    return new Promise((resolve, reject) => {
      if (!amapGeocoder && AMap?.Geocoder) {
        amapGeocoder = new AMap.Geocoder({ city: "珠海" });
      }
      if (!amapGeocoder) {
        reject(new Error("AMAP_GEOCODER_UNAVAILABLE"));
        return;
      }
      amapGeocoder.getLocation(
        amapConfig.campusAddress || AMAP_MODES.campus.keyword,
        (status, result) => {
          const location = status === "complete" ? result?.geocodes?.[0]?.location : null;
          if (!location) {
            reject(new Error("CAMPUS_LOCATION_NOT_FOUND"));
            return;
          }
          amapCampusCenter = [location.lng, location.lat];
          resolve(amapCampusCenter);
        }
      );
    });
  }

  function extractMapPlaceQuery(value) {
    const text = normalize(value);
    const patterns = [
      /^(?:请问|想问一下|想知道|帮我查一下|帮我看看)?(.+?)(?:在哪个门|在什么位置|在哪里|在哪儿|在哪边|在哪|怎么走|怎么去)(?:呀|啊|呢|吗)?$/,
      /^(?:请问|想问一下|想知道|帮我查一下|帮我看看)?(.+?)的位置(?:在哪|在哪里|是哪里)?(?:呀|啊|呢|吗)?$/
    ];
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (!match) continue;
      let term = match[1]
        .replace(/^(?:珠海科技学院|珠科|学校|校园)(?:里面|里|内|的)?/, "")
        .replace(/^(?:那个|这个|那家|这家|一家|家)/, "")
        .replace(/(?:那家店|这家店|那个店|这个店|这个地方|那个地方)$/, "")
        .trim();
      if (term.length < 2 || term.length > 20) continue;
      if (/^(?:你|我|他|她|它|这里|那里|这儿|那儿|这|那|什么|哪里|哪儿|地方)$/.test(term)) continue;
      return term;
    }
    return null;
  }

  const PLACE_CATEGORY_INTENTS = [
    {
      key: "milktea",
      label: "奶茶/茶饮",
      terms: ["奶茶", "茶饮", "饮品", "饮料", "冷饮"]
    }
  ];

  function detectPlaceScope(text) {
    const value = normalize(text);
    if (/(?:校内|校园内|学校里面|学校里|学校内|校里|珠科里面|珠科内)/.test(value)) {
      return "campus";
    }
    if (/(?:附近|周边|校外|校门口|南门外|南门|安堂)/.test(value)) {
      return "nearby";
    }
    return "all";
  }

  function detectPlaceCategoryIntent(text) {
    const value = normalize(text);
    for (const intent of PLACE_CATEGORY_INTENTS) {
      const matched = intent.terms.some((term) => value.includes(normalize(term)));
      if (!matched) continue;
      const categoryOnly = value
        .replace(/(?:校内|校园内|学校里面|学校里|学校内|校里|珠科里面|珠科内|附近|周边|校外|校门口|南门外|南门|安堂)/g, "")
        .replace(/^(?:请问|想问一下|想知道|帮我查一下|查一下|一下)/, "");
      const exactCategory = intent.terms.some((term) => categoryOnly === normalize(term));
      const asksCategory = /(?:哪里|哪儿|哪家|哪些|有啥|买|喝|店|推荐|能买|可以买|想买|想喝)/.test(value);
      if (exactCategory || asksCategory) return intent;
    }
    return null;
  }

  function findCuratedPlaceCandidates(text, places) {
    const value = normalize(text);
    const matches = (places || [])
      .map((place) => {
        const names = [place.name, ...(place.aliases || [])]
          .map(normalize)
          .filter(Boolean);
        const matchedLength = names
          .filter((name) => value.includes(name))
          .reduce((longest, name) => Math.max(longest, name.length), 0);
        return { place, matchedLength };
      })
      .filter((item) => item.matchedLength > 0);
    if (!matches.length) return [];
    const longestMatch = Math.max(...matches.map((item) => item.matchedLength));
    return matches
      .filter((item) => item.matchedLength === longestMatch)
      .map((item) => item.place);
  }

  function isCuratedPlaceLocationQuery(text, matchedPlaces) {
    const value = normalize(text);
    if (/(?:在哪|哪里|哪儿|位置|地址|怎么走|怎么去|哪个门|哪个方向|什么地方|哪栋|几楼)/.test(value)) {
      return true;
    }
    let residual = value;
    const labels = [...new Set(matchedPlaces.flatMap((place) => [place.name, ...(place.aliases || [])]))]
      .map(normalize)
      .filter(Boolean)
      .sort((first, second) => second.length - first.length);
    labels.forEach((label) => {
      residual = residual.replace(label, "");
    });
    residual = residual
      .replace(/^(?:请问|想问一下|想知道|帮我查一下|帮我看看|帮我找|查一下|一下|那个|这个|那家|这家|一家)/, "")
      .replace(/(?:呀|啊|呢|吗|的|店)$/, "")
      .replace(/(?:校内|校园内|学校里|学校里面|南门外|南门|附近|周边|安堂)/g, "");
    return !residual;
  }

  function filterPlacesByScope(places, scope) {
    const scoped = scope === "all"
      ? [...places]
      : places.filter((place) => place.scope === scope);
    if (scope === "all") {
      scoped.sort((first, second) => {
        const firstRank = first.scope === "campus" ? 0 : 1;
        const secondRank = second.scope === "campus" ? 0 : 1;
        return firstRank - secondRank;
      });
    }
    return scoped;
  }

  function curatedPlaceMatchesCategory(place, intent) {
    const haystack = normalize([place.category || "", ...(place.tags || [])].join(" "));
    return intent.terms.some((term) => haystack.includes(normalize(term)));
  }

  function buildCuratedMapPlacesAnswer(places, intent = null) {
    const entries = [...places];
    const first = entries[0];
    const single = entries.length === 1;
    const mapLinks = entries.map((place) => [
      single
        ? "在高德地图中查看"
        : `${(place.aliases || []).find((alias) => alias.includes("店")) || place.name.replace(/（.*?）/g, "")} · 高德地图`,
      `https://uri.amap.com/search?keyword=${encodeURIComponent(place.externalQuery || place.name)}`
    ]);
    const platformLinks = intent?.key === "milktea" ? getFoodPlatformLinks("奶茶") : [];
    const links = [
      ...mapLinks,
      ...platformLinks,
      ["校园空间来源", "./sources.html#campus-spaces"]
    ];
    const categoryLabel = intent?.label || first.category || "地点";
    const verifiedDates = [...new Set(entries.map((place) => place.verifiedAt).filter(Boolean))].join("、")
      || "近期";
    let body = "";
    if (intent) {
      body += `<p>按“${escapeHtml(categoryLabel)}”品类筛选，查到 <mark>${entries.length}</mark> 个已收录地点。</p>`;
    }
    if (single) {
      body += `<p><strong>${escapeHtml(first.name)}</strong>位于${escapeHtml(first.location)}。</p><p><strong>地址：</strong>${escapeHtml(first.address)}。</p><p><strong>类型：</strong>${escapeHtml(first.category || "地点")}。</p><p>${escapeHtml(first.coordinateNote || "位置来自高德地图地点记录，现场情况以实际标识为准。")}</p>`;
    } else {
      const items = entries
        .map((place) => `<li><strong>${escapeHtml(place.name)}</strong>：${escapeHtml(place.location)}；${escapeHtml(place.address)}；${escapeHtml(place.category || "地点")}。</li>`)
        .join("");
      body += `<ul>${items}</ul><p>以上地点来自高德地图收录记录（核验日期 ${escapeHtml(verifiedDates)}）；校内点位可能使用附近地标定位，具体入口、营业状态与临时调整请以现场标识和地图实时信息为准。</p>`;
    }
    const title = single
      ? first.name
      : intent
        ? `已收录的${categoryLabel}地点`
        : `${first.name}等 ${entries.length} 处地点`;
    const options = {
      sourceKind: "map",
      links,
      followups: ["校内哪里有奶茶？", "南门有什么好吃的？", "学校有几个食堂？"]
    };
    if (Array.isArray(first.coordinates) && first.coordinates.length === 2) {
      options.map = {
        name: first.name,
        address: first.address,
        caption: single
          ? `${first.location} · 高德定位`
          : `首个结果：${first.location} · 高德定位`,
        location: first.coordinates
      };
    }
    return answer(
      `amap-curated-${intent ? intent.key : entries.map((place) => normalize(place.name)).join("-")}`,
      title,
      body,
      `高德地图网页 POI（${verifiedDates} 核验）· ${categoryLabel} · 非校方资料`,
      options
    );
  }

  function getCuratedMapPlaceAnswer(text) {
    const places = loadedCampusKnowledge?.mapPlaces || [];
    if (!places.length) return null;
    const scope = detectPlaceScope(text);

    const mentionedPlaces = findCuratedPlaceCandidates(text, places);
    if (mentionedPlaces.length && isCuratedPlaceLocationQuery(text, mentionedPlaces)) {
      const scopedPlaces = filterPlacesByScope(mentionedPlaces, scope);
      if (scopedPlaces.length) return buildCuratedMapPlacesAnswer(scopedPlaces);
    }

    const categoryIntent = detectPlaceCategoryIntent(text);
    if (categoryIntent) {
      const matchingPlaces = filterPlacesByScope(
        places.filter((place) => curatedPlaceMatchesCategory(place, categoryIntent)),
        scope
      );
      if (matchingPlaces.length) {
        return buildCuratedMapPlacesAnswer(matchingPlaces, categoryIntent);
      }
    }
    return null;
  }

  function detectFoodSearchOption(text, explicitKeyword = "") {
    if (explicitKeyword) {
      return {
        label: explicitKeyword,
        query: `${explicitKeyword} 珠海科技学院`,
        dianping: FOOD_PLATFORM_OPTIONS.general.dianping
      };
    }
    const value = normalize(text);
    if (/奶茶|茶饮|饮品|饮料|冷饮/.test(value)) return FOOD_PLATFORM_OPTIONS.milktea;
    if (/火锅/.test(value)) return FOOD_PLATFORM_OPTIONS.hotpot;
    if (/小吃|快餐|宵夜|夜宵/.test(value)) return FOOD_PLATFORM_OPTIONS.snacks;
    return FOOD_PLATFORM_OPTIONS.general;
  }

  function getMeituanSearchUrl(keyword) {
    return `https://i.meituan.com/s/${encodeURIComponent(keyword)}`;
  }

  function getFoodPlatformLinks(text, explicitKeyword = "") {
    const option = detectFoodSearchOption(text, explicitKeyword);
    return [
      [`美团搜索：${option.label}`, getMeituanSearchUrl(option.query)],
      [`大众点评珠海${option.label}`, option.dianping]
    ];
  }

  function getLifeServicePlatformAnswer(text) {
    const value = normalize(text);
    const mentionsMeituan = /美团/.test(value);
    const mentionsDianping = /大众点评|点评/.test(value);
    const asksFoodPlatform = /附近|周边|好吃|美食|吃饭|餐饮|奶茶|茶饮|饮品|饮料|冷饮|咖啡|火锅|小吃|快餐|团购|套餐|评分|评价|推荐|外卖/.test(value);
    if ((!mentionsMeituan && !mentionsDianping) || !asksFoodPlatform) return null;

    const option = detectFoodSearchOption(text);
    const platformNames = [
      mentionsMeituan ? "美团" : "",
      mentionsDianping ? "大众点评" : ""
    ].filter(Boolean);
    const links = [];
    if (mentionsMeituan) {
      links.push([`美团移动搜索：${option.label}`, getMeituanSearchUrl(option.query)]);
    }
    if (mentionsDianping) {
      links.push([`大众点评珠海${option.label}`, option.dianping]);
    }
    links.push([
      `高德地图：${option.label}`,
      `https://uri.amap.com/search?keyword=${encodeURIComponent(option.query)}`
    ]);

    return answer(
      "food-platform-entry",
      `${platformNames.join("、")}查看入口`,
      `<p>美团、大众点评的消费端评分、菜单、排队和优惠数据，没有向普通网页开放可直接查询的搜索 API，所以珠助不能把它们当作校方或高德事实来读取。</p><p>本次可直接搜索 <mark>${escapeHtml(option.query)}</mark>：${mentionsMeituan ? "美团入口会打开官方移动页或在手机上唤起 App" : ""}${mentionsMeituan && mentionsDianping ? "；" : ""}${mentionsDianping ? "大众点评链接已定位到珠海分类页" : ""}。若页面要求登录、验证码或打开 App，属于平台自身的访问限制。</p><p>如果想先看不必登录的校内和周边已收录地点，可以继续问“校内哪里有奶茶”或“茶百道在哪”。</p>`,
      `${platformNames.join("、")}官方入口 · 不读取实时评分与交易数据`,
      {
        sourceKind: "external",
        links,
        followups: ["校内哪里有奶茶？", "南门有什么好吃的？", "珠海机场快线怎么坐？"]
      }
    );
  }

  function getAirportExpressAnswer(text) {
    const info = loadedCampusKnowledge?.airportExpress;
    if (!info) return null;
    const value = normalize(text);
    const mentionsExpress = /机场快线|机场大巴|机场巴士|机场班车/.test(value);
    const mentionsAirportRoute = /(?:珠海)?机场/.test(value)
      && /怎么去|怎么走|怎么坐|如何(?:去|到|坐|回)|在哪(?:坐|上车|搭|买票)|哪里(?:坐|上车|搭|买票)|班次|时刻|发车|购票|买票|票价|回学校|回珠科|到学校|到珠科/.test(value);
    if (!mentionsExpress && !mentionsAirportRoute) return null;

    const serviceRows = (info.services || [])
      .map((service) => `<li><strong>${escapeHtml(service.direction)}：</strong>${escapeHtml(service.window)}</li>`)
      .join("");
    const fromAirport = Array.isArray(info.boarding?.fromAirport)
      ? info.boarding.fromAirport.join("；")
      : String(info.boarding?.fromAirport || "");
    return answer(
      "airport-express",
      "珠海机场快线",
      `<p>珠海科技学院有<strong>珠海机场快线</strong>经停点，官网所示线路为${escapeHtml(info.route)}。</p><ul><li><strong>去机场：</strong>${escapeHtml(info.boarding?.toAirport || "")}</li><li><strong>从机场回校：</strong>${escapeHtml(fromAirport)}</li>${serviceRows}<li><strong>票价：</strong>${escapeHtml(info.fare || "")}</li></ul><p>${escapeHtml(info.scheduleNote || "")}。购票和当天班次请使用${escapeHtml(info.booking || "官方渠道")}，或致电 ${escapeHtml(info.phone || "0756-8111333")}。</p>`,
      `珠海机场官网机场快线页面（${info.verifiedAt || "近期"} 核验）· 具体班次、票价与经停以当日官方为准`,
      {
        sourceKind: "transport",
        links: [
          ["珠海机场官网：科技学院经停信息", info.officialPage],
          ["珠海机场快线：班次查询与购票", info.operatorSite],
          ["珠海机场：机场交通总览", info.airportTrafficPage]
        ],
        followups: ["机场快线在哪里上车？", "珠海机场离学校近吗？", "学校地址是什么？"]
      }
    );
  }

  function formatMapDistance(distance) {
    const value = Number(distance);
    if (!Number.isFinite(value)) return "";
    return value < 1000 ? `${Math.round(value)} 米` : `${(value / 1000).toFixed(1)} 公里`;
  }

  function rankAmapPois(pois, query) {
    const target = normalize(query);
    if (!target) return [];
    return pois
      .map((poi) => {
        const name = normalize(poi.name);
        let score = 0;
        if (name === target) score += 1000;
        else if (name.includes(target)) score += 700;
        else if (name && target.includes(name)) score += 550;
        else {
          const matchedChars = [...new Set(target)].filter((char) => name.includes(char)).length;
          score += Math.round((matchedChars / Math.max(1, [...new Set(target)].length)) * 300);
        }
        const distance = Number(poi.distance);
        if (Number.isFinite(distance)) score += Math.max(0, 120 - distance / 30);
        return { poi, score };
      })
      .filter((item) => item.score >= 250)
      .sort((first, second) => second.score - first.score);
  }

  async function searchAmapNearCampus(placeQuery) {
    if (mapPlaceCache.has(placeQuery)) return mapPlaceCache.get(placeQuery);
    const AMap = await ensureAmapLoaded();
    const center = await resolveCampusCenter(AMap);
    const pois = await new Promise((resolve, reject) => {
      const placeSearch = new AMap.PlaceSearch({
        city: "珠海",
        pageSize: 10,
        pageIndex: 1,
        extensions: "base"
      });
      placeSearch.searchNearBy(placeQuery, center, 3000, (status, result) => {
        if (status === "complete") {
          resolve(result?.poiList?.pois || []);
          return;
        }
        if (status === "no_data") {
          resolve([]);
          return;
        }
        reject(new Error(`AMAP_PLACE_SEARCH_${status || "FAILED"}`));
      });
    });
    const ranked = rankAmapPois(pois, placeQuery);
    const found = ranked.length ? ranked[0].poi : null;
    mapPlaceCache.set(placeQuery, found);
    return found;
  }

  async function getMapPlaceAnswer(text) {
    const placeQuery = extractMapPlaceQuery(text);
    if (!placeQuery) return null;

    const curatedPlaceAnswer = getCuratedMapPlaceAnswer(text);
    if (curatedPlaceAnswer) return curatedPlaceAnswer;
    if (!amapEnabled) return null;

    const externalUrl = `https://uri.amap.com/search?keyword=${encodeURIComponent(`${placeQuery} 珠海科技学院`)}`;
    try {
      const poi = await searchAmapNearCampus(placeQuery);
      if (!poi) {
        return answer(
          "amap-place-not-found",
          `没有在地图周边找到“${placeQuery}”`,
          `<p>我查了高德地图里珠海科技学院周边 3 公里的地点，暂时没有找到与“${escapeHtml(placeQuery)}”足够匹配的校内或周边地点。</p><p>它可能不是高德收录的名称。可以换用全称、简称或补充所在学院/附近建筑后再试。</p>`,
          "高德地图周边地点检索 · 非校方资料",
          {
            sourceKind: "map",
            links: [["在高德地图中继续搜索", externalUrl]],
            followups: ["图书馆怎么走？", "学校有几个食堂？", "附近有什么好吃的？"]
          }
        );
      }

      const location = poi.location;
      const coordinates = location ? [location.lng, location.lat] : null;
      const distanceText = formatMapDistance(poi.distance);
      const detailParts = [
        poi.type ? String(poi.type).replace(/;/g, " / ") : "",
        poi.address || "",
        poi.tel ? `电话 ${poi.tel}` : ""
      ].filter(Boolean);
      const name = poi.name || placeQuery;
      const caption = distanceText ? `距学校约 ${distanceText} · 高德地图` : "高德地图地点检索";
      return answer(
        `amap-place-${normalize(name)}`,
        name,
        `<p><strong>${escapeHtml(name)}</strong>${distanceText ? `距学校约 <mark>${escapeHtml(distanceText)}</mark>` : "位于学校周边"}${poi.address ? `，地址是${escapeHtml(poi.address)}` : ""}。</p>${detailParts.length ? `<p><strong>地点信息：</strong>${escapeHtml(detailParts.join("；"))}。</p>` : ""}<p>这是高德地图中的地点记录；营业状态、入口位置和临时调整请以地图实时信息为准。</p>`,
        "高德地图周边地点检索 · 非校方资料",
        {
          sourceKind: "map",
          links: [["在高德地图中查看", externalUrl]],
          followups: ["附近有什么好吃的？", "图书馆怎么走？", "学校有几个食堂？"],
          map: {
            name,
            address: poi.address || "",
            caption,
            location: coordinates
          }
        }
      );
    } catch {
      return null;
    }
  }

  function destroyInlineAnswerMaps() {
    inlineAnswerMaps.forEach((map) => {
      try {
        map.destroy();
      } catch {
        // The map may already have been destroyed by the browser.
      }
    });
    inlineAnswerMaps.clear();
  }

  function mountInlineAnswerMap(article, mapData) {
    const container = article.querySelector("[data-answer-map-canvas]");
    if (!container || !Array.isArray(mapData?.location) || mapData.location.some((value) => !Number.isFinite(Number(value)))) {
      article.querySelector(".answer-map-card")?.classList.add("is-unavailable");
      return;
    }
    container.dataset.mapState = "loading";
    ensureAmapLoaded()
      .then((AMap) => {
        if (!container.isConnected) return;
        const coordinates = mapData.location.map(Number);
        const map = new AMap.Map(container, {
          center: coordinates,
          zoom: 17,
          viewMode: "2D",
          resizeEnable: true
        });
        const marker = new AMap.Marker({
          position: coordinates,
          title: mapData.name || ""
        });
        map.add(marker);
        inlineAnswerMaps.set(container, map);
        container.dataset.mapState = "ready";
        window.setTimeout(() => map.resize(), 120);
      })
      .catch(() => {
        container.dataset.mapState = "failed";
        article.querySelector(".answer-map-card")?.classList.add("is-unavailable");
      });
  }

  function showCampusOnMap(AMap, center) {
    amapInfoWindow?.close();
    amapMap.clearMap();
    amapMap.setZoomAndCenter(16, center);
    amapCampusMarker = new AMap.Marker({
      position: center,
      title: amapConfig.campusKeyword || AMAP_MODES.campus.keyword
    });
    amapMap.add(amapCampusMarker);
    amapInfoWindow = new AMap.InfoWindow({
      offset: new AMap.Pixel(0, -30),
      content: `<strong>${escapeHtml(amapConfig.campusKeyword || AMAP_MODES.campus.keyword)}</strong>`
    });
    amapInfoWindow.open(amapMap, center);
    renderAmapResults([{
      name: amapConfig.campusKeyword || AMAP_MODES.campus.keyword,
      detail: amapConfig.campusAddress || "",
      meta: "校园位置"
    }], "校园位置");
  }

  function searchFoodOnMap(center, requestVersion) {
    amapInfoWindow?.close();
    amapMap.clearMap();
    renderAmapResults([], "正在检索学校周边 3 公里内的餐饮地点…");
    amapPlaceSearch.searchNearBy("美食", center, 3000, (status, result) => {
      if (requestVersion !== mapRequestVersion) return;
      const pois = status === "complete" ? (result?.poiList?.pois || []) : [];
      const items = pois.slice(0, 10).map((poi) => {
        const distance = Number(poi.distance);
        const meta = Number.isFinite(distance)
          ? `${distance < 1000 ? `${Math.round(distance)} 米` : `${(distance / 1000).toFixed(1)} 公里`} · 高德地图`
          : "高德地图";
        return {
          name: poi.name,
          detail: [poi.type, poi.address].filter(Boolean).join(" · "),
          meta
        };
      });
      renderAmapResults(items, items.length ? "学校周边 3 公里 · 餐饮地点" : "周边餐饮");
    });
  }

  async function applyMapMode(mode = "campus") {
    const nextMode = AMAP_MODES[mode] ? mode : "campus";
    activeMapMode = nextMode;
    const requestVersion = ++mapRequestVersion;
    mapModeButtons.forEach((button) => {
      const selected = button.dataset.mapMode === nextMode;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    setMapExternalLink(nextMode);

    if (!amapEnabled) {
      showAmapFallback(
        "使用高德地图查看",
        "当前未启用站内实时地图，可以先浏览下方整理点位，或直接打开高德地图。",
        nextMode,
        true
      );
      return;
    }

    showAmapFallback("正在加载地图", "正在连接高德地图，请稍候…", nextMode, false);
    try {
      const AMap = await ensureAmapLoaded();
      if (requestVersion !== mapRequestVersion || !mapDialog?.open) return;
      if (amapShell) amapShell.hidden = false;
      if (amapFallback) amapFallback.hidden = true;
      initializeAmap(AMap);
      amapMap.resize();
      const center = await resolveCampusCenter(AMap);
      if (requestVersion !== mapRequestVersion || !mapDialog?.open) return;
      if (nextMode === "food") {
        searchFoodOnMap(center, requestVersion);
      } else {
        showCampusOnMap(AMap, center);
      }
    } catch {
      if (requestVersion !== mapRequestVersion) return;
      showAmapFallback(
        "实时地图暂未连上",
        "当前网络或访问环境暂无法加载实时地图。可以先浏览下方已整理的校内与周边点位，或点击按钮在高德地图中打开。",
        nextMode,
        true
      );
    }
  }

  function openMapDialog(mode = "campus") {
    const nextMode = AMAP_MODES[mode] ? mode : "campus";
    if (!mapDialog) {
      window.open(AMAP_MODES[nextMode].external, "_blank", "noopener");
      return;
    }
    if (!mapDialog.open) {
      if (typeof mapDialog.showModal === "function") {
        mapDialog.showModal();
      } else {
        window.open(AMAP_MODES[nextMode].external, "_blank", "noopener");
        return;
      }
    }
    applyMapMode(nextMode);
    window.setTimeout(() => amapMap?.resize(), 120);
  }

  function setVoiceListening(value) {
    voiceListening = value;
    voiceButton.classList.toggle("is-listening", value);
    voiceButton.setAttribute("aria-label", value ? "结束语音输入" : "语音输入");
    voiceButton.title = value
      ? "结束语音输入"
      : voiceLocalReady
        ? "语音转文字（设备本地识别）"
        : "语音转文字（完成后可修改）";
    form.classList.toggle("is-listening", value);
    input.placeholder = value ? "正在听，完成后会写入输入框…" : inputPlaceholder;
  }

  function cancelVoiceInput() {
    voiceHadError = true;
    voiceNetworkRetryPending = false;
    if (recognition && voiceListening) {
      recognition.abort();
    }
    voiceTranscript = "";
    voiceInterim = "";
    setVoiceListening(false);
  }

  function speechErrorMessage(code) {
    const chromeRemoteHint = !voiceLocalReady
      && /Chrome\//.test(navigator.userAgent)
      && !/Edg\//.test(navigator.userAgent)
      ? "。Chrome 的在线识别可能无法连接其云端服务，可换用 Edge、Safari 或系统键盘听写"
      : "";
    const messages = {
      "not-allowed": "需要允许麦克风权限才能语音输入，请在浏览器地址栏中检查麦克风权限",
      "service-not-allowed": "浏览器未允许使用语音识别服务",
      "audio-capture": "没有检测到可用的麦克风",
      "no-speech": "没有听清，请再说一次",
      "language-not-supported": "当前设备没有可用的中文语音识别模型",
      network: `浏览器语音服务未连接${chromeRemoteHint}`
    };
    return messages[code] || "语音输入没有成功，请再试一次";
  }

  function prepareLocalVoiceRecognition(Constructor) {
    if (
      !("processLocally" in recognition)
      || typeof Constructor.available !== "function"
    ) {
      return;
    }

    Promise.resolve(Constructor.available({
      langs: ["zh-CN"],
      processLocally: true
    }))
      .then((availability) => {
        voiceLocalReady = availability === "available";
        voiceButton.dataset.voiceProcessing = voiceLocalReady ? "local" : "remote";
        if (voiceLocalReady) {
          recognition.processLocally = true;
          voiceButton.title = "语音转文字（设备本地识别）";
        }
      })
      .catch(() => {
        voiceLocalReady = false;
        voiceButton.dataset.voiceProcessing = "remote";
      });
  }

  function startVoiceRecognition() {
    if (!recognition || voiceListening) return;
    if (!voiceLocalReady && navigator.onLine === false) {
      showToast("设备当前离线，且浏览器没有可用的本地语音模型，请联网后再试");
      return;
    }

    try {
      recognition.start();
    } catch {
      showToast("语音识别无法启动，请检查麦克风权限，或改用 Edge、Safari 或系统键盘听写");
    }
  }

  function initializeVoiceInput() {
    if (!voiceButton) return;

    const handleUnsupported = () => {
      showToast("当前浏览器没有语音识别接口，可改用 Edge、Safari、Chrome，或使用手机系统键盘听写");
    };

    if (!SpeechRecognition) {
      voiceButton.classList.add("is-unsupported");
      voiceButton.addEventListener("click", handleUnsupported);
      return;
    }

    try {
      recognition = new SpeechRecognition();
    } catch {
      voiceButton.classList.add("is-unsupported");
      voiceButton.addEventListener("click", handleUnsupported);
      return;
    }
    recognition.lang = "zh-CN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    prepareLocalVoiceRecognition(SpeechRecognition);

    recognition.onstart = () => {
      voiceBaseText = input.value.trim();
      voiceTranscript = "";
      voiceInterim = "";
      voiceHadError = false;
      if (voiceBaseText) input.value = `${voiceBaseText} `;
      setVoiceListening(true);
      adjustTextarea();
      showToast(voiceLocalReady
        ? "正在使用设备本地识别，完成后可修改"
        : "正在听，结束后只转成文字，不会自动发送");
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
    };

    recognition.onerror = (event) => {
      if (event.error === "aborted") {
        voiceHadError = true;
        voiceNetworkRetryPending = false;
        return;
      }

      const hasRecognizedText = Boolean(voiceTranscript.trim() || voiceInterim.trim());
      if (event.error === "network" && !voiceNetworkRetryUsed && !hasRecognizedText) {
        voiceHadError = true;
        voiceNetworkRetryUsed = true;
        voiceNetworkRetryPending = true;
        showToast("在线识别连接不稳，正在自动重试一次");
        return;
      }

      voiceHadError = true;
      voiceNetworkRetryPending = false;
      setVoiceListening(false);
      showToast(speechErrorMessage(event.error));
    };

    recognition.onend = () => {
      setVoiceListening(false);
      if (voiceNetworkRetryPending) {
        voiceNetworkRetryPending = false;
        window.setTimeout(() => {
          if (!voiceListening && !busy) startVoiceRecognition();
        }, 350);
        return;
      }

      const spoken = [voiceBaseText, voiceTranscript || voiceInterim]
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      const hasRecognizedText = Boolean(voiceTranscript.trim() || voiceInterim.trim());
      voiceTranscript = "";
      voiceInterim = "";
      voiceNetworkRetryUsed = false;

      if (hasRecognizedText) {
        input.value = spoken;
        adjustTextarea();
        input.focus({ preventScroll: true });
        input.setSelectionRange(input.value.length, input.value.length);
        showToast(voiceHadError
          ? "连接中断，已保留识别文字；请确认后手动发送"
          : "语音已转成文字，请确认或修改后手动发送");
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
      voiceNetworkRetryUsed = false;
      voiceNetworkRetryPending = false;
      startVoiceRecognition();
    });
  }

  async function ask(question) {
    const trimmed = question.trim();
    if (!trimmed || busy) return;
    if (undoSnapshot) hideToast();

    const request = { id: ++requestSequence, cancelled: false };
    activeRequest = request;
    const askedAt = Date.now();
    const context = getConversationContext();
    setIntroVisible(false);
    setBusy(true);
    const userMessage = createUserMessage(trimmed, askedAt);
    input.value = "";
    adjustTextarea();

    const typing = createTypingMessage();
    scrollToLatest("auto", userMessage);
    const answerStartedAt = performance.now();
    let answer;
    try {
      answer = await findAnswer(trimmed, context);
    } catch (error) {
      console.error("Answer pipeline failed", error);
      answer = getUnexpectedErrorAnswer();
    } finally {
      stopTypingStages(typing);
    }
    if (request.cancelled) return;
    const minimumVisibleTime = reduceMotion ? 60 : 420;
    const elapsed = performance.now() - answerStartedAt;
    const delay = Math.max(0, minimumVisibleTime - elapsed);

    await new Promise((resolve) => window.setTimeout(resolve, delay));
    if (request.cancelled) return;
    typing.remove();
    const answeredAt = Date.now();
    try {
      createAssistantMessage(answer || getUnexpectedErrorAnswer(), answeredAt, trimmed);
    } catch (error) {
      console.error("Answer render failed", error);
      createAssistantMessage(getUnexpectedErrorAnswer(), answeredAt, trimmed);
    }
    if (activeRequest === request) activeRequest = null;
    setBusy(false);
    scrollToLatest("smooth", userMessage);
    updateScrollBottomButton();
  }

  function getUnexpectedErrorAnswer() {
    return answer(
      "unexpected-error",
      "刚才出了点小状况",
      "<p>这次回答在处理时出了点小问题，不是你的问题。</p><p>可以点下方“再试一次”，或换个说法重新提问。</p>",
      "珠助 · 运行提示",
      {
        sourceKind: "assistant",
        followups: ["你能做什么？", "珠海科技学院在哪？"],
        retryable: true
      }
    );
  }

  function clearConversation() {
    cancelActiveRequest(false);
    cancelVoiceInput();
    resetPersonaState();
    const removable = [...messages.querySelectorAll(".message:not([data-welcome]), .fallback-note")];
    const hasConversation = removable.length > 0;
    const savedScrollTop = chatScroll.scrollTop;
    const savedInput = input.value;
    if (hasConversation) {
      destroyInlineAnswerMaps();
      removable.forEach((element) => element.remove());
      undoSnapshot = {
        nodes: removable,
        scrollTop: savedScrollTop,
        inputValue: savedInput
      };
    } else {
      undoSnapshot = null;
    }
    setIntroVisible(true);
    input.value = "";
    adjustTextarea();
    clearStoredHistory();
    updateScrollBottomButton();
    if (hasConversation) {
      const snapshot = undoSnapshot;
      showToast("已开启新对话", {
        actionLabel: "撤销",
        duration: 5500,
        onAction: () => {
          if (!snapshot?.nodes?.length) return;
          setIntroVisible(false);
          snapshot.nodes.forEach((node) => {
            messages.appendChild(node);
            if (node._mapData) mountInlineAnswerMap(node, node._mapData);
          });
          input.value = snapshot.inputValue || "";
          adjustTextarea();
          chatScroll.scrollTop = snapshot.scrollTop || 0;
          updateScrollBottomButton();
          showToast("已恢复刚才的对话");
        }
      });
    } else {
      showToast("当前已经是空白对话");
    }
    if (!hasConversation) {
      chatScroll.scrollTo({ top: 0, behavior: "auto" });
      window.setTimeout(() => input.focus({ preventScroll: true }), 50);
    } else {
      chatScroll.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function legacyCopyText(text) {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    helper.style.pointerEvents = "none";
    document.body.appendChild(helper);
    helper.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    } finally {
      helper.remove();
    }
    return ok;
  }

  async function copyMessage(button) {
    const message = button.closest(".message-content");
    const bubble = message?.querySelector(".message-bubble");
    if (!bubble) return;
    const links = Array.from(bubble.querySelectorAll(".answer-links a"))
      .map((link) => `${link.textContent.trim()}：${link.href}`)
      .join("\n");
    const sourceLabel = bubble.querySelector(".answer-source")?.title || "";
    const sourceLevel = sourceLabel ? `\n\n来源等级：${sourceLabel}` : "";
    const text = `${bubble.innerText.trim()}${sourceLevel}${links ? `\n\n${links}` : ""}`;
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = legacyCopyText(text);
      }
    } else {
      copied = legacyCopyText(text);
    }
    if (!copied) {
      showToast("当前浏览器未允许复制");
      return;
    }
    if (!button.dataset.originalHtml) {
      button.dataset.originalHtml = button.innerHTML;
    }
    button.textContent = "已复制";
    button.classList.add("is-copied");
    window.clearTimeout(copyResetTimers.get(button));
    const timer = window.setTimeout(() => {
      if (button.dataset.originalHtml) {
        button.innerHTML = button.dataset.originalHtml;
      }
      button.classList.remove("is-copied");
      copyResetTimers.delete(button);
    }, 1400);
    copyResetTimers.set(button, timer);
  }

  function handleQuestionButton(button) {
    const question = button.dataset.question;
    if (!question) return;
    ask(question);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy) {
      cancelActiveRequest();
      return;
    }
    ask(input.value);
  });

  let inputComposing = false;
  let allowShiftEnterLineBreak = false;
  input.addEventListener("compositionstart", () => {
    inputComposing = true;
  });
  input.addEventListener("compositionend", () => {
    inputComposing = false;
    adjustTextarea();
  });
  input.addEventListener("input", () => {
    if (!inputComposing) adjustTextarea();
  });

  input.addEventListener("beforeinput", (event) => {
    if (event.inputType !== "insertLineBreak") return;
    if (event.shiftKey || allowShiftEnterLineBreak) {
      allowShiftEnterLineBreak = false;
      return;
    }
    event.preventDefault();
    if (busy) return;
    if (input.value.trim()) {
      form.requestSubmit();
    } else {
      input.value = "";
      adjustTextarea();
    }
  });

  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing || event.keyCode === 229) return;
    if (event.shiftKey) {
      allowShiftEnterLineBreak = true;
      return;
    }
    event.preventDefault();
    if (busy) return;
    if (input.value.trim()) {
      form.requestSubmit();
    } else {
      input.value = "";
      adjustTextarea();
    }
  });
  input.addEventListener("keyup", (event) => {
    if (event.key === "Enter") allowShiftEnterLineBreak = false;
  });

  document.addEventListener("click", (event) => {
    const amapLink = event.target.closest(".answer-links a[href*='uri.amap.com']");
    if (amapLink) {
      event.preventDefault();
      let decodedUrl = amapLink.href;
      try {
        decodedUrl = decodeURIComponent(amapLink.href);
      } catch {
        // Keep the original URL when it contains an unusual escape sequence.
      }
      openMapDialog(/美食/.test(decodedUrl) ? "food" : "campus");
      return;
    }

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
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      window.location.reload();
    }
  });
  window.addEventListener("resize", positionFloatingControls, { passive: true });
  window.visualViewport?.addEventListener("resize", positionFloatingControls, { passive: true });
  window.visualViewport?.addEventListener("scroll", positionFloatingControls, { passive: true });
  chatScroll?.addEventListener("scroll", updateScrollBottomButton, { passive: true });
  scrollBottomButton?.addEventListener("click", () => scrollToLatest("smooth"));

  randomQuestionButton.addEventListener("click", () => {
    const available = randomQuestions.filter((question) => question !== input.value.trim());
    const nextQuestion = available[Math.floor(Math.random() * available.length)];
    input.value = nextQuestion;
    adjustTextarea();
    input.focus();
  });

  function closeDialogOnBackdrop(dialog, event) {
    if (!dialog || event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside = event.clientX >= rect.left && event.clientX <= rect.right
      && event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!inside) dialog.close();
  }

  mapButton?.addEventListener("click", () => openMapDialog(activeMapMode));
  closeMapButton?.addEventListener("click", () => mapDialog?.close());
  mapDialog?.addEventListener("click", (event) => closeDialogOnBackdrop(mapDialog, event));
  mapModeButtons.forEach((button) => {
    button.addEventListener("click", () => applyMapMode(button.dataset.mapMode));
  });

  aboutButton.addEventListener("click", () => {
    if (typeof aboutDialog.showModal === "function") {
      aboutDialog.showModal();
    } else {
      window.alert("珠助依据珠海科技学院官网和招生网公开资料整理校园问题，也可以回答问候、日期、时间和天气。具体政策以学校官方发布为准。");
    }
  });

  closeAboutButton.addEventListener("click", () => aboutDialog.close());
  aboutDialog.addEventListener("click", (event) => closeDialogOnBackdrop(aboutDialog, event));

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const hadServiceWorker = Boolean(navigator.serviceWorker.controller);
    let refreshingForUpdate = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadServiceWorker || refreshingForUpdate) return;
      refreshingForUpdate = true;
      window.location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js?v=zhuzhu3", { updateViaCache: "none" })
        .then((registration) => registration.update())
        .catch(() => {
          // Offline support is an enhancement; the assistant works without it.
        });
    });
  }

  clearStoredHistory();
  initializeVoiceInput();
  adjustTextarea();
  ensureCampusKnowledgeLoaded();
  Promise.all([loadKnowledgeMeta(), ensureProgramKnowledgeLoaded()]).catch(() => {});
})();

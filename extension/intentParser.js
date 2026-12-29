window.YTVoiceIntentParser = (() => {
  // English commands are rewritten into the Korean canonical commands below, so there is only one parser
  const LANGS = { korean: "한국어", english: "영어", chinese: "중국어", spanish: "스페인어", french: "프랑스어", german: "독일어" };
  const LG = "(korean|english|chinese|spanish|french|german)", CAP = "(?:captions?|subtitles?|sub titles?|closed captions?)";
  const NUM = { ten: 10, fifteen: 15, twenty: 20, thirty: 30, "forty five": 45, "forty-five": 45, sixty: 60, "an hour": 60, "one hour": 60, "1 hour": 60 };
  const onoff = (w) => (/^on$/i.test(w) ? "온" : "오프");
  const EN = [
    [new RegExp("\\b" + LG + "\\s+" + CAP + "\\b", "gi"), (_, l) => "자막 " + LANGS[l.toLowerCase()]],
    [new RegExp("\\b" + CAP + "\\s+(?:in\\s+|to\\s+)?" + LG + "\\b", "gi"), (_, l) => "자막 " + LANGS[l.toLowerCase()]],
    [new RegExp("\\b" + CAP + "\\s+(on|off)\\b", "gi"), (_, w) => "자막 " + onoff(w)],
    [new RegExp("\\bturn\\s+(on|off)\\s+(?:the\\s+)?" + CAP + "\\b", "gi"), (_, w) => "자막 " + onoff(w)],
    [/\bquality\s+(?:to\s+)?(auto|automatic)\b/gi, "화질 자동"],
    [/\bquality\s+(?:to\s+)?(best|highest|max|maximum)\b/gi, "화질 최고"],
    [/\bquality\s+(?:to\s+)?(lowest|worst|min|minimum)\b/gi, "화질 최저"],
    [/\bquality\s+(?:to\s+)?(4\s*k|2160|1440|1080|720|480|360|240|144)\s*p?\b/gi, (_, q) => "화질 " + (/k/i.test(q) ? 2160 : q)],
    [/\b(?:sleep\s+)?timer\s+off\b/gi, "타이머 오프"],
    [/\b(?:sleep\s+)?timer\s+(?:to\s+)?(?:the\s+)?end(?:\s+of\s+(?:the\s+)?video)?\b/gi, "타이머 끝까지"],
    [/\b(?:sleep\s+)?timer\s+(?:to\s+|for\s+)?(an hour|one hour|1 hour|forty[ -]five|ten|fifteen|twenty|thirty|sixty|\d+)\b(?:\s*min(?:ute)?s?\b)?/gi, (_, n) => "타이머 " + (NUM[n.toLowerCase()] || n) + "분"],
    [/\bambient(?:\s+mode)?\s+(on|off)\b/gi, (_, w) => "조명 " + onoff(w)],
    [/\bstable\s+volume\s+(on|off)\b/gi, (_, w) => "안정 볼륨 " + onoff(w)],
    [/\bannotations?\s+(on|off)\b/gi, (_, w) => "특수효과 " + onoff(w)],
    [/\b(?:original\s+audio|audio\s+original)\b/gi, "오디오 원본"],
    [new RegExp("\\baudio\\s+" + LG + "\\b", "gi"), (_, l) => "오디오 " + LANGS[l.toLowerCase()]],
    [/\b(?:normal|regular)\s+speed\b/gi, "원래대로"],
    [/\bdouble\s+speed\b/gi, "2배속"],
    [/\bspeed\s+(\d+(?:\.\d+)?)\s*x?(?![\d.])/gi, "$1배속"],
    [/(\d+(?:\.\d+)?)\s*(?:x|times)\s+speed\b/gi, "$1배속"],
    [/\b(?:faster|speed\s+up)\b/gi, "빠르게"],
    [/\b(?:slower|slow\s+down)\b/gi, "느리게"],
  ];
  const english = (x) => EN.reduce((t, [re, to]) => t.replace(re, to), x);

  const CC = "(?:자막|작업|잠막|장막|자먹)"; // 뒤의 넷은 「자막」을 잘못 받아 적은 것
  const ON = "온|on|원|운|켜|켬", OFF = "오프|off|꺼|끄|끔";
  const LANG = "한국어|영어|중국어|스페인어|프랑스어|독일어";
  // 「오프」를 오픈·옵·5프, 「자막」을 자만·장마처럼 잘못 받아 적어도 알아듣게 먼저 고쳐 적는다
  const CX = "(?:자\\s?막|작업|작막|잠막|장막|자먹|자만|자망|장마|차막|자박|잡막|사막)";
  const fix = (x) => english(String(x || ""))
    .replace(/(^|\s)(일|이|삼|사)\s*배속/g, (_, a, n) => a + { 일: 1, 이: 2, 삼: 3, 사: 4 }[n] + "배속")
    .replace(new RegExp("(^|\\s)" + CX + "\\s*(?:오\\s?프|오푸|오포|옵|옾|오브|오픈|오퍼|어프|어플|호프|후프|5\\s?프|off|of|open|(?:op|up|업|앞|오후)(?=$|\\s))", "gi"), "$1자막 오프 ")
    .replace(new RegExp("(^|\\s)" + CX + "\\s*(?:온|혼|언|own|one)(?=$|\\s)", "gi"), "$1자막 온 ");
  const norm = (x) => fix(x).toLowerCase().replace(/\s+/g, " ").trim()
    .replace(/(\d)\s*점\s*(\d)/g, "$1.$2")
    .replace(/(^|\s)(한|두|세|네)\s*배/g, (_, a, n) => a + { 한: 1, 두: 2, 세: 3, 네: 4 }[n] + "배")
    .replace(/(사|포)\s*케이|4\s*k\b/g, "2160").replace(/천\s*팔십/g, "1080").replace(/칠백\s*이십/g, "720").replace(/천\s*사백\s*사십/g, "1440")
    .replace(/삼십\s*분/g, "30분").replace(/이십\s*분/g, "20분").replace(/(^|\s)십\s*분/g, "$110분").replace(/한\s*시간|1\s*시간/g, "60분");
  const sw = (t, name) => {
    const m = t.match(new RegExp("(?:^|\\s)" + name + "\\s*(" + OFF + "|" + ON + ")(?=$|\\s|줘|기)"));
    return m ? new RegExp("^(?:" + OFF + ")$").test(m[1]) === false : null;
  };
  const parse = (text) => {
    const t = norm(text);
    let m = t.match(new RegExp("(?:^|\\s)" + CC + "\\s*(" + LANG + ")"));
    if (m) return { action: "CC_LANG", value: m[1] };
    let on = sw(t, CC);
    if (on !== null) return { action: on ? "CC_ON" : "CC_OFF" };
    if ((m = t.match(/화질\s*(2160|1440|1080|720|480|360|240|144)/))) return { action: "QUALITY", value: m[1] };
    if (/화질\s*(자동|오토)/.test(t)) return { action: "QUALITY", value: "auto" };
    if (/화질\s*(최고|제일\s*좋|높)/.test(t)) return { action: "QUALITY", value: "max" };
    if (/화질\s*(최저|제일\s*낮|낮)/.test(t)) return { action: "QUALITY", value: "min" };
    if ((m = t.match(/타이머\s*(\d+)\s*분/))) return { action: "TIMER", value: m[1] };
    if (/타이머\s*(영상\s*끝|동영상\s*끝|끝까지)/.test(t)) return { action: "TIMER", value: "end" };
    if (sw(t, "타이머") === false) return { action: "TIMER", value: "off" };
    if ((on = sw(t, "(?:영화\\s*)?조명")) !== null) return { action: "TOGGLE", key: "light", value: on };
    if ((on = sw(t, "(?:안정(?:적인)?\\s*볼륨|볼륨\\s*안정)")) !== null) return { action: "TOGGLE", key: "volume", value: on };
    if ((on = sw(t, "특수\\s*효과")) !== null) return { action: "TOGGLE", key: "effects", value: on };
    if ((m = t.match(new RegExp("오디오\\s*(원본|" + LANG + ")")))) return { action: "AUDIO", value: m[1] };
    if (/원래대로|기본\s*속도|정상\s*속도/.test(t)) return { action: "SPEED", value: 1 };
    m = t.match(/(\d+(?:\.\d+)?)\s*배속/) || t.match(/^(?:유튜브\s*)?(\d+(?:\.\d+)?)\s*배(?:로)?$/);
    if (m) return { action: "SPEED", value: Math.min(4, Math.max(0.25, parseFloat(m[1]))) };
    if (/빠르게|빨리|속도\s*(올려|높여)/.test(t)) return { action: "SPEED_DELTA", value: 0.25 };
    if (/느리게|천천히|속도\s*(내려|낮춰|줄여)/.test(t)) return { action: "SPEED_DELTA", value: -0.25 };
    return { action: "NONE", raw: t };
  };
  // 짧은 명령이 딱 끝난 모양이면 뒷말을 기다리지 않는다 (144는 1440일 수 있어 기다림)
  const EXACT = new RegExp("(?:^|\\s)(?:(?:" + CC + "|타이머|조명|볼륨|안정|(?:특수\\s*)?효과)\\s*(?:오프|off|꺼|온|on|켜)|화질\\s*(?:2160|1440|1080|720|480|360|240|자동|최고|최저)|타이머\\s*\\d+\\s*분|빠르게|느리게|원래대로|\\d+(?:\\.\\d+)?\\s*배속)$");
  // 한 번에 이어 말한 명령을 말한 횟수만큼 차례로 뽑는다 (느리게 느리게 → 두 번)
  const CMDS = /(?:자막|타이머|(?:영화\s*)?조명|(?:안정(?:적인)?\s*)?볼륨|볼륨\s*안정|(?:특수\s*)?효과)\s*(?:오프|off|꺼|온|on|켜)(?=$|\s|줘|가)|화질\s*(?:2160|4\s*k|1440|1080|720|480|360|240|자동|최고|최저)|타이머\s*\d+\s*분|빠르게|느리게|원래대로|(?:\d+(?:\.\d+)?|한|두|세|네)\s*배속/gi;
  const list = (x) => {
    const t = fix(String(x || "").toLowerCase()).replace(/(\d)\s*점\s*(\d)/g, "$1.$2"), cmds = [];
    let end = 0, m;
    CMDS.lastIndex = 0;
    while ((m = CMDS.exec(t))) { end = CMDS.lastIndex; const it = parse(m[0]); if (it.action !== "NONE") cmds.push({ text: m[0], intent: it }); }
    return { cmds, rest: t.slice(end).trim().slice(-20).trim() };
  };
  return { parse, list, isExact: (x) => EXACT.test(norm(x)) };
})();

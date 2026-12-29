window.YTVoiceSettingsController = (() => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let busy = false;
  const video = () => document.querySelector("video.html5-main-video") || document.querySelector("video");
  const ccBtn = () => document.querySelector(".ytp-subtitles-button");
  const items = () => [...document.querySelectorAll(".ytp-settings-menu .ytp-menuitem")].filter((e) => e.offsetParent);
  const txt = (e) => e.innerText.replace(/\s+/g, " ").trim();
  const until = async (f, ms = 2500) => { const end = Date.now() + ms; for (;;) { const v = f(); if (v) return v; if (Date.now() > end) return null; await wait(60); } };
  const MAIN = { quality: /^(화질|Quality)/, timer: /^(취침 타이머|Sleep timer)/, light: /^(영화 조명|Ambient mode)/, volume: /^(안정적인 볼륨|Stable volume)/, effects: /^(특수효과|Annotations)/, audio: /^(오디오 트랙|Audio track)/, cc: /^(자막|Subtitles)/ };

  const EN_NAME = { 한국어: "Korean", 영어: "English", 중국어: "Chinese", 스페인어: "Spanish", 프랑스어: "French", 독일어: "German" };
  const isLang = (e, ko) => { const t = txt(e); return t.startsWith(ko) || t.startsWith(EN_NAME[ko] || "\0"); };

  // 설정 메뉴를 눈에 안 보이게 열어 고르고 닫는다
  async function withMenu(fn) {
    const btn = document.querySelector(".ytp-settings-button");
    if (!btn) return { ok: false, reason: "설정 단추 없음" };
    const css = document.createElement("style");
    css.textContent = ".ytp-settings-menu{opacity:0!important}";
    document.documentElement.appendChild(css);
    const shown = () => !!document.querySelector(".ytp-settings-menu")?.offsetParent;
    try {
      if (shown()) { btn.click(); await wait(350); }
      btn.click();
      if (!(await until(() => items().length > 2))) return { ok: false, reason: "메뉴가 안 열림" };
      return await fn();
    } finally {
      await wait(150);
      if (shown()) btn.click();
      await wait(250);
      css.remove();
    }
  }
  const openSub = async (re) => {
    const e = items().find((x) => re.test(txt(x)));
    if (!e) return null;
    e.click();
    const got = await until(() => { const l = items(); return l.length && !l.some((x) => MAIN.quality.test(txt(x)) || MAIN.timer.test(txt(x))) ? l : null; });
    await wait(320);
    return got && items();
  };
  const choose = (mainRe, pick, item, label) => withMenu(async () => {
    const list = await openSub(mainRe);
    if (!list) return { ok: false, reason: `${item} 메뉴 없음` };
    const e = pick(list);
    if (!e) return { ok: false, reason: `${item}: 이 영상에는 없음` };
    const name = txt(e);
    e.click();
    return { ok: true, item, value: label || name };
  });

  async function run(it) {
    const v = video();
    if (it.action === "SPEED" || it.action === "SPEED_DELTA") {
      if (!v) return { ok: false, reason: "no_video" };
      v.playbackRate = it.action === "SPEED" ? it.value : Math.min(4, Math.max(0.25, v.playbackRate + it.value));
      return { ok: true, item: "속도", value: `${v.playbackRate}배` };
    }
    if (it.action === "CC_ON" || it.action === "CC_OFF") {
      const b = ccBtn(), want = it.action === "CC_ON";
      if (!b || b.disabled) return { ok: false, reason: "자막 없음" };
      if ((b.getAttribute("aria-pressed") === "true") !== want) b.click();
      await wait(200);
      return { ok: (b.getAttribute("aria-pressed") === "true") === want, item: "자막", value: want ? "온" : "오프", reason: "자막이 안 바뀜" };
    }
    if (it.action === "QUALITY") {
      return choose(MAIN.quality, (l) => {
        const q = l.filter((e) => /^\d+p/.test(txt(e)) && !/premium/i.test(txt(e)));
        if (it.value === "auto") return l.find((e) => /^(자동|Auto)/.test(txt(e)));
        if (it.value === "max") return q[0];
        if (it.value === "min") return q[q.length - 1];
        return q.find((e) => txt(e).startsWith(it.value + "p"));
      }, "화질");
    }
    if (it.action === "TIMER") {
      return choose(MAIN.timer, (l) => l.find((e) => {
        const t = txt(e);
        if (it.value === "off") return /^(사용 안함|Off)/.test(t);
        if (it.value === "end") return /^(동영상 끝|End of video)/.test(t);
        return new RegExp("^" + it.value + "\\s*(분|min)").test(t);
      }), "취침 타이머", it.value === "off" ? "오프" : "");
    }
    if (it.action === "TOGGLE") {
      const name = { light: "영화 조명", volume: "안정적인 볼륨", effects: "특수효과" }[it.key];
      return withMenu(async () => {
        const find = () => items().find((x) => MAIN[it.key].test(txt(x)));
        const e = find();
        if (!e) return { ok: false, reason: `${name}: 이 영상에는 없음` };
        if ((e.getAttribute("aria-checked") === "true") !== it.value) { e.click(); await wait(250); }
        return { ok: true, item: name, value: it.value ? "온" : "오프" };
      });
    }
    if (it.action === "AUDIO") {
      return choose(MAIN.audio, (l) => l.find((e) => it.value === "원본" ? /원본|original/i.test(txt(e)) : isLang(e, it.value)), "오디오");
    }
    if (it.action === "CC_LANG") {
      return withMenu(async () => {
        const l = await openSub(MAIN.cc);
        if (!l) return { ok: false, reason: "자막 없음" };
        let e = l.find((x) => isLang(x, it.value) && !/자동 생성|auto-generated/i.test(txt(x))) || l.find((x) => isLang(x, it.value));
        if (!e) {
          const auto = l.find((x) => /^(자동 번역|Auto-translate)/.test(txt(x)));
          if (!auto) return { ok: false, reason: "자막을 먼저 켜야 번역을 고를 수 있음" };
          auto.click();
          e = await until(() => items().find((x) => isLang(x, it.value)));
          await wait(300);
        }
        if (!e) return { ok: false, reason: `${it.value} 자막 없음` };
        e.click();
        return { ok: true, item: "자막", value: it.value };
      });
    }
    return { ok: false, reason: "unsupported" };
  }

  async function execute(it) {
    if (!it || it.action === "NONE") return { ok: false, reason: "no_match" };
    if (busy) return { ok: true, item: "", value: "busy_skip" };
    busy = true;
    try { return await run(it); } catch (e) { return { ok: false, reason: String(e.message || e) }; } finally { busy = false; }
  }
  return { execute };
})();

(() => {
  document.getElementById("yt-voice-hud")?.remove();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let listening = false, starting = false, rec = null, timer = null, restartTimer = null;
  let silentStreak = 0, sessionId = 0;

  const hud = document.createElement("div");
  hud.id = "yt-voice-hud";
  hud.style.cssText = "position:fixed;top:68px;right:18px;z-index:2147483647;width:290px;padding:10px 12px;border-radius:10px;background:rgba(15,15,15,.92);color:#fff;font:12px/1.4 sans-serif;border:1px solid rgba(255,255,255,.2);opacity:0;pointer-events:none;transition:opacity .15s";
  hud.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:6px;"><b>Voice Remote</b><span id="ytv-st">OFF</span></div><div style="display:flex;gap:6px;margin-bottom:6px;"><select id="ytv-lang" style="flex:1;background:#222;color:#fff;"><option value="ko-KR">한국어</option><option value="en-US">English</option></select><button id="ytv-btn" style="background:#c00;color:#fff;border:0;padding:3px 9px;border-radius:5px;cursor:pointer;">Start</button></div><div id="ytv-msg">ready</div>`;
  document.documentElement.appendChild(hud);

  const st = hud.querySelector("#ytv-st"), sel = hud.querySelector("#ytv-lang"), btn = hud.querySelector("#ytv-btn"), msg = hud.querySelector("#ytv-msg");

  const show = (ms = 2500) => {
    clearTimeout(timer);
    hud.style.opacity = "1";
    hud.style.pointerEvents = "auto";
    if (ms > 0) timer = setTimeout(() => { if (!hud.matches(":hover")) { hud.style.opacity = "0"; hud.style.pointerEvents = "none"; } }, ms);
  };

  const intentKey = (it) => [it.action, it.key ?? "", it.value ?? ""].join(":");

  // 안내 글을 고른 언어로 보여 준다
  const WORDS = { "취침 타이머": "Sleep timer", "영화 조명": "Ambient mode", "안정적인 볼륨": "Stable volume", 특수효과: "Annotations", 오디오: "Audio", 자막: "Captions", 화질: "Quality", 속도: "Speed", 온: "on", 오프: "off", 한국어: "Korean", 영어: "English", 중국어: "Chinese", 스페인어: "Spanish", 프랑스어: "French", 독일어: "German",
    "설정 단추 없음": "No settings button here", "메뉴가 안 열림": "The settings menu did not open", "자막 없음": "No captions on this video", "자막이 안 바뀜": "Captions did not change", "자막을 먼저 켜야 번역을 고를 수 있음": "Turn captions on first", "안 됨": "Did not work" };
  const say = (t) => {
    t = String(t ?? "");
    if (sel.value !== "en-US") return t;
    if (WORDS[t]) return WORDS[t];
    return t.replace(/^(.+): 이 영상에는 없음$/, (_, w) => `${WORDS[w] || w}: not available on this video`).replace(/^(.+) (메뉴 없음|자막 없음)$/, (_, w) => `${WORDS[w] || w}: not available`).replace(/^(\d+(?:\.\d+)?)배$/, "$1x");
  };

  // 명령을 차례로 실행한다. 앞 명령이 끝나지 않았으면 기다렸다가 한다
  let queue = Promise.resolve();
  const run = (text, intent) => {
    silentStreak = 0;
    queue = queue.then(async () => {
      for (let n = 0; n < 8; n++) {
        const res = await window.YTVoiceSettingsController?.execute(intent);
        if (res?.value === "busy_skip") { await new Promise((z) => setTimeout(z, 200)); continue; }
        msg.textContent = res?.ok ? `${say(res.item)} ${say(res.value)}` : say(res?.reason || "안 됨");
        show(2000);
        return;
      }
    }).catch(() => {});
  };
  const runFinal = (text) => window.YTVoiceIntentParser.list(text).cmds.forEach((c) => run(c.text, c.intent));

  const spawnRec = (lang, sid) => {
    const r = new SR(), P = window.YTVoiceIntentParser;
    r.lang = lang;
    r.continuous = true; // 명령 뒤에도 끊지 않고 이어 들어, 바로 이어 한 말을 놓치지 않는다
    r.interimResults = true; // 말이 끝나기를 기다리지 않고 중간 결과로 바로 움직인다
    r.maxAlternatives = 5;
    const picked = {}, done = []; // done: 이번 듣기에서 이미 실행한 명령
    let restDone = "", settle = null, settleKey = "", guard = null;

    r.onresult = (e) => {
      if (sid !== sessionId) return;
      const all = [...e.results], lastFinal = all[all.length - 1].isFinal;
      clearTimeout(guard);
      if (!lastFinal) guard = setTimeout(() => { try { r.abort(); } catch (_) {} }, 8000); // 결과가 8초 멈추면 새로 듣는다
      const full = all.map((res, i) => {
        const alts = [...res].map((a) => a.transcript);
        if (!res.isFinal) return alts[0];
        // 받아 적은 후보 다섯 개 가운데 명령인 것을 고른다
        picked[i] ??= alts.find((t) => { const l = P.list(t); return l.cmds.length || P.parse(l.rest).action !== "NONE"; }) ?? alts[0];
        return picked[i];
      }).join(" ").replace(/\s+/g, " ").trim();

      const { cmds, rest } = P.list(full);
      cmds.forEach((c, k) => { const key = intentKey(c.intent); if (done[k] !== key) { done[k] = key; run(c.text, c.intent); } });
      if (lastFinal) done.length = Math.min(done.length, cmds.length);

      // 뒷말이 붙을 수 있는 명령(오디오 한국어, 화질 144 등)은 0.35초 기다렸다가 실행
      const it = P.parse(rest), key = it.action === "NONE" ? "" : intentKey(it) + "@" + cmds.length;
      if (!key) { clearTimeout(settle); settleKey = ""; return; }
      if (key === restDone) return;
      const go = () => { clearTimeout(settle); if (sid !== sessionId) return; restDone = key; run(rest, it); };
      if (lastFinal) return go();
      if (key !== settleKey) { settleKey = key; clearTimeout(settle); settle = setTimeout(go, 350); }
    };

    r.onerror = (e) => {
      starting = false;
      if (sid !== sessionId) return;
      if (e.error === "no-speech" || e.error === "aborted") {
        silentStreak = Math.min(5, silentStreak + 1);
        return;
      }
      listening = false;
      st.textContent = "ERR";
      btn.textContent = "Start";
      msg.textContent = `ERR: ${e.error}`;
      show(4000);
    };

    r.onend = () => {
      clearTimeout(settle); clearTimeout(guard);
      if (sid !== sessionId) return; // 지난번 듣기가 늦게 끝나도 지금 표시를 건드리지 않는다
      starting = false;
      if (!listening) {
        st.textContent = "OFF";
        btn.textContent = "Start";
        return;
      }
      clearTimeout(restartTimer);
      const delay = 100;
      restartTimer = setTimeout(() => {
        if (sid !== sessionId || !listening || starting) return;
        starting = true;
        try { rec = spawnRec(sel.value, sid); rec.start(); } catch (_) { starting = false; }
      }, delay);
    };
    return r;
  };

  const start = async () => {
    if (!SR) { msg.textContent = "SpeechRecognition unsupported"; return show(4000); }
    if (listening || starting) return;
    clearTimeout(restartTimer);
    sessionId += 1;
    const sid = sessionId;
    const { ytvLang = navigator.language.startsWith("ko") ? "ko-KR" : "en-US" } = await chrome.storage.local.get("ytvLang");
    sel.value = ytvLang;
    listening = true;
    starting = true;
    silentStreak = 0;
    st.textContent = "LISTENING";
    btn.textContent = "Stop";
    rec = spawnRec(ytvLang, sid);
    try { rec.start(); show(2000); } catch (err) {
      listening = false; starting = false;
      st.textContent = "OFF"; btn.textContent = "Start";
      msg.textContent = err.message; show(4000);
    }
  };

  const stop = () => {
    sessionId += 1;
    listening = false;
    starting = false;
    clearTimeout(restartTimer);
    try { rec?.stop(); } catch (_) {}
    rec = null;
    st.textContent = "OFF";
    btn.textContent = "Start";
    show(1500);
  };

  btn.onclick = () => (listening ? stop() : start());
  sel.onchange = async () => { await chrome.storage.local.set({ ytvLang: sel.value }); if (listening) { stop(); await start(); } };
  chrome.runtime.onMessage.addListener((m) => { if (m?.type === "YTV_TOGGLE") (listening ? stop() : start()); });
  window.__ytvShow = show;
  window.__ytvExec = runFinal;
})();
// node tests/parser_test.js : what each sentence turns into. No microphone needed.
const path = require("path");
global.window = {};
require(path.join(__dirname, "..", "extension", "intentParser.js"));
const P = window.YTVoiceIntentParser;
const key = (it) => [it.action, it.key, it.value].filter((v) => v !== undefined).join(":");
const all = (t) => { const { cmds, rest } = P.list(t), r = P.parse(rest); return [...cmds.map((c) => key(c.intent)), ...(r.action === "NONE" ? [] : [key(r)])].join(" "); };
const cases = [
  ["자막 온", "CC_ON"], ["자막 오프", "CC_OFF"], ["자막 오픈", "CC_OFF"], ["자막 한국어", "CC_LANG:한국어"],
  ["화질 1080", "QUALITY:1080"], ["화질 4K", "QUALITY:2160"], ["화질 자동", "QUALITY:auto"], ["화질 최고", "QUALITY:max"], ["화질 144", "QUALITY:144"],
  ["타이머 30분", "TIMER:30"], ["타이머 끝까지", "TIMER:end"], ["타이머 오프", "TIMER:off"],
  ["느리게 느리게", "SPEED_DELTA:-0.25 SPEED_DELTA:-0.25"], ["빠르게", "SPEED_DELTA:0.25"], ["1.5배속", "SPEED:1.5"], ["이배속", "SPEED:2"], ["원래대로", "SPEED:1"],
  ["조명 오프", "TOGGLE:light:false"], ["안정 볼륨 온", "TOGGLE:volume:true"], ["특수효과 오프", "TOGGLE:effects:false"], ["오디오 원본", "AUDIO:원본"],
  ["저녁에 뭐 먹지", ""], ["자막이 안 나와", ""], ["작업 중이야", ""],
  ["captions on", "CC_ON"], ["Turn off the subtitles", "CC_OFF"], ["captions in Korean", "CC_LANG:한국어"], ["English subtitles", "CC_LANG:영어"],
  ["quality 1080p", "QUALITY:1080"], ["quality 4K", "QUALITY:2160"], ["quality auto", "QUALITY:auto"], ["best quality", ""], ["quality best", "QUALITY:max"],
  ["sleep timer 30 minutes", "TIMER:30"], ["timer thirty minutes", "TIMER:30"], ["timer one hour", "TIMER:60"], ["timer end of video", "TIMER:end"], ["timer off", "TIMER:off"],
  ["slower slower", "SPEED_DELTA:-0.25 SPEED_DELTA:-0.25"], ["faster", "SPEED_DELTA:0.25"], ["speed 1.5", "SPEED:1.5"], ["double speed", "SPEED:2"], ["normal speed", "SPEED:1"],
  ["ambient mode off", "TOGGLE:light:false"], ["stable volume on", "TOGGLE:volume:true"], ["annotations off", "TOGGLE:effects:false"], ["original audio", "AUDIO:원본"],
  ["what should we eat tonight", ""], ["I turned it off", ""], ["the quality of the food", ""],
];
let bad = 0;
for (const [t, want] of cases) { const got = all(t); if (got !== want) { bad++; console.log("FAIL", JSON.stringify(t), "want", want || "-", "got", got || "-"); } }
console.log(`${cases.length - bad} / ${cases.length} ok`);
process.exit(bad ? 1 : 0);

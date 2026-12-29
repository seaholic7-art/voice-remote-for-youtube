**English** · [한국어](README.ko.md)

# Voice Remote for YouTube (한국어 가능)

## Put the mouse down. YouTube is listening.

Say "captions on" and they turn on. Say "timer 30 minutes" and the video stops in half an hour.
A small, free Chrome extension for hands-free YouTube voice control: captions and subtitles, video quality, playback speed and sleep timer, by voice command, while your hands are busy or while you are lying on the couch.

| Say (voice command) | What happens |
|---|---|
| **captions on** / **captions off** | Captions turn on or off |
| **captions in English** / **Korean subtitles** | Caption language (auto-translated if missing) |
| **quality 1080** / **quality 4K** / **quality best** / **quality auto** | Video quality |
| **timer 30 minutes** / **timer end of video** / **timer off** | Sleep timer (10, 15, 20, 30, 45, 60 minutes) |
| **faster** / **slower** | One step of 0.25x. Say it twice, get two steps |
| **speed 1.5** / **double speed** / **normal speed** | Straight to that speed |
| **ambient mode off** / **stable volume off** / **annotations off** | The switches in the settings menu |
| **original audio** / **audio English** | Audio track, when the video has one |

Korean commands work too: [see the list](README.ko.md).

## Install

1. On this page choose **Code**, then **Download ZIP**, and unzip it.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Choose **Load unpacked** and pick the `extension` folder.
4. Reload YouTube and press **Alt+Shift+V**. Allow the microphone and it starts listening. Press again to stop.

## Where does my voice go?

**Chrome's own speech recognition turns your words into text, and it may send the sound to Google's servers.** This happens only while listening is on. The extension itself collects and sends nothing. It stores one thing in your browser: the language you picked.

## Good to know

- The YouTube tab has to be visible while it listens.
- If the video, or someone next to you, says exactly a command, it can react. Headphones help.
- Full screen cannot be switched by voice. That is a browser rule.
- YouTube has to be displayed in English or Korean. If YouTube changes its menus, something may break. Please open an issue.

## Tested, and not tested yet

- **Works with a real voice (Korean):** captions on and off, speed, faster and slower, normal speed, timer 30 minutes and off
- **Works on real YouTube when the command is entered directly (Korean display):** quality, caption language, ambient mode, stable volume, annotations, audio track
- **Not tested yet:** English commands with a real voice, YouTube displayed in English, browsers other than Chrome, a fresh install of this public edition

If you try it in English, please tell us in Issues what worked and what did not.
`node tests/parser_test.js` shows which sentence becomes which command.

## License

[MIT](LICENSE). Use it, change it, share it. The code was written with help from AI (Gemini and Claude).
An independent personal project, not affiliated with YouTube or Google. YouTube is a trademark of Google LLC.

async function toggleTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.includes("youtube.com")) return;
  chrome.tabs.sendMessage(tab.id, { type: "YTV_TOGGLE" }).catch(() => {});
}
chrome.action.onClicked.addListener(toggleTab);
chrome.commands.onCommand.addListener((c) => { if (c === "toggle-voice") toggleTab(); });
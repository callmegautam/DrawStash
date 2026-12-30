chrome.action.onClicked.addListener(() => void chrome.runtime.openOptionsPage());

chrome.runtime.onMessage.addListener((message) => {
  if (message === "open-options") void chrome.runtime.openOptionsPage();
});

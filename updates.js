const releases = 'https://api.github.com/repos/aviram-shubeili/standup-popcorn/releases/latest';

async function checkRelease() {
  const { releaseCheck } = await chrome.storage.local.get('releaseCheck');
  let tag = releaseCheck?.tag;
  if (!releaseCheck || Date.now() - releaseCheck.at >= 86400000) {
    try {
      const response = await fetch(releases, {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000),
      });
      if (response.ok) tag = (await response.json()).tag_name;
    } finally {
      await chrome.storage.local.set({ releaseCheck: { tag, at: Date.now() } });
    }
  }
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) return null;
  const version = tag.slice(1);
  const current = chrome.runtime.getManifest().version.split('.').map(Number);
  const next = version.split('.').map(Number);
  const difference = next.findIndex((part, index) => part !== current[index]);
  return difference !== -1 && next[difference] > current[difference] ? version : null;
}

let pending;
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message === 'open-update') {
    checkRelease().then(async version => {
      if (!version) return false;
      await chrome.tabs.create({ url: chrome.runtime.getURL('update.html#v' + version) });
      return true;
    }).then(respond, () => respond(false));
    return true;
  }
  if (message !== 'check-update') return;
  pending ??= checkRelease().catch(() => null).finally(() => { pending = null; });
  pending.then(respond);
  return true;
});

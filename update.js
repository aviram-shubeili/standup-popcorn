const get = id => document.getElementById(id);
const releases = 'https://github.com/aviram-shubeili/standup-popcorn/releases';
const installed = location.protocol === 'chrome-extension:';
const tag = location.hash.slice(1);
const download = get('download');

if (installed) {
  const edge = navigator.userAgent.includes('Edg/');
  get('address').textContent = edge ? 'edge://extensions' : 'chrome://extensions';
  get('edge').hidden = true;
  get('open').hidden = false;
  get('open').addEventListener('click', async () => {
    try {
      await chrome.tabs.create({ url: 'chrome://extensions/' });
    } catch {
      get('open').textContent = 'Type the address above in a new tab';
    }
  });
}

if (/^v\d+\.\d+\.\d+$/.test(tag)) {
  const file = 'Standup-Popcorn-' + tag + '.zip';
  get('version').textContent = installed ? 'v' + chrome.runtime.getManifest().version + ' → ' + tag : tag;
  get('filename').textContent = file;
  get('release').href = releases + '/tag/' + tag;
  download.href = releases + '/download/' + tag + '/' + file;
  if (installed && !history.state?.requested) {
    history.replaceState({ requested: true }, '');
    get('intro').textContent = 'Your download should start automatically. Finish the update in three steps.';
    get('hint').textContent = 'Check your Downloads folder or try again.';
    download.textContent = 'Download again ↓';
    download.click();
  }
}

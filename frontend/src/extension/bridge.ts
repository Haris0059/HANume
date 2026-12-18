// Content script on the web app's pages: one login for the web app and the extension.
// The web app keeps its token in the page's localStorage, the extension in chrome.storage.local, and
// Chrome keeps the two apart. This copies fc_token between them; the side that changed last (fc_token_at) wins.
// No imports: Chrome loads content scripts as plain scripts, not modules.

const TOKEN = 'fc_token'
const AT = 'fc_token_at'

interface Login {
  token: string | null
  at: number
}

function readWeb(): Login {
  const t = localStorage.getItem(TOKEN)
  const a = localStorage.getItem(AT)
  return { token: t === null ? null : (JSON.parse(t) as string | null), at: a === null ? 0 : Number(JSON.parse(a)) }
}

function writeWeb({ token, at }: Login) {
  localStorage.setItem(TOKEN, JSON.stringify(token))
  localStorage.setItem(AT, JSON.stringify(at))
  window.dispatchEvent(new Event('fc-auth-synced')) // the web app reloads the user
}

async function readExt(): Promise<Login> {
  const got = await chrome.storage.local.get([TOKEN, AT])
  return { token: (got[TOKEN] as string | null | undefined) ?? null, at: (got[AT] as number | undefined) ?? 0 }
}

let running = Promise.resolve()
function sync() {
  // One at a time: our own writes fire the listeners again.
  running = running.then(async () => {
    const web = readWeb()
    const ext = await readExt()
    if (web.token === ext.token) return
    // Logins from before this bridge have no time on either side: keep the one that has a token.
    const webWins = web.at === ext.at ? web.token !== null : web.at > ext.at
    if (webWins) await chrome.storage.local.set({ [TOKEN]: web.token, [AT]: web.at })
    else writeWeb(ext)
  }).catch(() => {}) // e.g. the extension was reloaded and this page still has the old script
}

// The fake API keeps separate users on each side, so a token from one is unknown to the other.
if (import.meta.env.VITE_API_URL) {
  sync()
  window.addEventListener('fc-auth-changed', sync)
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && AT in changes) sync()
  })
}

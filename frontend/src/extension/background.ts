// Service worker: right-click menu → opens the side panel and hands it the text or image.
// Keep this file free of React/shared imports: it is built as a single background.js.

export interface PendingCheck {
  text?: string
  image_url?: string
  page_url?: string
  at: number
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'fc-text', title: 'Check “%s” with FactCheck', contexts: ['selection'] })
  chrome.contextMenus.create({ id: 'fc-image', title: 'Check this image with FactCheck', contexts: ['image'] })
})

// Clicking the toolbar icon opens the side panel too.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error)

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const pending: PendingCheck =
    info.menuItemId === 'fc-image'
      ? { image_url: info.srcUrl, page_url: info.pageUrl, at: Date.now() }
      : { text: info.selectionText, page_url: info.pageUrl, at: Date.now() }

  // sidePanel.open must run right away inside the click handler (user gesture), before any await.
  if (tab?.windowId !== undefined) chrome.sidePanel.open({ windowId: tab.windowId }).catch(console.error)
  void chrome.storage.session.set({ pendingCheck: pending })
})

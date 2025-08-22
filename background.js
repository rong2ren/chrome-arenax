// ArenaX Background Service Worker
console.log('ArenaX: Background service worker loaded');

// Basic service worker setup for Manifest V3
chrome.runtime.onInstalled.addListener(() => {
  console.log('ArenaX: Extension installed/updated');
});

// Handle extension icon clicks (if needed in future)
chrome.action.onClicked.addListener((tab) => {
  console.log('ArenaX: Extension icon clicked on tab:', tab.url);
});

// Listen for messages from content script or popup (future extensibility)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('ArenaX: Received message:', request);
  
  if (request.action === 'ping') {
    sendResponse({ status: 'pong' });
  }
  
  return true; // Keep message channel open for async responses
}); 
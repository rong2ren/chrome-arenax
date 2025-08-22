// ArenaX Popup Script
console.log('ArenaX: Popup script loaded');

// DOM elements
const logInputsBtn = document.getElementById('logInputsBtn');
const refreshBtn = document.getElementById('refreshBtn');
const currentWorkflow = document.getElementById('currentWorkflow');
const pageStatus = document.getElementById('pageStatus');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const success = document.getElementById('success');

// Utility functions
function showLoading() {
  loading.style.display = 'block';
  error.style.display = 'none';
  success.style.display = 'none';
}

function hideLoading() {
  loading.style.display = 'none';
}

function showError(message) {
  hideLoading();
  error.textContent = message;
  error.style.display = 'block';
  success.style.display = 'none';
}

function showSuccess(message) {
  hideLoading();
  success.textContent = message;
  success.style.display = 'block';
  error.style.display = 'none';
}

function formatWorkflowName(workflow) {
  switch (workflow) {
    case 'github_pr':
      return '🔀 GitHub PR';
    case 'github_compare':
      return '⚖️ GitHub Compare';
    case 'chatgpt':
      return '💬 ChatGPT';
    case 'unknown':
      return '❓ Unknown Page';
    default:
      return '⚪ ' + workflow;
  }
}

// Get current tab and execute script
async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function executeScriptInTab(func) {
  try {
    const tab = await getCurrentTab();
    
    if (!tab) {
      throw new Error('No active tab found');
    }

    // Check if the tab URL matches our supported patterns
    const url = tab.url;
    const isSupported = url.includes('github.com') || 
                       url.includes('chat.openai.com') || 
                       url.includes('chatgpt.com');
    
    if (!isSupported) {
      throw new Error('This page is not supported by ArenaX');
    }

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: func
    });
    
    return results[0]?.result;
  } catch (err) {
    console.error('ArenaX: Script execution error:', err);
    throw err;
  }
}

// Script functions to execute in the page context
function getArenaXInputs() {
  // This function runs in the page context
  if (typeof window.arenax_inputs !== 'undefined') {
    return window.arenax_inputs;
  }
  return null;
}

function refreshArenaXData() {
  // This function runs in the page context
  if (typeof window.arenax_refresh === 'function') {
    window.arenax_refresh();
    return window.arenax_inputs;
  }
  return null;
}

function logArenaXInputs() {
  // This function runs in the page context
  console.log('ArenaX: Manual log requested from popup');
  
  if (typeof window.arenax_inputs !== 'undefined' && window.arenax_inputs) {
    console.log('ArenaX: Current workflow inputs:', window.arenax_inputs);
    console.log('ArenaX: Workflow type:', window.arenax_inputs.workflow);
    console.log('ArenaX: Extracted data:', window.arenax_inputs.data);
    return {
      success: true,
      workflow: window.arenax_inputs.workflow,
      dataSize: JSON.stringify(window.arenax_inputs).length
    };
  } else {
    console.log('ArenaX: No inputs available');
    return {
      success: false,
      error: 'No ArenaX inputs found'
    };
  }
}

// Event handlers
async function handleLogInputs() {
  try {
    showLoading();
    
    const result = await executeScriptInTab(logArenaXInputs);
    
    if (result && result.success) {
      showSuccess(`Logged ${result.workflow} workflow data (${result.dataSize} bytes)`);
    } else {
      showError(result?.error || 'Failed to log inputs');
    }
  } catch (err) {
    showError(`Error: ${err.message}`);
  }
}

async function handleRefresh() {
  try {
    showLoading();
    
    const result = await executeScriptInTab(refreshArenaXData);
    
    if (result) {
      showSuccess('Data refreshed successfully');
      await updateStatus(); // Update the popup status
    } else {
      showError('Failed to refresh data');
    }
  } catch (err) {
    showError(`Error: ${err.message}`);
  }
}

async function updateStatus() {
  try {
    const tab = await getCurrentTab();
    const url = tab.url;
    
    // Update page status
    if (url.includes('github.com') && url.includes('/pull/')) {
      pageStatus.textContent = '✅ GitHub PR Page';
    } else if (url.includes('github.com') && url.includes('/compare/')) {
      pageStatus.textContent = '✅ GitHub Compare Page';
    } else if (url.includes('chat.openai.com') || url.includes('chatgpt.com')) {
      pageStatus.textContent = '✅ ChatGPT Page';
    } else {
      pageStatus.textContent = '❌ Unsupported Page';
    }
    
    // Try to get current workflow data
    const inputs = await executeScriptInTab(getArenaXInputs);
    
    if (inputs && inputs.workflow) {
      currentWorkflow.textContent = formatWorkflowName(inputs.workflow);
    } else {
      currentWorkflow.textContent = '⏳ Loading...';
    }
    
  } catch (err) {
    pageStatus.textContent = '❌ Error Loading';
    currentWorkflow.textContent = '❌ Error';
    console.error('ArenaX: Status update error:', err);
  }
}

// Initialize popup
async function initPopup() {
  console.log('ArenaX: Initializing popup');
  
  // Set up event listeners
  logInputsBtn.addEventListener('click', handleLogInputs);
  refreshBtn.addEventListener('click', handleRefresh);
  
  // Update initial status
  await updateStatus();
  
  console.log('ArenaX: Popup initialized');
}

// Run when DOM is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPopup);
} else {
  initPopup();
} 
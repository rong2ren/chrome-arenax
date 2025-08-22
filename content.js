// ArenaX Content Script
console.log('ArenaX: Content script loaded');

// Initialize ArenaX on the page
window.arenax_inputs = null;

// Debug function to help identify available selectors
window.arenax_debug = function() {
  console.log('=== ArenaX Debug Mode ===');
  
  // Check for files
  console.log('🔍 Checking for file selectors...');
  const fileSelectors = [
    '.file-header [data-path]',
    '.file-info a[title]', 
    '.file .file-header strong',
    '[data-testid="changed-file-name"]',
    '.js-navigation-item .link-gray-dark',
    '.file-header .file-info',
    '.file-header a',
    '.js-diff-progressive-container .file-header'
  ];
  
  fileSelectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    console.log(`  ${selector}: ${elements.length} elements found`);
    if (elements.length > 0) {
      console.log(`    First element:`, elements[0]);
      console.log(`    Text content:`, elements[0].textContent?.trim());
    }
  });
  
  // Check for commits
  console.log('🔍 Checking for commit selectors...');
  const commitSelectors = [
    '.js-navigation-item .commit-message',
    '.commit-group .commit-message',
    '.timeline-commits .commit-message', 
    '[data-testid="commit-message"]',
    '.commit-message .commit-title',
    '.TimelineItem--condensed .commit-message',
    '.commit-message',
    '.timeline-comment .commit-message'
  ];
  
  commitSelectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    console.log(`  ${selector}: ${elements.length} elements found`);
    if (elements.length > 0) {
      console.log(`    First element:`, elements[0]);
      console.log(`    Text content:`, elements[0].textContent?.trim());
    }
  });
  
  // Check for general elements that might contain file/commit info
  console.log('🔍 Checking for general container selectors...');
  const containers = [
    '.js-diff-progressive-container',
    '.repository-content',
    '.js-repo-pjax-container',
    '[data-testid="pr-tab-content"]'
  ];
  
  containers.forEach(selector => {
    const element = document.querySelector(selector);
    console.log(`  ${selector}: ${element ? 'Found' : 'Not found'}`);
  });
  
  // Show current page URL and tab info
  console.log('📍 Current location:', window.location.href);
  console.log('📑 Page title:', document.title);
  
  // Check what tab we're on
  const activeTab = document.querySelector('.tabnav-tab[aria-current="page"], .UnderlineNav-item[aria-current="page"]');
  console.log('📋 Active tab:', activeTab?.textContent?.trim() || 'Unknown');
  
  console.log('=== End Debug ===');
};

// Workflow detection and extraction functions
function detectWorkflow() {
  const url = window.location.href;
  
  if (url.includes('github.com') && url.includes('/pull/')) {
    return 'github_pr';
  } else if (url.includes('github.com') && url.includes('/compare/')) {
    return 'github_compare';
  } else if (url.includes('chat.openai.com') || url.includes('chatgpt.com')) {
    return 'chatgpt';
  }
  
  return 'unknown';
}

function extractGitHubCompareData() {
  console.log('ArenaX: Extracting GitHub Compare/PR Creation data');
  
  // Extract branch information (this should be available)
  const fromBranch = window.location.pathname.split('/compare/')[1]?.split('...')[1] || 'unknown';
  const toBranch = window.location.pathname.split('/compare/')[1]?.split('...')[0] || 'main';
  
  // Extract repository info
  const repository = window.location.pathname.split('/').slice(1, 3).join('/');
  
  // Extract page title (usually shows the comparison)
  const title = document.title.replace(' · GitHub', '').trim();
  
  // Extract files changed (these should be visible on compare pages)
  const compareFileSelectors = [
    '.file-header [data-path]',
    '.file-header .file-info .link-gray-dark',
    '.js-diff-progressive-container .file-header [data-path]',
    '.file .file-header strong a',
    '.file-info a'
  ];
  
  let files = [];
  for (const selector of compareFileSelectors) {
    const elements = document.querySelectorAll(selector);
    console.log(`ArenaX: Trying compare file selector "${selector}": ${elements.length} elements`);
    if (elements.length > 0) {
      files = Array.from(elements).map(el => {
        return el.getAttribute('data-path') || el.getAttribute('href')?.split('/').pop() || el.textContent.trim();
      }).filter(Boolean).slice(0, 20);
      console.log(`ArenaX: Found files in compare:`, files);
      break;
    }
  }
  
  // Extract commits (these should be visible)
  const compareCommitSelectors = [
    '.commit-group .commit-message',
    '.commit .commit-message',
    '.js-navigation-item .commit-message',
    '.commit-group-title + .commit-list .commit-message'
  ];
  
  let commits = [];
  for (const selector of compareCommitSelectors) {
    const elements = document.querySelectorAll(selector);
    console.log(`ArenaX: Trying compare commit selector "${selector}": ${elements.length} elements`);
    if (elements.length > 0) {
      commits = Array.from(elements).map(el => el.textContent.trim()).filter(Boolean).slice(0, 10);
      console.log(`ArenaX: Found commits in compare:`, commits);
      break;
    }
  }
  
  // Extract diff stats (should be visible)
  const diffStatsElement = document.querySelector('.diffstat, .js-diff-summary');
  let diffStats = null;
  if (diffStatsElement) {
    const additionsEl = diffStatsElement.querySelector('.text-green, .color-fg-success');
    const deletionsEl = diffStatsElement.querySelector('.text-red, .color-fg-danger');
    diffStats = {
      additions: additionsEl ? additionsEl.textContent.trim() : '0',
      deletions: deletionsEl ? deletionsEl.textContent.trim() : '0'
    };
  }
  
  // Extract commit count
  const commitCountElement = document.querySelector('.commit-tease .h4, .commit-group-title');
  const commitCount = commitCountElement ? commitCountElement.textContent.trim() : 'unknown';
  
  // Extract PR template if visible
  const prTemplate = document.querySelector('.js-new-pull-request-form textarea')?.value || null;

  return {
    workflow: 'github_compare',
    data: {
      // Basic info
      title,
      repository,
      fromBranch,
      toBranch,
      
      // Changes
      files,
      commits,
      diffStats,
      commitCount,
      
      // PR creation context
      prTemplate,
      url: window.location.href,
      
      // Metadata
      extractedAt: new Date().toISOString(),
      pageType: 'compare',
      dataQuality: {
        hasCommits: commits.length > 0,
        hasFiles: files.length > 0,
        hasDiffStats: diffStats !== null,
        isReadyForPR: files.length > 0 || commits.length > 0
      }
    }
  };
}

function extractGitHubPRData() {
  console.log('ArenaX: Extracting GitHub PR data');
  
  // Extract PR title
  const titleElement = document.querySelector('h1.gh-header-title .js-issue-title, h1 bdi, .gh-header-title span, [data-testid="issue-title"]');
  const title = titleElement ? titleElement.textContent.trim() : 'Unknown PR Title';
  
  // Extract PR number
  const numberElement = document.querySelector('.gh-header-number, [data-testid="issue-number"]');
  const number = numberElement ? numberElement.textContent.trim() : 'Unknown';
  
  // Extract repository info
  const repoElement = document.querySelector('h1.public strong a, .AppHeader-context-item-label, [data-testid="repository-name"]');
  const repository = repoElement ? repoElement.textContent.trim() : window.location.pathname.split('/').slice(1, 3).join('/');
  
  // Extract PR description/body - try multiple selectors
  const descriptionSelectors = [
    '.comment-body .markdown-body',
    '.markdown-body p',
    '.comment-body p',
    '[data-testid="issue-body"] .markdown-body',
    '.timeline-comment .comment-body'
  ];
  let description = 'No description available';
  for (const selector of descriptionSelectors) {
    const element = document.querySelector(selector);
    if (element && element.textContent.trim()) {
      description = element.textContent.trim().substring(0, 500); // Limit length
      break;
    }
  }
  
  // Extract PR status (open, closed, merged, draft)
  const statusElement = document.querySelector('.State, [data-testid="issue-state-badge"], .gh-header-meta .State');
  const status = statusElement ? statusElement.textContent.trim().toLowerCase() : 'unknown';
  
  // Extract base and head branches
  const branchSelectors = document.querySelectorAll('.commit-ref, .head-ref, .base-ref, [data-testid="branch-name"]');
  const branches = Array.from(branchSelectors).map(el => el.textContent.trim()).filter(Boolean).slice(0, 2);
  const baseBranch = branches[1] || 'unknown';
  const headBranch = branches[0] || 'unknown';
  
  // Extract assignees
  const assigneeElements = document.querySelectorAll('.assignee .avatar, [data-testid="assignees"] .avatar, .sidebar-assignee .avatar');
  const assignees = Array.from(assigneeElements).map(el => {
    const img = el.querySelector('img');
    return img ? img.alt || img.title : '';
  }).filter(Boolean).slice(0, 5);
  
  // Extract reviewers (multiple selectors for different GitHub layouts)
  const reviewerSelectors = [
    '.js-issue-sidebar-form .reviewers-status-icon + a',
    '[data-testid="reviewers"] .avatar img',
    '.sidebar-item.sidebar-reviewers .avatar img',
    '.review-status .avatar img'
  ];
  let reviewers = [];
  for (const selector of reviewerSelectors) {
    const elements = document.querySelectorAll(selector);
    console.log(`ArenaX: Trying reviewer selector "${selector}": ${elements.length} elements`);
    if (elements.length > 0) {
      reviewers = Array.from(elements).map(el => el.alt || el.title || el.textContent?.trim()).filter(Boolean).slice(0, 5);
      console.log(`ArenaX: Found reviewers:`, reviewers);
      break;
    }
  }
  
  // Extract labels
  const labelElements = document.querySelectorAll('.labels .IssueLabel, [data-testid="labels"] .Label, .sidebar-labels .IssueLabel');
  const labels = Array.from(labelElements).map(el => el.textContent.trim()).filter(Boolean).slice(0, 10);
  console.log(`ArenaX: Found ${labels.length} labels:`, labels);
  
  // Extract files changed with better selectors
  const fileSelectors = [
    '.file-header [data-path]',
    '.file-info a[title]',
    '.file .file-header strong',
    '[data-testid="changed-file-name"]',
    '.js-navigation-item .link-gray-dark'
  ];
  let files = [];
  for (const selector of fileSelectors) {
    const elements = document.querySelectorAll(selector);
    console.log(`ArenaX: Trying file selector "${selector}": ${elements.length} elements`);
    if (elements.length > 0) {
      files = Array.from(elements).map(el => {
        return el.getAttribute('data-path') || el.getAttribute('title') || el.textContent.trim();
      }).filter(Boolean).slice(0, 15);
      console.log(`ArenaX: Found files:`, files);
      break;
    }
  }
  
  // Extract commits with better selectors
  const commitSelectors = [
    '.js-navigation-item .commit-message',
    '.commit-group .commit-message',
    '.timeline-commits .commit-message',
    '[data-testid="commit-message"]',
    '.commit-message .commit-title',
    '.TimelineItem--condensed .commit-message'
  ];
  let commits = [];
  for (const selector of commitSelectors) {
    const elements = document.querySelectorAll(selector);
    console.log(`ArenaX: Trying commit selector "${selector}": ${elements.length} elements`);
    if (elements.length > 0) {
      commits = Array.from(elements).map(el => el.textContent.trim()).filter(Boolean).slice(0, 8);
      console.log(`ArenaX: Found commits:`, commits);
      break;
    }
  }
  
  // Extract CI/Check status
  const checkElements = document.querySelectorAll('.merge-status-item, .branch-action-item .status-meta, [data-testid="checks-status"]');
  const checks = Array.from(checkElements).map(el => el.textContent.trim()).filter(Boolean).slice(0, 5);
  
  // Extract comment count
  const commentCountElement = document.querySelector('.js-discussion-sidebar .h4, [data-testid="comment-count"]');
  const commentCount = commentCountElement ? commentCountElement.textContent.trim() : '0';
  
  // Extract PR author
  const authorElement = document.querySelector('.timeline-comment .author, [data-testid="author-name"], .gh-header-meta .author');
  const author = authorElement ? authorElement.textContent.trim() : 'Unknown';
  
  // Extract dates
  const dateElement = document.querySelector('relative-time, .opened-by relative-time, [data-testid="issue-created-at"]');
  const createdAt = dateElement ? dateElement.getAttribute('datetime') || dateElement.textContent.trim() : 'Unknown';
  
  // Extract linked issues (mentioned in description or comments)
  const issueLinks = [];
  const issueMatches = document.body.textContent.match(/#\d+/g);
  if (issueMatches) {
    issueLinks.push(...issueMatches.slice(0, 5));
  }
  
  // Extract milestone
  const milestoneElement = document.querySelector('.js-issue-sidebar-form .milestone, [data-testid="milestone"]');
  const milestone = milestoneElement ? milestoneElement.textContent.trim() : null;
  
  // Extract diff stats (additions/deletions)
  const diffStatsElement = document.querySelector('.diffstat, [data-testid="diff-stats"]');
  let diffStats = null;
  if (diffStatsElement) {
    const additionsEl = diffStatsElement.querySelector('.text-green, .color-fg-success');
    const deletionsEl = diffStatsElement.querySelector('.text-red, .color-fg-danger');
    diffStats = {
      additions: additionsEl ? additionsEl.textContent.trim() : '0',
      deletions: deletionsEl ? deletionsEl.textContent.trim() : '0'
    };
  }
  
  // Extract first few comments for context
  const commentElements = document.querySelectorAll('.timeline-comment .comment-body .markdown-body');
  const recentComments = Array.from(commentElements).slice(0, 3).map((el, index) => ({
    index: index + 1,
    content: el.textContent.trim().substring(0, 200),
    author: el.closest('.timeline-comment')?.querySelector('.author')?.textContent?.trim() || 'Unknown'
  }));

  return {
    workflow: 'github_pr',
    data: {
      // Basic info
      title,
      number,
      repository,
      description,
      status,
      author,
      createdAt,
      
      // Branches and version control
      baseBranch,
      headBranch,
      commits,
      
      // Files and code changes
      files,
      diffStats,
      
      // People
      assignees,
      reviewers,
      
      // Organization
      labels,
      milestone,
      
      // Status and checks
      checks,
      commentCount,
      recentComments,
      
      // References
      issueLinks,
      url: window.location.href,
      
      // Metadata
      extractedAt: new Date().toISOString(),
      dataQuality: {
        hasCommits: commits.length > 0,
        hasFiles: files.length > 0,
        hasReviewers: reviewers.length > 0,
        hasLabels: labels.length > 0
      }
    }
  };
}

function extractChatGPTData() {
  console.log('ArenaX: Extracting ChatGPT data');
  
  // Extract conversation messages
  const messageElements = document.querySelectorAll('[data-message-author-role], .group\\/conversation-turn');
  const messages = [];
  
  messageElements.forEach((element, index) => {
    if (index >= 20) return; // Limit to last 20 messages
    
    // Try different selectors for message content
    let content = '';
    const contentElement = element.querySelector('.markdown, .prose, div[class*="markdown"], .whitespace-pre-wrap');
    
    if (contentElement) {
      content = contentElement.textContent.trim();
    } else {
      content = element.textContent.trim();
    }
    
    // Determine role (user/assistant)
    let role = 'unknown';
    if (element.getAttribute('data-message-author-role')) {
      role = element.getAttribute('data-message-author-role');
    } else if (element.textContent.includes('ChatGPT') || element.querySelector('[alt*="ChatGPT"]')) {
      role = 'assistant';
    } else {
      role = 'user';
    }
    
    if (content && content.length > 10) { // Only include substantial messages
      messages.push({
        role,
        content: content.substring(0, 1000), // Limit content length
        index
      });
    }
  });
  
  // Extract conversation title if available
  const titleElement = document.querySelector('title, h1, [data-testid*="conversation-title"]');
  const title = titleElement ? titleElement.textContent.trim() : 'ChatGPT Conversation';
  
  return {
    workflow: 'chatgpt',
    data: {
      title,
      messages,
      messageCount: messages.length,
      url: window.location.href
    }
  };
}

function extractWorkflowInputs() {
  const workflow = detectWorkflow();
  
  console.log(`ArenaX: Detected workflow: ${workflow}`);
  
  let inputs = {
    workflow: 'unknown',
    data: null,
    timestamp: new Date().toISOString()
  };
  
  switch (workflow) {
    case 'github_pr':
      inputs = extractGitHubPRData();
      break;
    case 'github_compare':
      inputs = extractGitHubCompareData();
      break;
    case 'chatgpt':
      inputs = extractChatGPTData();
      break;
    default:
      inputs = {
        workflow: 'unknown',
        data: {
          url: window.location.href,
          title: document.title
        },
        timestamp: new Date().toISOString()
      };
  }
  
  inputs.timestamp = new Date().toISOString();
  return inputs;
}

// Main execution
function initializeArenaX() {
  console.log('ArenaX: Initializing...');
  
  // Extract inputs immediately
  window.arenax_inputs = extractWorkflowInputs();
  
  // Log the results
  console.log('ArenaX: Workflow inputs extracted:', window.arenax_inputs);
  console.log('ArenaX: Current workflow:', window.arenax_inputs.workflow);
  
  if (window.arenax_inputs.workflow !== 'unknown') {
    console.log('ArenaX: Extracted data:', window.arenax_inputs.data);
    
    // Log data quality for debugging
    if (window.arenax_inputs.workflow === 'github_pr' || window.arenax_inputs.workflow === 'github_compare') {
      console.log('ArenaX: Data quality:', window.arenax_inputs.data.dataQuality);
      console.log('ArenaX: 💡 Run arenax_debug() in console for detailed debugging');
    }
  }
}

// Run initialization
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeArenaX);
} else {
  initializeArenaX();
}

// Re-extract on page changes (for SPAs)
let lastUrl = window.location.href;
setInterval(() => {
  if (window.location.href !== lastUrl) {
    lastUrl = window.location.href;
    console.log('ArenaX: URL changed, re-extracting...');
    setTimeout(initializeArenaX, 1000); // Wait a bit for page to load
  }
}, 1000);

// Expose refresh function for popup
window.arenax_refresh = initializeArenaX; 
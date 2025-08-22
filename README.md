# ArenaX Chrome Extension

🤖 **ArenaX** is a Chrome extension that allows users to define and trigger AI-powered workflows on specific web pages. It detects the current page (e.g., GitHub PR or ChatGPT), extracts key content from the DOM, and prepares it for AI processing.

## 🎯 Features

- **Smart Page Detection**: Automatically detects GitHub PR pages and ChatGPT conversations
- **Content Extraction**: Extracts relevant data from each page type:
  - **GitHub PRs**: Title, description, files changed, commit messages, repository info
  - **ChatGPT**: Conversation messages, roles (user/assistant), conversation title
- **Workflow Identification**: Identifies which predefined workflow applies to the current page
- **Console Logging**: Prints extracted inputs to the browser console for debugging
- **Modern Popup UI**: Beautiful popup interface with workflow status and manual controls

## 📁 Project Structure

```
arenax/
├── manifest.json       # Extension manifest (Manifest V3)
├── content.js         # Content script for page detection and data extraction
├── background.js      # Service worker for background tasks
├── popup.html         # Popup interface HTML with inline CSS
├── popup.js          # Popup logic and Chrome API interactions
├── icon.png          # Extension icon
└── README.md         # This file
```

## 🚀 Installation

### Option 1: Developer Mode (Recommended)

1. **Download or Clone** this repository to your local machine
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer Mode** (toggle in the top-right corner)
4. **Click "Load unpacked"** and select the `arenax` folder
5. **Pin the extension** to your toolbar for easy access

### Option 2: Direct File Loading

1. Download all files to a folder named `arenax`
2. Ensure all files are in the same directory
3. Follow steps 2-5 from Option 1

## 📖 Usage

### Automatic Detection
The extension automatically runs on supported pages:
- **GitHub PR pages**: `https://github.com/*/pull/*`
- **ChatGPT pages**: `https://chat.openai.com/*` and `https://chatgpt.com/*`

### Popup Interface
Click the ArenaX icon in your toolbar to open the popup:

- **Current Workflow**: Shows the detected workflow type
- **Page Status**: Indicates if the current page is supported
- **Log Workflow Inputs**: Manually triggers console logging
- **Refresh Data**: Re-extracts data from the current page

### Console Output
Open Chrome DevTools (F12) and check the Console tab to see:
- Workflow detection logs
- Extracted data structure
- Manual logging output

## 🔧 Supported Pages

### GitHub Pull Requests
Extracts:
- PR title and number
- Repository information
- PR description
- Files changed (up to 10 files)
- Recent commit messages (up to 5 commits)
- Page URL

### ChatGPT Conversations
Extracts:
- Conversation title
- Message history (up to 20 messages)
- Message roles (user/assistant)
- Message content (truncated to 1000 chars)
- Page URL

## 🛠️ Technical Details

- **Manifest Version**: V3 (latest Chrome extension standard)
- **Permissions**: `activeTab`, `scripting`
- **No Build Tools**: Pure JavaScript, HTML, and CSS
- **Framework**: Vanilla JS (no dependencies)
- **Storage**: Uses `window.arenax_inputs` for data sharing

## 🔍 Development

### Key Files:

- **`content.js`**: Handles page detection, DOM parsing, and data extraction
- **`popup.js`**: Manages popup UI and Chrome scripting API calls
- **`background.js`**: Service worker for extension lifecycle management
- **`manifest.json`**: Defines permissions, content scripts, and extension metadata

### Adding New Workflows:

1. Update the `detectWorkflow()` function in `content.js`
2. Add extraction logic for the new page type
3. Update the `formatWorkflowName()` function in `popup.js`
4. Add URL patterns to `manifest.json` if needed

## 🐛 Troubleshooting

### Extension Not Working
- Ensure you're on a supported page (GitHub PR or ChatGPT)
- Check that the extension is enabled in `chrome://extensions/`
- Refresh the page after installing the extension

### No Console Output
- Open Chrome DevTools (F12) → Console tab
- Click "Log Workflow Inputs" in the popup
- Check for any error messages in red

### Popup Shows "Unsupported Page"
- Verify you're on a GitHub PR page or ChatGPT conversation
- URL must match the patterns: `github.com/*/pull/*` or `chat.openai.com/*`

## 🚧 Current Limitations

- **Read-only**: This MVP version only extracts and logs data
- **Limited Pages**: Only supports GitHub PRs and ChatGPT
- **No AI Integration**: Prepares data but doesn't send to AI models yet
- **Basic Error Handling**: Limited error recovery mechanisms

## 🔮 Future Enhancements

- Integration with OpenAI GPT and Anthropic Claude APIs
- Support for more websites (GitLab, Linear, Notion, etc.)
- Custom workflow definitions via popup UI
- Data export and sharing capabilities
- Advanced filtering and data processing options

## 📄 License

This project is provided as-is for educational and development purposes.

---

**Built with ❤️ for the AI-powered web** 
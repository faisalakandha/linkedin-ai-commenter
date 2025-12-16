# AI LinkedIn Auto-Commenter Chrome Extension

An AI-powered Chrome extension that generates relevant comments for LinkedIn posts using OpenRouter API. This extension enhances your LinkedIn engagement by providing contextually appropriate comments that help you connect with your network more effectively.

## Features

- Automatically detects LinkedIn posts while scrolling
- Generates AI-powered comments based on post content
- Multiple tone options (Friendly, Casual, Direct)
- Easy API key configuration through options page
- One-click comment insertion into LinkedIn comment boxes with validation
- Real-time post detection for dynamic LinkedIn feeds
- Secure API key storage and management
- Minimal resource usage and performance optimized

## Table of Contents
- [Features](#features)
- [Installation](#installation)
- [API Key Setup](#api-key-setup)
- [Usage Instructions](#usage-instructions)
- [Troubleshooting](#troubleshooting)
- [Project Structure](#project-structure)
- [Security](#security)
- [Development](#development)
- [License](#license)

## Installation

### Method 1: Manual Installation (Recommended for Development)
1. Clone or download this repository from GitHub
   ```bash
   git clone https://github.com/your-username/ai-linkedin-auto-commenter.git
   cd ai-linkedin-auto-commenter
   ```
2. Open Google Chrome and navigate to `chrome://extensions`
3. Enable "Developer mode" using the toggle switch in the top-right corner
4. Click "Load unpacked" and select the downloaded project directory
5. The extension should now appear in your Chrome extensions and toolbar

### Method 2: Packaged Installation (For Distribution)
1. Download the packaged extension (.zip or .crx file)
2. Extract the archive if needed
3. Open Google Chrome and navigate to `chrome://extensions`
4. Enable "Developer mode" using the toggle switch in the top-right corner
5. Click "Load unpacked" and select the extracted extension folder

## API Key Setup

This extension requires an OpenRouter API key to generate comments. Follow these steps to configure your API key:

1. Visit [OpenRouter.ai](https://openrouter.ai) and create an account
2. Navigate to your account dashboard and generate a new API key
3. Click on the extension icon in the Chrome toolbar
4. Select "Options" or "Configure API Key" from the popup menu
5. Enter your OpenRouter API key in the designated field
6. Click "Save API Key" to store it securely in your browser's local storage
7. The API key is encrypted and stored locally - it's never transmitted to any external server except OpenRouter

**Note:** Your API key is stored securely in chrome.storage.local and is only used to communicate with OpenRouter API. The extension does not log or transmit your API key unnecessarily.

## Usage Instructions

1. Navigate to LinkedIn.com and log into your account
2. Scroll through your feed to find posts you'd like to engage with
3. You'll see a comment generation UI appear below each eligible post (typically within 1 second of detection)
4. Select your preferred tone using the dropdown menu (Friendly, Casual, or Direct)
5. Click the "Generate" button to create an AI-powered comment based on the post content
6. Review the generated comment in the output box
7. Click "Insert" to place the comment in LinkedIn's native comment box
8. Edit or customize the comment as needed before posting
9. Click LinkedIn's "Post" button to publish your comment

### Tone Options Explained
- **Friendly**: Generates warm, approachable comments with positive sentiment
- **Casual**: Creates relaxed, informal comments that sound natural and conversational
- **Direct**: Produces straightforward, professional comments focused on the content

## Troubleshooting

### Common Issues and Solutions

**Issue**: Extension doesn't appear on LinkedIn pages
- Solution: Ensure the extension is enabled in `chrome://extensions`, refresh the LinkedIn page, and check that you're on a supported URL (https://www.linkedin.com/*)

**Issue**: API key keeps resetting or isn't saving
- Solution: Check Chrome's site data settings for the extension, clear browser cache, and re-add the API key

**Issue**: Comments aren't generating or showing error messages
- Solution: Verify your API key is valid and has sufficient credits, check your internet connection, and ensure OpenRouter API is accessible

**Issue**: UI elements not appearing correctly or overlapping
- Solution: Try disabling other LinkedIn-related extensions temporarily, refresh the page, or adjust your browser zoom level

**Issue**: Generated comments seem irrelevant or low-quality
- Solution: Try selecting a different tone option, ensure the post content is substantial enough for context, or try regenerating the comment

**Issue**: Comment insertion not working
- Solution: Make sure you're clicking the correct "Insert" button on the extension UI, verify LinkedIn's comment box is visible and enabled

### Performance Tips
- Disable other Chrome extensions that might interfere with LinkedIn
- Ensure you have a stable internet connection for API calls
- Close unnecessary tabs to free up memory resources
- Update Chrome to the latest version for optimal compatibility

### Support
If you encounter issues not covered above, please check the following:
- Verify the extension has proper permissions in `chrome://extensions`
- Look for error messages in Chrome's Developer Console (F12 → Console tab)
- Ensure your OpenRouter API key has sufficient quota and the proper permissions
- Confirm you're using a supported version of Chrome browser

## Project Structure

```
├── manifest.json           # Extension manifest (Manifest V3)
├── package.json            # NPM configuration and build scripts
├── README.md               # This documentation file
├── .gitignore             # Git ignore rules
├── assets/                # Extension icons and assets
│   ├── icon16.png         # Small extension icon
│   ├── icon48.png         # Medium extension icon
│   └── icon128.png        # Large extension icon
├── src/                   # Source code directory
│   ├── background.js      # Background service worker (handles API calls)
│   ├── content.js         # Content script (injects UI and detects posts)
│   ├── content.css        # Styles for injected UI elements
│   ├── options.html       # Options page HTML structure
│   ├── options.js         # Options page logic (API key management)
│   ├── popup.html         # Extension popup menu HTML
│   └── popup.js           # Extension popup menu logic
└── docs/                  # Documentation files
    └── sprint-artifacts/  # Project planning and tracking documents
```

## Demo Video

A demonstration video is available to showcase the extension's functionality:

- View the [demo video creation guide](docs/demo-creation-guide.md) for instructions on creating your own demonstration
- See the [demo video script](docs/demo-video-script.md) for a detailed walkthrough of features to highlight

The demo video shows:
- Automatic detection of LinkedIn posts while scrolling
- Generation of AI-powered comments based on post content
- Multiple tone options (Friendly, Casual, Direct)
- One-click comment insertion into LinkedIn comment boxes
- All key features working together seamlessly

## Security

This extension prioritizes user security and privacy:
- API keys are stored securely in chrome.storage.local with no plain text storage
- All API communications use HTTPS encryption with OpenRouter
- No user data, LinkedIn post content, or generated comments are stored or logged
- Content is sanitized before sending to the API to prevent injection attacks
- The extension only operates on LinkedIn domains as specified in permissions
- No tracking or analytics are implemented
- No external scripts or resources are loaded from untrusted sources

## Development

This extension follows Chrome Extension Manifest V3 standards and uses modern JavaScript practices without external dependencies for minimal overhead.

### Prerequisites

- Node.js (v16 or higher)
- Google Chrome browser (latest version recommended)
- OpenRouter API key with sufficient credits
- Git for version control (optional)

### Development Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/ai-linkedin-auto-commenter.git
   cd ai-linkedin-auto-commenter
   ```

2. Install development dependencies:
   ```bash
   npm install
   ```

3. Load the extension in Chrome for development:
   - Open Chrome and navigate to `chrome://extensions`
   - Enable "Developer mode" in the top right
   - Click "Load unpacked" and select the project directory
   - Enable extension logging in Chrome for debugging if needed

### Available Scripts

- `npm run zip`: Creates a zip archive for Chrome Web Store distribution
- `npm run lint`: Runs code linter to check for style and syntax issues
- `npm run build`: Builds the extension for production (minification, etc.)
- `npm run dev`: Starts development mode with hot reloading (if configured)
- `npm test`: Runs automated tests (when available)

### Building for Distribution
To create a distributable version of the extension:
1. Run `npm run build` to optimize the extension for production
2. Run `npm run zip` to create a compressed archive suitable for the Chrome Web Store
3. The resulting zip file can be uploaded directly to the Chrome Developer Dashboard

### Architecture Overview
- **Content Script** (`content.js`): Runs in the context of LinkedIn pages, detects posts, injects UI elements, and communicates with background script
- **Background Service Worker** (`background.js`): Handles API communication with OpenRouter, manages API keys, and responds to content script requests
- **Options Page** (`options.html`/`options.js`): Provides UI for API key configuration and extension settings
- **Popup Menu** (`popup.html`/`popup.js`): Quick access to extension settings and status information

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, open an issue first to discuss what you would like to change.

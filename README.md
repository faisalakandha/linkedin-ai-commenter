# AI LinkedIn Auto-Commenter Chrome Extension

An AI-powered Chrome extension that generates relevant comments for LinkedIn posts using OpenRouter API.

## Features

- Automatically detects LinkedIn posts while scrolling
- Generates AI-powered comments based on post content
- Multiple tone options (Friendly, Casual, Direct)
- Easy API key configuration through options page
- One-click comment insertion into LinkedIn comment boxes

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select this directory

## Configuration

1. Click on the extension icon in the Chrome toolbar
2. Select "Configure API Key" from the popup menu
3. Enter your OpenRouter API key in the options page
4. Click "Save API Key" to store it securely

## Usage

1. Navigate to LinkedIn.com
2. Scroll through your feed to find posts
3. You'll see a comment generation UI appear below each post
4. Select your preferred tone and click "Generate"
5. Review the generated comment and click "Insert" to add it to the comment box

## Project Structure

```
├── manifest.json           # Extension manifest (Manifest V3)
├── src/
│   ├── background.js       # Background service worker
│   ├── content.js          # Content script that injects UI
│   ├── content.css         # Styles for injected UI
│   ├── options.html        # Options page HTML
│   ├── options.js          # Options page logic
│   ├── popup.html          # Popup menu HTML
│   └── popup.js            # Popup menu logic
├── assets/                 # Extension icons
└── README.md               # This file
```

## Security

- API keys are stored securely in chrome.storage.local
- No sensitive data is logged or transmitted unnecessarily
- Content is sanitized before sending to the API

## Development

This extension follows Chrome Extension Manifest V3 standards and uses modern JavaScript practices.
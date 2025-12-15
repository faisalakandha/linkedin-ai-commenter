# AI LinkedIn Auto-Commenter Chrome Extension - Technical Architecture

## Overview
This document outlines the technical architecture for the AI LinkedIn Auto-Commenter Chrome Extension, built on Manifest V3.

## System Components

### 1. Content Script
- Responsible for detecting LinkedIn posts on the page
- Monitors dynamic content loading (SPA/infinite scroll)
- Injects UI elements near each post
- Extracts post content for comment generation

### 2. Background Service Worker
- Handles API communication with OpenRouter
- Manages API key retrieval from chrome.storage
- Processes comment generation requests
- Implements rate limiting to prevent abuse

### 3. Options Page
- Provides UI for users to enter and save their OpenRouter API key
- Securely stores API key in chrome.storage.local
- Validates API key format and connectivity

### 4. Popup Interface
- Alternative access point for extension functionality
- Quick access to settings and API key management

## Data Flow

### Comment Generation Process
1. Content script detects LinkedIn post and injects UI
2. User selects tone preference and clicks "Generate"
3. Content script extracts post content and sends to background worker
4. Background worker retrieves API key from chrome.storage
5. Background worker calls OpenRouter API with post content and tone
6. OpenRouter returns generated comment
7. Background worker sends comment back to content script
8. Content script displays comment in output box
9. User can edit comment if desired
10. User clicks "Insert" to populate LinkedIn's comment box

## Technology Stack
- Chrome Extension Manifest V3
- JavaScript/HTML/CSS for frontend components
- OpenRouter API for AI comment generation
- Chrome Storage API for secure API key storage

## Security Considerations
- API keys stored locally using chrome.storage.local
- No logging of API keys or user data
- Secure API communication via HTTPS
- Input sanitization to prevent injection attacks

## Performance Considerations
- Efficient DOM monitoring for SPA support
- Rate limiting to prevent API abuse
- Asynchronous processing to maintain UI responsiveness
- Minimal memory footprint

## Extension Structure
```
ai-linkedin-auto-commenter/
├── manifest.json
├── content-script.js
├── background.js
├── options/
│   ├── options.html
│   └── options.js
├── popup/
│   ├── popup.html
│   └── popup.js
├── styles/
│   └── styles.css
└── assets/
    └── icon.png
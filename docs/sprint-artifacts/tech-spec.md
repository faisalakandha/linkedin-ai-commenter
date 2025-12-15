# AI LinkedIn Auto-Commenter Chrome Extension - Technical Specification

## 1. Introduction

### 1.1 Purpose
This document provides a detailed technical specification for the AI LinkedIn Auto-Commenter Chrome Extension. The extension will generate relevant comments for LinkedIn posts using an LLM via OpenRouter API, while ensuring user privacy and security.

### 1.2 Scope
The extension will operate on LinkedIn.com, detect posts dynamically, generate contextually appropriate comments based on user-selected tones, and allow users to insert these comments into LinkedIn's native comment interface.

### 1.3 References
- Chrome Extension Manifest V3 Documentation
- OpenRouter API Documentation
- LinkedIn Post Structure Analysis
- [Requirements Specification](requirements-spec.md)
- [Technical Architecture](technical-architecture.md)

## 2. System Overview

### 2.1 High-Level Architecture
The extension follows a modular architecture with distinct components communicating via Chrome Extension APIs:

- **Content Script**: Detects LinkedIn posts, injects UI, extracts post content
- **Background Service Worker**: Handles API communication, manages API keys
- **Options Page**: Secure API key management interface
- **Popup Interface**: Quick access to extension settings

### 2.2 User Workflow
1. User installs extension and configures OpenRouter API key via options page
2. On LinkedIn.com, content script detects posts and injects comment generation UI
3. User selects tone preference (Friendly/Casual/Direct) and clicks "Generate"
4. Content script sends post content to background service worker
5. Background worker calls OpenRouter API with post content and tone
6. Generated comment returned to content script and displayed in output box
7. User can edit comment if desired
8. User clicks "Insert" to populate LinkedIn's comment box
9. User manually posts the comment via LinkedIn's native interface

## 3. Detailed Component Specifications

### 3.1 Content Script (`content-script.js`)

#### 3.1.1 Post Detection Module
- Monitors DOM mutations to detect newly loaded LinkedIn posts
- Implements MutationObserver for SPA support
- Identifies post elements using LinkedIn's DOM structure patterns
- Handles infinite scroll scenarios

#### 3.1.2 UI Injection Module
- Dynamically creates comment generation UI for each detected post
- UI includes:
  - Tone selection dropdown (Friendly/Casual/Direct)
  - Generate button
  - Editable comment output box
  - Insert button
- Positions UI consistently near each post's comment section
- Maintains clean integration with LinkedIn's UI

#### 3.1.3 Content Extraction Module
- Extracts post text content while preserving key context
- Handles various LinkedIn post formats (text-only, text+image, articles)
- Sanitizes content to remove HTML tags and special characters
- Ensures extracted content is suitable for LLM input

#### 3.1.4 Communication Module
- Sends post content to background service worker
- Receives generated comments from background worker
- Updates UI with generated comments

### 3.2 Background Service Worker (`background.js`)

#### 3.2.1 API Communication Module
- Interfaces with OpenRouter API for comment generation
- Handles API request/response cycles
- Implements retry logic for failed requests
- Manages API rate limiting to prevent abuse

#### 3.2.2 API Key Management Module
- Retrieves API key from chrome.storage.local
- Validates API key format before use
- Provides error handling for invalid/expired keys

#### 3.2.3 Request Processing Module
- Formats requests for OpenRouter API
- Includes tone preferences in API requests
- Processes API responses and handles errors

### 3.3 Options Page (`options/`)

#### 3.3.1 API Key Management Interface
- Secure form for entering OpenRouter API key
- Validation for API key format
- Test connection functionality
- Clear visual feedback for save/validation status

#### 3.3.2 Settings Module
- Configuration options for extension behavior
- Privacy settings
- Usage statistics (optional)

### 3.4 Popup Interface (`popup/`)

#### 3.4.1 Quick Access Module
- Provides quick access to extension settings
- Shows current API key status
- Links to options page for full configuration

## 4. API Integration Specifications

### 4.1 OpenRouter API Integration

#### 4.1.1 API Endpoint Configuration
- Base URL: https://openrouter.ai/api/v1/chat/completions
- HTTP Method: POST
- Content-Type: application/json

#### 4.1.2 Request Parameters
- `model`: Selected LLM model (to be determined based on cost/performance)
- `messages`: Array containing system and user messages
- `temperature`: Controls randomness (recommended: 0.7)
- `max_tokens`: Maximum tokens in response (recommended: 100-150)

#### 4.1.3 System Message Template
```
"You are a helpful assistant that creates engaging, relevant comments for LinkedIn posts. 
Generate a brief, 1-2 sentence comment that matches the specified tone and responds 
appropriately to the post content."
```

#### 4.1.4 User Message Template
```
"Post Content: {post_content}
Tone: {selected_tone}
Generate a relevant, professional comment for this LinkedIn post:"
```

### 4.2 Error Handling
- Network timeout handling (timeout: 30 seconds)
- API quota exceeded responses
- Invalid API key responses
- Rate limit exceeded responses

## 5. Security and Privacy Specifications

### 5.1 API Key Security
- API keys stored exclusively in chrome.storage.local
- No plain text storage in code or external services
- API key encryption (if supported by Chrome Storage)
- Secure transmission to OpenRouter API via HTTPS

### 5.2 Data Privacy
- No collection or storage of LinkedIn post content
- No logging of user interactions or generated comments
- No tracking of user behavior beyond extension functionality
- No sharing of user data with third parties

### 5.3 Input Sanitization
- Sanitize extracted post content before API submission
- Prevent injection attacks through content filtering
- Validate user inputs in comment output box

### 5.4 Permissions
- Minimum required permissions in manifest.json
- Specific domain access limited to LinkedIn.com
- Storage permission for API key management

## 6. Performance and Scalability

### 6.1 Performance Requirements
- UI injection within 1 second of post detection
- API response time under 10 seconds for comment generation
- Memory usage under 50MB during operation
- No impact on LinkedIn page performance

### 6.2 Rate Limiting
- Implement client-side rate limiting (max 1 request per 5 seconds)
- Queue requests during high-usage periods
- Display appropriate user feedback during rate limiting

### 6.3 Resource Management
- Efficient DOM monitoring to minimize CPU usage
- Cleanup event listeners when tabs are closed
- Optimize content extraction algorithms

## 7. User Experience Specifications

### 7.1 UI/UX Requirements
- Clean, minimal UI that integrates with LinkedIn's design
- Consistent positioning of UI elements near posts
- Clear visual feedback during API requests
- Intuitive workflow for comment generation and insertion

### 7.2 Accessibility
- Keyboard navigation support
- Screen reader compatibility
- Sufficient color contrast
- Proper ARIA labels for UI elements

## 8. Implementation Phases

### Phase 1: Core Functionality
- Basic content script with post detection
- Simple UI injection
- API key storage and retrieval
- Basic comment generation and insertion

### Phase 2: Enhanced Features
- Multiple tone options
- Comment editing capability
- Improved UI/UX
- Error handling and user feedback

### Phase 3: Optimization
- Performance improvements
- Advanced post type support
- Enhanced security measures
- Comprehensive testing

## 9. Testing and Validation

### 9.1 Unit Tests
- Content extraction functionality
- API communication modules
- UI interaction handlers
- Data sanitization procedures

### 9.2 Integration Tests
- End-to-end comment generation workflow
- Cross-browser compatibility
- Different LinkedIn post types
- API error scenarios

### 9.3 User Acceptance Criteria
- Successful comment generation on various post types
- Accurate tone matching
- Secure API key handling
- Minimal performance impact on LinkedIn browsing
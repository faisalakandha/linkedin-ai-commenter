# AI LinkedIn Auto-Commenter Chrome Extension - Implementation Plan

## Project Overview
This document outlines the implementation plan for the AI LinkedIn Auto-Commenter Chrome Extension. The extension generates relevant comments for LinkedIn posts using an LLM via OpenRouter API, while ensuring user privacy and security.

## Implementation Status

### Epic 2: Core Functionality Implementation

#### User Story 2.1: LinkedIn Post Detection
- **Status**: ✅ Complete
- **Implemented**: Content script with MutationObserver and scroll event listeners for SPA and infinite scroll detection
- **Files**: `src/content.js` (lines 41-102)

#### User Story 2.2: OpenRouter API Integration
- **Status**: ✅ Complete
- **Implemented**: Complete API integration with retry logic and rate limiting in background script
- **Files**: `src/background.js` (lines 78-201)

#### User Story 2.3: Comment Generation Logic
- **Status**: ✅ Complete
- **Implemented**: 
  - Content script now communicates with background script for comment generation
  - Background script processes post content and tone to generate relevant comments
  - API calls include proper error handling and retry mechanisms
  - Comments are limited to 1-2 sentences and sound natural
- **Files**: `src/content.js` (lines 374-386), `src/background.js` (lines 78-201)

#### User Story 2.4: Tone Selection Functionality
- **Status**: ✅ Complete
- **Implemented**: Tone selection UI in injected panel with Friendly/Casual/Direct options
- **Files**: `src/content.js` (lines 202-206, 236-237, 88-92 in background.js for tone instructions)

### Epic 3: User Interface Development

#### User Story 3.1: Post UI Injection
- **Status**: ✅ Complete
- **Implemented**: Dynamic UI injection with tone selector, generate button, output box, and insert button
- **Files**: `src/content.js` (lines 179-302)

#### User Story 3.2: Options Page Development
- **Status**: To Do
- **Implementation**: Options page for API key management

#### User Story 3.3: Popup Interface Implementation
- **Status**: To Do
- **Implementation**: Popup interface for quick access to settings

## Technical Architecture

### Content Script (`src/content.js`)
- Handles post detection using MutationObserver and scroll monitoring
- Injects UI elements for each detected post
- Extracts post content for comment generation
- Communicates with background script for API calls
- Inserts generated comments into LinkedIn's comment boxes

### Background Service Worker (`src/background.js`)
- Manages API communication with OpenRouter
- Handles API key storage and retrieval
- Implements retry logic and rate limiting
- Processes comment generation requests from content script

### Data Flow
1. Content script detects LinkedIn post and injects UI
2. User selects tone and clicks "Generate"
3. Content script extracts post content and sends to background with tone
4. Background script calls OpenRouter API with post content and tone instructions
5. Background script returns generated comment to content script
6. Content script displays comment in output box
7. User can edit and insert comment into LinkedIn's comment box

## Implementation Details

### Comment Generation Logic (User Story 2.3)
The implementation for User Story 2.3 includes:

1. **Tone-specific Instructions**: Different instructions for Friendly, Casual, and Direct tones
2. **Contextual Relevance**: Post content is sent to API with clear instructions to base comment on the content
3. **Natural Language**: Prompt includes instruction to "Make it sound natural and human-like, not robotic"
4. **Response Length**: Comments are limited to 1-2 sentences as specified
5. **Error Handling**: Comprehensive error handling with user feedback
6. **Retry Logic**: Implemented in background script to handle API failures gracefully

### API Integration
- Uses OpenRouter API with `openchat/openchat-7b:free` model
- Implements rate limiting to respect API limits
- Includes retry logic with exponential backoff
- Secure API key handling via chrome.storage.local

## Security Considerations
- API keys stored securely in chrome.storage.local
- No API keys in client-side code
- Proper input sanitization (content is sent directly to API)
- HTTPS communication with API endpoints

## Performance Considerations
- Rate limiting implemented to prevent API abuse
- Efficient DOM monitoring to minimize CPU usage
- Cleanup of event listeners when tabs are closed
- Optimized content extraction algorithms

## Testing Approach
- Manual testing of comment generation with different post types and tones
- Error handling verification
- Rate limiting and retry logic validation
- Cross-session persistence of API key

## Files Modified for User Story 2.3
1. `src/content.js` - Updated `generateComment()` method to communicate with background script
2. `src/background.js` - Fixed duplicate function definition and ensured proper API integration
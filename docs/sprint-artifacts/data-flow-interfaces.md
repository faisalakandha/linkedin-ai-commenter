# AI LinkedIn Auto-Commenter Chrome Extension - Data Flow and Interfaces

## 1. Overview

This document details the data flows and interfaces within the AI LinkedIn Auto-Commenter Chrome Extension. It describes how data moves between components, the structure of messages exchanged, and the protocols governing communication between system elements.

## 2. System Data Flows

### 2.1 Primary Data Flow - Comment Generation

The primary data flow occurs when a user requests to generate a comment for a LinkedIn post:

1. Content script detects a LinkedIn post and injects UI
2. User selects tone and clicks "Generate" button
3. Content script extracts post content and sends request to background worker
4. Background worker retrieves API key and calls OpenRouter API
5. OpenRouter returns generated comment
6. Background worker sends comment back to content script
7. Content script displays comment in UI
8. User optionally edits comment
9. User clicks "Insert" to populate LinkedIn's comment box

### 2.2 Secondary Data Flow - API Key Management

The secondary data flow involves setting up and managing the OpenRouter API key:

1. User navigates to options page
2. User enters API key and submits
3. Options page validates key format
4. Options page tests API connectivity
5. Validated key is stored in chrome.storage.local
6. Background worker retrieves key when needed

## 3. Component Interfaces

### 3.1 Content Script Interface

#### 3.1.1 Public Methods
```
injectCommentUI(postElement: Element): void
- Description: Injects the comment generation UI near a LinkedIn post
- Parameters: 
  - postElement: The DOM element representing the LinkedIn post
- Returns: None
- Side effects: Modifies the DOM by adding UI elements

extractPostContent(postElement: Element): string
- Description: Extracts the text content from a LinkedIn post
- Parameters:
  - postElement: The DOM element representing the LinkedIn post
- Returns: String containing the post content
- Side effects: None

sendGenerationRequest(content: string, tone: string): Promise<string>
- Description: Sends a request to generate a comment to the background worker
- Parameters:
  - content: The extracted post content
  - tone: The selected tone (Friendly, Casual, Direct)
- Returns: Promise resolving to the generated comment
- Side effects: Initiates communication with background worker

updateCommentDisplay(comment: string): void
- Description: Updates the UI with the generated comment
- Parameters:
  - comment: The comment text to display
- Returns: None
- Side effects: Updates the DOM with the comment text

insertCommentIntoLinkedIn(comment: string): void
- Description: Inserts the comment into LinkedIn's native comment box
- Parameters:
  - comment: The comment text to insert
- Returns: None
- Side effects: Modifies LinkedIn's comment input field
```

#### 3.1.2 Events
```
onPostDetected(postElement: Element)
- Description: Triggered when a new LinkedIn post is detected
- Payload: The DOM element of the detected post

onGenerationRequested(content: string, tone: string)
- Description: Triggered when user requests comment generation
- Payload: Post content and selected tone

onCommentReceived(comment: string)
- Description: Triggered when comment is received from background worker
- Payload: The generated comment text

onUiInteraction(interactionType: string, data: any)
- Description: Triggered when user interacts with the injected UI
- Payload: Type of interaction and associated data
```

#### 3.1.3 Message Format for Background Communication
```
Request Message:
{
  type: "GENERATE_COMMENT",
  payload: {
    content: string,      // Extracted post content
    tone: string,         // Selected tone (Friendly/Casual/Direct)
    postId: string        // Unique identifier for the post
  },
  timestamp: number       // Unix timestamp
}

Response Message:
{
  type: "COMMENT_GENERATED",
  payload: {
    comment: string,      // Generated comment
    postId: string,       // Matching post ID
    success: boolean,     // Whether generation was successful
    error?: string        // Error message if unsuccessful
  },
  timestamp: number       // Unix timestamp
}
```

### 3.2 Background Service Worker Interface

#### 3.2.1 Public Methods
```
processGenerationRequest(content: string, tone: string, postId: string): Promise<Object>
- Description: Processes a comment generation request
- Parameters:
  - content: The post content to generate comment for
  - tone: The selected tone for the comment
  - postId: Identifier for the requesting post
- Returns: Promise resolving to an object with success status and comment
- Side effects: Makes API call to OpenRouter

getApiKey(): Promise<string>
- Description: Retrieves the stored API key from chrome.storage
- Parameters: None
- Returns: Promise resolving to the API key string
- Side effects: Reads from chrome.storage.local

callOpenRouterAPI(content: string, tone: string): Promise<Object>
- Description: Makes an API call to OpenRouter to generate a comment
- Parameters:
  - content: The post content to generate comment for
  - tone: The selected tone for the comment
- Returns: Promise resolving to API response
- Side effects: Makes HTTP request to OpenRouter API

validateApiKey(key: string): Promise<boolean>
- Description: Validates the format and connectivity of an API key
- Parameters:
  - key: The API key to validate
- Returns: Promise resolving to validation status
- Side effects: Makes test API call to OpenRouter
```

#### 3.2.2 Events
```
onGenerationRequest(content: string, tone: string, postId: string)
- Description: Triggered when receiving a generation request from content script
- Payload: Post content, selected tone, and post ID

onApiKeyRetrieved(key: string)
- Description: Triggered when API key is successfully retrieved
- Payload: The retrieved API key

onApiResponse(response: Object)
- Description: Triggered when API returns a response
- Payload: The API response object

onApiError(error: Error)
- Description: Triggered when API call fails
- Payload: The error object
```

#### 3.2.3 Message Format for Content Script Communication
```
Response Message:
{
  type: "COMMENT_GENERATED",
  payload: {
    comment: string,      // Generated comment
    postId: string,       // Matching post ID
    success: boolean,     // Whether generation was successful
    error?: string        // Error message if unsuccessful
  },
  timestamp: number       // Unix timestamp
}

Error Message:
{
  type: "GENERATION_ERROR",
  payload: {
    postId: string,       // Matching post ID
    error: string,        // Error message
    code: string          // Error code
  },
  timestamp: number       // Unix timestamp
}
```

### 3.3 Options Page Interface

#### 3.3.1 Public Methods
```
saveApiKey(key: string): Promise<boolean>
- Description: Saves the API key to chrome.storage
- Parameters:
  - key: The API key to save
- Returns: Promise resolving to success status
- Side effects: Writes to chrome.storage.local

validateApiKeyFormat(key: string): boolean
- Description: Validates the format of an API key
- Parameters:
  - key: The API key to validate
- Returns: Boolean indicating if format is valid
- Side effects: None

testApiKeyConnectivity(key: string): Promise<boolean>
- Description: Tests if the API key works by making a test call
- Parameters:
  - key: The API key to test
- Returns: Promise resolving to connectivity status
- Side effects: Makes test API call to OpenRouter
```

#### 3.3.2 Message Format for Storage Communication
```
Storage Request:
{
  type: "SAVE_API_KEY",
  payload: {
    key: string           // The API key to store
  },
  timestamp: number       // Unix timestamp
}

Storage Response:
{
  type: "API_KEY_SAVED",
  payload: {
    success: boolean,     // Whether save was successful
    error?: string        // Error message if unsuccessful
  },
  timestamp: number       // Unix timestamp
}
```

### 3.4 Popup Interface

#### 3.4.1 Public Methods
```
getExtensionStatus(): Promise<Object>
- Description: Gets the current status of the extension
- Parameters: None
- Returns: Promise resolving to status object
- Side effects: Reads from chrome.storage

openOptionsPage(): void
- Description: Opens the options page
- Parameters: None
- Returns: None
- Side effects: Navigates to options page
```

## 4. Data Models

### 4.1 Post Content Model
```
interface PostContent {
 id: string;             // Unique identifier for the post
  content: string;        // Extracted text content
  author: string;         // Post author (if available)
  timestamp: string;      // Post timestamp (if available)
  url: string;            // URL of the post
  extractedAt: number;    // Unix timestamp of extraction
}
```

### 4.2 Comment Model
```
interface Comment {
  id: string;             // Unique identifier for the comment
  content: string;        // The comment text
  postId: string;         // Reference to the post it's for
  tone: string;           // The tone used for generation
  generatedAt: number;    // Unix timestamp of generation
  edited: boolean;        // Whether the comment was edited by user
  editedContent?: string; // The edited content if edited is true
}
```

### 4.3 API Key Model
```
interface ApiKey {
  key: string;            // The encrypted API key
  createdAt: number;      // Unix timestamp of creation
  lastUsed: number;       // Unix timestamp of last use
  isValid: boolean;       // Whether the key is still valid
  provider: string;       // API provider (OpenRouter)
}
```

### 4.4 User Preferences Model
```
interface UserPreferences {
  defaultTone: string;        // Default tone for comment generation
  enableNotifications: boolean; // Whether to show notifications
  autoInsert: boolean;        // Whether to auto-insert comments (future feature)
  maxTokens: number;          // Maximum tokens for generated comments
  temperature: number;        // Temperature setting for generation
}
```

## 5. Communication Protocols

### 5.1 Chrome Extension Messaging Protocol

All internal communication uses Chrome's messaging system with the following protocol:

1. Messages are sent using `chrome.runtime.sendMessage()`
2. Messages follow the format defined in the interfaces above
3. Each message has a unique type field to identify its purpose
4. Messages include timestamps for debugging purposes
5. Error handling is implemented for all message exchanges

### 5.2 API Communication Protocol

Communication with OpenRouter API follows these specifications:

```
Endpoint: https://openrouter.ai/api/v1/chat/completions
Method: POST
Headers:
  Authorization: Bearer {apiKey}
  Content-Type: application/json
  User-Agent: ai-linkedin-auto-commenter/{version}

Request Body:
{
  "model": "openchat/openchat-7b:free", // Or configurable model
  "messages": [
    {
      "role": "system",
      "content": "You are a helpful assistant that creates engaging, relevant comments for LinkedIn posts. Generate a brief, 1-2 sentence comment that matches the specified tone and responds appropriately to the post content."
    },
    {
      "role": "user",
      "content": "Post Content: {post_content}\nTone: {selected_tone}\n\nGenerate a relevant, professional comment for this LinkedIn post:"
    }
  ],
  "temperature": 0.7,
  "max_tokens": 100
}
```

### 5.3 Data Transformation Pipeline

The system implements the following data transformation pipeline:

```
LinkedIn Post Content → Content Extraction → Sanitization → API Request → 
→ API Response → Comment Processing → UI Display → User Modification → 
→ LinkedIn Comment Box Insertion
```

Each stage includes validation and error handling to ensure data integrity.

## 6. Data Validation and Sanitization

### 6.1 Input Validation
- Post content is validated for minimum length
- Tone values are validated against allowed options (Friendly, Casual, Direct)
- API keys are validated for proper format before storage
- All user inputs are validated before processing

### 6.2 Sanitization
- Post content is sanitized to remove HTML tags and special characters
- API keys are never logged or exposed in client-side code
- Generated comments are validated for appropriate length and content
- URLs and other sensitive information are handled securely

## 7. Error Handling in Data Flows

### 7.1 Error Types
- API_KEY_INVALID: API key is invalid or expired
- API_RATE_LIMITED: API rate limit exceeded
- NETWORK_ERROR: Network connection issue
- CONTENT_EXTRACTION_FAILED: Unable to extract post content
- COMMENT_GENERATION_FAILED: Failed to generate comment

### 7.2 Error Propagation
Errors are propagated through the system with appropriate error codes and messages:

```
Component Error → Error Handler → Error Message → UI Feedback → User Notification
```

Each component has specific error handling procedures to maintain system stability and provide clear feedback to users.
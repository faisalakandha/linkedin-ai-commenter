# AI LinkedIn Auto-Commenter Chrome Extension - Component Diagram

## 1. System Context Diagram

```
┌─────────────────┐    ┌──────────────────────┐    ┌─────────────────┐
│   LinkedIn      │    │  Chrome Extension    │    │  OpenRouter API │
│   Platform      │◄──►│                      │◄──►│                 │
│                 │    │  (Our Extension)     │    │                 │
└─────────────────┘    └──────────────────────┘    └─────────────────┘
                              ▲
                              │
                       ┌──────────────┐
                       │   User       │
                       │              │
                       └──────────────┘
```

## 2. High-Level Component View

```
┌─────────────────────────────────────────────────────────┐
│                    Chrome Extension                           │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────┐ │
│  │   Content       │  │  Background      │  │   Options       │ │
│  │   Script        │  │  Service Worker  │  │   Page          │ │
│  │                 │  │                  │  │                 │ │
│  │ • Post Detection│  │ • API Comm       │  │ • API Key       │ │
│  │ • UI Injection  │  │ • Key Mgmt       │  │   Management    │ │
│  │ • Content Extr  │  │ • Request Proc   │  │ • Validation    │ │
│  │ • User Interact │  │ • Rate Limiting  │  │ • Connectivity  │ │
│  └─────────────────┘  └──────────────────┘  └─────────────────┘ │
│                              │                                   │
│                              ▼                                   │
│                    ┌──────────────────┐                          │
│                    │  Chrome Storage │                          │
│                    │                  │                          │
│                    │ • API Keys       │                          │
│                    │ • Settings       │                          │
│                    └──────────────────┘                          │
└─────────────────────────────────────────────────┘
```

## 3. Detailed Component Architecture

### 3.1 Content Script Component

```
┌─────────────────────────────────────────────────────────────────┐
│                     Content Script                              │
├─────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────┐ │
│  │ Post Detection │  │  UI Injection    │  │  Communication  │ │
│  │    Module       │  │    Module        │  │    Module       │ │
│  │                 │  │                  │  │                 │ │
│  │ • Mutation      │  │ • Create UI      │  │ • Send Messages │ │
│  │   Observer      │  │   Elements       │  │   to BG Worker  │ │
│  │ • SPA Support   │  │ • Position near  │  │ • Receive       │ │
│  │ • Infinite      │  │   Posts          │  │   Responses     │ │
│  │   Scroll        │  │ • Style w/       │  │ • Update UI     │ │
│  │ • Pattern Recog │  │   LinkedIn       │  │                 │ │
│  └─────────────────┘  └──────────────────┘  └─────────────────┘ │
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────┐  ┌──────────────────┐                      │
│  │ Content         │  │  UI Control      │                      │
│  │  Extraction     │  │    Module        │                      │
│  │    Module       │                  │                      │
│  │                 │  │ • Tone Selection │                      │
│  │ • Text Extract │  │ • Generate Btn   │                      │
│  │ • Sanitize      │  │ • Output Box     │                      │
│  │ • Format for    │  │ • Insert Btn     │                      │
│  │   API           │  │ • Edit Capability│                      │
│  └─────────────────┘  └──────────────────┘                      │
│                                                                 │
└─────────────────────────────────────────────────────────┘
```

### 3.2 Background Service Worker Component

```
┌─────────────────────────────────────────────────┐
│                Background Service Worker                        │
├─────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────┐ │
│  │ API Key Mgmt    │  │  API Comm        │  │  Request        │ │
│  │    Module       │  │    Module        │  │    Processing   │ │
│  │                 │  │                  │  │    Module       │ │
│  │ • Retrieve Key  │  │ • OpenRouter API │ • Format Req    │ │
│  │ • Validate Key  │ • HTTPS Comm     │  │ • Process Resp  │ │
│  │ • Secure Store  │  │ • Retry Logic    │  │ • Error Handl   │ │
│  │ • Format Check  │  │ • Rate Limiting  │ • Queue Mgmt    │ │
│  └─────────────────┘  └──────────────────┘  └─────────────────┘ │
│                              │                                   │
│                              ▼                                   │
│                    ┌──────────────────┐                          │
│                    │  Chrome Storage │                          │
│                    │    Interface     │                          │
│                    │                  │                          │
│                    │ • Get API Key    │                          │
│                    │ • Update Settings│                          │
│                    │ • Secure Access  │                          │
│                    └──────────────────┘                          │
│                                                                 │
└─────────────────────────────────────────────────┘
```

### 3.3 Options Page Component

```
┌─────────────────────────────────────────────────┐
│                    Options Page                                 │
├─────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────┐ │
│  │ API Key Form    │  │  Validation      │  │  Storage        │ │
│  │    Module       │  │    Module        │  │    Module       │ │
│  │                 │  │                  │  │                 │ │
│  │ • Input Field   │  │ • Format Check   │  │ • Save to       │ │
│  │ • Secure Input  │  │ • API Test       │  │   chrome.storag │ │
│ │ • Submit Btn    │  │ • Error Display  │  │ • Retrieve      │ │
│  │ • Clear Btn     │  │ • Success Indic  │  │   Settings      │ │
│  └─────────────────┘  └──────────────────┘  └─────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────┘
```

### 3.4 Popup Interface Component

```
┌─────────────────────────────────────────────────┐
│                    Popup Interface                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────┐ │
│  │ Status Display │  │  Navigation      │  │  Quick Actions  │ │
│  │    Module       │  │    Module        │  │    Module       │ │
│  │                 │  │                  │  │                 │ │
│  │ • API Key Stat  │  │ • Link to Opt.   │  │ • Toggle        │ │
│  │ • Connection    │  │ • Link to Help   │  │   Extension     │ │
│  │ • Version Info  │ • Support Link   │  │ • Quick Setting │ │
│ │ • Usage Stats   │  │                  │  │   Toggles       │ │
│  └─────────────────┘  └──────────────────┘  └─────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────┘
```

## 4. Component Interaction Diagram

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Content       │    │  Background      │    │  OpenRouter API │
│   Script        │◄──►│  Service Worker  │◄──►│                 │
│                 │    │                  │    │                 │
│ • Detects posts │    │ • Manages API    │    │ • Generates     │
│ • Injects UI    │    │   keys           │    │   comments      │
│ • Extracts      │    │ • Calls API      │    │ • Returns       │
│   content       │    │ • Handles req    │    │   responses     │
│ • Handles user  │    │ • Rate limiting  │    │                 │
│   actions       │    │ • Response proc  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                        │
         ▼                        ▼
┌─────────────────┐    ┌──────────────────┐
│   LinkedIn      │    │  Chrome Storage  │
│   Platform      │    │                  │
│                 │    │ • Stores API     │
│ • Provides post │    │   keys securely  │
│   content       │    │ • Stores settgs  │
│ • Receives      │    │ • Secure access  │
│   comments      │    │   only from bg   │
└─────────────────┘    └──────────────────┘
```

## 5. Data Flow Between Components

### 5.1 Main Comment Generation Flow

```
┌─────────────┐    ┌──────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│    User     │    │   Content        │    │  Background      │    │  OpenRouter API │
│             │    │   Script         │    │  Service Worker  │    │                 │
│             │    │                  │    │                 │
│ Click Gen-  │───►│ 1. Extract post  │───►│ 3. Retrieve API  │───►│ 5. Generate     │
│ erate Btn   │    │    content       │    │    key from      │    │    comment      │
└─────────────┘    │                  │    │    storage       │    │                 │
                   │ 2. Send content  │    │ 4. Call Open-    │    │ 6. Return       │
                   │    & tone to     │    │    Router API    │    │    comment      │
                   │    background    │    │                  │    │                 │
                   └──────────────────┘    └──────────────────┘    └─────────────────┘
                           │                        │                       │
                           └────────────────────────┴───────────────────────┘
                                                        │
                                                        ▼
                                           ┌──────────────────┐
                                           │   Content        │
                                           │   Script         │
                                           │                  │
                                           │ 7. Receive &     │
                                           │    display       │
                                           │    comment       │
                                           └──────────────────┘
```

### 5.2 API Key Setup Flow

```
┌─────────────┐    ┌──────────────────┐    ┌──────────────────┐
│    User     │    │   Options        │    │  Chrome Storage  │
│             │    │   Page           │    │                  │
│             │    │                  │
│ Enter API   │───►│ 1. Validate API  │───►│ 3. Store API     │
│ Key         │    │    key format    │    │    key securely  │
└─────────────┘    │                  │    │                 │
                   │ 2. Test API      │    │ 4. Confirm       │
                   │    connectivity  │    │    storage       │
                   └──────────────────┘    └──────────────────┘
```

## 6. Component Interfaces

### 6.1 Content Script Public Interface
```
Methods:
- injectCommentUI(postElement): void
- extractPostContent(postElement): string
- sendGenerationRequest(content, tone): Promise<comment>
- updateCommentDisplay(comment): void

Events:
- onPostDetected(postElement)
- onGenerationRequested(content, tone)
- onCommentReceived(comment)
```

### 6.2 Background Service Worker Public Interface
```
Methods:
- processGenerationRequest(content, tone): Promise<comment>
- getApiKey(): Promise<string>
- callOpenRouterAPI(content, tone): Promise<comment>
- validateApiKey(key): Promise<boolean>

Events:
- onGenerationRequest(content, tone)
- onApiKeyRetrieved(key)
- onApiResponse(comment)
```

### 6.3 Chrome Storage Interface
```
Methods:
- saveApiKey(key): Promise<void>
- getApiKey(): Promise<string>
- saveSettings(settings): Promise<void>
- getSettings(): Promise<object>
```

## 7. Technology Stack Components

```
┌─────────────────────────────────────────────────────────┐
│                    Technology Stack                             │
├─────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────┐ │
│  │   Frontend      │  │  Browser APIs    │  │   External      │ │
│  │   Technologies  │  │                  │  │   Services      │ │
│  │                 │  │ • chrome.runtime │  │                 │ │
│  │ • JavaScript    │  │ • chrome.storage │  │ • OpenRouter    │ │
│  │ • HTML          │  │ • chrome.tabs    │  │   API           │ │
│  │ • CSS           │  │ • chrome.action  │  │                 │ │
│  │ • DOM APIs      │  │ • Messaging      │  │                 │ │
│ └─────────────────┘  └──────────────────┘  └─────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────┘
// Background service worker for AI LinkedIn Auto-Commenter Chrome Extension

console.log('AI LinkedIn Auto-Commenter background service worker loaded');

// Simple XOR-based encryption/decryption for API key storage
function xorEncryptDecrypt(data, key) {
  // Convert string to array of bytes
  const textBytes = new TextEncoder().encode(data);
  const keyBytes = new TextEncoder().encode(key);
  const result = [];

  for (let i = 0; i < textBytes.length; i++) {
    result.push(textBytes[i] ^ keyBytes[i % keyBytes.length]);
  }

  // Convert back to base64 string for storage
  return btoa(String.fromCharCode.apply(null, result));
}

// Runtime message listener - handles communication from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request.action);
  
  switch(request.action) {
    case 'generateComment':
      // Forward the request to the API
      // If an API key is provided in the request, use it (for testing purposes)
      // Otherwise, let generateCommentWithAPI retrieve it from storage
      generateCommentWithAPI(request.postContent, request.tone, request.apiKey)
        .then(response => {
          sendResponse({ success: true, comment: response });
        })
        .catch(error => {
          console.error('Error generating comment:', error);
          sendResponse({ success: false, error: error.message });
        });
      
      // Return true to indicate we will send a response asynchronously
      return true;
      
    case 'saveApiKey':
      saveApiKey(request.apiKey)
        .then(() => {
          sendResponse({ success: true });
        })
        .catch(error => {
          console.error('Error saving API key:', error);
          sendResponse({ success: false, error: error.message });
        });
      
      return true;
      
    case 'getApiKey':
      getApiKey()
        .then(apiKey => {
          sendResponse({ success: true, apiKey: apiKey });
        })
        .catch(error => {
          console.error('Error getting API key:', error);
          sendResponse({ success: false, error: error.message });
        });
      
      return true;
      
    case 'getExtensionStatus':
      // Return detailed extension status information
      getApiKey()
        .then(apiKey => {
          const status = {
            enabled: true, // Extension is loaded and running
            apiKeySet: !!apiKey,
            version: chrome.runtime.getManifest().version,
            lastUpdated: Date.now()
          };
          sendResponse({ success: true, status: status });
        })
        .catch(error => {
          console.error('Error getting extension status:', error);
          sendResponse({ success: false, error: error.message });
        });
      
      return true;
      
    case 'toggleExtension':
      // Toggle extension functionality on/off
      // For now, this is a placeholder - actual implementation would disable content scripts
      chrome.storage.local.get(['extensionEnabled'], (result) => {
        const newState = !result.extensionEnabled; // Toggle current state
        chrome.storage.local.set({ extensionEnabled: newState }, () => {
          sendResponse({ success: true, enabled: newState });
        });
      });
      
      return true;
      
    default:
      console.warn('Unknown action:', request.action);
      sendResponse({ success: false, error: 'Unknown action' });
  }
});

// Install event - runs when the extension is installed or updated
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Extension installed/updated:', details.reason);
  
  if (details.reason === 'install') {
    console.log('Extension installed for the first time');
    // Perform first-time installation tasks if needed
  } else if (details.reason === 'update') {
    console.log('Extension updated');
    // Handle updates if needed
  }
});

// API Configuration
const API_CONFIG = {
  baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
  retryAttempts: 3,
  retryDelay: 1000, // 1 second
  rateLimitDelay: 2000 // 2 seconds between requests to respect rate limits
};

// Track last API call time for rate limiting
let lastApiCallTime = 0;

// Function to generate comment using OpenRouter API with retry logic and rate limiting
async function generateCommentWithAPI(postContent, tone, apiKeyOverride = null) {
  // Get API key from storage or use the override
  let apiKey;
  if (apiKeyOverride) {
    apiKey = apiKeyOverride;
  } else {
    // Get the decrypted API key from storage
    apiKey = await getApiKey();
    if (!apiKey) {
      throw new Error('API key not found. Please set up your API key in the extension options.');
    }
 }
  
  // Validate API key format before making the request
  if (!validateApiKeyFormat(apiKey)) {
    throw new Error('Invalid API key format. Please check your API key in the extension options.');
  }
  
  // Define tone-specific prompt instructions
  const toneInstructions = {
    friendly: "Write a friendly, warm, and encouraging comment that shows genuine interest in the content.",
    casual: "Write a casual, relaxed comment as if you're having a friendly conversation with the poster.",
    direct: "Write a direct, professional comment that focuses on the main points and adds value to the discussion."
 };
  
  // Construct the prompt - limit post content to prevent exceeding API limits
  const truncatedPostContent = postContent.substring(0, 1500); // Limit to 1500 chars
  const prompt = `Based on this LinkedIn post: "${truncatedPostContent}"
  
${toneInstructions[tone]}

Keep the comment to 1-2 sentences. Make it sound natural and human-like, not robotic.`;
  
  // Implement rate limiting - wait if needed
  const now = Date.now();
  const timeSinceLastCall = now - lastApiCallTime;
  if (timeSinceLastCall < API_CONFIG.rateLimitDelay) {
    const delay = API_CONFIG.rateLimitDelay - timeSinceLastCall;
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  
  // Make actual API call to OpenRouter with retry logic
  let lastError;
  for (let attempt = 0; attempt < API_CONFIG.retryAttempts; attempt++) {
    try {
      // Update last call time
      lastApiCallTime = Date.now();
      
      // Add timeout to fetch request to prevent hanging requests
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
      
      const response = await fetch(API_CONFIG.baseUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://www.linkedin.com',
          'X-Title': 'AI LinkedIn Auto-Commenter Extension'
        },
        body: JSON.stringify({
          model: 'google/gemma-7b-it:free', // Using a known free model from OpenRouter
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7 // Add temperature for more consistent results
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // Log more detailed error information
        console.error('API Response Details:', {
          status: response.status,
          statusText: response.statusText,
          url: API_CONFIG.baseUrl
        });
        
        // Try to get error details from response body
        let errorDetails = '';
        try {
          const errorBody = await response.text();
          errorDetails = errorBody;
        } catch (e) {
          errorDetails = `Status ${response.status}: ${response.statusText}`;
        }
        
        throw new Error(`API request failed with status ${response.status}. Details: ${errorDetails}`);
      }

      const data = await response.json();
      
      if (data.choices && data.choices[0] && data.choices[0].message) {
        return data.choices[0].message.content.trim();
      } else {
        throw new Error('Invalid response from API');
      }
    } catch (error) {
      lastError = error;
      console.error(`API call attempt ${attempt + 1} failed:`, error);
      
      // If this wasn't the last attempt, wait before retrying
      if (attempt < API_CONFIG.retryAttempts - 1) {
        await new Promise(resolve => setTimeout(resolve, API_CONFIG.retryDelay * Math.pow(2, attempt))); // Exponential backoff
      }
    }
  }
  
  // If all attempts failed, throw the last error
 throw lastError;
}

// Function to validate API key format
function validateApiKeyFormat(apiKey) {
  // OpenRouter API keys typically start with "sk-" and have a specific format
  // Example: sk-or-v1- followed by alphanumeric characters
  const apiKeyRegex = /^sk-[a-zA-Z0-9-]+$/;
  return apiKeyRegex.test(apiKey);
}

// Function to save API key with encryption
async function saveApiKey(apiKey) {
  try {
    // Validate API key format before saving
    if (!validateApiKeyFormat(apiKey)) {
      throw new Error('Invalid API key format. API keys should start with "sk-" followed by alphanumeric characters.');
    }

    // Encrypt the API key before storing
    const encryptedKey = xorEncryptDecrypt(apiKey, 'linkedin-commenter-secret-key');
    await chrome.storage.local.set({ apiKey: encryptedKey });
    console.log('API key saved successfully with encryption');
  } catch (error) {
    console.error('Error saving API key:', error);
    throw error;
  }
}

// Function to get and decrypt API key
async function getApiKey() {
  try {
    const result = await chrome.storage.local.get(['apiKey']);
    if (result.apiKey) {
      // Decrypt the stored API key
      return xorEncryptDecrypt(atob(result.apiKey), 'linkedin-commenter-secret-key');
    }
    return null;
  } catch (error) {
    console.error('Error getting API key:', error);
    throw error;
  }
}

// Optional: Set up periodic checks or maintenance tasks
if (chrome.alarms) {
  chrome.alarms.onAlarm.addListener((alarm) => {
    console.log('Alarm triggered:', alarm.name);
    // Handle alarms if needed for periodic tasks
  });
}
// Example: Create a daily alarm for maintenance tasks (optional)
/*
if (chrome.alarms) {
  chrome.alarms.create('dailyMaintenance', {
   delayInMinutes: 1, // For testing - would be 1440 for 24 hours
   periodInMinutes: 1440 // Repeat every 24 hours
  });
}
*/

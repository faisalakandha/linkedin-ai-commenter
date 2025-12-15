// Background service worker for AI LinkedIn Auto-Commenter Chrome Extension

console.log('AI LinkedIn Auto-Commenter background service worker loaded');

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

// Runtime message listener - handles communication from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request.action);
  
  switch(request.action) {
    case 'generateComment':
      // Forward the request to the API
      generateCommentWithAPI(request.postContent, request.tone)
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
      
    default:
      console.warn('Unknown action:', request.action);
      sendResponse({ success: false, error: 'Unknown action' });
  }
});

// Function to generate comment using OpenRouter API
async function generateCommentWithAPI(postContent, tone) {
  // Get API key from storage
  const result = await chrome.storage.local.get(['apiKey']);
  
  if (!result.apiKey) {
    throw new Error('API key not found. Please set up your API key in the extension options.');
  }
  
  // Define tone-specific prompt instructions
  const toneInstructions = {
    friendly: "Write a friendly, warm, and encouraging comment that shows genuine interest in the content.",
    casual: "Write a casual, relaxed comment as if you're having a friendly conversation with the poster.",
    direct: "Write a direct, professional comment that focuses on the main points and adds value to the discussion."
 };
  
  // Construct the prompt
  const prompt = `Based on this LinkedIn post: "${postContent}"
  
${toneInstructions[tone]}

Keep the comment to 1-2 sentences. Make it sound natural and human-like, not robotic.`;
  
  // In a real implementation, this would call the OpenRouter API
  // For this basic implementation, we'll simulate the API call
  return new Promise((resolve, reject) => {
    // Simulate network delay
    setTimeout(() => {
      // Return a sample response based on tone
      const sampleComments = {
        friendly: `That's really interesting! Thanks for sharing this insight about ${postContent.substring(0, 20)}... It definitely resonates with current trends in the industry.`,
        casual: `Cool post! I appreciate the perspective on ${postContent.substring(0, 15)}... It aligns well with what I've been seeing lately.`,
        direct: `Excellent points about ${postContent.substring(0, 15)}... This highlights an important aspect that many professionals should consider in their strategic planning.`
      };
      
      // In a real implementation, you would make an actual API call like:
      /*
      fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${result.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'openchat/openchat-7b:free', // Or whatever model you choose
          messages: [{ role: 'user', content: prompt }]
        })
      })
      .then(response => response.json())
      .then(data => {
        if (data.choices && data.choices[0] && data.choices[0].message) {
          resolve(data.choices[0].message.content.trim());
        } else {
          reject(new Error('Invalid response from API'));
        }
      })
      .catch(error => {
        console.error('API call failed:', error);
        reject(error);
      });
      */
      
      // For now, return the sample comment
      resolve(sampleComments[tone] || sampleComments.friendly);
    }, 1500); // Simulate API call delay
  });
}

// Function to save API key
async function saveApiKey(apiKey) {
  try {
    // In a production environment, you might want to encrypt the API key
    await chrome.storage.local.set({ apiKey: apiKey });
    console.log('API key saved successfully');
  } catch (error) {
    console.error('Error saving API key:', error);
    throw error;
  }
}

// Function to get API key
async function getApiKey() {
  try {
    const result = await chrome.storage.local.get(['apiKey']);
    return result.apiKey || null;
  } catch (error) {
    console.error('Error getting API key:', error);
    throw error;
  }
}

// Optional: Set up periodic checks or maintenance tasks
chrome.alarms.onAlarm.addListener((alarm) => {
  console.log('Alarm triggered:', alarm.name);
  // Handle alarms if needed for periodic tasks
});

// Example: Create a daily alarm for maintenance tasks (optional)
/*
chrome.alarms.create('dailyMaintenance', {
 delayInMinutes: 1, // For testing - would be 1440 for 24 hours
 periodInMinutes: 1440 // Repeat every 24 hours
});
*/
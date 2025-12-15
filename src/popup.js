// Popup page JavaScript for AI LinkedIn Auto-Commenter Chrome Extension

document.addEventListener('DOMContentLoaded', async () => {
  const statusDiv = document.getElementById('status');
  
  try {
    // Check if API key is set
    const response = await chrome.runtime.sendMessage({
      action: 'getApiKey'
    });
    
    if (response.success && response.apiKey) {
      statusDiv.textContent = 'API key is configured';
      statusDiv.className = 'status active';
    } else {
      statusDiv.textContent = 'API key not configured';
      statusDiv.className = 'status inactive';
    }
  } catch (error) {
    console.error('Error checking API key status:', error);
    statusDiv.textContent = 'Extension error';
    statusDiv.className = 'status inactive';
  }
});
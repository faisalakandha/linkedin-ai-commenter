// Options page JavaScript for AI LinkedIn Auto-Commenter Chrome Extension

document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('apiKey');
  const saveButton = document.getElementById('saveButton');
  const testButton = document.getElementById('testButton');
  const statusMessage = document.getElementById('statusMessage');
  const optionsForm = document.getElementById('optionsForm');
  const validationIndicator = document.getElementById('validationIndicator');
  
  // Load saved API key when the page loads
  loadSavedApiKey();
  
  // Add real-time validation as user types
  apiKeyInput.addEventListener('input', () => {
    validateAndIndicateApiKey(apiKeyInput.value);
  });
  
  // Save API key when form is submitted
  optionsForm.addEventListener('submit', (e) => {
    e.preventDefault(); // Prevent form from submitting normally
    saveApiKey();
  });
  
  // Test API key when test button is clicked
  testButton.addEventListener('click', () => {
    testApiKey();
  });
  
  // Function to validate API key format
 function validateApiKeyFormat(apiKey) {
    // Support multiple API key formats from different providers:
    // - OpenAI: Starts with "sk-" followed by alphanumeric characters
    // - OpenRouter: Starts with "sk-" followed by alphanumeric characters (e.g., sk-or-v1-...)
    // - Anthropic: Starts with "sk-" followed by alphanumeric characters
    // - Other providers may have different formats
    const apiKeyRegex = /^sk-[a-zA-Z0-9_-]+$/;
    
    // Additional support for other potential API key formats:
    // - Some providers may use different prefixes
    // - Some may have different character sets
    // For maximum compatibility while maintaining basic validation, we'll check for reasonable length and character set
    const generalApiKeyRegex = /^[a-zA-Z0-9._-]{20,}$/; // At least 20 characters for general format, including common delimiters
    
    return apiKeyRegex.test(apiKey) || generalApiKeyRegex.test(apiKey);
  }
  
  // Function to validate and show indicator for API key format
  function validateAndIndicateApiKey(apiKeyValue) {
    if (apiKeyValue.trim() === '') {
      validationIndicator.innerHTML = '';
      return;
    }
    
    if (validateApiKeyFormat(apiKeyValue)) {
      validationIndicator.innerHTML = '✓'; // Green checkmark
      validationIndicator.style.color = '#28a745';
    } else {
      validationIndicator.innerHTML = '✗'; // Red X
      validationIndicator.style.color = '#dc3545';
    }
  }
  
  // Function to load saved API key from storage
  async function loadSavedApiKey() {
    try {
      const result = await chrome.runtime.sendMessage({ action: 'getApiKey' });
      if (result.success && result.apiKey) {
        // We don't display the full API key for security purposes
        apiKeyInput.placeholder = 'API key is already saved (showing masked)';
        apiKeyInput.value = ''; // Don't load the actual key for security
        showStatus('API key is currently saved', 'success');
      } else {
        apiKeyInput.placeholder = 'Enter your OpenRouter API key';
      }
    } catch (error) {
      console.error('Error loading API key:', error);
      showStatus(`Error loading API key: ${error.message}`, 'error');
    }
  }
  
  // Function to save API key to storage
  async function saveApiKey() {
    const apiKey = apiKeyInput.value.trim();
    
    if (!apiKey) {
      showStatus('Please enter an API key', 'error');
      return;
    }
    
    // Validate API key format
    if (!validateApiKeyFormat(apiKey)) {
      showStatus('Invalid API key format. API key must either start with "sk-" followed by alphanumeric characters and underscores/hyphens, or be at least 20 characters of alphanumeric characters, periods, underscores, and hyphens.', 'error');
      return;
    }
    
    // Disable buttons during save
    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';
    
    try {
      console.log('Sending API key to background script for saving, length:', apiKey.length);
      // Send message to background script to save the API key
      const response = await chrome.runtime.sendMessage({
        action: 'saveApiKey',
        apiKey: apiKey
      });
      
      if (response.success) {
        showStatus('API key saved successfully and format validated!', 'success');
        // Clear the input after successful save for security
        apiKeyInput.value = '';
        apiKeyInput.placeholder = 'API key is already saved (showing masked)';
        validationIndicator.innerHTML = '';
      } else {
        throw new Error(response.error || 'Unknown error occurred');
      }
    } catch (error) {
      console.error('Error saving API key:', error);
      showStatus(`Error saving API key: ${error.message}`, 'error');
    } finally {
      // Re-enable buttons after save
      saveButton.disabled = false;
      saveButton.textContent = 'Save API Key';
    }
  }
  
  // Function to test the API key
  async function testApiKey() {
    const apiKey = apiKeyInput.value.trim();
    let testKey = apiKey;
    
    if (!apiKey) {
      // If no key entered, try to get the saved key
      try {
        const result = await chrome.runtime.sendMessage({ action: 'getApiKey' });
        if (result.success && result.apiKey) {
          testKey = result.apiKey;
        } else {
          showStatus('No API key entered or saved to test', 'error');
          return;
        }
      } catch (error) {
        showStatus('No API key entered or saved to test', 'error');
        return;
      }
    }
    
    // Validate the API key format first
    if (!validateApiKeyFormat(testKey)) {
      showStatus('Invalid API key format. API key must either start with "sk-" followed by alphanumeric characters and underscores/hyphens, or be at least 20 characters of alphanumeric characters, periods, underscores, and hyphens.', 'error');
      return;
    }
    
    // Disable buttons during test
    testButton.disabled = true;
    testButton.textContent = 'Testing...';
    saveButton.disabled = true;
    
    try {
      // Try to generate a simple comment to test the API
      const testPostContent = "This is a test post to verify API functionality.";
      const tone = "friendly";
      
      const response = await chrome.runtime.sendMessage({
        action: 'generateComment',
        postContent: testPostContent,
        tone: tone,
        apiKey: testKey // Pass the API key to test specifically
      });
      
      if (response.success) {
        showStatus('API key is working correctly! Test comment generated.', 'success');
      } else {
        throw new Error(response.error || 'API test failed');
      }
    } catch (error) {
      console.error('Error testing API key:', error);
      showStatus(`API test failed: ${error.message}`, 'error');
    } finally {
      // Re-enable buttons after test
      testButton.disabled = false;
      testButton.textContent = 'Test API Key';
      saveButton.disabled = false;
    }
  }
  
  // Function to display status messages
  function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
      setTimeout(() => {
        statusMessage.className = 'status-message';
      }, 5000);
    }
  }
});
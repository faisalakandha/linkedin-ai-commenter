// Options page JavaScript for AI LinkedIn Auto-Commenter Chrome Extension

document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('apiKey');
  const saveButton = document.getElementById('saveButton');
  const testButton = document.getElementById('testButton');
  const statusMessage = document.getElementById('statusMessage');
  const optionsForm = document.getElementById('optionsForm');
  
  // Load saved API key when the page loads
  loadSavedApiKey();
  
  // Save API key when form is submitted
  optionsForm.addEventListener('submit', (e) => {
    e.preventDefault(); // Prevent form from submitting normally
    saveApiKey();
  });
  
  // Test API key when test button is clicked
  testButton.addEventListener('click', () => {
    testApiKey();
  });
  
  // Function to load saved API key from storage
  async function loadSavedApiKey() {
    try {
      const result = await chrome.storage.local.get(['apiKey']);
      if (result.apiKey) {
        apiKeyInput.value = result.apiKey;
        showStatus('API key loaded successfully', 'success');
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
    
    // Disable buttons during save
    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';
    
    try {
      // Send message to background script to save the API key
      const response = await chrome.runtime.sendMessage({
        action: 'saveApiKey',
        apiKey: apiKey
      });
      
      if (response.success) {
        showStatus('API key saved successfully!', 'success');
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
    
    if (!apiKey) {
      showStatus('Please enter an API key to test', 'error');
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
        tone: tone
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
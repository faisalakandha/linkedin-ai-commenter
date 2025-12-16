// Popup page JavaScript for AI LinkedIn Auto-Commenter Chrome Extension

document.addEventListener('DOMContentLoaded', async () => {
  const extensionStatusIndicator = document.getElementById('extension-status-indicator');
  const extensionStatusText = document.getElementById('extension-status-text');
  const apiKeyStatusIndicator = document.getElementById('api-key-status-indicator');
  const apiKeyStatusText = document.getElementById('api-key-status-text');
  const versionInfo = document.getElementById('version-info');
  const quickToggleBtn = document.getElementById('quick-toggle');

  try {
    // Get detailed extension status
    const statusResponse = await chrome.runtime.sendMessage({
      action: 'getExtensionStatus'
    });

    if (statusResponse.success && statusResponse.status) {
      const status = statusResponse.status;
      
      // Update API key status
      if (status.apiKeySet) {
        apiKeyStatusText.textContent = 'Configured';
        apiKeyStatusIndicator.className = 'status-indicator active';
      } else {
        apiKeyStatusText.textContent = 'Not configured';
        apiKeyStatusIndicator.className = 'status-indicator inactive';
      }

      // Update extension status
      extensionStatusText.textContent = status.enabled ? 'Active' : 'Inactive';
      extensionStatusIndicator.className = status.enabled ? 'status-indicator active' : 'status-indicator inactive';

      // Update version info
      versionInfo.textContent = `Version: ${status.version}`;
    } else {
      throw new Error('Could not retrieve extension status');
    }
  } catch (error) {
    console.error('Error checking extension status:', error);
    extensionStatusText.textContent = 'Error';
    extensionStatusIndicator.className = 'status-indicator inactive';
    apiKeyStatusText.textContent = 'Error checking';
    apiKeyStatusIndicator.className = 'status-indicator inactive';
    versionInfo.textContent = 'Version: Error loading';
  }

  // Quick toggle button functionality
  quickToggleBtn?.addEventListener('click', async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'toggleExtension'
      });

      if (response.success) {
        const newStatus = response.enabled ? 'Active' : 'Inactive';
        extensionStatusText.textContent = newStatus;
        extensionStatusIndicator.className = response.enabled ? 'status-indicator active' : 'status-indicator inactive';
        quickToggleBtn.textContent = response.enabled ? 'Disable Extension' : 'Enable Extension';
      } else {
        alert('Failed to toggle extension state.');
      }
    } catch (error) {
      console.error('Error toggling extension:', error);
      alert('Error toggling extension. Please try again.');
    }
  });

  // Get current toggle state to update button text
  try {
    const storage = await chrome.storage.local.get(['extensionEnabled']);
    if (storage.extensionEnabled !== undefined) {
      quickToggleBtn.textContent = storage.extensionEnabled ? 'Disable Extension' : 'Enable Extension';
    }
  } catch (error) {
    console.error('Error getting extension state:', error);
  }
});
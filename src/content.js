// Content script for AI LinkedIn Auto-Commenter Chrome Extension

console.log('AI LinkedIn Auto-Commenter content script loaded');

// Main content script functionality
class LinkedInAutoCommenter {
  constructor() {
    this.apiKey = null;
    this.initialized = false;
    this.setupContentScript();
  }

 setupContentScript() {
    // Check if DOM is already loaded
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initialize();
      });
    } else {
      this.initialize();
    }
  }

  async initialize() {
    console.log('Initializing LinkedIn Auto-Commenter...');
    
    // Load API key from storage
    try {
      const result = await chrome.storage.local.get(['apiKey']);
      this.apiKey = result.apiKey || null;
      this.initialized = true;
      console.log('LinkedIn Auto-Commenter initialized');
      
      // Start monitoring for new posts
      this.startPostMonitoring();
    } catch (error) {
      console.error('Error initializing extension:', error);
    }
  }

  startPostMonitoring() {
    // Observe for new posts added to the page
    const observer = new MutationObserver((mutationsList) => {
      for (const mutation of mutationsList) {
        if (mutation.type === 'childList') {
          // Process newly added nodes
          mutation.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // Check if this node is a LinkedIn post or contains posts
              this.processNewElements(node);
            }
          });
        }
      }
    });

    // Start observing the entire document body
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  processNewElements(element) {
    // Look for LinkedIn post elements
    // Common selectors for LinkedIn posts
    const postSelectors = [
      '[data-id]', // LinkedIn post IDs
      'article[data-id]',
      'div.feed-shared-update-v2',
      'div[data-id]' // General data-id attribute often used for posts
    ];

    // Check the element itself
    for (const selector of postSelectors) {
      if (element.matches && element.matches(selector)) {
        this.injectUI(element);
      }
    }

    // Check child elements
    const postElements = element.querySelectorAll(postSelectors.join(', '));
    postElements.forEach(postElement => {
      this.injectUI(postElement);
    });
  }

  injectUI(postElement) {
    // Skip if UI is already injected
    if (postElement.querySelector('.ai-commenter-ui')) {
      return;
    }

    // Create the UI container
    const uiContainer = document.createElement('div');
    uiContainer.className = 'ai-commenter-ui';
    uiContainer.style.cssText = `
      margin-top: 10px;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      background-color: #f9f9f9;
      font-family: Arial, sans-serif;
      font-size: 14px;
    `;

    // Create the UI HTML
    uiContainer.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px;">
        <select class="tone-selector" style="padding: 5px; border-radius: 3px; border: 1px solid #ccc;">
          <option value="friendly">Friendly</option>
          <option value="casual">Casual</option>
          <option value="direct">Direct</option>
        </select>
        <button class="generate-btn" style="padding: 5px 10px; background-color: #0077b5; color: white; border: none; border-radius: 3px; cursor: pointer;">Generate</button>
        <input type="text" class="comment-output" placeholder="Generated comment will appear here..." style="flex: 1; padding: 5px; border: 1px solid #ccc; border-radius: 3px;" readonly>
        <button class="insert-btn" style="padding: 5px 10px; background-color: #28a745; color: white; border: none; border-radius: 3px; cursor: pointer;" disabled>Insert</button>
      </div>
      <div class="status-message" style="margin-top: 5px; font-size: 12px; color: #666;"></div>
    `;

    // Add event listeners
    const generateBtn = uiContainer.querySelector('.generate-btn');
    const insertBtn = uiContainer.querySelector('.insert-btn');
    const commentOutput = uiContainer.querySelector('.comment-output');
    const toneSelector = uiContainer.querySelector('.tone-selector');
    const statusMessage = uiContainer.querySelector('.status-message');

    generateBtn.addEventListener('click', async () => {
      statusMessage.textContent = 'Generating comment...';
      statusMessage.style.color = '#0077b5';
      
      // Get post content
      const postContent = this.extractPostContent(postElement);
      
      if (!postContent) {
        statusMessage.textContent = 'Could not extract post content';
        statusMessage.style.color = '#dc3545';
        return;
      }

      // Generate comment
      try {
        const tone = toneSelector.value;
        const comment = await this.generateComment(postContent, tone);
        
        if (comment) {
          commentOutput.value = comment;
          insertBtn.disabled = false;
          statusMessage.textContent = 'Comment generated!';
          statusMessage.style.color = '#28a745';
        } else {
          statusMessage.textContent = 'Failed to generate comment';
          statusMessage.style.color = '#dc3545';
        }
      } catch (error) {
        console.error('Error generating comment:', error);
        statusMessage.textContent = 'Error: ' + error.message;
        statusMessage.style.color = '#dc3545';
      }
    });

    insertBtn.addEventListener('click', () => {
      // Find the comment textbox for this post and insert the comment
      const commentBox = this.findCommentBox(postElement);
      if (commentBox) {
        commentBox.focus();
        commentBox.value = commentOutput.value;
        
        // Trigger input event to update React state
        const event = new Event('input', { bubbles: true });
        commentBox.dispatchEvent(event);
        
        statusMessage.textContent = 'Comment inserted!';
        statusMessage.style.color = '#28a745';
      } else {
        statusMessage.textContent = 'Could not find comment box';
        statusMessage.style.color = '#dc3545';
      }
    });

    // Inject the UI into the post
    postElement.appendChild(uiContainer);
 }

  extractPostContent(postElement) {
    // Extract text content from the post
    // This is a simplified approach - in reality, you'd need to handle various LinkedIn post structures
    const textElements = postElement.querySelectorAll('p, span, div');
    let content = '';

    textElements.forEach(el => {
      // Filter out elements that are likely UI controls or metadata
      if (!el.classList.contains('ai-commenter-ui') && 
          !el.closest('.comments-comments-list') &&
          el.textContent.trim().length > 20) { // Arbitrary length to filter out short UI text
        content += ' ' + el.textContent.trim();
      }
    });

    return content.trim().substring(0, 2000); // Limit content length
  }

  findCommentBox(postElement) {
    // Find the comment textbox associated with this post
    // This selector may need adjustment based on LinkedIn's current DOM structure
    return postElement.querySelector('textarea[placeholder*="Comment" i], textarea[aria-label*="Comment" i]');
  }

  async generateComment(postContent, tone) {
    if (!this.apiKey) {
      throw new Error('API key not set. Please configure in extension options.');
    }

    // In a real implementation, this would call the OpenRouter API
    // For now, we'll simulate the API call
    return new Promise((resolve) => {
      setTimeout(() => {
        // Simulated comment generation based on tone
        const comments = {
          friendly: `That's really interesting! Thanks for sharing this ${postContent.substring(0, 20)}...`,
          casual: `Cool post! Love the perspective on ${postContent.substring(0, 15)}...`,
          direct: `Great points about ${postContent.substring(0, 15)}... This resonates with my experience.`
        };
        resolve(comments[tone]);
      }, 1000); // Simulate API delay
    });
  }
}

// Initialize the extension
const commenter = new LinkedInAutoCommenter();

// Export for potential use in other modules
window.LinkedInAutoCommenter = commenter;
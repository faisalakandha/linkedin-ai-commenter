// Content script for AI LinkedIn Auto-Commenter Chrome Extension

console.log('AI LinkedIn Auto-Commenter content script loaded');

// Performance monitoring class to track extension performance
class PerformanceMonitor {
  constructor() {
    this.metrics = {};
    this.startTime = Date.now();
  }

  startTimer(key) {
    this.metrics[key] = this.metrics[key] || { times: [], count: 0, total: 0 };
    this.metrics[key].startTime = performance.now();
  }

  endTimer(key) {
    if (this.metrics[key] && this.metrics[key].startTime) {
      const elapsed = performance.now() - this.metrics[key].startTime;
      this.metrics[key].times.push(elapsed);
      this.metrics[key].total += elapsed;
      this.metrics[key].count++;
      this.metrics[key].startTime = null;
      
      // Keep only last 100 measurements to limit memory usage
      if (this.metrics[key].times.length > 10) {
        this.metrics[key].times.shift();
      }
    }
  }

  getAvgTime(key) {
    if (this.metrics[key] && this.metrics[key].count > 0) {
      return this.metrics[key].total / this.metrics[key].count;
    }
    return 0;
  }

  getMetrics() {
    const results = {};
    for (const [key, data] of Object.entries(this.metrics)) {
      results[key] = {
        avgTime: this.getAvgTime(key),
        count: data.count,
        last10Avg: data.times.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, data.times.length)
      };
    }
    return results;
  }
}

// Main content script functionality
class LinkedInAutoCommenter {
  constructor() {
    this.apiKey = null; // Will be retrieved from background script when needed
    this.initialized = false;
    this.extensionEnabled = true; // Default to enabled
    this.performanceMonitor = new PerformanceMonitor(); // Initialize performance monitor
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
    
    // Check if extension is enabled
    try {
      const result = await chrome.storage.local.get(['extensionEnabled']);
      this.extensionEnabled = result.extensionEnabled !== false; // Default to true if not set
    } catch (error) {
      console.error('Error checking extension enabled status:', error);
      this.extensionEnabled = true; // Default to enabled if there's an error
    }

    if (!this.extensionEnabled) {
      console.log('Extension is disabled, not initializing post monitoring.');
      return;
    }
    
    // Initialize without loading API key (background script handles this)
    this.initialized = true;
    console.log('LinkedIn Auto-Commenter initialized');
    
    // Start monitoring for new posts
    this.startPostMonitoring();
    
    // Listen for changes to extension enabled status
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'local' && changes.extensionEnabled) {
        this.extensionEnabled = changes.extensionEnabled.newValue;
        if (!this.extensionEnabled) {
          console.log('Extension disabled, stopping post monitoring.');
          // Optionally remove existing UI elements when disabled
          this.cleanupUI();
        } else {
          console.log('Extension enabled, resuming post monitoring.');
        }
      }
    });
  }

  startPostMonitoring() {
    // More comprehensive monitoring for SPA and infinite scroll
    // Use both MutationObserver and additional events for better detection
    
    // Primary MutationObserver for DOM changes
    const observer = new MutationObserver((mutationsList) => {
      // Batch process mutations to reduce function calls
      let hasNewPosts = false;
      
      for (const mutation of mutationsList) {
        if (mutation.type === 'childList') {
          // Process newly added nodes
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // Check if this node is a LinkedIn post or contains posts
              this.processNewElements(node);
              hasNewPosts = true;
              
              // Also check for nested elements that might be posts (limit depth to avoid performance issues)
              const nestedElements = node.querySelectorAll && node.querySelectorAll('*') || [];
              // Limit processing to first 50 elements to prevent performance degradation
              for (let i = 0; i < Math.min(nestedElements.length, 50); i++) {
                this.processNewElements(nestedElements[i]);
              }
            }
          }
        }
        // Also watch for attribute changes that might indicate post loading
        else if (mutation.type === 'attributes') {
          if (mutation.target.nodeType === Node.ELEMENT_NODE) {
            this.processNewElements(mutation.target);
            hasNewPosts = true;
          }
        }
      }
      
      // Only scan for new posts if we detected potential changes
      if (hasNewPosts) {
        // Use requestAnimationFrame to batch DOM operations
        requestAnimationFrame(() => {
          this.scanForNewPosts();
        });
      }
    });

    // Start observing the entire document body with broader options
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,  // Watch for attribute changes
      attributeFilter: ['class', 'id', 'data-id', 'data-testid']  // Focus on relevant attributes
    });
    
    // Additional event listeners for SPA behavior
    // Listen for scroll events which often trigger content loading
    let scrollTimeout;
    window.addEventListener('scroll', () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        // After scrolling stops, scan for new posts that may have loaded
        this.scanForNewPosts();
      }, 500); // Debounce to avoid excessive scanning
    }, { passive: true });
    
    // Listen for custom events that LinkedIn might emit
    document.addEventListener('load', () => {
      setTimeout(() => {
        this.scanForNewPosts();
      }, 1000);
    });
    
    // Periodic scanning as a backup mechanism (reduced frequency to improve performance)
    setInterval(() => {
      this.scanForNewPosts();
    }, 5000); // Scan every 5 seconds instead of 3 to reduce resource usage
  }
  
  // Method to scan for new posts in the current viewport
  scanForNewPosts() {
    // Check if extension is enabled before scanning
    if (!this.extensionEnabled) {
      return;
    }

    // Selectors for posts that might have loaded without DOM mutations
    const postSelectors = [
      'div.feed-shared-update-v2:not(.ai-commenter-processed)',
      'div[data-id]:not(.ai-commenter-processed)',
      'article[data-id]:not(.ai-commenter-processed)',
      '[data-id*="activity"]:not(.ai-commenter-processed)',
      '[data-testid="post"]:not(.ai-commenter-processed)'
    ];
    
    // Limit the number of posts to process at once to prevent performance issues
    const unprocessedPosts = Array.from(document.querySelectorAll(postSelectors.join(', '))).slice(0, 15); // Process max 15 at a time
    
    for (const postElement of unprocessedPosts) {
      if (this.isValidPost(postElement)) {
        this.injectUI(postElement);
        postElement.classList.add('ai-commenter-processed'); // Mark as processed
      }
    }
    
    console.log(`Scanned and found ${unprocessedPosts.length} potential new posts`);
  }

  processNewElements(element) {
    // Early exit if extension is disabled
    if (!this.extensionEnabled) {
      return;
    }

    // Start performance monitoring
    this.performanceMonitor.startTimer('processNewElements');

    // Enhanced LinkedIn post detection with multiple selectors
    // Updated selectors based on current LinkedIn DOM structure
    const postSelectors = [
      'div.feed-shared-update-v2', // Main LinkedIn post container
      'div[data-id][id^="urn:li:activity"]', // Posts with activity URN
      'div[data-id][id^="urn:li:share:"]', // Share posts
      'div[data-id][id^="urn:li:ugcPost:"]', // UGC posts
      'article[data-id]', // Article-style posts
      '[data-id*="activity"]', // Activity-based posts
      '[data-id*="share"]', // Share-based posts
      'div[data-overlay-container="true"]', // Alternative post containers
      '.feed-shared-actor__container', // Actor container that may contain posts
      '[data-test-id="feed-shared-text-entity"]', // Text entity containers
      'div[data-testid="post"]' // Posts with post test ID
    ];

    // Check the element itself
    for (const selector of postSelectors) {
      if (element.matches && element.matches(selector)) {
        // Verify this is actually a post by checking for content
        if (this.isValidPost(element) && !element.classList.contains('ai-commenter-processed')) {
          this.injectUI(element);
          element.classList.add('ai-commenter-processed'); // Mark as processed when injecting UI
          console.log('Injected UI into post element:', element);
        }
        // Break early if element matched a post selector to avoid duplicate processing
        break;
      }
    }

    // Check child elements - only if the element itself is not a post
    if (!element.matches(postSelectors.join(', '))) {
      // Limit the number of elements to process to prevent performance issues
      const postElements = Array.from(element.querySelectorAll(postSelectors.join(', '))).slice(0, 20); // Limit to first 20 matches
      
      for (const postElement of postElements) {
        // Verify this is actually a post by checking for content and hasn't been processed yet
        if (this.isValidPost(postElement) && !postElement.classList.contains('ai-commenter-processed')) {
          this.injectUI(postElement);
          postElement.classList.add('ai-commenter-processed'); // Mark as processed when injecting UI
          console.log('Injected UI into child post element:', postElement);
        }
      }
    }

    // End performance monitoring
    this.performanceMonitor.endTimer('processNewElements');
  }

  // Helper function to validate if an element is actually a LinkedIn post
  isValidPost(element) {
    // Check if element has content that indicates it's a real post
    const textContent = element.textContent || '';
    const hasContent = textContent.trim().length > 15; // Reduced threshold for better detection
    
    // Check for common post-related classes or attributes
    const hasPostIndicators = element.querySelector('p, span, div[dir="auto"], .feed-shared-text, .update-components-text');
    
    // Avoid injecting into comment sections or reply areas
    const isCommentSection = element.classList.contains('comments-comments-list') ||
                            element.closest('.comments-comments-list') ||
                            element.classList.contains('comment') ||
                            element.closest('[data-test-id*="comment"]');
                            
    return hasContent && hasPostIndicators && !isCommentSection;
  }

  injectUI(postElement) {
    // Skip if UI is already injected
    if (postElement.querySelector('.ai-commenter-ui')) {
      return;
    }

    // Create the UI container
    const uiContainer = document.createElement('div');
    uiContainer.className = 'ai-commenter-ui ai-commenter-processed'; // Mark as processed

    // Create the UI HTML
    uiContainer.innerHTML = `
      <div class="ai-commenter-controls">
        <select class="tone-selector" title="Select comment tone">
          <option value="friendly">Friendly</option>
          <option value="casual">Casual</option>
          <option value="direct">Direct</option>
        </select>
        <button class="generate-btn" title="Generate AI comment">Generate</button>
        <input type="text" class="comment-output" placeholder="Generated comment will appear here..." readonly title="Generated comment preview">
        <button class="insert-btn" disabled title="Insert comment into LinkedIn">Insert</button>
      </div>
      <div class="status-message"></div>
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
      
      // Check if extension is enabled before proceeding
      if (!this.extensionEnabled) {
        statusMessage.textContent = 'Extension is disabled';
        statusMessage.style.color = '#dc3545';
        return;
      }
      
      // Check if API key is available
      if (!this.apiKey) {
        try {
          // Try to get API key from background script
          const response = await chrome.runtime.sendMessage({ action: 'getApiKey' });
          if (response.success && response.apiKey) {
            console.log('Content script received API key, length:', response.apiKey.length);
            this.apiKey = response.apiKey;
          } else {
            statusMessage.textContent = 'API key not configured. Visit extension options.';
            statusMessage.style.color = '#dc3545';
            return;
          }
        } catch (error) {
          console.error('Error getting API key:', error);
          statusMessage.textContent = 'Error: Cannot access API key';
          statusMessage.style.color = '#dc3545';
          return;
        }
      }
      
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
        console.log('About to generate comment with tone:', tone);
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
        // Check if it's a communication error with the background script
        if (error.message.includes('Extension context invalidated') || error.message.includes('Could not establish connection')) {
          statusMessage.textContent = 'Extension error. Please refresh the page.';
        } else {
          statusMessage.textContent = 'Error: ' + error.message;
        }
        statusMessage.style.color = '#dc3545';
      }
    });

    // UPDATED INSERT BUTTON EVENT LISTENER
    insertBtn.addEventListener('click', async () => {
      statusMessage.textContent = 'Finding comment box...';
      statusMessage.style.color = '#0077b5';
      
      try {
        // First, try to open the comment section if it's not already open
        const commentBox = await this.findOrOpenCommentBox(postElement, statusMessage);
        
        if (commentBox) {
          statusMessage.textContent = 'Inserting comment...';
          statusMessage.style.color = '#0077b5';
          
          // Insert the comment using multiple techniques
          const success = await this.insertCommentText(commentBox, commentOutput.value);
          
          if (success) {
            statusMessage.textContent = 'Comment inserted successfully! ✓';
            statusMessage.style.color = '#28a745';
            
            // Focus and position cursor at end
            setTimeout(() => {
              commentBox.focus();
              const textLength = (commentBox.value || commentBox.textContent || '').length;
              if (commentBox.setSelectionRange) {
                commentBox.setSelectionRange(textLength, textLength);
              }
            }, 100);
          } else {
            statusMessage.textContent = 'Comment inserted, but please verify';
            statusMessage.style.color = '#ffc107';
          }
        } else {
          statusMessage.textContent = 'Could not find or open comment section. Try clicking "Comment" first.';
          statusMessage.style.color = '#dc3545';
        }
      } catch (error) {
        console.error('Error inserting comment:', error);
        statusMessage.textContent = 'Error: ' + error.message;
        statusMessage.style.color = '#dc3545';
      }
    });

    // Enhanced UI injection - try multiple positions to ensure visibility
    this.attemptToInjectUI(postElement, uiContainer);
    
    // Add a small delay to ensure proper rendering after injection
    setTimeout(() => {
      // Ensure the UI element is visible and properly positioned
      if (uiContainer.offsetParent === null) {
        // If not visible, try appending to the post element as fallback
        postElement.appendChild(uiContainer);
      }
    }, 100);
  }
  
  // Attempt to inject UI in the best possible position
  attemptToInjectUI(postElement, uiContainer) {
    // Try to find the ideal location to inject the UI
    // Priority order: after post content, before comment section, at the end of post
    
    // Position the UI container with consistent styling
    uiContainer.style.marginTop = '8px';
    uiContainer.style.marginBottom = '8px';
    uiContainer.style.display = 'block';
    
    // First, try to find a specific location within the post
    const primaryTargets = [
      // Target the social actions area which is typically below posts
      '.feed-shared-social-actions',
      '[data-control-name="app-aware-fold-card-footer"]',
      '.social-details-first-shareable-entity',
      '.comments-comment-item',
      // More specific LinkedIn selectors
      '.feed-shared-update-v2__footer',
      '.social-actions',
      '.article-actions',
      '.post-meta-actions'
    ];
    
    // Look for primary targets within the post
    for (const selector of primaryTargets) {
      const target = postElement.querySelector(selector);
      if (target && target.parentNode) {
        // Insert before the social actions or comment area
        target.parentNode.insertBefore(uiContainer, target);
        this.ensureVisibility(uiContainer);
        return; // Successfully injected
      }
    }
    
    // Secondary targets - look for common LinkedIn post containers
    const secondaryTargets = [
      // Container that usually holds the post content
      '.feed-shared-update-v2__container',
      '.feed-shared-update-v2__content',
      '.update-components-actor__container',
      '.share-container',
      // Additional containers that might hold the UI
      '.update-content',
      '.post-content',
      '.article-body'
    ];
    
    for (const selector of secondaryTargets) {
      const target = postElement.querySelector(selector);
      if (target) {
        // Append to the content container
        target.appendChild(uiContainer);
        this.ensureVisibility(uiContainer);
        return; // Successfully injected
      }
    }
    
    // Tertiary targets: look for comment sections that might be part of this post
    const commentSelectors = [
      '[data-test-id*="comment"]',
      '.comments-comments-list',
      '.comments-container',
      '.comment-area'
    ];
    
    for (const selector of commentSelectors) {
      const commentSection = postElement.querySelector(selector);
      if (commentSection && commentSection.parentNode) {
        // Insert before the comment section
        commentSection.parentNode.insertBefore(uiContainer, commentSection);
        this.ensureVisibility(uiContainer);
        return; // Successfully injected
      }
    }
    
    // Fallback: append to the main post element if no specific location found
    postElement.appendChild(uiContainer);
    this.ensureVisibility(uiContainer);
  }

  // Helper function to ensure the UI element is visible and properly positioned
  ensureVisibility(uiElement) {
    // Check if the element is visible in the DOM
    if (uiElement.offsetParent === null) {
      // If not visible, adjust styles to make it visible
      uiElement.style.display = 'block';
      uiElement.style.visibility = 'visible';
      
      // Make sure it has proper positioning
      uiElement.style.clear = 'both';
      uiElement.style.width = '100%';
      uiElement.style.maxWidth = '500px'; // Ensure it's visible and appropriately sized
    }
  }

  extractPostContent(postElement) {
    // Extract text content from the post with improved filtering for LinkedIn structures
    let content = '';

    // More specific selectors for LinkedIn post content
    const contentSelectors = [
      '.feed-shared-update-v2__commentary .update-components-text',
      '.feed-shared-update-v2__description .update-components-text',
      '.update-components-text',
      '.feed-shared-text',
      'p[dir="auto"]',
      'span[dir="auto"]',
      'div[dir="auto"]',
      '.article-content', // For article posts
      '.share-article-content', // For shared articles
      '.feed-shared-actor__description', // For post descriptions
      '[data-test-id="feed-shared-text-entity"]', // For text entities
      '.feed-shared-update-v2__content-wrapper', // For post content wrapper
      '.feed-shared-update-v2__content', // For post content
      'p', 'span', 'div' // General fallback selectors
    ];

    // Try each selector in order of specificity
    for (const selector of contentSelectors) {
      const elements = postElement.querySelectorAll(selector);
      // Limit the number of elements processed to prevent performance issues
      const limitedElements = Array.from(elements).slice(0, 10); // Limit to first 10 matches per selector
      
      for (const el of limitedElements) {
        // Filter out elements that are likely UI controls, metadata, or already processed
        if (!el.classList.contains('ai-commenter-ui') &&
            !el.closest('.comments-comments-list') &&
            !el.closest('.social-details-social-counts') && // Like/comment counts
            !el.closest('.feed-shared-social-actions') && // Social action buttons
            !el.closest('.share-linkedin-overlay') && // Share overlays
            !el.classList.contains('feed-shared-actor__description') // Avoid duplicate descriptions
        ) {
          const text = el.textContent.trim();
          // Only add content that has meaningful length
          if (text.length > 20 && !content.includes(text)) {
            content += ' ' + text;
            // Stop if we've collected enough content
            if (content.length > 1000) break;
          }
        }
        // Stop if we've collected enough content
        if (content.length > 1000) break;
      }
      // Stop if we've collected enough content
      if (content.length > 1000) break;
    }

    // Fallback: if no specific content found, try general approach
    if (content.trim().length <= 20) {
      const textElements = postElement.querySelectorAll('p, span, div');
      // Limit elements to process for fallback
      const limitedTextElements = Array.from(textElements).slice(0, 15);
      
      for (const el of limitedTextElements) {
        // Filter out elements that are likely UI controls or metadata
        if (!el.classList.contains('ai-commenter-ui') &&
            !el.closest('.comments-comments-list') &&
            !el.closest('.social-details-social-counts') &&
            !el.closest('.feed-shared-social-actions') &&
            el.textContent.trim().length > 20) {
          const text = el.textContent.trim();
          if (!content.includes(text)) {
            content += ' ' + text;
          }
          // Stop if we've collected enough content
          if (content.length > 500) break;
        }
        // Stop if we've collected enough content
        if (content.length > 500) break;
      }
    }

    return content.trim().substring(0, 2000); // Limit content length
  }

  /**
   * NEW METHOD: Find or open the comment box for a post
   * This method will first look for an existing comment box,
   * and if not found, will try to click the "Comment" button to open it
   */
  async findOrOpenCommentBox(postElement, statusMessage) {
    console.log('=== Starting findOrOpenCommentBox ===');
    console.log('Post element:', postElement);
    
    // Step 1: Check if comment box already exists
    let commentBox = this.findExistingCommentBox(postElement);
    if (commentBox) {
      console.log('✓ Found existing comment box immediately');
      return commentBox;
    }
    
    // Step 2: Try to find and click the "Comment" button
    statusMessage.textContent = 'Looking for Comment button...';
    const commentButton = this.findCommentButton(postElement);
    
    if (commentButton) {
      console.log('✓ Found comment button, attempting to click...');
      statusMessage.textContent = 'Opening comment section...';
      
      // Try multiple click methods
      try {
        // Method 1: Direct click
        commentButton.click();
        console.log('Clicked button (method 1: direct click)');
      } catch (e) {
        console.log('Direct click failed, trying alternative methods');
      }
      
      // Method 2: Dispatch click event
      try {
        const clickEvent = new MouseEvent('click', {
          view: window,
          bubbles: true,
          cancelable: true
        });
        commentButton.dispatchEvent(clickEvent);
        console.log('Clicked button (method 2: MouseEvent)');
      } catch (e) {
        console.log('MouseEvent click failed');
      }
      
      // Method 3: Focus and then click
      try {
        commentButton.focus();
        await this.sleep(100);
        commentButton.click();
        console.log('Clicked button (method 3: focus + click)');
      } catch (e) {
        console.log('Focus + click failed');
      }
      
      // Wait for comment box to appear with multiple retry attempts
      console.log('Waiting for comment box to appear...');
      for (let attempt = 0; attempt < 10; attempt++) {
        await this.sleep(400); // Increased wait time to 400ms
        
        commentBox = this.findExistingCommentBox(postElement);
        if (commentBox) {
          console.log(`✓ Comment box appeared after ${attempt + 1} attempts (${(attempt + 1) * 400}ms)`);
          statusMessage.textContent = 'Comment box found!';
          // Wait a bit more to ensure it's fully rendered and interactive
          await this.sleep(300);
          return commentBox;
        }
        
        console.log(`Attempt ${attempt + 1}/10: Comment box not found yet...`);
      }
      
      console.log('✗ Comment box did not appear after clicking button and waiting');
    } else {
      console.log('✗ Could not find comment button');
      statusMessage.textContent = 'Comment button not found...';
    }
    
    // Step 3: Maybe the comment box exists but we couldn't find it
    // Try scrolling the post into view and searching again
    console.log('Attempting to scroll post into view...');
    postElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await this.sleep(500);
    
    commentBox = this.findExistingCommentBox(postElement);
    if (commentBox) {
      console.log('✓ Found comment box after scrolling');
      return commentBox;
    }
    
    // Step 4: Last resort - look for any nearby comment box
    console.log('Last resort: searching for nearby comment box...');
    const nearbyBox = this.findNearbyCommentBox(postElement);
    if (nearbyBox) {
      console.log('✓ Found nearby comment box');
      return nearbyBox;
    }
    
    console.log('✗ All methods failed to find or open comment box');
    return null;
  }

  /**
   * NEW METHOD: Find the "Comment" button for a post
   */
  findCommentButton(postElement) {
    console.log('Searching for comment button in post...');
    
    const buttonSelectors = [
      // LinkedIn's comment button selectors - most specific first
      'button[aria-label*="Comment" i]',
      'button[data-control-name*="comment"]',
      '[role="button"][aria-label*="Comment" i]',
      '.social-actions-button[aria-label*="Comment" i]',
      '.comment-button',
      'button.react-button__trigger[aria-label*="Comment"]',
      'button[data-test-modal-id*="comment"]',
      'button.social-actions-button--comment',
      '.feed-shared-social-action-bar button[aria-label*="Comment"]',
      '[data-control-name="like_comment_toggle"] button',
      // Add more generic selectors
      'button.social-details-social-counts__reactions',
      'button[type="button"]',
      'button',
      '[role="button"]',
      'span[role="button"]',
      'div[role="button"]',
    ];
    
    // First try: search within post element
    for (const selector of buttonSelectors) {
      try {
        const buttons = postElement.querySelectorAll(selector);
        console.log(`Found ${buttons.length} buttons matching selector: ${selector}`);
        
        for (const button of buttons) {
          const text = (button.textContent || '').toLowerCase().trim();
          const ariaLabel = (button.getAttribute('aria-label') || '').toLowerCase();
          const title = (button.getAttribute('title') || '').toLowerCase();
          const dataControlName = (button.getAttribute('data-control-name') || '').toLowerCase();
          
          console.log(`Checking button - text: "${text.substring(0, 30)}", aria: "${ariaLabel}", title: "${title}"`);
          
          // Check if this button is related to commenting
          if (text.includes('comment') || 
              ariaLabel.includes('comment') || 
              title.includes('comment') ||
              dataControlName.includes('comment') ||
              // Also check for common comment icon patterns
              text.match(/^\d+\s*comment/i) || // "5 comments"
              button.querySelector('svg') && text === 'comment') {
            
            // Make sure it's visible and not disabled
            if (button.offsetParent !== null && !button.disabled) {
              console.log('✓ Found valid comment button!', button);
              return button;
            } else {
              console.log('✗ Button found but not visible/enabled');
            }
          }
        }
      } catch (e) {
        console.warn('Error with selector:', selector, e);
      }
    }
    
    // Second try: look in social action bars specifically
    const socialActionBars = postElement.querySelectorAll(
      '.feed-shared-social-action-bar, .social-actions, .feed-shared-social-actions, [data-test-id="social-actions"]'
    );
    
    console.log(`Found ${socialActionBars.length} social action bars`);
    
    for (const bar of socialActionBars) {
      const allButtons = bar.querySelectorAll('button, [role="button"]');
      console.log(`Checking ${allButtons.length} buttons in social action bar`);
      
      for (const button of allButtons) {
        const text = (button.textContent || '').toLowerCase().trim();
        const ariaLabel = (button.getAttribute('aria-label') || '').toLowerCase();
        
        // More lenient matching
        if (text.includes('comment') || ariaLabel.includes('comment')) {
          if (button.offsetParent !== null && !button.disabled) {
            console.log('✓ Found comment button in social action bar!', button);
            return button;
          }
        }
      }
    }
    
    // Third try: find buttons with comment icons (SVG-based detection)
    const allButtons = postElement.querySelectorAll('button, [role="button"]');
    console.log(`Final attempt: checking ${allButtons.length} total buttons for comment indicators`);
    
    for (const button of allButtons) {
      // Check if button has SVG that might be a comment icon
      const svg = button.querySelector('svg');
      if (svg) {
        const svgClass = svg.getAttribute('class') || '';
        const svgDataIcon = svg.getAttribute('data-icon') || '';
        const useHref = button.querySelector('use')?.getAttribute('href') || '';
        
        if (svgClass.includes('comment') || 
            svgDataIcon.includes('comment') || 
            useHref.includes('comment')) {
          if (button.offsetParent !== null && !button.disabled) {
            console.log('✓ Found comment button via SVG detection!', button);
            return button;
          }
        }
      }
    }
    
    console.log('✗ Could not find comment button after exhaustive search');
    return null;
  }

  /**
   * NEW METHOD: Find an existing comment box within or near the post
   */
  findExistingCommentBox(postElement) {
    console.log('Searching for existing comment box...');
    
    const selectors = [
      // Textarea selectors - most common
      'textarea[placeholder*="comment" i]',
      'textarea[placeholder*="Add a comment" i]',
      'textarea[aria-label*="comment" i]',
      'textarea[name*="comment"]',
      'textarea.comments-comment-texteditor',
      'textarea',
      
      // Content-editable selectors
      'div[contenteditable="true"][role="textbox"]',
      'div[contenteditable="true"][data-placeholder*="comment" i]',
      'div[contenteditable="true"][aria-label*="comment" i]',
      '[contenteditable="true"].ql-editor',
      'div[contenteditable="true"]',
      
      // LinkedIn-specific selectors
      '.comments-comment-box__form textarea',
      '.comments-comment-box textarea',
      '.comments-comment-texteditor',
      '[data-testid*="comment"] textarea',
      '[data-testid*="comment"] [contenteditable="true"]',
      '.comments-comment-box__form div[contenteditable="true"]',
      
      // Generic fallback
      'textarea[role="textbox"]',
      'div[role="textbox"][contenteditable="true"]',
      'div[role="textbox"]',
    ];
    
    // Search within the post element and its nearby siblings
    const searchRoots = [
      postElement,
      postElement.parentElement,
      postElement.parentElement?.parentElement,
      postElement.closest('.feed-shared-update-v2'),
      postElement.closest('[data-id]'),
    ].filter(Boolean);
    
    console.log(`Searching in ${searchRoots.length} root elements`);
    
    for (const root of searchRoots) {
      for (const selector of selectors) {
        try {
          const elements = root.querySelectorAll(selector);
          
          if (elements.length > 0) {
            console.log(`Found ${elements.length} elements matching: ${selector}`);
          }
          
          for (const element of elements) {
            // Log details about each element found
            const tag = element.tagName.toLowerCase();
            const placeholder = element.getAttribute('placeholder') || '';
            const ariaLabel = element.getAttribute('aria-label') || '';
            
            console.log(`Checking element: ${tag}, placeholder: "${placeholder}", aria: "${ariaLabel}"`);
            
            if (this.isValidCommentBox(element)) {
              // Additional check: make sure this isn't too far from our post
              const distance = this.getVerticalDistance(postElement, element);
              console.log(`Element is ${distance}px away from post`);
              
              if (distance < window.innerHeight * 1.5) { // Increased tolerance
                console.log('✓ Found valid comment box!');
                return element;
              } else {
                console.log('✗ Element too far from post');
              }
            } else {
              console.log('✗ Element failed validation');
            }
          }
        } catch (e) {
          console.warn('Invalid selector:', selector, e);
        }
      }
    }
    
    console.log('✗ No existing comment box found');
    return null;
  }

  /**
   * NEW METHOD: Find any nearby comment box as a last resort
   */
  findNearbyCommentBox(postElement) {
    // Get all potential comment boxes on the page
    const allInputs = Array.from(document.querySelectorAll(
      'textarea, div[contenteditable="true"], input[type="text"]'
    ));
    
    const postRect = postElement.getBoundingClientRect();
    let closestBox = null;
    let closestDistance = Infinity;
    
    for (const input of allInputs) {
      if (!this.isValidCommentBox(input)) continue;
      
      // Check if this looks like a comment box
      const placeholder = (input.getAttribute('placeholder') || '').toLowerCase();
      const ariaLabel = (input.getAttribute('aria-label') || '').toLowerCase();
      
      if (!placeholder.includes('comment') && !ariaLabel.includes('comment')) {
        continue;
      }
      
      // Calculate distance
      const inputRect = input.getBoundingClientRect();
      const distance = Math.abs(postRect.bottom - inputRect.top);
      
      if (distance < closestDistance && distance < window.innerHeight * 0.5) {
        closestDistance = distance;
        closestBox = input;
      }
    }
    
    return closestBox;
  }

  /**
   * NEW METHOD: Insert comment text into the comment box using multiple techniques
   */
  async insertCommentText(commentBox, text) {
    console.log('Inserting text into comment box...');
    
    // Technique 1: Focus first
    commentBox.focus();
    await this.sleep(100);
    
    // Technique 2: Clear existing content
    if (commentBox.tagName === 'TEXTAREA' || commentBox.tagName === 'INPUT') {
      commentBox.value = '';
    } else {
      commentBox.textContent = '';
      commentBox.innerText = '';
    }
    
    // Technique 3: Set value using native setter (for React)
    try {
      const nativeSetters = [
        Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value'),
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value'),
      ].filter(Boolean);
      
      for (const descriptor of nativeSetters) {
        if (descriptor && descriptor.set) {
          descriptor.set.call(commentBox, text);
        }
      }
    } catch (e) {
      console.warn('Native setter failed:', e);
    }
    
    // Technique 4: Set value directly
    if (commentBox.tagName === 'TEXTAREA' || commentBox.tagName === 'INPUT') {
      commentBox.value = text;
    } else {
      commentBox.textContent = text;
      commentBox.innerText = text;
    }
    
    // Technique 5: Dispatch comprehensive events
    const events = [
      new Event('focus', { bubbles: true }),
      new Event('input', { bubbles: true, cancelable: true }),
      new Event('change', { bubbles: true }),
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'a' }),
      new KeyboardEvent('keypress', { bubbles: true, cancelable: true, key: 'a' }),
      new KeyboardEvent('keyup', { bubbles: true, cancelable: true, key: 'a' }),
      new InputEvent('input', { bubbles: true, cancelable: true, inputType: 'insertText', data: text }),
      new Event('paste', { bubbles: true }),
    ];
    
    for (const event of events) {
      commentBox.dispatchEvent(event);
    }
    
    // Technique 6: Trigger React's onChange manually
    await this.sleep(50);
    commentBox.dispatchEvent(new Event('input', { bubbles: true }));
    
    // Wait and verify
    await this.sleep(200);
    
    const currentValue = commentBox.value || commentBox.textContent || commentBox.innerText || '';
    const success = currentValue.includes(text.substring(0, 20));
    
    console.log('Insert success:', success, 'Current value length:', currentValue.length);
    return success;
  }

  /**
   * NEW METHOD: Get vertical distance between two elements
   */
  getVerticalDistance(element1, element2) {
    const rect1 = element1.getBoundingClientRect();
    const rect2 = element2.getBoundingClientRect();
    return Math.abs(rect1.top - rect2.top);
  }

  /**
   * NEW METHOD: Sleep utility function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // UPDATED METHOD: More permissive validation
  isValidCommentBox(element) {
    if (!element) {
      console.log('Validation failed: element is null');
      return false;
    }
    
    // Check if element is visible
    try {
      const computedStyle = window.getComputedStyle(element);
      if (computedStyle.display === 'none') {
        console.log('Validation failed: display is none');
        return false;
      }
      if (computedStyle.visibility === 'hidden') {
        console.log('Validation failed: visibility is hidden');
        return false;
      }
    } catch (e) {
      console.log('Style check failed:', e);
    }
    
    // Check if element has minimal size (not hidden with size 0)
    try {
      const rect = element.getBoundingClientRect();
      if (rect.width < 30 || rect.height < 15) { // More lenient size requirements
        console.log(`Validation failed: size too small (${rect.width}x${rect.height})`);
        return false;
      }
    } catch (e) {
      console.log('Size check failed:', e);
    }
    
    // Check if it's an editable element
    const tagName = element.tagName ? element.tagName.toUpperCase() : '';
    const isTextarea = tagName === 'TEXTAREA';
    const isInput = tagName === 'INPUT';
    const isContentEditable = element.contentEditable === 'true' || element.getAttribute('contenteditable') === 'true';
    const hasRole = element.getAttribute('role') === 'textbox';
    
    console.log(`Element type check: ${tagName}, contentEditable: ${element.contentEditable}, role: ${element.getAttribute('role')}`);
    
    if (!isTextarea && !isInput && !isContentEditable && !hasRole) {
      console.log('Validation failed: not an editable element');
      return false;
    }
    
    // Check if it's not disabled or readonly (but be lenient)
    if (element.disabled) {
      console.log('Validation failed: element is disabled');
      return false;
    }
    
    // Don't strictly check readonly for contenteditable elements
    if ((isTextarea || isInput) && element.readOnly) {
      console.log('Validation failed: element is readonly');
      return false;
    }
    
    console.log('✓ Element passed all validation checks');
    return true;
  }

  async generateComment(postContent, tone) {
    // Send message to background script to generate comment via API
    // The background script will handle retrieving the API key from storage
    console.log('Sending generateComment request to background script with post content length:', postContent.length, 'and tone:', tone);
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({
        action: 'generateComment',
        postContent: postContent,
        tone: tone
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Chrome runtime error:', chrome.runtime.lastError);
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response.success) {
          resolve(response.comment);
        } else {
          console.error('Generate comment response error:', response.error);
          reject(new Error(response.error || 'Failed to generate comment'));
        }
      });
    });
  }

  // Method to clean up UI elements when extension is disabled
  cleanupUI() {
    const uiElements = document.querySelectorAll('.ai-commenter-ui');
    uiElements.forEach(element => {
      element.remove();
    });

    // Remove the processed markers so UI can be re-injected if extension is re-enabled
    const processedElements = document.querySelectorAll('.ai-commenter-processed');
    processedElements.forEach(element => {
      element.classList.remove('ai-commenter-processed');
    });
  }
}

// Initialize the extension
const commenter = new LinkedInAutoCommenter();

// Export for potential use in other modules
window.LinkedInAutoCommenter = commenter;
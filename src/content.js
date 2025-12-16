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

    insertBtn.addEventListener('click', async () => {
      // Find the comment textbox for this post and insert the comment
      const commentBox = this.findCommentBox(postElement);
      if (commentBox) {
        // Clear the comment box first
        commentBox.value = '';
        
        // Set the value using the standard property and also the React-specific way
        commentBox.value = commentOutput.value;
        commentBox.focus();
        
        // Create and dispatch multiple events to ensure React picks up the change
        const inputEvent = new Event('input', { bubbles: true });
        const changeEvent = new Event('change', { bubbles: true });
        const keyDownEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'a', keyCode: 65 });
        const keyUpEvent = new KeyboardEvent('keyup', { bubbles: true, cancelable: true, key: 'a', keyCode: 65 });

        // Dispatch events to notify React of the change
        commentBox.dispatchEvent(inputEvent);
        commentBox.dispatchEvent(changeEvent);
        commentBox.dispatchEvent(keyDownEvent);
        commentBox.dispatchEvent(keyUpEvent);
        
        // Additional technique: simulate the change using Object.defineProperty to force React update
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        nativeInputValueSetter.call(commentBox, commentOutput.value);
        
        // Dispatch another input event after using the setter
        commentBox.dispatchEvent(inputEvent);
        
        // Additional events to trigger React updates
        ['input', 'change', 'paste'].forEach(eventType => {
          commentBox.dispatchEvent(new Event(eventType, { bubbles: true }));
        });
        
        // Verify that the comment was properly inserted
        const isInserted = await this.verifyCommentInsertion(commentBox, commentOutput.value);
        
        if (isInserted) {
          statusMessage.textContent = 'Comment inserted successfully!';
          statusMessage.style.color = '#28a745';
          
          // Optionally, focus the comment box to make it clear where the comment was inserted
          setTimeout(() => {
            commentBox.focus();
            // Move cursor to end of text
            const textLength = commentBox.value.length;
            commentBox.setSelectionRange(textLength, textLength);
          }, 100);
        } else {
          statusMessage.textContent = 'Comment may not have been inserted properly';
          statusMessage.style.color = '#ffc107'; // Warning color
          
          // Try alternative insertion method
          try {
            // Use a different approach to set the value
            commentBox.textContent = commentOutput.value;
            commentBox.dispatchEvent(new Event('input', { bubbles: true }));
            commentBox.dispatchEvent(new Event('change', { bubbles: true }));
            
            // Check again if insertion worked with alternative method
            const isInsertedAlt = await this.verifyCommentInsertion(commentBox, commentOutput.value);
            if (isInsertedAlt) {
              statusMessage.textContent = 'Comment inserted successfully!';
              statusMessage.style.color = '#28a745';
            }
          } catch (error) {
            console.error('Alternative insertion method failed:', error);
          }
        }
      } else {
        statusMessage.textContent = 'Could not find comment box';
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

  findCommentBox(postElement) {
    // Find the comment textbox associated with this post
    // Using more specific selectors for LinkedIn's current DOM structure
    
    // First, try to find comment box within the same post element
    const selectors = [
      'textarea[placeholder*="Comment" i]',          // Standard comment textarea
      'textarea[aria-label*="Comment" i]',           // Aria-labeled comment textarea
      'textarea[role="textbox"]',                    // Role-based textbox
      '[data-test-id*="comment-box"]',               // Comment box with test ID
      '[contenteditable="true"][data-placeholder*="Comment"]', // Content-editable comment fields
      'div[contenteditable="true"][data-test-id*="comment"]', // Content-editable with test ID
      '.share-create-comment__comment-box',          // Specific LinkedIn class for comment box
      '.comments-comment-box__textarea',             // Another common LinkedIn comment class
      'form[action*="comment"] textarea',            // Textarea inside comment forms
      '.ql-editor',                                  // Quill editor (used by some LinkedIn comment systems)
      'textarea[name*="comment"]',                   // Name-based selector
      '[data-test="post-content-contextual-action"] textarea', // Contextual action textareas
      'div[role="textbox"]',                         // Generic textbox role
      'div[data-testid="contentEditable"]',          // Content editable divs
      'div[data-testid="comments-comment-textarea"]', // Specific comment textarea
      '.comments-comment-textarea__form-element'      // LinkedIn's comment textarea class
    ];
    
    // Search within the post element first
    for (const selector of selectors) {
      const element = postElement.querySelector(selector);
      if (element && !element.disabled && element.offsetParent !== null) {
        // Additional check to ensure this is a valid comment input
        if (this.isValidCommentBox(element)) {
          return element;
        }
      }
    }
    
    // If not found within the post, expand search to nearby elements
    // Look for comment boxes in parent elements or siblings
    let currentElement = postElement;
    let searchDepth = 0;
    const maxSearchDepth = 3; // Reduced search depth to avoid performance issues
    
    while (currentElement && currentElement.parentElement && searchDepth < maxSearchDepth) {
      currentElement = currentElement.parentElement;
      searchDepth++;
      
      // Look for comment elements near this parent
      const nearbyCommentBoxes = Array.from(currentElement.querySelectorAll(selectors.join(', '))).slice(0, 10); // Limit search results
      for (const element of nearbyCommentBoxes) {
        // Check if this comment box is close to our post element
        if (this.isCommentBoxForPost(element, postElement) &&
            !element.disabled &&
            element.offsetParent !== null &&
            this.isValidCommentBox(element)) {
          return element;
        }
      }
    }
    
    // As a last resort, look for any visible comment box that might be associated with the post
    // Limit the number of elements to check to prevent performance issues
    const allCommentBoxes = Array.from(document.querySelectorAll(selectors.join(', '))).slice(0, 20); // Limit to first 20 matches
    for (const element of allCommentBoxes) {
      if (!element.disabled &&
          element.offsetParent !== null &&
          this.isValidCommentBox(element) &&
          this.isCommentBoxForPost(element, postElement)) {
        return element;
      }
    }
    
    return null;
 }
  
  // Helper function to validate if an element is a valid comment box
  isValidCommentBox(element) {
    // Check if element is visible and interactable
    const computedStyle = window.getComputedStyle(element);
    if (computedStyle.display === 'none' || computedStyle.visibility === 'hidden') {
      return false;
    }
    
    // Check if element is within a hidden container
    let parent = element.parentElement;
    while (parent) {
      const parentStyle = window.getComputedStyle(parent);
      if (parentStyle.display === 'none' || parentStyle.visibility === 'hidden') {
        return false;
      }
      parent = parent.parentElement;
    }
    
    // Check if element is a textarea or contenteditable
    const isTextarea = element.tagName.toLowerCase() === 'textarea';
    const isContentEditable = element.hasAttribute('contenteditable');
    const isInput = element.tagName.toLowerCase() === 'input';
    
    return (isTextarea || isContentEditable || isInput) && !element.readOnly;
  }

  // Helper function to determine if a comment box is associated with a specific post
  isCommentBoxForPost(commentBox, postElement) {
    // Calculate distance between elements in the DOM tree
    const postRect = postElement.getBoundingClientRect();
    const boxRect = commentBox.getBoundingClientRect();
    
    // Check if elements are on the same screen (roughly)
    return Math.abs(postRect.top - boxRect.top) < window.innerHeight;
  }
  
  // Function to verify that comment was properly inserted
  verifyCommentInsertion(commentBox, expectedComment) {
    // Wait a short time to allow for React updates
    return new Promise((resolve) => {
      setTimeout(() => {
        // Check if the value matches what we expect
        const actualValue = commentBox.value || commentBox.textContent || '';
        const isInserted = actualValue.includes(expectedComment.substring(0, Math.min(20, expectedComment.length)));
        
        resolve(isInserted);
      }, 200); // Wait 200ms for potential React updates
    });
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
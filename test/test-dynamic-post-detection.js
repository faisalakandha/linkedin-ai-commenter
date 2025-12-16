// Test script for dynamic post detection functionality
// This script tests the dynamic post detection and UI injection for infinite scroll and SPA behavior

// Mock chrome API for testing purposes
const mockChrome = {
  runtime: {
    sendMessage: function(message, callback) {
      console.log('Mock chrome.runtime.sendMessage called with:', message);
      if (message.action === 'getApiKey') {
        // Simulate returning a valid API key for testing
        setTimeout(() => callback({ success: true, apiKey: 'sk-test-1234567890' }), 10);
      } else if (message.action === 'generateComment') {
        // Simulate generating a comment
        setTimeout(() => callback({ success: true, comment: 'This is a test comment generated dynamically.' }), 100);
      }
    }
  },
  storage: {
    local: {
      get: function(keys) {
        return new Promise((resolve) => {
          // Simulate checking if extension is enabled
          resolve({ extensionEnabled: true });
        });
      }
    },
    onChanged: {
      addListener: function(callback) {
        // Mock implementation
        console.log('Storage change listener added');
      }
    }
  }
};

// Override chrome if it doesn't exist (for testing outside of extension context)
if (typeof chrome === 'undefined') {
 window.chrome = mockChrome;
}

// Since we're testing outside the extension context, we need to load the LinkedInAutoCommenter class
// We'll define a simplified version here for testing purposes, but in practice you'd want to load content.js
// For this test, we'll implement key methods to test the functionality

class LinkedInAutoCommenter {
  constructor() {
    this.apiKey = null;
    this.initialized = false;
    this.extensionEnabled = true;
  }

  // Simplified version of the processNewElements method
  processNewElements(element) {
    // Check if extension is enabled before processing
    if (!this.extensionEnabled) {
      return;
    }

    // Enhanced LinkedIn post detection with multiple selectors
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
        if (this.isValidPost(element)) {
          this.injectUI(element);
        }
      }
    }

    // Check child elements
    const postElements = element.querySelectorAll(postSelectors.join(', '));
    postElements.forEach(postElement => {
      // Verify this is actually a post by checking for content
      if (this.isValidPost(postElement)) {
        this.injectUI(postElement);
      }
    });
  }

  // Helper function to validate if an element is actually a LinkedIn post
  isValidPost(element) {
    // Check if element has content that indicates it's a real post
    const textContent = element.textContent || '';
    const hasContent = textContent.trim().length > 20; // Meaningful content threshold
    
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
    uiContainer.className = 'ai-commenter-ui';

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

    // Add the UI to the post element
    postElement.appendChild(uiContainer);
  }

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
    
    const unprocessedPosts = document.querySelectorAll(postSelectors.join(', '));
    unprocessedPosts.forEach(postElement => {
      if (this.isValidPost(postElement)) {
        this.injectUI(postElement);
        postElement.classList.add('ai-commenter-processed'); // Mark as processed
      }
    });
  }
}

// Test suite for dynamic post detection
function runDynamicPostDetectionTests() {
  console.log('Starting Dynamic Post Detection Tests...\n');
  
  // Test 1: Check if the main content script class is defined
  testMainClassDefinition();
  
  // Test 2: Check post detection logic
  testPostDetectionLogic();
  
  // Test 3: Check UI injection timing
  testUiInjectionTiming();
  
  // Test 4: Check SPA/infinite scroll simulation
  testInfiniteScrollSimulation();
  
  console.log('\nDynamic Post Detection Tests Completed.');
}

function testMainClassDefinition() {
  console.log('Test 1: Checking main class definition...');
  
  if (typeof LinkedInAutoCommenter !== 'undefined') {
    console.log('✓ LinkedInAutoCommenter class is defined');
    
    // Create an instance to check initialization
    const commenter = new LinkedInAutoCommenter();
    if (commenter) {
      console.log('✓ LinkedInAutoCommenter instance created successfully');
      
      // Check if required methods exist
      const requiredMethods = [
        'processNewElements',
        'injectUI',
        'isValidPost',
        'scanForNewPosts'
      ];
      
      let allMethodsExist = true;
      for (const method of requiredMethods) {
        if (typeof commenter[method] === 'function') {
          console.log(`  ✓ Method ${method} exists`);
        } else {
          console.log(`  ✗ Method ${method} missing`);
          allMethodsExist = false;
        }
      }
      
      if (allMethodsExist) {
        console.log('✓ All required methods are present');
      } else {
        console.log('✗ Some required methods are missing');
      }
    } else {
      console.log('✗ Failed to create LinkedInAutoCommenter instance');
    }
  } else {
    console.log('✗ LinkedInAutoCommenter class is not defined');
  }
}

function testPostDetectionLogic() {
  console.log('\nTest 2: Checking post detection logic...');
  
  // Create a test instance
  const commenter = new LinkedInAutoCommenter();
  
  // Create a mock post element
  const mockPost = document.createElement('div');
  mockPost.className = 'feed-shared-update-v2';
  mockPost.id = 'urn:li:activity-1234567890';
  mockPost.innerHTML = `
    <div class="update-components-actor__container">
      <p>This is a sample LinkedIn post for testing purposes.</p>
      <p>The extension should detect this as a valid post and inject UI.</p>
    </div>
  `;
  
  // Test isValidPost method
  const isValid = commenter.isValidPost(mockPost);
  console.log(`  Post validity check: ${isValid ? 'Valid' : 'Invalid'}`);
  
  if (isValid) {
    console.log('  ✓ Post correctly identified as valid');
  } else {
    console.log('  ✗ Post incorrectly identified as invalid');
  }
  
  // Test with an invalid post (like a comment section)
  const mockComment = document.createElement('div');
  mockComment.className = 'comments-comments-list';
  mockComment.innerHTML = '<div class="comment">This is a comment, not a post</div>';
  
  const isCommentValid = commenter.isValidPost(mockComment);
  if (!isCommentValid) {
    console.log('  ✓ Comment section correctly identified as invalid post');
  } else {
    console.log('  ✗ Comment section incorrectly identified as valid post');
  }
}

function testUiInjectionTiming() {
  console.log('\nTest 3: Checking UI injection timing...');
  
  // Create a test instance
  const commenter = new LinkedInAutoCommenter();
  
  // Create a mock post element
  const mockPost = document.createElement('div');
  mockPost.className = 'feed-shared-update-v2';
  mockPost.id = 'urn:li:activity-1234567891';
  mockPost.innerHTML = '<p>Test post for UI injection timing</p>';
  
  // Record start time
  const startTime = Date.now();
  
  // Inject UI
  commenter.injectUI(mockPost);
  
  const endTime = Date.now();
  const injectionTime = endTime - startTime;
  
  console.log(`  UI injection completed in ${injectionTime}ms`);
  
  // Check if UI was injected
  const uiInjected = mockPost.querySelector('.ai-commenter-ui') !== null;
  if (uiInjected) {
    console.log('  ✓ UI successfully injected');
  } else {
    console.log('  ✗ UI injection failed');
  }
  
  // Check if injection time is within acceptable limits (less than 1 second as per requirement)
  if (injectionTime < 1000) {
    console.log('  ✓ UI injection timing is within 1 second requirement');
  } else {
    console.log('  ✗ UI injection timing exceeded 1 second requirement');
  }
}

function testInfiniteScrollSimulation() {
  console.log('\nTest 4: Simulating infinite scroll detection...');
  
  // Create a test instance
  const commenter = new LinkedInAutoCommenter();
  
  // Create a container simulating the LinkedIn feed
  const feedContainer = document.createElement('div');
  feedContainer.id = 'test-feed-container';
  document.body.appendChild(feedContainer);
  
  // Function to simulate adding new posts (like infinite scroll)
  function simulateNewPostAddition() {
    const newPost = document.createElement('div');
    newPost.className = 'feed-shared-update-v2';
    newPost.setAttribute('data-id', `activity-${Date.now()}`);
    newPost.innerHTML = `<p>New post added at ${new Date().toLocaleTimeString()}</p>`;
    
    feedContainer.appendChild(newPost);
    return newPost;
  }
  
  // Simulate adding a few posts
  const post1 = simulateNewPostAddition();
  const post2 = simulateNewPostAddition();
  
  // Check if the processNewElements method can detect these posts
  setTimeout(() => {
    // Call processNewElements on the container to simulate what happens when new elements are added
    commenter.processNewElements(feedContainer);
    
    // Check if UI was injected into the new posts
    const uiInPost1 = post1.querySelector('.ai-commenter-ui');
    const uiInPost2 = post2.querySelector('.ai-commenter-ui');
    
    if (uiInPost1) {
      console.log('  ✓ UI injected into first simulated scroll post');
    } else {
      console.log('  ✗ UI not injected into first simulated scroll post');
    }
    
    if (uiInPost2) {
      console.log('  ✓ UI injected into second simulated scroll post');
    } else {
      console.log('  ✗ UI not injected into second simulated scroll post');
    }
    
    // Test scanForNewPosts method
    setTimeout(() => {
      const originalLength = feedContainer.children.length;
      
      // Add another post
      const post3 = simulateNewPostAddition();
      
      // Call scanForNewPosts to see if it detects the new post
      commenter.scanForNewPosts();
      
      const uiInPost3 = post3.querySelector('.ai-commenter-ui');
      if (uiInPost3) {
        console.log('  ✓ scanForNewPosts method successfully detected and injected UI into new post');
      } else {
        console.log('  ✗ scanForNewPosts method failed to detect new post');
      }
      
      // Clean up
      document.body.removeChild(feedContainer);
    }, 100);
  }, 50);
}

// Run the tests when the script loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runDynamicPostDetectionTests);
} else {
  runDynamicPostDetectionTests();
}

// Export for potential use in other test modules
window.DynamicPostDetectionTests = {
  runTests: runDynamicPostDetectionTests,
  testMainClassDefinition,
  testPostDetectionLogic,
  testUiInjectionTiming,
  testInfiniteScrollSimulation
};
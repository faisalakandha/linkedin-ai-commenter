// Test script for options page functionality
// This script tests the encryption, validation, and storage functionality

// Test the XOR encryption/decryption function
function testXorEncryption() {
  console.log('Testing XOR encryption/decryption...');
  
  const originalApiKey = 'sk-or-v1-1234567890abcdef';
  const secretKey = 'linkedin-commenter-secret-key';
  
  // Simulate the encryption function used in background.js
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
  
  // Encrypt the API key
  const encrypted = xorEncryptDecrypt(originalApiKey, secretKey);
  console.log('Original API key:', originalApiKey);
  console.log('Encrypted API key:', encrypted);
  
  // Decrypt the API key
  const decrypted = xorEncryptDecrypt(atob(encrypted), secretKey);
  console.log('Decrypted API key:', decrypted);
  
  // Verify they match
  if (originalApiKey === decrypted) {
    console.log('✓ Encryption/decryption test PASSED');
  } else {
    console.log('✗ Encryption/decryption test FAILED');
  }
}

// Test API key format validation
function testApiKeyValidation() {
  console.log('\nTesting API key format validation...');
  
  // Simulate the validation function used in background.js
 function validateApiKeyFormat(apiKey) {
    // OpenRouter API keys typically start with "sk-" and have a specific format
    // Example: sk-or-v1- followed by alphanumeric characters
    const apiKeyRegex = /^sk-[a-zA-Z0-9-]+$/;
    return apiKeyRegex.test(apiKey);
  }
  
  const validKeys = [
    'sk-or-v1-1234567890abcdef',
    'sk-1234567890abcdef',
    'sk-123-456-789-abc-def'
  ];
  
  const invalidKeys = [
    'invalid-key',
    'sk-',
    '1234567890abcdef',
    'sk-1234567890abc def', // contains space
    ''
  ];
  
  console.log('Testing valid API keys:');
  for (const key of validKeys) {
    const isValid = validateApiKeyFormat(key);
    console.log(`  ${key}: ${isValid ? '✓' : '✗'}`);
  }
  
 console.log('Testing invalid API keys:');
  for (const key of invalidKeys) {
    const isValid = validateApiKeyFormat(key);
    console.log(`  ${key}: ${isValid ? '✗' : '✓'}`);
  }
}

// Run all tests
console.log('Starting options page functionality tests...\n');
testXorEncryption();
testApiKeyValidation();
console.log('\nOptions page functionality tests completed.');
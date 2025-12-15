# AI LinkedIn Auto-Commenter Chrome Extension - Requirements Specification

## Project Overview
Build a Chrome Extension (Manifest V3) that generates LinkedIn post comments using an LLM via OpenRouter.

## User Flow
1. User installs extension and sets OpenRouter API key (use free ~$2 credit).
2. On linkedin.com, each post shows a small UI:
   - Tone selector: Friendly / Casual / Direct
   - Generate button
   - Output box (editable)
   - Insert button
3. Extension reads the post text → sends to OpenRouter → returns a comment.
4. Insert the comment into LinkedIn's comment box.
5. Do NOT auto-post (user clicks "Post" manually).

## Must Have Features
- Detect LinkedIn posts while scrolling (SPA + infinite feed).
- Inject UI per post.
- Options page to save API key in chrome.storage (no hardcoding, no logging).
- Comments must be relevant, 1–2 sentences, tone-matching, non-spam.

## Technical Requirements
- Chrome Extension Manifest V3
- OpenRouter API integration
- Dynamic UI injection on LinkedIn posts
- Chrome storage for API key management
- SPA/infinite scroll detection

## Deliverables
- GitHub repo + README (install steps + how to set API key)
- 2–4 min demo video showing generation + insert on multiple posts

## Evaluation Criteria
- Functionality
- Reliability on LinkedIn feed
- Code quality
- Prompt quality
- Security/privacy
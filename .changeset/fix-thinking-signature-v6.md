---
'@ai-sdk/anthropic': patch
'@ai-sdk/amazon-bedrock': patch
---

fix: extended thinking signature round-trip for direct content usage

Fixes issue where multi-turn conversations with extended thinking and tools fail when frameworks like Mastra use response.content directly to build conversation history. Both providerMetadata and providerOptions are now populated to support both usage patterns.

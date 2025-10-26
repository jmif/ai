# Testing V5 Thinking Signature Fix with Mastra

This guide shows how to test the v5 backport of the thinking signature fix with Mastra on your local machine.

## Why V5?

Mastra requires AI SDK v5 (stable release), not v6 beta. The fix has been backported to the `release-v5.0` branch.

## What's Fixed

**Issue**: Multi-turn conversations with extended thinking + tools fail with error:

```
messages.1.content.0.type: Expected `thinking` or `redacted_thinking`, but found `text`
```

**Root Cause**: Frameworks like Mastra use `response.content` directly to build conversation history, bypassing the AI SDK's `toResponseMessages` helper. The providers only populated `providerMetadata`, but the converters read from `providerOptions`.

**Fix**: Populate BOTH `providerMetadata` and `providerOptions` with the same signature data in:

- `@ai-sdk/anthropic@2.0.37` (v5)
- `@ai-sdk/amazon-bedrock@3.0.47` (v5)

## Setup on Your Machine

### Step 1: Clone and Build the Fix

```bash
# Clone your fork
git clone git@github.com:jmif/ai.git
cd ai

# Checkout the v5 backport branch
git checkout jmif/backport-fix-thinking-signature-v5

# Verify you're on the right branch
git branch
# Should show: * jmif/backport-fix-thinking-signature-v5

# Install dependencies
pnpm install

# Build the fixed packages
pnpm --filter @ai-sdk/provider build
pnpm --filter @ai-sdk/provider-utils build
pnpm --filter @ai-sdk/anthropic build
pnpm --filter @ai-sdk/amazon-bedrock build

# Get the absolute path to this repo
pwd
# Copy this path - you'll need it in Step 2
# Example: /home/jmif/code/ai
```

### Step 2: Link in Your Mastra Project

Navigate to your Mastra project and edit `package.json`:

```json
{
  "dependencies": {
    "@ai-sdk/anthropic": "file:/FULL/PATH/FROM/STEP1/packages/anthropic",
    "@ai-sdk/amazon-bedrock": "file:/FULL/PATH/FROM/STEP1/packages/amazon-bedrock",
    "ai": "^5.0.78",
    "mastra": "^0.1.0"
  }
}
```

**Important**: Use the published `ai` package from npm (v5.0.78 or later). Only the provider packages need to be local.

**Example** (replace with YOUR path from Step 1):

```json
{
  "dependencies": {
    "@ai-sdk/anthropic": "file:/home/jmif/code/ai/packages/anthropic",
    "@ai-sdk/amazon-bedrock": "file:/home/jmif/code/ai/packages/amazon-bedrock",
    "ai": "^5.0.78",
    "mastra": "^0.1.0"
  }
}
```

Install:

```bash
pnpm install
```

### Step 3: Verify the Link

```bash
# Check that packages are linked
ls -la node_modules/@ai-sdk/anthropic
# Should show symlink or directory pointing to your local build

# Verify the fix is present in the built code
grep -c "providerOptions" node_modules/@ai-sdk/anthropic/dist/index.js
# Should show a number > 0 (meaning the fix is there)
```

### Step 4: Test Your Mastra Agent

Run your Mastra agent that was previously failing:

```bash
pnpm start
# or however you run your agent
```

**Expected Result:**

- ✅ No error: "Expected `thinking` or `redacted_thinking`, but found `text`"
- ✅ Multi-turn conversations with extended thinking + tools work correctly
- ✅ Thinking signatures are preserved across conversation turns

## Verification Checklist

### 1. Check Package Versions

```bash
cat node_modules/@ai-sdk/anthropic/package.json | grep '"version"'
# Should show: "2.0.37" (v5)

cat node_modules/@ai-sdk/amazon-bedrock/package.json | grep '"version"'
# Should show: "3.0.47" (v5)

cat node_modules/ai/package.json | grep '"version"'
# Should show: "5.0.78" or similar v5 version
```

### 2. Test Multi-turn Scenario

Your Mastra agent should handle this pattern without errors:

```typescript
// Turn 1: User asks question
// → Model uses extended thinking
// → Model calls tool

// Turn 2: Tool result provided
// → Model uses extended thinking again
// → Model provides final answer

// The thinking blocks with signatures should round-trip correctly
```

## When Done Testing

```bash
# In your Mastra project, edit package.json back to npm versions
nano package.json
```

Change back to published versions:

```json
{
  "dependencies": {
    "@ai-sdk/anthropic": "^2.0.37",
    "@ai-sdk/amazon-bedrock": "^3.0.47",
    "ai": "^5.0.78",
    "mastra": "^0.1.0"
  }
}
```

Reinstall:

```bash
pnpm install --force
```

## Version Summary

- **V5 Branch**: `jmif/backport-fix-thinking-signature-v5` (for Mastra)
- **V6 Branch**: `jmif/fix-thinking-signature-roundtrip` (for future)
- **Packages Fixed**:
  - `@ai-sdk/anthropic@2.0.37` (v5)
  - `@ai-sdk/amazon-bedrock@3.0.47` (v5)

## Test Results

All tests passing:

- ✅ Anthropic provider: 141/141 tests passed
- ✅ Bedrock provider: 158/158 tests passed
- ✅ New round-trip tests: 8/8 tests passed

## Troubleshooting

### Build failed?

```bash
cd /path/to/ai
pnpm --filter @ai-sdk/provider build
pnpm --filter @ai-sdk/provider-utils build
pnpm --filter @ai-sdk/anthropic build
```

### Changes not reflected?

```bash
# Rebuild the package
cd /path/to/ai
pnpm --filter @ai-sdk/anthropic build

# Force reinstall in Mastra project
cd /path/to/mastra-project
pnpm install --force
```

### Still getting the error?

```bash
# Verify the fix is actually present
grep "providerOptions.*metadata" node_modules/@ai-sdk/anthropic/dist/index.js
# Should show lines where both fields are set

# Check you're using local packages
ls -la node_modules/@ai-sdk/anthropic
# Should be a symlink or show the local path
```

import { describe, expect, it } from 'vitest';
import { convertToBedrockChatMessages } from './convert-to-bedrock-chat-messages';

describe('Bedrock Extended Thinking Signature Round-trip (Mastra Fix) - V5', () => {
  describe('providerOptions populated for direct content usage', () => {
    it('should accept reasoning part with providerOptions for signature round-trip', async () => {
      const result = await convertToBedrockChatMessages([
        {
          role: 'assistant',
          content: [
            {
              type: 'reasoning',
              text: 'I need to analyze this carefully...',
              providerOptions: {
                bedrock: {
                  signature: 'bedrock-test-sig-123',
                },
              },
            },
            {
              type: 'text',
              text: 'The answer is 42.',
            },
          ],
        },
      ]);

      const reasoningBlock = result.messages[0].content.find(
        block => 'reasoningContent' in block,
      );

      expect(reasoningBlock).toBeDefined();
      expect(
        (reasoningBlock as any).reasoningContent.reasoningText,
      ).toMatchObject({
        text: 'I need to analyze this carefully...',
        signature: 'bedrock-test-sig-123',
      });
    });

    it('should accept redacted reasoning with providerOptions', async () => {
      const result = await convertToBedrockChatMessages([
        {
          role: 'assistant',
          content: [
            {
              type: 'reasoning',
              text: '',
              providerOptions: {
                bedrock: {
                  redactedData: 'bedrock-redacted-xyz',
                },
              },
            },
            {
              type: 'text',
              text: 'Computed result.',
            },
          ],
        },
      ]);

      const reasoningBlock = result.messages[0].content.find(
        block => 'reasoningContent' in block,
      );

      expect(reasoningBlock).toBeDefined();
      expect(
        (reasoningBlock as any).reasoningContent.redactedReasoning,
      ).toMatchObject({
        data: 'bedrock-redacted-xyz',
      });
    });

    it('should handle multi-turn conversation with reasoning signatures preserved', async () => {
      const result = await convertToBedrockChatMessages([
        {
          role: 'user',
          content: [{ type: 'text', text: 'Calculate 5+3' }],
        },
        {
          role: 'assistant',
          content: [
            {
              type: 'reasoning',
              text: 'Turn 1: Need to use calculator',
              providerOptions: {
                bedrock: {
                  signature: 'bedrock-sig-t1',
                },
              },
            },
            {
              type: 'tool-call',
              toolCallId: 'tool_1',
              toolName: 'calculator',
              input: { expr: '5+3' },
            },
          ],
        },
        {
          role: 'tool',
          content: [
            {
              type: 'tool-result',
              toolCallId: 'tool_1',
              toolName: 'calculator',
              output: { type: 'json', value: 8 },
            },
          ],
        },
        {
          role: 'assistant',
          content: [
            {
              type: 'reasoning',
              text: 'Turn 2: Got the result',
              providerOptions: {
                bedrock: {
                  signature: 'bedrock-sig-t2',
                },
              },
            },
            {
              type: 'text',
              text: 'The answer is 8.',
            },
          ],
        },
      ]);

      const assistantMessages = result.messages.filter(
        msg => msg.role === 'assistant',
      );

      expect(assistantMessages).toHaveLength(2);

      const reasoningBlocks = assistantMessages.flatMap(msg =>
        msg.content.filter(block => 'reasoningContent' in block),
      );

      expect(reasoningBlocks).toHaveLength(2);
      expect(
        (reasoningBlocks[0] as any).reasoningContent.reasoningText,
      ).toMatchObject({
        text: 'Turn 1: Need to use calculator',
        signature: 'bedrock-sig-t1',
      });
      expect(
        (reasoningBlocks[1] as any).reasoningContent.reasoningText,
      ).toMatchObject({
        text: 'Turn 2: Got the result',
        signature: 'bedrock-sig-t2',
      });
    });
  });

  describe('backward compatibility - providerOptions still works', () => {
    it('should still work with traditional providerOptions (original behavior)', async () => {
      const result = await convertToBedrockChatMessages([
        {
          role: 'assistant',
          content: [
            {
              type: 'reasoning',
              text: 'Traditional path',
              providerOptions: {
                bedrock: {
                  signature: 'traditional-bedrock-sig',
                },
              },
            },
          ],
        },
      ]);

      const reasoningBlock = result.messages[0].content.find(
        block => 'reasoningContent' in block,
      );

      expect(
        (reasoningBlock as any).reasoningContent.reasoningText.signature,
      ).toBe('traditional-bedrock-sig');
    });
  });
});

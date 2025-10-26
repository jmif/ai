import { describe, expect, it } from 'vitest';
import { convertToAnthropicMessagesPrompt } from './convert-to-anthropic-messages-prompt';

describe('Anthropic Extended Thinking Signature Round-trip (Mastra Fix) - V5', () => {
  describe('providerOptions populated for direct content usage', () => {
    it('should accept reasoning part with providerOptions for signature round-trip', async () => {
      const warnings: any[] = [];
      const result = await convertToAnthropicMessagesPrompt({
        prompt: [
          {
            role: 'assistant',
            content: [
              {
                type: 'reasoning',
                text: 'I need to analyze this carefully...',
                providerOptions: {
                  anthropic: {
                    signature: 'test-signature-123',
                  },
                },
              },
              {
                type: 'text',
                text: 'The answer is 42.',
              },
            ],
          },
        ],
        sendReasoning: true,
        warnings,
      });

      expect(result.prompt.messages[0].content).toContainEqual({
        type: 'thinking',
        thinking: 'I need to analyze this carefully...',
        signature: 'test-signature-123',
      });
      expect(warnings).toEqual([]);
    });

    it('should accept redacted reasoning with providerOptions', async () => {
      const warnings: any[] = [];
      const result = await convertToAnthropicMessagesPrompt({
        prompt: [
          {
            role: 'assistant',
            content: [
              {
                type: 'reasoning',
                text: '',
                providerOptions: {
                  anthropic: {
                    redactedData: 'redacted-xyz',
                  },
                },
              },
              {
                type: 'text',
                text: 'Computed result.',
              },
            ],
          },
        ],
        sendReasoning: true,
        warnings,
      });

      expect(result.prompt.messages[0].content).toContainEqual({
        type: 'redacted_thinking',
        data: 'redacted-xyz',
      });
      expect(warnings).toEqual([]);
    });

    it('should handle multi-turn conversation with reasoning signatures preserved', async () => {
      const warnings: any[] = [];
      const result = await convertToAnthropicMessagesPrompt({
        prompt: [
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
                  anthropic: {
                    signature: 'sig-turn1',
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
                  anthropic: {
                    signature: 'sig-turn2',
                  },
                },
              },
              {
                type: 'text',
                text: 'The answer is 8.',
              },
            ],
          },
        ],
        sendReasoning: true,
        warnings,
      });

      const assistantMessages = result.prompt.messages.filter(
        msg => msg.role === 'assistant',
      );

      expect(assistantMessages).toHaveLength(2);

      const thinkingBlocks = assistantMessages.flatMap(msg =>
        msg.content.filter(block => block.type === 'thinking'),
      );

      expect(thinkingBlocks).toHaveLength(2);
      expect(thinkingBlocks[0]).toMatchObject({
        type: 'thinking',
        thinking: 'Turn 1: Need to use calculator',
        signature: 'sig-turn1',
      });
      expect(thinkingBlocks[1]).toMatchObject({
        type: 'thinking',
        thinking: 'Turn 2: Got the result',
        signature: 'sig-turn2',
      });
    });
  });

  describe('backward compatibility - providerOptions still works', () => {
    it('should still work with traditional providerOptions (original behavior)', async () => {
      const warnings: any[] = [];
      const result = await convertToAnthropicMessagesPrompt({
        prompt: [
          {
            role: 'assistant',
            content: [
              {
                type: 'reasoning',
                text: 'Traditional path through toResponseMessages',
                providerOptions: {
                  anthropic: {
                    signature: 'traditional-sig',
                  },
                },
              },
            ],
          },
        ],
        sendReasoning: true,
        warnings,
      });

      expect(result.prompt.messages[0].content).toContainEqual({
        type: 'thinking',
        thinking: 'Traditional path through toResponseMessages',
        signature: 'traditional-sig',
      });
    });
  });
});

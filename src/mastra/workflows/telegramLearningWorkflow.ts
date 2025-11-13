import { createStep, createWorkflow } from "../inngest";
import { z } from "zod";
import { learningAgent } from "../agents/learningAgent";

/**
 * Telegram Learning Bot Workflow
 *
 * This workflow processes incoming Telegram messages and generates
 * educational content in response. It uses the learning agent to create
 * engaging daily learning messages across various topics.
 */

/**
 * Step 1: Generate Learning Content
 * This step uses the learning agent to create educational content based on the user's message
 */
const generateLearningContent = createStep({
  id: "generate-learning-content",
  description:
    "Processes the Telegram message and generates educational content using the AI agent",

  inputSchema: z.object({
    threadId: z
      .string()
      .describe("Unique thread ID for this user's conversation"),
    userName: z.string().describe("Username of the Telegram user"),
    message: z.string().describe("The message text from the user"),
    chatId: z.number().describe("Telegram chat ID for sending responses"),
  }),

  outputSchema: z.object({
    response: z.string().describe("The generated educational content"),
    userName: z.string().describe("Username of the user"),
    chatId: z.number().describe("Telegram chat ID for sending responses"),
    success: z.boolean().describe("Whether content generation was successful"),
  }),

  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("🚀 [Step 1] Generating learning content for Telegram user", {
      userName: inputData.userName,
      message: inputData.message,
      threadId: inputData.threadId,
    });

    try {
      // Use the learning agent to generate educational content
      // The agent will decide whether to use the learning content tool based on the user's message
      const response = await learningAgent.generateLegacy(
        [
          {
            role: "user",
            content: inputData.message,
          },
        ],
        {
          resourceId: "telegram-bot",
          threadId: inputData.threadId,
        },
      );

      logger?.info("✅ [Step 1] Learning content generated successfully", {
        responseLength: response.text.length,
      });

      return {
        response: response.text,
        userName: inputData.userName,
        chatId: inputData.chatId,
        success: true,
      };
    } catch (error) {
      logger?.error("❌ [Step 1] Error generating learning content", { error });

      return {
        response:
          "Sorry, I encountered an error while generating your learning content. Please try again!",
        userName: inputData.userName,
        chatId: inputData.chatId,
        success: false,
      };
    }
  },
});

/**
 * Step 2: Send Response to Telegram
 * This step sends the generated educational content back to the user via Telegram
 */
const sendTelegramResponse = createStep({
  id: "send-telegram-response",
  description:
    "Sends the generated learning content back to the user via Telegram Bot API",

  inputSchema: z.object({
    response: z.string().describe("The educational content to send"),
    userName: z.string().describe("Username of the user"),
    chatId: z.number().describe("Telegram chat ID for sending responses"),
    success: z.boolean().describe("Whether content generation was successful"),
  }),

  outputSchema: z.object({
    sent: z.boolean().describe("Whether the message was sent successfully"),
    messagePreview: z.string().describe("Preview of the sent message"),
  }),

  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("📤 [Step 2] Preparing to send Telegram response", {
      userName: inputData.userName,
      chatId: inputData.chatId,
      responseLength: inputData.response.length,
    });

    const messagePreview =
      inputData.response.substring(0, 100) +
      (inputData.response.length > 100 ? "..." : "");

    // Send the message via Telegram Bot API
    if (!process.env.TELEGRAM_BOT_TOKEN) {
      logger?.warn("⚠️ [Step 2] TELEGRAM_BOT_TOKEN not set, message not sent");
      return {
        sent: false,
        messagePreview,
      };
    }

    try {
      const telegramApiUrl = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;
      
      logger?.info("📨 [Step 2] Sending message to Telegram", {
        chatId: inputData.chatId,
        preview: messagePreview,
      });

      const response = await fetch(telegramApiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: inputData.chatId,
          text: inputData.response,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger?.error("❌ [Step 2] Failed to send Telegram message", {
          status: response.status,
          error: errorText,
        });
        return {
          sent: false,
          messagePreview,
        };
      }

      logger?.info("✅ [Step 2] Telegram message sent successfully");

      return {
        sent: true,
        messagePreview,
      };
    } catch (error) {
      logger?.error("❌ [Step 2] Error sending Telegram message", { error });
      return {
        sent: false,
        messagePreview,
      };
    }
  },
});

/**
 * Create the Telegram Learning Workflow
 * This workflow chains the steps to process messages and send educational content
 */
export const telegramLearningWorkflow = createWorkflow({
  id: "telegram-learning-workflow",

  inputSchema: z.object({
    threadId: z.string().describe("Unique thread ID for this user"),
    userName: z.string().describe("Telegram username"),
    message: z.string().describe("User's message"),
    chatId: z.number().describe("Telegram chat ID for sending responses"),
  }) as any,

  outputSchema: z.object({
    sent: z.boolean(),
    messagePreview: z.string(),
  }),
})
  .then(generateLearningContent as any)
  .then(sendTelegramResponse as any)
  .commit();

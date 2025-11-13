import { createTool } from "@mastra/core/tools";
import { z } from "zod";

/**
 * Learning Content Generation Tool
 *
 * This tool generates educational content across various topics including
 * science, technology, history, and philosophy. It creates engaging daily
 * learning messages with interesting facts, explanations, and insights.
 */

export const learningContentTool = createTool({
  id: "learning-content-generator",

  description:
    "Generates engaging educational content about science, technology, history, philosophy, and other topics. Creates daily learning messages with interesting facts and insights.",

  inputSchema: z.object({
    topic: z
      .string()
      .optional()
      .describe(
        "Specific topic to generate content about (e.g., 'quantum physics', 'ancient rome', 'ethics'). If not provided, a random topic will be chosen.",
      ),
    category: z
      .enum(["science", "technology", "history", "philosophy", "random"])
      .optional()
      .describe(
        "Category of content to generate. 'random' will pick from any category.",
      ),
    length: z
      .enum(["short", "medium", "long"])
      .optional()
      .default("medium")
      .describe("Desired length of the learning message"),
  }),

  outputSchema: z.object({
    content: z.string().describe("The generated learning content"),
    topic: z.string().describe("The topic that was covered"),
    category: z.string().describe("The category of the content"),
    funFact: z.string().optional().describe("An additional fun fact"),
  }),

  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("🔧 [learningContentTool] Starting execution with params:", {
      topic: context.topic,
      category: context.category,
      length: context.length,
    });

    // Define topic pools for each category
    const topicPools = {
      science: [
        "quantum mechanics",
        "black holes",
        "photosynthesis",
        "DNA replication",
        "climate science",
        "neuroscience",
        "particle physics",
        "evolution",
        "astronomy",
        "chemistry of everyday life",
      ],
      technology: [
        "artificial intelligence",
        "blockchain",
        "quantum computing",
        "cybersecurity",
        "space exploration",
        "renewable energy",
        "biotechnology",
        "robotics",
        "the internet",
        "semiconductors",
      ],
      history: [
        "ancient civilizations",
        "the Renaissance",
        "industrial revolution",
        "world wars",
        "ancient trade routes",
        "scientific discoveries",
        "cultural movements",
        "famous explorers",
        "ancient philosophy",
        "historical inventions",
      ],
      philosophy: [
        "ethics and morality",
        "existentialism",
        "stoicism",
        "epistemology",
        "philosophy of mind",
        "political philosophy",
        "logic and reasoning",
        "aesthetics",
        "metaphysics",
        "philosophy of science",
      ],
    };

    // Determine the category
    let selectedCategory = context.category || "random";
    if (selectedCategory === "random") {
      const categories = ["science", "technology", "history", "philosophy"] as const;
      selectedCategory =
        categories[Math.floor(Math.random() * categories.length)];
    }

    // Select a topic
    let selectedTopic = context.topic;
    if (!selectedTopic) {
      const topics =
        topicPools[selectedCategory as keyof typeof topicPools] || [];
      selectedTopic = topics[Math.floor(Math.random() * topics.length)];
    }

    logger?.info("📝 [learningContentTool] Selected topic and category:", {
      topic: selectedTopic,
      category: selectedCategory,
    });

    // Create a prompt structure for generating content
    const lengthGuides = {
      short: "2-3 sentences, concise and to the point",
      medium: "1-2 short paragraphs, engaging and informative",
      long: "2-3 paragraphs, detailed and comprehensive",
    };

    const contentPrompt = {
      topic: selectedTopic,
      category: selectedCategory,
      lengthGuide: lengthGuides[context.length || "medium"],
    };

    logger?.info(
      "✅ [learningContentTool] Content generation parameters prepared",
      contentPrompt,
    );

    // Return the structured prompt data
    // The agent will use this to generate the actual educational content
    return {
      content: JSON.stringify(contentPrompt),
      topic: selectedTopic,
      category: selectedCategory,
      funFact: `This is a ${context.length || "medium"} length learning message about ${selectedTopic}`,
    };
  },
});

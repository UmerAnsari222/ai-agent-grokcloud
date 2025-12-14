import readline from "node:readline/promises";

import Groq from "groq-sdk";
import { tavily } from "@tavily/core";

const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const messages = [
    {
      role: "system",
      content: `You are a smart assistant who answers the asked questions.
        You have access to following tools:
        1. webSearch({ query } : {query: string}) //Search the latest information and realtime data on the internet.
        `,
    },
    // {
    //   role: "user",
    //   content: `When was i phone 16 launched?`,
    // },
  ];

  while (true) {
    const question = await rl.question("You: ");

    if (question === "/bye") {
      break;
    }

    messages.push({
      role: "user",
      content: question,
    });

    while (true) {
      const completion = await groq.chat.completions.create({
        temperature: 0,
        model: "llama-3.3-70b-versatile",
        messages: messages,
        tools: [
          {
            type: "function",
            function: {
              name: "webSearch",
              description:
                "Search the latest information and realtime data on the internet.",
              parameters: {
                // JSON Schema object
                type: "object",
                properties: {
                  query: {
                    type: "string",
                    description: "The search query to perform search on.",
                  },
                },
                required: ["query"],
              },
            },
          },
        ],
      });

      const toolCalls = completion.choices[0].message.tool_calls;

      messages.push(completion.choices[0].message);

      if (!toolCalls) {
        console.log(`Assistant: ${completion.choices[0].message.content}`);
        // return;
        break;
      }

      for (const tool of toolCalls) {
        // console.log(`tool: `, tool);
        const functionName = tool.function.name;
        const functionArgs = tool.function.arguments;

        if (functionName === "webSearch") {
          const functionResult = await webSearch(JSON.parse(functionArgs));
          // console.log("Tool Result: ", functionResult);
          messages.push({
            role: "tool",
            tool_call_id: tool.id,
            name: functionName,
            content: functionResult,
          });
        }
      }
    }
  }

  rl.close();
}

main();

async function webSearch({ query }) {
  const response = await tvly.search(query);

  // console.log("TVLY RESPONSE: ", response);

  const finalResult = response.results
    .map((result) => result.content)
    .join("\n\n");

  // return "Iphone 16 launched on 29 september 2024.";
  return finalResult;
}

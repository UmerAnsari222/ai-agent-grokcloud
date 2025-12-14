import Groq from "groq-sdk";
import { tavily } from "@tavily/core";
import NodeCache from "node-cache";

const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const cache = new NodeCache();

export async function generate(userMessage, threadId) {
  const baseMessages = [
    {
      role: "system",
      content: `You are a smart personal assistant.
                  who answers the asked questions if you know the answer it in plain English.
                  if your knowledge cutoff is exceeded, use the web search tool to find the answer.
                  You have access to following tools:
                  webSearch({ query } : {query: string}) //Search the latest information and realtime data on the internet.
                  Make sure to use the webSearch tool when the question is about current events or recent information.
                  Remember to answer in concise and clear manner.
                  Provide accurate and helpful information to the user.

                  Example:
                  Q: When was Iphone 16 launched?
                  A: (Use webSearch to find the answer)

                  Q: What is the capital of France?
                  A: The capital of France is Paris.

                  Q: Who is the CEO of Tesla?
                  A: (Use webSearch to find the answer)

                  Q: What is the weather like today in New York?
                  A: (Use webSearch to find the answer)

                  current date and time: ${new Date().toUTCString()}
                  `,
    },
  ];

  const messages = cache.get(threadId) ?? baseMessages;

  messages.push({
    role: "user",
    content: userMessage,
  });

  const MAX_RETRIES = 10;
  let count = 0;

  while (true) {
    if (count > MAX_RETRIES) {
      return "Sorry could find anything please try again";
    }
    count++;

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
      //   console.log(`Assistant: ${completion.choices[0].message.content}`);
      cache.set(threadId, messages);
      console.log("NodeCache: ", cache);
      return completion.choices[0].message.content;
      //   break;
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

async function webSearch({ query }) {
  const response = await tvly.search(query);

  // console.log("TVLY RESPONSE: ", response);

  const finalResult = response.results
    .map((result) => result.content)
    .join("\n\n");

  // return "Iphone 16 launched on 29 september 2024.";
  return finalResult;
}

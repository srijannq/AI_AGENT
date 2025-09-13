import OpenAI from "openai";
import dotenv from "dotenv";
import { getCurrentWeather, getLocation } from "./tools.js";
import fs from "fs";
import { parse } from "path";
import { json } from "stream/consumers";
dotenv.config({ path: "secret.env" });
export const openai = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});
/**
 * Goal - build an agent that can answer any question involving my current location and weather.
 */
const filePath = "./history.json";
const tools = [
  {
    type: "function",
    function: {
      name: "getLocation",
      description: "Get the user's current location",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getCurrentWeather",
      description: "Get current weather for a location",
      parameters: {
        type: "object",
        properties: {
          cityName: {
            type: "string",
            description: "The city to get weather for",
          },
          countryName: {
            type: "string",
            description: "The country where the city is located",
          },
        },
        required: ["cityName", "countryName"],
      },
    },
  },
];

// console.log(await getCurrentWeather("Bengaluru", "India"));
let history;
let messages = [];
if (fs.existsSync(filePath)) {
  history = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  messages = history;
}

async function agent(query) {
  if (!fs.existsSync(filePath)) {
    messages = [
      {
        role: "system",
        content:
          "You are a helpful AI assistant.Provide specific answers by using the tools you are provided rather than generic answers.Always Check for the tools to provide the specific answer .If User asks about previous questions or reference about previous questions in the new question check the provided context and answer thoughtfully",
      },
      {
        role: "user",
        content: query,
      },
    ];
  } else {
    messages.push({
      role: "user",
      content: query,
    });
  }
  console.log(messages);
  const MAX_ITERATION = 5;
  for (let i = 0; i < MAX_ITERATION; i++) {
    console.log(`Current Iteration ${i + 1}`);
    let response = null;
    try {
      response = await openai.chat.completions.create({
        model: "gemini-2.5-flash",
        messages,
        tools,
      });
    } catch (error) {
      console.log(error);
    }

    const result = response;
    console.log(result);
    const resultMessage = response.choices[0];
    const { finish_reason: finishReason, message } = resultMessage;
    console.log(message.tool_calls);
    const { content, tool_calls: toolCalls } = message;
    if (finishReason === "stop") {
      messages.push({ role: "assistant", content: content });
      return { responseMessage: message, messagesArray: messages };
    } else if (finishReason === "tool_calls") {
      messages.push(message);
      for (let toolCall of toolCalls) {
        const { arguments: args, name } = toolCall.function;

        if (name === "getLocation") {
          const location = await getLocation();
          console.log(location);
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            name: name,
            content: location,
          });
        }
        if (name === "getCurrentWeather") {
          const functionArgs = JSON.parse(toolCall.function.arguments);
          const { countryName, cityName } = functionArgs;
          console.log(countryName);
          console.log(cityName);
          const weather = JSON.stringify(
            await getCurrentWeather(cityName, countryName)
          );
          console.log(weather);
          console.log(toolCall.id);

          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            name: name,
            content: weather,
          });
        }
      }
    }
  }
}

const { responseMessage, messagesArray } = await agent(
  "Looking at our conversation history, what was the last question that I asked ?"
);
console.log(responseMessage);
console.log(messagesArray);
fs.writeFileSync("./history.json", JSON.stringify(messagesArray));

/**
 * Challenge:
 * Write the logic for the "tool_calls" finish reason.
 * Console.log the function response.
 * Notes:
 * - Assume our functions won't ever have any arguments. We'll
 *   update this later
 * - Notice that "tool_calls" is an array, and account for that
 *   when writing your code
 * - Don't worry about pushing any messages to the messages array yet
 */

// const weather = await getWeatherData();
// const location = await getLocation();
// const response = await openai.chat.completions.create({
//   model: "gemini-2.5-flash",
//   messages: [
//     {
//       role: "user",
//       content: `Give me a list of activity ideas based on my current location of ${location}  and weather of ${weather}`,
//     },
//   ],
// });

// console.log(JSON.stringify(result.choices[0].message.content));

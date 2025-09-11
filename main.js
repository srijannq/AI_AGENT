import OpenAI from "openai";
import dotenv from "dotenv";
import { getCurrentWeather, getLocation } from "./tools.js";
import fs from "fs";
import { parse } from "path";
dotenv.config({ path: "secret.env" });
export const openai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});
/**
 * Goal - build an agent that can answer any question involving my current location and weather.
 */
const systemPrompt = `
You cycle through Thought, Action, PAUSE, Observation. At the end of the loop you output a final Answer. Your final answer should be highly specific to the observations you have from running
the actions.
1. Thought: Describe your thoughts about the question you have been asked.
2. Action: run one of the actions available to you - then return PAUSE.
3. PAUSE
4. Observation: will be the result of running those actions.

Available actions:
- getCurrentWeather: 
    E.g. getCurrentWeather: Salt Lake City
    Returns the current weather of the location specified.
- getLocation:
    E.g. getLocation: null
    Returns user's location details. No arguments needed.

Example session:
Question: Please give me some ideas for activities to do this afternoon.
Thought: I should look up the user's location so I can give location-specific activity ideas.
Action: getLocation: null
PAUSE

You will be called again with something like this:
Observation: "New York City, NY"

Then you loop again:
Thought: To get even more specific activity ideas, I should get the current weather at the user's location.
Action: getCurrentWeather: New York City
PAUSE

You'll then be called again with something like this:
Observation: { location: "New York City, NY", forecast: ["sunny"] }

You then output:
Answer: <Suggested activities based on sunny weather that are highly specific to New York City and surrounding areas.>

Follow the thought and action patterns in the examples provided do not add anything else like 1. or 2. before the words thought and action
`;
/**
 * Challenge: Set up the function
 * 1. Create a function called `agent` that takes a `query` as a parameter
 * 2. Create a messages array that follows the pattern openai expects for
 *    its chat completions endpoint. The first message should be the system
 *    prompt we wrote above, and the second message should be the query
 *    from the user found in the `agent` function parameter.
 * 3. Move the code below inside the function (and uncomment it)
 * 4. Call the function with a string query of any kind and see what gets returned.
 */
const availableFunctions = {
  getLocation: getLocation,
  getCurrentWeather: getCurrentWeather,
};
async function agent(query) {
  const messages = [
    {
      role: "system",
      content: systemPrompt,
    },
    {
      role: "user",
      content: query,
    },
  ];
  const MAX_ITERATION = 5;
  for (let i = 0; i < MAX_ITERATION; i++) {
    console.log(`Current Iteration ${i + 1}`);

    const response = await openai.chat.completions.create({
      model: "gemini-2.5-flash",
      messages,
    });
    const resultMessage = response.choices[0].message.content;
    console.log(resultMessage);
    messages.push({ role: "assistant", content: resultMessage });
    const actionRegex = /^Action: (\w+): (.*)$/;
    const resultMessageArray = resultMessage.split("\n");
    console.log(resultMessageArray);
    const foundActionString = resultMessageArray.find((s) =>
      actionRegex.test(s)
    );
    console.log(foundActionString);
    // Action: getLocation: null
    if (foundActionString) {
      const match = foundActionString.match(actionRegex);
      const functionName = match[1];

      const parameter = match[2];
      if (!availableFunctions.hasOwnProperty(functionName)) {
        throw new Error(`Unknown action: ${functionName}:${parameter}`);
      }
      const observations = await availableFunctions[functionName](parameter);
      console.log(observations);
      messages.push({
        role: "assistant",
        content: `Observations: ${observations}`,
      });
    } else {
      console.log("Agent Finished Answering");
      return resultMessage;
    }
  }
}
console.log(
  await agent(
    "What are some activity ideas that I can do this afternoon based on my location and weather?"
  )
);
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
/**
 * PLAN:
 * 1. Split the string on the newline character \n
 * 2. Search through the array of strings for one that has "Action:"
 * 3. Parse the action (function and parameter) from the string
 * 4. Calling the function
 * 5. Add an "Obversation" message with the results of the function call
 */
/**
 * CHALLENGE:
 * 1. Split the string on the newline character ("\n")
 * 2. Search through the array of strings for one that has "Action:"
 *      regex to use:
 *      const actionRegex = /^Action: (\w+): (.*)$/
 * 3. Parse the action (function and parameter) from the string
 */

/**
 * CHALLENGE:
 * 4. Calling the function
 * 5. Add an "Obversation" message with the results of the function call
 */
// console.log(functionName(parameter));

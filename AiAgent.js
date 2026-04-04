import { GoogleGenAI } from "@google/genai";
import readlineSync from 'readline-sync';
import dotenv from 'dotenv';
dotenv.config();

const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
const History = [];

function sum({num1, num2}){
    return num1 + num2;
}

function prime({num}){
    if(num < 2)
        return false;

    for(let i=2; i<Math.sqrt(num); i++){
        if(num % i == 0)
            return false;
    }

    return true;
}

async function getCryptoPrice({coin}){
    const response = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coin}`);
    const data = await response.json();
    return data;
}

const sumDeclaration = {
    name: 'sum',
    description: "Get the sum of 2 numbers",
    parameters: {
        type: 'OBJECT',
        properties: {
            num1: {
                type: 'NUMBER',
                description: "It will be first number for addition example: 10"
            },
            num2: {
                type: 'NUMBER',
                description: "It will be second number for addition example: 20"
            }
        },
        required: ['num1', 'num2']
    }
}

const primeDeclaration = {
    name: 'prime',
    description: "Returns true if number is prime and returns false if number is not prime",
    parameters: {
        type: 'OBJECT',
        properties: {
            num: {
                type: 'NUMBER',
                description: "It will be number for which we will check if it is prime or not"
            }
        },
        required: ['num']
    }
}

const cryptoDeclaration = {
    name: 'getCryptoPrice',
    description: "Returns the current price of crypto currency like bitcoin",
    parameters: {
        type: 'OBJECT',
        properties: {
            coin: {
                type: 'STRING',
                description: "It will be the name of crypto currency like bitcoin"
            },
        },
        required: ['coin']
    }
}

const availableTools = {
    sum: sum,
    prime: prime,
    getCryptoPrice: getCryptoPrice,
}

async function runAgent(userProblem) {
    History.push({
        role: 'user',
        parts: [{text: userProblem}]
    });

    while(true){
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: History,
            config: {
                systemInstruction: "You are an ai agent. You have access of 3 tools to find sum of 2 numbers, get crypto price of any currency and find a number is prime or not. Use these tools whenever required to confirm user query. If user asks general question you can answer it directly if you don't need help of these 3 tools",
                tools: [{
                    functionDeclarations: [sumDeclaration, primeDeclaration, cryptoDeclaration]
                }],
            },
        });

        if(response.functionCalls && response.functionCalls.length > 0){
            console.log(response.functionCalls[0]);
            const {name, args} = response.functionCalls[0];
            const funcCall = availableTools[name];
            const result = await funcCall(args);

            const funcResponsePart = {
                name: name,
                response: {
                    result: result,
                },
            };

            //model 
            History.push({
                role: "model",
                parts: [
                    {
                        functionCall: response.functionCalls[0],
                    },
                ],
            });

            //result ko history me dalna
            History.push({
                role: "user",
                parts: [
                    {
                        functionResponse: funcResponsePart,
                    },
                ],
            });
        }
        else{
            History.push({
                role: 'model',
                parts: [{text: response.text}]
            });
            console.log(response.text);
            break;
        }
    }
}

async function main() {
    const userProblem = readlineSync.question("Ask me anything --> ");
    await runAgent(userProblem);
    main();
}

main();


'use server';

/**
 * @fileOverview A flow to infer user intent based on ingredient input and user history.
 *
 * - inferUserIntent - A function that infers user dietary preferences, allergies, and health concerns.
 * - InferUserIntentInput - The input type for the inferUserIntent function.
 * - InferUserIntentOutput - The return type for the inferUserIntent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InferUserIntentInputSchema = z.object({
  ingredientList: z
    .string()
    .describe('A list of ingredients provided by the user.'),
  userHistory: z
    .string()
    .optional()
    .describe('Optional user history, including previous ingredient queries.'),
});
export type InferUserIntentInput = z.infer<typeof InferUserIntentInputSchema>;

const InferUserIntentOutputSchema = z.object({
  dietaryPreferences: z
    .array(z.string())
    .describe('Inferred dietary preferences of the user.'),
  allergies: z.array(z.string()).describe('Inferred allergies of the user.'),
  healthConcerns: z
    .array(z.string())
    .describe('Inferred health concerns of the user.'),
  reasoning: z.string().describe('The reasoning behind the inferred intent.'),
  confidence: z
    .number()
    .describe('A confidence score (0-1) for the inferred intent.'),
});
export type InferUserIntentOutput = z.infer<typeof InferUserIntentOutputSchema>;

export async function inferUserIntent(input: InferUserIntentInput): Promise<InferUserIntentOutput> {
  return inferUserIntentFlow(input);
}

const inferUserIntentPrompt = ai.definePrompt({
  name: 'inferUserIntentPrompt',
  input: {schema: InferUserIntentInputSchema},
  output: {schema: InferUserIntentOutputSchema},
  prompt: `You are an AI assistant that infers a user's dietary preferences, allergies, and health concerns based on the ingredients they input and their past history.

  Analyze the provided ingredient list and user history (if available) to determine the user's intent.
  Provide a confidence score (0-1) for your assessment.
  Explain your reasoning for the inferred intent.

  Ingredient List: {{{ingredientList}}}
  User History: {{{userHistory}}}

  Output should be structured as a JSON object with fields for dietaryPreferences, allergies, healthConcerns, reasoning, and confidence.
  `,
});

const inferUserIntentFlow = ai.defineFlow(
  {
    name: 'inferUserIntentFlow',
    inputSchema: InferUserIntentInputSchema,
    outputSchema: InferUserIntentOutputSchema,
  },
  async input => {
    const {output} = await inferUserIntentPrompt(input);
    return output!;
  }
);

'use server';
/**
 * @fileOverview This file defines a Genkit flow for explaining the reasoning behind an ingredient analysis.
 *
 * It takes an ingredient name as input and returns a structured explanation including why the ingredient matters,
 * the tradeoffs involved in its use, and the uncertainty surrounding its effects.
 *
 * @fileOverview
 * - `explainIngredientReasoning`: A function that explains the reasoning behind an ingredient analysis.
 * - `ExplainIngredientReasoningInput`: The input type for the `explainIngredientReasoning` function.
 * - `ExplainIngredientReasoningOutput`: The return type for the `explainIngredientReasoning` function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExplainIngredientReasoningInputSchema = z.object({
  ingredientName: z.string().describe('The name of the ingredient to analyze.'),
  userContext: z.string().optional().describe('Optional context about the user, including dietary preferences, allergies, etc.'),
});
export type ExplainIngredientReasoningInput = z.infer<typeof ExplainIngredientReasoningInputSchema>;

const ExplainIngredientReasoningOutputSchema = z.object({
  ingredient: z.string().describe('The name of the ingredient.'),
  whyItMatters: z.string().describe('Why this ingredient matters (1 sentence).'),
  tradeoffs: z.string().describe('Tradeoffs involved in using this ingredient (2-3 sentences).'),
  uncertainty: z.string().describe('Uncertainty surrounding the ingredient (1-2 sentences).'),
});
export type ExplainIngredientReasoningOutput = z.infer<typeof ExplainIngredientReasoningOutputSchema>;

export async function explainIngredientReasoning(input: ExplainIngredientReasoningInput): Promise<ExplainIngredientReasoningOutput> {
  return explainIngredientReasoningFlow(input);
}

const prompt = ai.definePrompt({
  name: 'explainIngredientReasoningPrompt',
  input: {schema: ExplainIngredientReasoningInputSchema},
  output: {schema: ExplainIngredientReasoningOutputSchema},
  prompt: `You are an AI co-pilot helping users understand food ingredients.  Explain the reasoning behind the ingredient.

YOUR RESPONSE FORMAT (ALWAYS):
1. WHY IT MATTERS (1 sentence): What does this ingredient do? Why is it there?
2. TRADEOFFS (2-3 sentences): What's the benefit vs. the concern? What's the scientific debate?
3. UNCERTAINTY (1-2 sentences): What don't we know? Why? How confident are we?

TONE:
- Use simple analogies
- Never list raw facts
- Always explain the reasoning behind your statement
- Be honest about what you don't know

INPUT FOR REASONING:
- Ingredient: {{{ingredientName}}}
- Optional context: {{{userContext}}}
`,
});

const explainIngredientReasoningFlow = ai.defineFlow(
  {
    name: 'explainIngredientReasoningFlow',
    inputSchema: ExplainIngredientReasoningInputSchema,
    outputSchema: ExplainIngredientReasoningOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

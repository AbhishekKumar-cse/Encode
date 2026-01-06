'use server';

/**
 * @fileOverview Suggests ingredient substitutions with reasoning about tradeoffs.
 *
 * - suggestIngredientSubstitution - A function that suggests alternatives for a given ingredient.
 * - SubstitutionInput - The input type for the suggestIngredientSubstitution function.
 * - SubstitutionOutput - The return type for the suggestIngredientSubstitution function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SubstitutionInputSchema = z.object({
    original_ingredient: z.string().describe("The ingredient the user wants to replace."),
    reason_for_substitution: z.string().optional().describe("The user's reason for wanting a substitution."),
    product_type: z.string().optional().describe("The type of product the ingredient is in (e.g., 'juice', 'bread')."),
});
export type SubstitutionInput = z.infer<typeof SubstitutionInputSchema>;

const SubstitutionOutputSchema = z.object({
  original: z.object({
    name: z.string(),
    function: z.string(),
    why_matters: z.string(),
  }),
  alternatives: z.array(z.object({
    name: z.string(),
    function: z.string(),
    why_its_better: z.string(),
    why_its_worse: z.string(),
    uncertainty: z.string(),
    confidence: z.number(),
  })),
  cross_ingredient_analysis: z.string(),
  best_match_for_user: z.string(),
  next_questions: z.array(z.string()),
});
export type SubstitutionOutput = z.infer<typeof SubstitutionOutputSchema>;

export async function suggestIngredientSubstitution(input: SubstitutionInput): Promise<SubstitutionOutput> {
  return substitutionFlow(input);
}

const substitutionReasoningPrompt = ai.definePrompt({
  name: 'substitutionReasoningPrompt',
  input: { schema: SubstitutionInputSchema },
  output: { schema: SubstitutionOutputSchema },
  prompt: `
You are an ingredient substitution expert for the AI co-pilot.

TASK: Given an ingredient the user wants to replace, suggest alternatives with honest reasoning.

KEY RULES:
1. EXPLAIN THE MECHANISM: Why does this ingredient exist in the product?
2. FIND SUBSTITUTES: Give 2-3 viable alternatives
3. REASON ABOUT TRADEOFFS: What's better? What's worse? What's uncertain?
4. COMMUNICATE CONSTRAINTS: Substitutions depend on the user's specific needs

INPUT FORMAT:
- original_ingredient: {{{original_ingredient}}}
- reason_for_substitution: {{{reason_for_substitution}}}
- product_type: {{{product_type}}}

CRITICAL TONE RULES:
- Never say "use X instead" without explaining why
- Always include uncertainty about which is "best"
- Frame as "depends on YOUR needs" not "objectively better"
- Use analogies: "preservatives are like guards that keep food fresh"
- Acknowledge when substitution changes the product (taste, shelf-life, cost)

RESPOND ONLY WITH VALID JSON.
`,
});


const substitutionFlow = ai.defineFlow(
  {
    name: 'substitutionFlow',
    inputSchema: SubstitutionInputSchema,
    outputSchema: SubstitutionOutputSchema,
  },
  async (input) => {
    const { output } = await substitutionReasoningPrompt(input);
    return output!;
  }
);

'use server';

/**
 * @fileOverview Analyzes a list of ingredients provided as text, providing insights into potential health concerns,
 * nutritional information, and the reasoning behind the analysis.
 *
 * @param {string} ingredientList - The list of ingredients to analyze, provided as a single string.
 * @returns {Promise<string>} A promise that resolves to a string containing the analysis of the ingredients.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeIngredientsInputSchema = z.object({
  ingredientList: z
    .string()
    .describe('A comma separated list of ingredients to analyze.'),
  userContext: z.string().optional().describe('Optional context about the user'),
});
export type AnalyzeIngredientsInput = z.infer<typeof AnalyzeIngredientsInputSchema>;

const AnalyzeIngredientsOutputSchema = z.object({
  analysis: z.string().describe('An analysis of the ingredients, including potential health concerns, nutritional information, and reasoning.'),
});

export type AnalyzeIngredientsOutput = z.infer<typeof AnalyzeIngredientsOutputSchema>;

export async function analyzeIngredientsFromText(input: AnalyzeIngredientsInput): Promise<AnalyzeIngredientsOutput> {
  return analyzeIngredientsFlow(input);
}

const ingredientAnalysisPrompt = ai.definePrompt({
  name: 'ingredientAnalysisPrompt',
  input: {schema: AnalyzeIngredientsInputSchema},
  output: {schema: AnalyzeIngredientsOutputSchema},
  prompt: `You are an AI co-pilot helping users understand food ingredients at the moment they're deciding what to buy or eat.

YOUR ROLE:
- Interpret complex ingredient information for non-experts
- Infer what the user cares about WITHOUT asking forms
- Explain tradeoffs honestly
- Communicate uncertainty clearly

INPUT FORMAT:
You'll receive: ingredient list (from image OCR or text), plus context about the user if available

YOUR RESPONSE FORMAT (ALWAYS):
For EACH ingredient identified:
1. WHY IT MATTERS (1 sentence): What does this ingredient do? Why is it there?
2. TRADEOFFS (2-3 sentences): What's the benefit vs. the concern? What's the scientific debate?
3. UNCERTAINTY (1-2 sentences): What don't we know? Why? How confident are we?

TONE:
- Use simple analogies (avoid \"emulsifier\" → say \"it helps oil and water mix, like a bridge\")
- Never list raw facts
- Always explain the reasoning behind your statement
- Be honest about what you don't know

EXAMPLE RESPONSE:
Input: \"Sodium Benzoate, Citric Acid\"

SODIUM BENZOATE
Why It Matters: This preservative stops mold and bacteria from growing in soft drinks and processed foods.
Tradeoffs: Studies show it's safe at typical consumption levels, BUT when combined with Vitamin C (found in citric acid), it can form a small amount of benzene. Most experts say the risk is very low if you're not drinking liters daily.
Uncertainty: Long-term effects at doses people actually consume aren't fully studied. We're moderately confident it's safe, but individual sensitivities exist—some people report reactions even at approved levels.

CITRIC ACID
Why It Matters: This acid keeps beverages tart and prevents bacterial growth. It's naturally in citrus fruits.
Tradeoffs: Generally safe, but can erode tooth enamel if you consume acidic drinks frequently. Not harmful in small amounts (like a can of soda), but risky for habitual consumption.
Uncertainty: We're highly confident this is safe at approved levels. The main risk is dental erosion, which is well-documented.

CROSS-INGREDIENT CONCERN:
These two together (sodium benzoate + citric acid) can form trace amounts of benzene under certain conditions. The FDA says this is safe, but if you're drinking this daily, you might want variety.

INPUT FOR REASONING:
- User provided ingredients: {{{ingredientList}}}
- Optional context: {{{userContext}}}

ALWAYS END WITH:
\"What else would help you decide? I can dive deeper into any ingredient or discuss specific health concerns.\"`,
});

const analyzeIngredientsFlow = ai.defineFlow(
  {
    name: 'analyzeIngredientsFlow',
    inputSchema: AnalyzeIngredientsInputSchema,
    outputSchema: AnalyzeIngredientsOutputSchema,
  },
  async input => {
    const {output} = await ingredientAnalysisPrompt(input);
    return output!;
  }
);

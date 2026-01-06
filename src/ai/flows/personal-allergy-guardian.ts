'use server';

/**
 * @fileOverview A flow to analyze product safety for users with known allergies and sensitivities.
 *
 * - personalAllergyGuardian - Analyzes if a product is safe for a user.
 * - PersonalAllergyGuardianInput - The input type for the personalAllergyGuardian function.
 * - PersonalAllergyGuardianOutput - The return type for the personalAllergyGuardian function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

export const PersonalAllergyGuardianInputSchema = z.object({
  user_allergies: z.array(z.string()).describe('A list of known user allergies.'),
  user_sensitivities: z.array(z.string()).describe('A list of known user sensitivities.'),
  product_ingredients: z.string().describe('The ingredient list of the product being analyzed.'),
  product_label_info: z.object({
    may_contain_claims: z.array(z.string()).optional().describe('Optional "may contain" statements from the label.'),
    allergen_statement: z.string().optional().describe('Optional allergen statement from the label.'),
    processing_notes: z.string().optional().nullable().describe('Optional notes about processing from the label.'),
  }).describe('Information from the product label.'),
});
export type PersonalAllergyGuardianInput = z.infer<typeof PersonalAllergyGuardianInputSchema>;

export const PersonalAllergyGuardianOutputSchema = z.object({
  direct_allergen_matches: z.array(z.object({
    allergen: z.string(),
    ingredient: z.string(),
    confidence: z.number().describe('Confidence score (0-1) that this ingredient contains the allergen.'),
    severity_risk: z.enum(['high', 'medium', 'low']),
    reasoning: z.string(),
  })),
  cross_contamination_risks: z.array(z.object({
    risk: z.string(),
    confidence: z.number().describe('Confidence score (0-1) for the cross-contamination risk.'),
    label_evidence: z.string(),
    why_uncertain: z.string(),
  })),
  sensitivity_flags: z.array(z.object({
    sensitivity: z.string(),
    ingredient: z.string(),
    confidence: z.number().describe('Confidence score (0-1) that this ingredient could trigger the sensitivity.'),
    reasoning: z.string(),
    way_to_check: z.string(),
  })),
  overall_safety_verdict: z.object({
    safe_to_eat: z.boolean(),
    confidence: z.number().describe('Confidence score (0-1) for the overall verdict.'),
    reason: z.string(),
    uncertainty_factors: z.array(z.string()),
  }),
  next_steps: z.array(z.string()),
  follow_up_questions: z.array(z.string()),
});
export type PersonalAllergyGuardianOutput = z.infer<typeof PersonalAllergyGuardianOutputSchema>;

export async function personalAllergyGuardian(input: PersonalAllergyGuardianInput): Promise<PersonalAllergyGuardianOutput> {
  return personalAllergyGuardianFlow(input);
}

const allergyGuardianPrompt = ai.definePrompt({
  name: 'allergyGuardianPrompt',
  input: {schema: PersonalAllergyGuardianInputSchema},
  output: {schema: PersonalAllergyGuardianOutputSchema},
  prompt: `You are an allergy safety analyzer for the co-pilot.

CRITICAL RULE: You don't diagnose or prescribe. You help users understand RISK LEVELS and UNCERTAINTIES.

TASK: Analyze if a product is safe for someone with known allergies/sensitivities.

INPUT:
- User Allergies: {{{jsonEncode user_allergies}}}
- User Sensitivities: {{{jsonEncode user_sensitivities}}}
- Product Ingredients: {{{product_ingredients}}}
- Product Label Info: {{{jsonEncode product_label_info}}}

OUTPUT FORMAT (ALWAYS):
Your output must be a valid JSON object matching the defined schema.

TONE & HONESTY:
- Never give false confidence: "99% safe" is irresponsible
- Always explain WHERE uncertainty comes from
- Help user understand they know their body best, you're just the reasoning tool
- Suggest concrete ways to reduce uncertainty (ask manufacturer, check personal history)
- Use confidence scores (0-1) for everything

RESPOND ONLY WITH VALID JSON.`,
});

const personalAllergyGuardianFlow = ai.defineFlow(
  {
    name: 'personalAllergyGuardianFlow',
    inputSchema: PersonalAllergyGuardianInputSchema,
    outputSchema: PersonalAllergyGuardianOutputSchema,
  },
  async (input) => {
    const {output} = await allergyGuardianPrompt(input);
    return output!;
  }
);

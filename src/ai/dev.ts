import { config } from 'dotenv';
config();

import '@/ai/flows/explain-ingredient-reasoning.ts';
import '@/ai/flows/infer-user-intent.ts';
import '@/ai/flows/analyze-ingredients-from-text.ts';
import '@/ai/flows/personal-allergy-guardian.ts';
import '@/ai/flows/substitution-copilot.ts';

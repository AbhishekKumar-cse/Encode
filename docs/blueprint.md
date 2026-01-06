# **App Name**: NutriAI

## Core Features:

- Ingredient Analysis: Analyze ingredient lists from images or text to provide nutritional information and potential health concerns. Uses Gemini to process and understand the ingredients, even with variations in input.
- Intent Inference: Infer the user's dietary preferences, allergies, and health concerns based on their input and history, without requiring explicit forms. Leverages Gemini as a tool to understand and categorize user intent.
- Reasoning Explanation: Generate clear, multi-part reasoning for each ingredient, explaining why it matters, the tradeoffs involved, and the level of uncertainty. AI reasons about ingredient properties.
- Real-time Analysis Display: Display the analysis in real-time as the user types or uploads an image, providing instant feedback without requiring a submit button.
- User History Storage: Store user preferences, history, and saved analyses in Firestore to improve future recommendations and provide a personalized experience.
- Ingredient Data Storage: Store ingredient profiles, scientific names, use cases, health concerns, and regulatory status in Firestore for quick and easy access during analysis.
- Data Validation (Optional n8n Integration): Leverage n8n with webhooks to cross-reference ingredient data with external APIs like OpenFoodFacts API and Nutrition Data API, enhancing accuracy and confidence in the analysis.

## Style Guidelines:

- Primary color: Vibrant, food-related orange (#FF8C00) to evoke appetite and health, representing natural ingredients.
- Background color: Soft, desaturated off-white (#F5F5DC) provides a clean, neutral base to highlight content.
- Accent color: Earthy green (#90EE90), analogous to orange, suggests freshness and safety.
- Body and headline font: 'Inter', a sans-serif, is used for both headlines and body text, creating a modern, readable style.
- Use clear, informative icons for dietary restrictions, allergens, and ingredient categories. Use a consistent style throughout.
- Use a single input box layout for ingredient entry. Place the analysis results clearly below the input. Use whitespace generously to avoid overwhelming the user.
- Use subtle animations when displaying the analysis results, such as fading in or sliding from the side, to create a smooth user experience.
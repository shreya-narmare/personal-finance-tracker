// Simple keyword-based auto-categorization.
// Later you can swap this out for an LLM API call for smarter matching.

const CATEGORY_RULES = [
  { category: 'Groceries', keywords: ['grocery', 'supermarket', 'walmart', 'trader joe', 'whole foods', 'aldi', 'kroger'] },
  { category: 'Food & Drink', keywords: ['starbucks', 'coffee', 'restaurant', 'mcdonald', 'chipotle', 'doordash', 'uber eats', 'grubhub'] },
  { category: 'Transportation', keywords: ['uber', 'lyft', 'gas station', 'shell', 'chevron', 'parking', 'transit'] },
  { category: 'Utilities', keywords: ['electric', 'water bill', 'gas bill', 'internet', 'comcast', 'verizon', 'at&t'] },
  { category: 'Subscriptions', keywords: ['netflix', 'spotify', 'hulu', 'disney+', 'amazon prime', 'apple music'] },
  { category: 'Rent/Mortgage', keywords: ['rent', 'mortgage', 'landlord', 'property management'] },
  { category: 'Health', keywords: ['pharmacy', 'cvs', 'walgreens', 'doctor', 'dentist', 'clinic', 'hospital'] },
  { category: 'Entertainment', keywords: ['movie', 'cinema', 'theater', 'concert', 'steam', 'playstation', 'xbox'] },
  { category: 'Shopping', keywords: ['amazon', 'target', 'best buy', 'ikea', 'mall'] },
];

/**
 * Guess a category name based on merchant/description text.
 * @param {string} text - merchant name or transaction description
 * @returns {string} category name, defaults to 'Other'
 */
export function guessCategory(text) {
  if (!text) return 'Other';
  const lower = text.toLowerCase();

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return rule.category;
    }
  }
  return 'Other';
}

/**
 * Optional: smarter categorization using an LLM API call.
 * Call this from an API route (server-side) so your API key stays private.
 */
export async function guessCategoryWithAI(description, categories) {
  const response = await fetch('/api/categorize-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description, categories }),
  });
  const data = await response.json();
  return data.category;
}

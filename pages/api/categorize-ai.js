// Optional: server-side route that calls the Claude API to categorize
// a transaction more intelligently than the keyword-matching approach.
//
// Requires an ANTHROPIC_API_KEY environment variable set in your
// Vercel/local .env — never expose this key on the client.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { description, categories } = req.body;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 20,
        messages: [
          {
            role: 'user',
            content: `Categorize this transaction into exactly one of these categories: ${categories.join(', ')}.
Transaction: "${description}"
Respond with ONLY the category name, nothing else.`,
          },
        ],
      }),
    });

    const data = await response.json();
    const category = data.content?.[0]?.text?.trim() || 'Other';

    res.status(200).json({ category });
  } catch (error) {
    console.error('Categorization error:', error);
    res.status(500).json({ category: 'Other' });
  }
}

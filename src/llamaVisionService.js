
export async function analyzeReviewWithLlamaVision(
  base64Image,
  reviewText = "",
  rating = 5
) {
  const response = await fetch(
    "http://127.0.0.1:3001/api/analyze-review",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        image: base64Image,
        reviewText,
        rating,
      }),
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.error || `Analisis gagal (HTTP ${response.status}).`
    );
  }

  return result;
}

import { Quiz, StudySummary, Recommendation } from "./src/types";

async function runTests() {
  console.log("============= STARTING STUDY SYNC ACADEMIC TEST SUITE =============");
  const BASE_URL = "http://localhost:3000";

  let passed = 0;
  let failed = 0;

  async function test(name: string, fn: () => Promise<void>) {
    try {
      await fn();
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } catch (error: any) {
      console.error(`❌ [FAIL] ${name}`);
      console.error(`   Error details:`, error.message || error);
      failed++;
    }
  }

  // Test 1: Healthcheck Endpoint
  await test("GET /api/health - Returns standard server metadata", async () => {
    const res = await fetch(`${BASE_URL}/api/health`);
    if (!res.ok) throw new Error(`HTTP status ${res.status}`);
    const data = await res.json() as any;
    if (data.status !== "ok") throw new Error("Status is not 'ok'");
    if (typeof data.hasApiKey !== "boolean") throw new Error("hasApiKey should be a boolean");
  });

  // Test 2: History retrieval
  await test("GET /api/history - Returns array of study logs", async () => {
    const res = await fetch(`${BASE_URL}/api/history`);
    if (!res.ok) throw new Error(`HTTP status ${res.status}`);
    const data = await res.json() as any;
    if (!Array.isArray(data.history)) throw new Error("History is not an array");
    if (data.history.length === 0) throw new Error("History array is empty");
    const firstObj = data.history[0];
    if (!firstObj.id || !firstObj.type || !firstObj.title || !firstObj.timestamp) {
      throw new Error("History item missing core keys");
    }
  });

  // Test 3: Log-Activity API endpoint
  await test("POST /api/log-activity - Successfully registers user activities", async () => {
    const actPayload = {
      type: "test-run",
      title: "Ran Study Sync Validation Test Suite",
      details: "8 checks completed"
    };
    const res = await fetch(`${BASE_URL}/api/log-activity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(actPayload)
    });
    if (!res.ok) throw new Error(`HTTP status ${res.status}`);
    const data = await res.json() as any;
    if (!data.success) throw new Error("success should be true");
    if (!Array.isArray(data.history)) throw new Error("Response should return latest history array");
    
    // Check that our newly logged activity is pre-pended correctly in history
    const historyRes = await fetch(`${BASE_URL}/api/history`);
    const historyData = await historyRes.json() as any;
    const latest = historyData.history[0];
    if (latest.type !== "test-run" || latest.title !== "Ran Study Sync Validation Test Suite") {
      throw new Error(`Mismatched first history item. Received: ${JSON.stringify(latest)}`);
    }
  });

  // Test 4: Recommendations Engine
  await test("GET /api/recommendations - Generates adaptive recommendations", async () => {
    const res = await fetch(`${BASE_URL}/api/recommendations`);
    if (!res.ok) throw new Error(`HTTP status ${res.status}`);
    const data = await res.json() as any;
    if (!Array.isArray(data.recommendations)) throw new Error("Recommendations must be an array");
    data.recommendations.forEach((rec: Recommendation) => {
      if (!rec.id || !rec.type || !rec.title || !rec.description || !rec.metricLabel) {
        throw new Error(`Recommendation item missing required property, got: ${JSON.stringify(rec)}`);
      }
    });
  });

  // Test 5: Quiz Generation endpoint (Simulation or AI)
  await test("POST /api/quiz - Serves MCQ quiz based on subject text", async () => {
    const quizPayload = {
      subject: "Photosynthesis and Plants",
      difficulty: "Intermediate"
    };
    const res = await fetch(`${BASE_URL}/api/quiz`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(quizPayload)
    });
    if (!res.ok) throw new Error(`HTTP status ${res.status}`);
    const data = await res.json() as any;
    if (!data.id || !data.title || !data.subject || !data.questions) {
      throw new Error(`Quiz response missing core properties, got: ${JSON.stringify(data)}`);
    }
    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      throw new Error("Questions is not a populated array");
    }
    const firstQ = data.questions[0];
    if (!firstQ.id || !firstQ.question || !Array.isArray(firstQ.options) || typeof firstQ.correctOptionIndex !== "number") {
      throw new Error("Quiz question missing schema properties");
    }
  });

  // Test 6: PDF / Textbook Summarizer endpoint
  await test("POST /api/summary - Generates structured text summary", async () => {
    const summaryPayload = {
      rawText: "The mitochondria is the powerhouse of the cell. It generates chemical energy in the form of Adenosine Triphosphate (ATP).",
      title: "Cellular Biology Chapter 2"
    };
    const res = await fetch(`${BASE_URL}/api/summary`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(summaryPayload)
    });
    if (!res.ok) throw new Error(`HTTP status ${res.status}`);
    const data = await res.json() as StudySummary;
    if (!data.id || !data.title || !data.summaryText || !Array.isArray(data.keyConcepts) || !Array.isArray(data.takeaways)) {
      throw new Error(`Summary response missing core properties, got: ${JSON.stringify(data)}`);
    }
  });

  // Test 7: AI Chat Assistant endpoint
  await test("POST /api/chat - Returns tutor answer and grounding links", async () => {
    const chatPayload = {
      message: "Explain quantum superposition simply with references",
      history: [
        { sender: "user", content: "Hello" },
        { sender: "ai", content: "Hi! How can I assist you with your academic revision today?" }
      ],
      useGrounding: true
    };
    const res = await fetch(`${BASE_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(chatPayload)
    });
    if (!res.ok) throw new Error(`HTTP status ${res.status}`);
    const data = await res.json() as any;
    if (!data.content) throw new Error("Chat response should contain non-empty content string");
    if (!Array.isArray(data.groundingSources)) {
      throw new Error("groundingSources response field is missing or not an array");
    }
  });

  // Test 8: Quiz Study Hint Generation
  await test("POST /api/hint - Resolves clever educational clue to questions", async () => {
    const hintPayload = {
      question: "What is the primary function of chlorophyll in photosynthesis?",
      options: [
        "To absorb water from the underground roots",
        "To capture sunlight energy for glucose synthesis",
        "To release greenhouse gases during evening cycles",
        "To act as cell structural walls"
      ]
    };
    const res = await fetch(`${BASE_URL}/api/hint`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(hintPayload)
    });
    if (!res.ok) throw new Error(`HTTP status ${res.status}`);
    const data = await res.json() as any;
    if (!data.hint || typeof data.hint !== "string") {
      throw new Error("Hint response field is missing or invalid");
    }
  });

  console.log("\n============= TEST RESULTS =============");
  console.log(`TOTAL RUNS: ${passed + failed}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${failed}`);
  console.log("========================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();

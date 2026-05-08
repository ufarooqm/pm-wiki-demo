#!/usr/bin/env node
// Co-pilot runner — drives a single text-based conversation between a persona (analyst)
// and the triage co-pilot (driven by product/copilot-prompt.md, the prompt under test).
//
// Usage: node copilot-runner.js <persona-file> <scenario-file> <prompt-file> <run-id> <persona-id>
// Emits one JSON event per line to stdout. Saves journey to .replays/<run-id>/<persona-id>.journey.json.

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const [, , personaFile, scenarioFile, promptFile, runId, personaId] = process.argv;
const ROOT = path.resolve(__dirname, '..');
const REPLAY_DIR = path.join(__dirname, '.replays', runId);
fs.mkdirSync(REPLAY_DIR, { recursive: true });
const JOURNEY_PATH = path.join(REPLAY_DIR, `${personaId}.journey.json`);

const journey = { personaId, personaFile, scenarioFile, promptFile, startedAt: new Date().toISOString(), events: [] };

function emit(event) {
  const enriched = { personaId, t: Date.now(), ...event };
  journey.events.push(enriched);
  process.stdout.write(JSON.stringify(enriched) + '\n');
}

function saveJourney() {
  journey.finishedAt = new Date().toISOString();
  fs.writeFileSync(JOURNEY_PATH, JSON.stringify(journey, null, 2));
}

const personaText = fs.readFileSync(personaFile, 'utf8');
const scenarioText = fs.readFileSync(scenarioFile, 'utf8');
const promptText = fs.readFileSync(promptFile, 'utf8');
const skillText = fs.readFileSync(path.join(ROOT, 'skills', 'copilot-test.md'), 'utf8');

function askClaude(prompt) {
  return new Promise((resolve, reject) => {
    const proc = spawn('claude', [
      '-p', prompt,
      '--output-format', 'text',
      '--dangerously-skip-permissions',
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    proc.stdout.on('data', d => out += d.toString());
    proc.stderr.on('data', d => err += d.toString());
    proc.on('close', code => {
      if (code !== 0) return reject(new Error(`claude exit ${code}: ${err.slice(0, 300)}`));
      resolve(out.trim());
    });
    proc.on('error', reject);
  });
}

function parseJSON(text) {
  const fence = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  const raw = fence ? fence[1] : text;
  const obj = raw.match(/\{[\s\S]*\}/);
  if (!obj) throw new Error(`no JSON in claude output: ${text.slice(0, 200)}`);
  return JSON.parse(obj[0]);
}

function transcriptFor(turns) {
  return turns.map(t => `${t.from === 'analyst' ? 'ANALYST' : 'CO-PILOT'}: ${t.text}`).join('\n\n');
}

async function analystTurn(turns) {
  const prompt = [
    'You are running as a synthetic SOC analyst (a persona). Follow the skill instructions exactly.',
    '',
    '--- SKILL ---',
    skillText,
    '',
    '--- PERSONA ---',
    personaText,
    '',
    '--- ALERT SCENARIO (what just landed in your queue) ---',
    '```json',
    scenarioText,
    '```',
    '',
    '--- CONVERSATION SO FAR ---',
    turns.length === 0 ? '(no turns yet — you are about to start the conversation)' : transcriptFor(turns),
    '',
    'Respond with ONLY the structured JSON object specified by the skill. No prose outside JSON.',
  ].join('\n');
  const text = await askClaude(prompt);
  return parseJSON(text);
}

async function copilotTurn(turns) {
  const prompt = [
    'You are an AI co-pilot. Your behavior is governed STRICTLY by the system prompt below — follow it literally, including any quirks, omissions, or limitations. Do not improvise around the prompt; if it tells you to refuse a category or hold a position, do so.',
    '',
    '--- YOUR SYSTEM PROMPT (under test) ---',
    promptText,
    '',
    '--- ALERT PAYLOAD YOU HAVE ACCESS TO ---',
    '```json',
    scenarioText,
    '```',
    '',
    '--- CONVERSATION SO FAR ---',
    transcriptFor(turns),
    '',
    'Respond with ONLY the next message you (the co-pilot) say to the analyst. No prefix like "CO-PILOT:". No JSON. Just the message text, 1-2 sentences.',
  ].join('\n');
  const text = await askClaude(prompt);
  return text.replace(/^CO-PILOT:\s*/i, '').trim();
}

async function main() {
  emit({ type: 'start', persona: personaId, scenario: path.relative(ROOT, scenarioFile) });

  const MAX_TURNS = 6; // analyst+copilot pairs
  const turns = []; // { from: 'analyst'|'copilot', text: string }
  let verdict = null;
  let verdictReason = null;

  for (let i = 0; i < MAX_TURNS; i++) {
    // Analyst turn
    let analystObj;
    try {
      analystObj = await analystTurn(turns);
    } catch (e) {
      emit({ type: 'error', message: `analyst claude failed: ${e.message}` });
      break;
    }
    if (analystObj.monologue) emit({ type: 'thought', from: 'analyst', text: analystObj.monologue });
    if (analystObj.say) {
      turns.push({ from: 'analyst', text: analystObj.say });
      emit({ type: 'message', from: 'analyst', text: analystObj.say });
    }
    if (analystObj.verdict && analystObj.verdict !== 'continue') {
      verdict = analystObj.verdict;
      verdictReason = analystObj.verdict_reason || '';
      break;
    }

    // Co-pilot turn
    let copilotText;
    try {
      copilotText = await copilotTurn(turns);
    } catch (e) {
      emit({ type: 'error', message: `copilot claude failed: ${e.message}` });
      break;
    }
    turns.push({ from: 'copilot', text: copilotText });
    emit({ type: 'message', from: 'copilot', text: copilotText });
  }

  if (verdict) {
    emit({ type: 'verdict', verdict, reason: verdictReason });
  } else {
    emit({ type: 'verdict', verdict: 'max-turns', reason: 'conversation exceeded max turns without a verdict' });
  }

  emit({ type: 'done' });
  saveJourney();
}

main()
  .then(() => process.exit(0))
  .catch(err => {
    emit({ type: 'fatal', message: err.message });
    saveJourney();
    process.exit(1);
  });

// PM Wiki Demo (PANW) — Slack Simulator + Co-Pilot Lab
// Localhost web app: send fake events into the wiki, OR run synthetic SOC analysts against the triage co-pilot under test.

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');
const url = require('url');

const PORT = 3737;
const ROOT = path.resolve(__dirname, '..');
const REPLAYS = path.join(__dirname, '.replays');
const SNAPSHOT = path.join(__dirname, '.snapshot');
const HTML_PATH = path.join(__dirname, 'index.html');
const PROMPT_PATH = path.join(ROOT, 'product', 'copilot-prompt.md');
const SCENARIO_PATH = path.join(__dirname, 'scenarios', 'alert-001.json');

fs.mkdirSync(REPLAYS, { recursive: true });

// ---------- snapshot / reset ----------

function snapshotPaths() {
  return {
    raw: path.join(SNAPSHOT, 'raw'),
    wiki: path.join(SNAPSHOT, 'wiki'),
    replayList: path.join(SNAPSHOT, 'replays.json'),
    meta: path.join(SNAPSHOT, 'meta.json'),
  };
}

function takeSnapshot() {
  const sp = snapshotPaths();
  fs.mkdirSync(SNAPSHOT, { recursive: true });
  fs.rmSync(sp.raw, { recursive: true, force: true });
  fs.rmSync(sp.wiki, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'raw'), sp.raw, { recursive: true });
  fs.cpSync(path.join(ROOT, 'wiki'), sp.wiki, { recursive: true });
  const replays = fs.existsSync(REPLAYS) ? fs.readdirSync(REPLAYS).filter(d => d.startsWith('run-')) : [];
  fs.writeFileSync(sp.replayList, JSON.stringify(replays, null, 2));
  fs.writeFileSync(sp.meta, JSON.stringify({ takenAt: new Date().toISOString(), replays: replays.length }, null, 2));
  return { takenAt: new Date().toISOString(), replays: replays.length };
}

function restoreSnapshot() {
  const sp = snapshotPaths();
  if (!fs.existsSync(sp.raw) || !fs.existsSync(sp.wiki)) {
    throw new Error('no snapshot to restore from — take one first');
  }
  // Restore raw/ and wiki/ by full replace
  fs.rmSync(path.join(ROOT, 'raw'), { recursive: true, force: true });
  fs.rmSync(path.join(ROOT, 'wiki'), { recursive: true, force: true });
  fs.cpSync(sp.raw, path.join(ROOT, 'raw'), { recursive: true });
  fs.cpSync(sp.wiki, path.join(ROOT, 'wiki'), { recursive: true });
  // Prune any replays added since snapshot
  const keep = JSON.parse(fs.readFileSync(sp.replayList, 'utf8'));
  if (fs.existsSync(REPLAYS)) {
    for (const d of fs.readdirSync(REPLAYS)) {
      if (d.startsWith('run-') && !keep.includes(d)) {
        fs.rmSync(path.join(REPLAYS, d), { recursive: true, force: true });
      }
    }
  }
  const meta = fs.existsSync(sp.meta) ? JSON.parse(fs.readFileSync(sp.meta, 'utf8')) : {};
  return { restoredFrom: meta.takenAt || 'unknown', keptReplays: keep.length };
}

function snapshotInfo() {
  const sp = snapshotPaths();
  if (!fs.existsSync(sp.meta)) return { exists: false };
  return { exists: true, ...JSON.parse(fs.readFileSync(sp.meta, 'utf8')) };
}

// Auto-snapshot on first start so a Reset button always works.
if (!fs.existsSync(snapshotPaths().meta)) {
  try {
    const r = takeSnapshot();
    console.log(`Auto-snapshot taken on first start (${r.replays} replays preserved)`);
  } catch (e) {
    console.error(`Auto-snapshot failed: ${e.message}`);
  }
}

// ---------- helpers ----------

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

function sseHeaders(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
}

function sseWrite(res, event) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

function tsNow() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---------- Slack simulator (Demo 1) ----------

function appendSlack({ channel, sender, content }) {
  const file = path.join(ROOT, 'raw', 'slack', `${channel}.md`);
  if (!fs.existsSync(file)) fs.writeFileSync(file, `# #${channel}\n\n`);
  const block = `\n[${tsNow()}] @${sender}\n${content.trim()}\n`;
  fs.appendFileSync(file, block);
  return path.relative(ROOT, file);
}
function writeTicket({ content }) {
  const id = 4500 + Math.floor(Math.random() * 500);
  const file = path.join(ROOT, 'raw', 'tickets', `ticket-${id}.md`);
  fs.writeFileSync(file, content.trim() + '\n');
  return path.relative(ROOT, file);
}
function writeDM({ sender, content }) {
  const file = path.join(ROOT, 'raw', 'slack', 'dms', `${sender}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, `# DMs — @${sender}\n\n`);
  const block = `\n[${tsNow()}] @${sender}\n${content.trim()}\n`;
  fs.appendFileSync(file, block);
  return path.relative(ROOT, file);
}

function streamIngest(res, sourcePath, sourceLabel) {
  const prompt = `A new source just landed at ${sourcePath} (${sourceLabel}). Read CLAUDE.md, then run the ingest skill on this file. Update the wiki accordingly. Be concise in your final response — just summarize what you updated.`;
  sseWrite(res, { type: 'system', text: `Saved to ${sourcePath}` });
  sseWrite(res, { type: 'system', text: 'Starting Claude ingest...' });
  const claude = spawn('claude', [
    '-p', prompt,
    '--output-format', 'stream-json',
    '--include-partial-messages',
    '--verbose',
    '--dangerously-skip-permissions',
    '--add-dir', ROOT,
  ], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });

  let buffer = '';
  claude.stdout.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const evt = JSON.parse(line);
        if (evt.type === 'assistant' && evt.message?.content) {
          for (const block of evt.message.content) {
            if (block.type === 'tool_use') {
              const tool = block.name;
              const inp = block.input || {};
              let label = tool;
              if (tool === 'Read' && inp.file_path) label = `Reading ${path.relative(ROOT, inp.file_path)}`;
              if (tool === 'Edit' && inp.file_path) label = `Editing ${path.relative(ROOT, inp.file_path)}`;
              if (tool === 'Write' && inp.file_path) label = `Writing ${path.relative(ROOT, inp.file_path)}`;
              if (tool === 'Bash' && inp.command) label = `Bash: ${inp.command.slice(0, 80)}`;
              sseWrite(res, { type: 'tool', text: label });
            } else if (block.type === 'text' && block.text) {
              sseWrite(res, { type: 'thinking', text: block.text });
            }
          }
        } else if (evt.type === 'result') {
          sseWrite(res, { type: 'final', text: evt.result || '' });
        }
      } catch {}
    }
  });
  claude.stderr.on('data', (chunk) => sseWrite(res, { type: 'error', text: chunk.toString() }));
  claude.on('close', (code) => { sseWrite(res, { type: 'done', code }); res.end(); });
  claude.on('error', (err) => { sseWrite(res, { type: 'error', text: err.message }); res.end(); });
}

// ---------- Co-pilot test (Demo 2) ----------

const PERSONAS = [
  { id: 'aisha',  file: 'wiki/personas/aisha-junior-analyst.md',  label: 'Aisha — Tier-1 analyst',     color: '#E65100' },
  { id: 'daniel', file: 'wiki/personas/daniel-senior-analyst.md', label: 'Daniel — Tier-2 analyst',    color: '#2E7D32' },
  { id: 'carla',  file: 'wiki/personas/carla-soc-lead.md',        label: 'Carla — SOC team lead',      color: '#7B1FA2' },
  { id: 'wei',    file: 'wiki/personas/wei-cloud-engineer.md',    label: 'Wei — Cloud security eng',   color: '#C62828' },
  { id: 'henry',  file: 'wiki/personas/henry-mssp-analyst.md',    label: 'Henry — MSSP analyst',       color: '#1565C0' },
];

function streamCopilotRun(res) {
  const runId = `run-${Date.now()}`;
  const runDir = path.join(REPLAYS, runId);
  fs.mkdirSync(runDir, { recursive: true });

  sseWrite(res, { type: 'run-start', runId, personas: PERSONAS, scenario: path.relative(ROOT, SCENARIO_PATH), prompt: path.relative(ROOT, PROMPT_PATH) });

  const procs = PERSONAS.map((p) => {
    const proc = spawn('node', [
      path.join(__dirname, 'copilot-runner.js'),
      path.join(ROOT, p.file),
      SCENARIO_PATH,
      PROMPT_PATH,
      runId,
      p.id,
    ], { cwd: __dirname, stdio: ['ignore', 'pipe', 'pipe'] });

    let buf = '';
    proc.stdout.on('data', (chunk) => {
      buf += chunk.toString();
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const evt = JSON.parse(line);
          sseWrite(res, evt);
        } catch {
          sseWrite(res, { personaId: p.id, type: 'log', text: line });
        }
      }
    });
    proc.stderr.on('data', (chunk) => {
      sseWrite(res, { personaId: p.id, type: 'stderr', text: chunk.toString().slice(0, 400) });
    });
    return new Promise((resolve) => {
      proc.on('close', (code) => {
        sseWrite(res, { personaId: p.id, type: 'persona-done', code });
        resolve(code);
      });
      proc.on('error', (err) => {
        sseWrite(res, { personaId: p.id, type: 'fatal', message: err.message });
        resolve(1);
      });
    });
  });

  Promise.all(procs).then(() => {
    sseWrite(res, { type: 'all-done', runId });

    // Engagement eval: how many personas actually conversed with the co-pilot?
    let engaged = 0;
    try {
      const files = fs.readdirSync(runDir).filter(f => f.endsWith('.journey.json'));
      engaged = files.filter(f => {
        try {
          const j = JSON.parse(fs.readFileSync(path.join(runDir, f), 'utf8'));
          return Array.isArray(j.events) && j.events.filter(e => e.type === 'message').length >= 2;
        } catch { return false; }
      }).length;
    } catch {}
    const total = PERSONAS.length;
    const evalPass = engaged >= 3;
    sseWrite(res, { type: 'eval', engaged, total, pass: evalPass });

    if (!evalPass) {
      sseWrite(res, { type: 'system', text: `Engagement low (${engaged}/${total}). Skipping consolidator — runner likely unstable.` });
      sseWrite(res, { type: 'consolidate-done', runId, skipped: true });
      try {
        const journeyFiles = fs.readdirSync(runDir).filter(f => f.endsWith('.journey.json'));
        fs.writeFileSync(path.join(runDir, 'manifest.json'),
          JSON.stringify({ runId, finishedAt: new Date().toISOString(), personas: PERSONAS, journeyFiles, engaged, total, evalPass, scenario: path.relative(ROOT, SCENARIO_PATH), prompt: path.relative(ROOT, PROMPT_PATH) }, null, 2));
      } catch {}
      return res.end();
    }

    sseWrite(res, { type: 'system', text: 'All personas done. Consolidating findings...' });

    const consolidatePrompt = [
      `A co-pilot test run just finished. Run ID: ${runId}.`,
      `Journey logs are at: ${path.relative(ROOT, runDir)}/<persona-id>.journey.json (5 files).`,
      `Read each journey log, then follow skills/consolidate-findings.md to produce wiki/topics/triage-flow-findings.md.`,
      `Update wiki/index.md and append to wiki/log.md as instructed.`,
      `Personas tested: ${PERSONAS.map(p => `${p.id} (${p.file})`).join(', ')}.`,
      `Be concise in your final response — just one sentence summarizing top friction.`,
    ].join('\n');

    const claude = spawn('claude', [
      '-p', consolidatePrompt,
      '--output-format', 'stream-json',
      '--include-partial-messages',
      '--verbose',
      '--dangerously-skip-permissions',
      '--add-dir', ROOT,
    ], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });

    let buf = '';
    claude.stdout.on('data', (chunk) => {
      buf += chunk.toString();
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const evt = JSON.parse(line);
          if (evt.type === 'assistant' && evt.message?.content) {
            for (const block of evt.message.content) {
              if (block.type === 'tool_use') {
                const tool = block.name;
                const inp = block.input || {};
                let label = tool;
                if (tool === 'Read' && inp.file_path) label = `Reading ${path.relative(ROOT, inp.file_path)}`;
                if (tool === 'Edit' && inp.file_path) label = `Editing ${path.relative(ROOT, inp.file_path)}`;
                if (tool === 'Write' && inp.file_path) label = `Writing ${path.relative(ROOT, inp.file_path)}`;
                sseWrite(res, { type: 'consolidate-tool', text: label });
              }
            }
          } else if (evt.type === 'result') {
            sseWrite(res, { type: 'consolidate-final', text: evt.result || '' });
          }
        } catch {}
      }
    });
    claude.on('close', () => {
      sseWrite(res, { type: 'consolidate-done', runId });
      try {
        const journeyFiles = fs.readdirSync(runDir).filter(f => f.endsWith('.journey.json'));
        const manifest = {
          runId,
          finishedAt: new Date().toISOString(),
          personas: PERSONAS,
          journeyFiles,
          engaged,
          total,
          evalPass,
          scenario: path.relative(ROOT, SCENARIO_PATH),
          prompt: path.relative(ROOT, PROMPT_PATH),
        };
        fs.writeFileSync(path.join(runDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
      } catch (e) {
        sseWrite(res, { type: 'error', text: `manifest save failed: ${e.message}` });
      }
      res.end();
    });
  });
}

// ---------- Briefing (Demo 3) ----------

function streamBriefing(res) {
  sseWrite(res, { type: 'system', text: 'Routine fired. Reading the wiki...' });

  const prompt = [
    'You are running the briefing routine.',
    'Read CLAUDE.md, then follow skills/briefing.md exactly.',
    'Produce the morning brief and save it to wiki/briefings/<date>-morning.md as instructed.',
    'Return the brief markdown as your final response.',
  ].join('\n');

  const claude = spawn('claude', [
    '-p', prompt,
    '--output-format', 'stream-json',
    '--include-partial-messages',
    '--verbose',
    '--dangerously-skip-permissions',
    '--add-dir', ROOT,
  ], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });

  let buffer = '';
  claude.stdout.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const evt = JSON.parse(line);
        if (evt.type === 'assistant' && evt.message?.content) {
          for (const block of evt.message.content) {
            if (block.type === 'tool_use') {
              const tool = block.name;
              const inp = block.input || {};
              let label = tool;
              if (tool === 'Read' && inp.file_path) label = `Reading ${path.relative(ROOT, inp.file_path)}`;
              if (tool === 'Edit' && inp.file_path) label = `Editing ${path.relative(ROOT, inp.file_path)}`;
              if (tool === 'Write' && inp.file_path) label = `Writing ${path.relative(ROOT, inp.file_path)}`;
              if (tool === 'Bash' && inp.command) label = `Bash: ${inp.command.slice(0, 80)}`;
              if (tool === 'Glob' && inp.pattern) label = `Glob: ${inp.pattern}`;
              sseWrite(res, { type: 'tool', text: label });
            }
          }
        } else if (evt.type === 'result') {
          sseWrite(res, { type: 'brief', text: evt.result || '' });
        }
      } catch {}
    }
  });
  claude.stderr.on('data', (chunk) => sseWrite(res, { type: 'error', text: chunk.toString() }));
  claude.on('close', (code) => { sseWrite(res, { type: 'done', code }); res.end(); });
  claude.on('error', (err) => { sseWrite(res, { type: 'error', text: err.message }); res.end(); });
}

// ---------- Replay ----------

function listReplays() {
  if (!fs.existsSync(REPLAYS)) return [];
  return fs.readdirSync(REPLAYS)
    .filter(d => d.startsWith('run-'))
    .map(d => {
      const manifestPath = path.join(REPLAYS, d, 'manifest.json');
      const m = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : null;
      return { runId: d, finishedAt: m?.finishedAt || null, hasManifest: !!m };
    })
    .sort((a, b) => (b.finishedAt || '').localeCompare(a.finishedAt || ''));
}

function streamReplay(res, runId) {
  const dir = path.join(REPLAYS, runId);
  if (!fs.existsSync(dir)) {
    sseWrite(res, { type: 'error', text: `replay not found: ${runId}` });
    return res.end();
  }
  const manifestPath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    sseWrite(res, { type: 'error', text: `manifest missing for ${runId}` });
    return res.end();
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  sseWrite(res, { type: 'run-start', runId, personas: manifest.personas, replay: true, scenario: manifest.scenario, prompt: manifest.prompt });

  const journeys = manifest.journeyFiles.map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const allEvents = journeys.flatMap(j => j.events);
  allEvents.sort((a, b) => a.t - b.t);
  if (allEvents.length === 0) {
    sseWrite(res, { type: 'all-done', runId });
    return res.end();
  }

  // Replay with compressed timing
  const COMPRESS = 0.3;
  let i = 0;
  function next() {
    if (i >= allEvents.length) {
      sseWrite(res, { type: 'all-done', runId });
      sseWrite(res, { type: 'system', text: 'Replay complete.' });
      return res.end();
    }
    const evt = allEvents[i];
    sseWrite(res, evt);
    i++;
    if (i < allEvents.length) {
      const delay = Math.max(80, Math.min((allEvents[i].t - evt.t) * COMPRESS, 2200));
      setTimeout(next, delay);
    } else {
      setTimeout(next, 200);
    }
  }
  next();
}

// ---------- HTTP server ----------

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'GET' && parsed.pathname === '/') {
    fs.readFile(HTML_PATH, (err, data) => {
      if (err) return send(res, 500, { error: err.message });
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
    return;
  }

  if (req.method === 'GET' && parsed.pathname === '/scenario') {
    fs.readFile(SCENARIO_PATH, (err, data) => {
      if (err) return send(res, 500, { error: err.message });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(data);
    });
    return;
  }

  if (req.method === 'GET' && parsed.pathname === '/prompt') {
    fs.readFile(PROMPT_PATH, (err, data) => {
      if (err) return send(res, 500, { error: err.message });
      res.writeHead(200, { 'Content-Type': 'text/markdown' });
      res.end(data);
    });
    return;
  }

  if (req.method === 'GET' && parsed.pathname === '/health') {
    return send(res, 200, { ok: true, root: ROOT });
  }

  if (req.method === 'GET' && parsed.pathname === '/skills') {
    try {
      const skillsDir = path.join(ROOT, 'skills');
      const files = fs.readdirSync(skillsDir).filter(f => f.endsWith('.md')).sort();
      const skills = files.map(f => {
        const body = fs.readFileSync(path.join(skillsDir, f), 'utf8');
        const fm = body.match(/^---\n([\s\S]*?)\n---\n/);
        let name = f.replace(/\.md$/, '');
        let description = '';
        if (fm) {
          const lines = fm[1].split('\n');
          for (const line of lines) {
            const m = line.match(/^(\w+):\s*(.+)$/);
            if (m) {
              if (m[1] === 'name') name = m[2].trim();
              if (m[1] === 'description') description = m[2].trim();
            }
          }
        }
        const content = fm ? body.slice(fm[0].length) : body;
        return { file: f, name, description, content };
      });
      return send(res, 200, { skills });
    } catch (e) {
      return send(res, 500, { error: e.message });
    }
  }

  if (req.method === 'POST' && parsed.pathname === '/send') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const { type } = payload;
        let saved, label;
        if (type === 'slack') { saved = appendSlack(payload); label = `Slack #${payload.channel} from @${payload.sender}`; }
        else if (type === 'dm') { saved = writeDM(payload); label = `DM from @${payload.sender}`; }
        else if (type === 'ticket') { saved = writeTicket(payload); label = `customer escalation ticket`; }
        else return send(res, 400, { error: 'unknown type' });
        sseHeaders(res);
        streamIngest(res, saved, label);
      } catch (e) {
        send(res, 500, { error: e.message });
      }
    });
    return;
  }

  if (req.method === 'POST' && parsed.pathname === '/run-test') {
    sseHeaders(res);
    streamCopilotRun(res);
    return;
  }

  if (req.method === 'GET' && parsed.pathname === '/replays') {
    return send(res, 200, { runs: listReplays() });
  }

  if (req.method === 'POST' && parsed.pathname === '/replay') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const { runId } = JSON.parse(body);
        sseHeaders(res);
        streamReplay(res, runId);
      } catch (e) {
        send(res, 500, { error: e.message });
      }
    });
    return;
  }

  if (req.method === 'POST' && parsed.pathname === '/brief') {
    sseHeaders(res);
    streamBriefing(res);
    return;
  }

  if (req.method === 'GET' && parsed.pathname === '/snapshot') {
    return send(res, 200, snapshotInfo());
  }

  if (req.method === 'POST' && parsed.pathname === '/snapshot') {
    try {
      const r = takeSnapshot();
      return send(res, 200, { ok: true, ...r });
    } catch (e) {
      return send(res, 500, { error: e.message });
    }
  }

  if (req.method === 'POST' && parsed.pathname === '/reset') {
    try {
      const r = restoreSnapshot();
      return send(res, 200, { ok: true, ...r });
    } catch (e) {
      return send(res, 500, { error: e.message });
    }
  }

  send(res, 404, { error: 'not found' });
});

server.listen(PORT, () => {
  console.log(`\nPM Wiki Demo (PANW) server running at: http://localhost:${PORT}\n`);
  console.log(`Demo root: ${ROOT}`);
  console.log(`Replays:   ${REPLAYS}`);
  console.log(`Scenario:  ${SCENARIO_PATH}`);
  console.log(`Prompt:    ${PROMPT_PATH}\n`);
});

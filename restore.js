const fs = require('fs');
const readline = require('readline');

const transcriptPath = '/Users/hsh/.gemini/antigravity/brain/69bc820e-80a1-4ed7-b78e-d804f07864e2/.system_generated/logs/transcript.jsonl';

const filesToRestore = [
  '/Users/hsh/WorkspaceAI/CodebyAI/AgentHub/packages/frontend/src/app/page.tsx',
  '/Users/hsh/WorkspaceAI/CodebyAI/AgentHub/packages/frontend/src/app/projects/page.tsx',
  '/Users/hsh/WorkspaceAI/CodebyAI/AgentHub/packages/frontend/src/app/projects/[id]/page.tsx',
  '/Users/hsh/WorkspaceAI/CodebyAI/AgentHub/packages/frontend/src/app/agents/page.tsx',
  '/Users/hsh/WorkspaceAI/CodebyAI/AgentHub/packages/frontend/src/app/search/page.tsx',
  '/Users/hsh/WorkspaceAI/CodebyAI/AgentHub/packages/frontend/src/app/help/page.tsx'
];

const originals = {};

async function processLineByLine() {
  const fileStream = fs.createReadStream(transcriptPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    try {
      const entry = JSON.parse(line);
      if (entry.content && entry.content.includes('The following code has been modified to include a line number before every line')) {
        for (const file of filesToRestore) {
          if (!originals[file] && entry.content.includes(file)) {
            originals[file] = entry.content;
            console.log('Found original for', file);
          }
        }
      }
    } catch (e) {}
  }
  
  for (const file of Object.keys(originals)) {
     const lines = originals[file].split('\n');
     const restoredLines = [];
     for (const l of lines) {
       if (l.match(/^\d+:\s/)) {
         restoredLines.push(l.substring(l.indexOf(':') + 2));
       } else if (l.match(/^\d+:/)) {
         restoredLines.push(l.substring(l.indexOf(':') + 1));
       }
     }
     if (restoredLines.length > 0) {
       fs.writeFileSync(file, restoredLines.join('\n'));
       console.log('Restored', file, restoredLines.length, 'lines');
     } else {
       console.log('Failed to parse lines for', file);
     }
  }
}

processLineByLine().catch(console.error);

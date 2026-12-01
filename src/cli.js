import readline from 'node:readline';
import { MatchingEngine } from './engine.js';
import { parseCommand } from './parser.js';
import { handleCommand } from './commandHandler.js';

const engine = new MatchingEngine();

const terminal = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: '>>> ',
});

terminal.on('line', (line) => {
  try {
    const command = parseCommand(line);

    if (command.type === 'exit') {
      terminal.close();
      return;
    }

    const outputLines = handleCommand(engine, command);
    outputLines.forEach((outputLine) => console.log(outputLine));
  } catch (error) {
    console.log(`Erro: ${error.message}`);
  }

  terminal.prompt();
});

terminal.on('close', () => {
  process.exit(0);
});

terminal.prompt();

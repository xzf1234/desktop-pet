const fs = require('fs');
const path = require('path');
const { doveButtons } = require('./dove-copy');

const configPath = path.join(process.env.APPDATA || '', 'desktop-dog-pet', 'config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

config.interactionButtons = (config.interactionButtons || []).map((button) => ({
  ...button,
  ...(doveButtons[button.id] || {})
}));

fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');

for (const button of config.interactionButtons) {
  console.log(`${button.id}: ${button.label}`);
}

import {readFileSync} from 'node:fs';
import {inspectHandoff} from './owner-handoff-preflight.mjs';
const [expectedProject,ownerEmail,customDomain]=process.argv.slice(2);
if(!expectedProject||!ownerEmail||!customDomain){console.error('Usage: node scripts/check-owner-handoff.mjs PROJECT_ID OWNER_EMAIL CUSTOM_DOMAIN');process.exit(2);}
const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const candidate=inspectHandoff({expectedProject,ownerEmail,customDomain,studioConfig:json('../firebase-applet-config.json'),publicConfig:json('../apps/vite/client/lib/deployment-config.json').firebase,rulesText:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')});
console.log(JSON.stringify(candidate,null,2));
if(candidate.status!=='configuration_candidate')process.exitCode=1;
else console.log('Configuration-only pass. Provider ownership, rules, live data, Gmail and DNS remain unverified. Do not treat this as deploy authorization.');

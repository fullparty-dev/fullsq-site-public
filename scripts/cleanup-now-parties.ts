import { runAutoCleanup } from '../src/lib/auto-cleanup';

async function main() {
  console.log('--- Auto cleanup job started ---');
  const result = await runAutoCleanup();
  console.log(
    `Closed ${result.closedNow.updated} now-parties (3h) and ${result.closedEstablished.updated} established-parties (12h).`
  );
  console.log('--- Auto cleanup job finished ---');
}

main().catch((error) => {
  console.error('Auto cleanup job failed:', error);
  process.exitCode = 1;
});


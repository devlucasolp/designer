import { app } from './app.js';
import { config } from './config.js';

const start = async () => {
  try {
    // Future: initialize DB connection here
    console.log(`\n  🚀 Assinatura API`);
    console.log(`  ├─ Environment: ${config.nodeEnv}`);
    console.log(`  ├─ CORS origin: ${config.corsOrigin}`);

    app.listen(config.port, () => {
      console.log(`  └─ Listening:    http://localhost:${config.port}\n`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
};

start();

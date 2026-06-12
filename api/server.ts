/**
 * local server entry file, for local development
 */
import app from './app.js';
import { initDatabase } from './db/connection.js';
import { startScheduler, stopScheduler } from './services/scheduler.js';

/**
 * start server with port
 */
const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    console.log('正在初始化数据库...');
    await initDatabase();
    console.log('数据库初始化完成');

    console.log('正在启动定时任务调度器...');
    startScheduler();

    const server = app.listen(PORT, () => {
      console.log(`Server ready on port ${PORT}`);
      console.log('API服务已启动: http://localhost:' + PORT);
    });

    process.on('SIGTERM', () => {
      console.log('SIGTERM signal received');
      stopScheduler();
      server.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('SIGINT signal received');
      stopScheduler();
      server.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });
  } catch (err) {
    console.error('服务器启动失败:', err);
    process.exit(1);
  }
}

startServer();

export default app;
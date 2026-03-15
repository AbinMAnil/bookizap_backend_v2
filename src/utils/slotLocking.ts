import redis from '../config/redis.js';

export const lockSlot = async (workerId: number, date: string, time: string, durationMinutes: number) => {
  const lockKey = `lock:worker:${workerId}:${date}:${time}`;
  const isLocked = await redis.set(lockKey, 'locked', 'EX', 600, 'NX'); // Lock for 10 minutes
  return isLocked === 'OK';
};

export const releaseSlot = async (workerId: number, date: string, time: string) => {
  const lockKey = `lock:worker:${workerId}:${date}:${time}`;
  await redis.del(lockKey);
};

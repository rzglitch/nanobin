import dotenv from 'dotenv';

import { AdminAPI, DatabaseClient } from './db_client.js';

function randomString(length) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789-";
  const limit = Math.floor(256 / chars.length) * chars.length;
  let result = "";

  while (result.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length));

    for (const byte of bytes) {
      if (byte < limit) result += chars[byte % chars.length];
      if (result.length === length) break;
    }
  }

  return result;
}

dotenv.config();

console.log(await AdminAPI.createApp(randomString(32), "365d"));

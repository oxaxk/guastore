import { MongoClient } from 'mongodb';
import { mongoReservationStore } from './mongo-reservations.mjs';

let client;

export async function readLiveInventory(env) {
  if (env.GUA_MODE !== 'live' || env.VERCEL_ENV !== 'production' || !env.GUA_MONGO_URI) {
    return undefined;
  }
  client ??= new MongoClient(env.GUA_MONGO_URI, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 1800,
    timeoutMS: 2000,
  });
  // Checkout uses this same availability query. This read must never seed inventory.
  return mongoReservationStore(client, 'gua_shop').available();
}

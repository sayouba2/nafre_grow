export const SERVER_URL = (process.env.EXPO_PUBLIC_SERVER_URL || 'http://192.168.1.27:3000').replace(/\/+$/, '')

// How often to poll the sensors, in milliseconds
export const POLL_INTERVAL = 2000

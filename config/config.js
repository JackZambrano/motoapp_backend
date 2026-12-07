import dotenv from 'dotenv';
dotenv.config();

export const PORT = process.env.PORT
export const TOKEN_KEY = process.env.TOKEN_KEY
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h'
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '207634372334-0n6vnq153m0vcqamni6mru1ohjf8p675.apps.googleusercontent.com'
export const DB_CONNECTION = process.env.DB_CONNECTION
export const DB_HOST = process.env.DB_HOST
export const DB_PORT = process.env.DB_PORT
export const DB_DATABASE = process.env.DB_DATABASE
export const DB_USERNAME = process.env.DB_USERNAME
export const DB_PASSWORD =process.env.DB_PASSWORD

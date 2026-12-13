// Load environment variables from root .env (local dev) or backend/.env without overriding Docker env vars
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })
dotenv.config()

import app from './app.js'

import connectDB from './config/db.js'

const startServer = async () => {

    try {

        await connectDB()

        app.listen(process.env.PORT, () => {
            console.log(`the app is running on port ${process.env.PORT}`)
        })
    }

    catch (err) {

        console.log('server failed', err.message)
    }

}

startServer()

import app from './app'

import connectDB from './config/db'

import dotenv from 'dotenv/config'



const startServer = async () => {
    
    try {
        
            await connectDB()
        
        app.listen(process.env.PORT, () => {console.log('the app is running')
        })
    }

    catch (err) {
        

        console.log('server failed',err.message)
    }

}


startServer()
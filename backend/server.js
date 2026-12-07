import app from './app'

import dotenv from 'dotenv/config'


app.listen(process.env.PORT, () => {
    


console.log('the app is running')
})
import mongoose from 'mongoose'


const connectDB = async () => {
    

    try {
        await mongoose.connect(process.env.MONGO_URI)

        console.log('db is connected')

    } catch (err) {

        console.log('connection is failed',error.message)
        
        throw error

    }
}


export default connectDB
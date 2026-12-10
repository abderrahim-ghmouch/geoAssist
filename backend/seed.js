import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";

import connectDB from "./config/db.js";
import User from "./models/UserModel.js";

const users = [{
        firstName: "Demo",
        lastName: "Client",
        email: "client@geoassist.local",
        password: "Client123!",
        role: "Client"
    },
    {
        firstName: "Demo",
        lastName: "Technician",
        email: "technician@geoassist.local",
        password: "Technician123!",
        role: "Technician"
    }
];

const seedUsers = async function ()
{
    try {
         await connectDB();

               for (const user of users) {
                
                   const hashedPassword = await bcrypt.hash(user.password, 10);

                    const result = await User.updateOne({
                        email: user.email
                    }, {
                        $setOnInsert: {
                            firstName: user.firstName,
                            lastName: user.lastName,
                            email: user.email,
                            password: hashedPassword,
                            role: user.role
                        }
                    }, {
                        upsert: true
                    });

                    if (result.upsertedCount > 0) {
                        console.log(`Created: ${user.email}`)
                    } else {
                        console.log(`Already exists: ${user.email}`)
                    }
                }

              console.log("Database seeding completed.")

       }
        catch (error) {
            console.error("Seeding failed:", error)
        process.exitCode = 1

    } finally {
        await mongoose.disconnect()
    
    }
    

     }

seedUsers()

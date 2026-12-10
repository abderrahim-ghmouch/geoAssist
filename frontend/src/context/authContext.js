import {useState, createContext ,useContext} from "react"

import { Login as Request } from '../services/authservice'

 const AuthContext = createContext(null)

export const AuthProvider = function ({ children })
{
            const [user, setUser] = useState('')

            const [token, setToken] = useState('')

            const login = async function (email, password) {
        
                const response = await Request({ email, password })
                
                {
                                        
                                setUser(response.data.user)
            
                                setToken(response.data.token)
                                        
                                localStorage.setItem("token",token)
                            
                        return response.user.data
                }
        }
    
                const logout = function () {
                

                    setUser(null)

                    setToken(null)
                
                    localStorage.removeItem("token");
                }
    
        const value = {
            user,
            token,
            login, logout, isAuthenticated:Boolean(token)
        }


    return (
        <AuthContext.Provider value={value} >
            {children}
        </AuthContext.Provider>
        )

}   

export const useAuth = function () {
    
    return useContext(AuthContext)
}
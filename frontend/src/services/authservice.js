import api from "./api"

export const login = function (credintals) {
    

   return  api.post('/auth/login',credintals)
}   
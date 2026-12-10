import api from "./api"



export  const Login = async function (credintals) {
    

   return  api.post('/auth/login',credintals)
}   
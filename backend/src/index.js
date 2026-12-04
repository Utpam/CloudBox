import exprses from 'express'
import { configDotenv } from 'dotenv'
configDotenv()

const app = exprses()
const port = process.env.PORT || 8000

// routes 
import userRoutes from './routes/user.route.ts'

app.use('/api/user', userRoutes);



app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`)
})
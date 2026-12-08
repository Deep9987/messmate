// Local development server
import app from "./app.js";

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`MessMate API running on http://localhost:${port}`));

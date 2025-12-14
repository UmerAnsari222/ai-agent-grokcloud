import express from "express";
import cors from "cors";
import { generate } from "./chatbot.js";

const app = express();
const port = 3001;

app.use(express.json());
app.use(cors("*"));

app.get("/", (req, res) => {
  return res.json({ msg: "Welcome to ChatDPT!" });
});

app.post("/chat", async (req, res) => {
  const { message, threadId } = req.body;

  if (!message || !threadId) {
    return res.status(400).json({ msg: "All fields required" });
  }

  const result = await generate(message, threadId);

  return res.json({ msg: result });
});

app.listen(port, () => console.log(`Server is running on port: ${port}`));

import { Server } from "socket.io";
import { db } from "../drizzle/client";
import { todosTable } from "../drizzle/schema";
import { Client } from "pg"; // Import pg Client separately

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;
const NOTIFY_CHANNEL = 'todos_changes'; // Fixed: match the trigger channel name

const io = new Server({
  cors: {
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST"],
  },
});

io.listen(PORT);

io.httpServer?.on("listening", () => {
  console.log(`Socket.IO server is up and running on port ${PORT}`);
});

const listenerClient = new Client({
   connectionString: process.env.DATABASE_URL,
});

async function setupDbListener() {
  try {
    // Connect the dedicated listener client
    await listenerClient.connect();
    console.log("Listener client connected to PostgreSQL");

    // Remove the read-only setting
    await listenerClient.query(`LISTEN ${NOTIFY_CHANNEL}`);
    console.log(
      `Listening for database changes on channel '${NOTIFY_CHANNEL}'...`
    );

    listenerClient.on("notification", async (msg) => {
      console.log("Received raw DB notification:", msg);
      try {
        const payload = JSON.parse(msg.payload || "{}");
        console.log("Parsed DB notification payload:", payload);

        // Re-fetch the latest state
        const updatedTodos = await db.select().from(todosTable);
        console.log("Emitting updated todos to all clients:", updatedTodos);
        io.emit("todos", updatedTodos);
      } catch (e) {
        console.error(
          "Error parsing notification payload or emitting to Socket.IO:",
          e
        );
      }
    });

    listenerClient.on("error", (err) => {
      console.error("PostgreSQL listener client error:", err);
      // Implement reconnection logic
      setTimeout(() => {
        console.log("Attempting to reconnect listener...");
        setupDbListener();
      }, 5000);
    });

    listenerClient.on("end", () => {
      console.log("Listener client disconnected");
      // Attempt to reconnect
      setTimeout(() => {
        console.log("Attempting to reconnect listener...");
        setupDbListener();
      }, 5000);
    });
  } catch (err) {
    console.error("Failed to setup PostgreSQL listener:", err);
    // Retry after delay
    setTimeout(() => {
      console.log("Retrying listener setup...");
      setupDbListener();
    }, 5000);
  }
}

// Start the database listener when the server starts
setupDbListener();

io.on("connection", async (socket) => {
  console.log("A user connected:", socket.id);

  socket.on("requestTodos", async () => {
    try {
      const todos = await db.select().from(todosTable);
      console.log("Emitting todos to:", socket.id);
      socket.emit("todos", todos);
    } catch (error) {
      console.error("Error fetching todos:", error);
      socket.emit("error", "Failed to fetch todos");
    }
  });

  socket.on("disconnect", (reason) => {
    console.log("User disconnected:", socket.id, "reason:", reason);
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await listenerClient.end();
  io.close();
  process.exit(0);
});
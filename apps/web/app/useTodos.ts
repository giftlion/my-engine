import { useEffect, useState } from "react";
import { socket } from "./socket-client"; 

type Todo = {
  id: number;
  title: string;
  description: string | null;
  completed: boolean;
};

export const useTodos = () => {
  const [todos, setTodos] = useState<Todo[]>([]);

  useEffect(() => {
    console.log("useEffect running, socket state:", {
      connected: socket.connected,
      id: socket.id
    });

    const handleConnect = () => {
      console.log("🟢 CONNECT EVENT - Socket ID:", socket.id);
      console.log("📤 Emitting requestTodos");
      socket.emit("requestTodos");
    };

    const handleTodos = (newTodos: Todo[]) => {
      setTodos(newTodos);
    };

    const handleError = (message: string) => {
      console.error("❌ Socket error:", message);
    };

    socket.on("connect", handleConnect);
    socket.on("todos", handleTodos);
    socket.on("error", handleError);

    // Check if already connected
    if (socket.connected) {
      console.log("✅ Already connected, emitting requestTodos immediately");
      socket.emit("requestTodos");
    } else {
      console.log("⏳ Not connected yet, waiting for connect event");
    }

    return () => {
      console.log("🧹 Cleanup");
      socket.off("connect", handleConnect);
      socket.off("todos", handleTodos);
      socket.off("error", handleError);
    };
  }, []);

  console.log("Current todos state:", todos);
  return todos;
};
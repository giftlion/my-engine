"use client";
import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useTodos } from "./useTodos";
import { todo } from "node:test";
// import { socket } from "./socker-client";

type Todo = {
  id: number;
  title: string;
  description: string | null;
  completed: boolean;
};

export default function Home() {
  // const [todos, setTodos] = useState<Todo[]>([]);
  const todos = useTodos();
  
  console.log("Current todos state (render):", todos);

  return (
    <div className="flex flex-col items-center justify-center bg-background text-foreground min-h-screen">
      <h1 className="text-5xl font-bold mb-8">sync engine</h1>
      <div className="flex flex-col items-center justify-center mt-8 space-y-4">
        {todos.map((todo) => (
          <div
            key={todo.id}
            className="p-4 border rounded-lg shadow-sm w-80 text-center"
          >
            <h2
              className={`text-lg font-semibold ${
                todo.completed ? "line-through text-gray-500" : ""
              }`}
            >
              {todo.title}
            </h2>
          </div>
        ))}
      </div>
    </div>
  );
}

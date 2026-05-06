import type { StackConfig } from "@/types/card";

export const stacks = [
  { name: "react-nextjs", display: "React / Next.js", category: "frontend" },
  { name: "python", display: "Python", category: "language" },
  { name: "nodejs", display: "Node.js / Express", category: "backend" },
  { name: "langchain-langgraph", display: "LangChain / LangGraph", category: "ai-llm" },
  { name: "fastapi", display: "FastAPI", category: "backend" },
  { name: "docker-kubernetes", display: "Docker / Kubernetes", category: "devops" },
  { name: "typescript", display: "TypeScript", category: "language" },
  { name: "postgresql", display: "PostgreSQL", category: "database" },
  { name: "aws-cloud", display: "AWS / Cloud", category: "cloud" },
  { name: "golang", display: "Go (Golang)", category: "language" },
  { name: "vue-nuxt", display: "Vue / Nuxt", category: "frontend" },
  { name: "rust", display: "Rust", category: "language" },
  { name: "graphql", display: "GraphQL", category: "api" },
  { name: "react-native", display: "React Native", category: "mobile" },
  { name: "devops-cicd", display: "DevOps / CI-CD", category: "devops" }
] satisfies StackConfig[];


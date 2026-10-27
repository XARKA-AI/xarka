/// <reference types="vite/client" />

// React 18 warns on the camelCase `fetchPriority` prop, so images pass the lowercase
// HTML attribute through instead. Declare it so TypeScript accepts it.
declare module "react" {
  interface ImgHTMLAttributes<T> {
    fetchpriority?: "high" | "low" | "auto";
  }
}

export {};

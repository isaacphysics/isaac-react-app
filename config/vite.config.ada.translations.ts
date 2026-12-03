import { defineConfig } from "vite";
import { generateViteConfig } from "./vite.config.common";

// The translator site: Ada plus Crowdin In-Context.
export default defineConfig(
    generateViteConfig("ada", false, { crowdinInContext: true })
);

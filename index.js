#!/usr/bin/env node
import { Command } from "commander";
import { execa } from "execa";
import chalk from "chalk";
import fs from "fs";
import inquirer from "inquirer";

const program = new Command();

program
    .name("create-my-react-app")
    .description("Scaffold a React + Vite project")
    .argument("<project-name>", "name of the React project")
    .option("-w, --tailwind", "add TailwindCSS setup")
    .action(async (projectNames, options) => {
        const answers = await inquirer.prompt([
            {
                type: "input",
                name: "projectName",
                message: "Project Name?",
                default: "",
            },
            {
                type: "list",
                name: "language",
                message: "Which language do you want to use?",
                choices: ["JavaScript", "TypeScript"],
            },
            {
                type: "confirm",
                name: "useTailwind",
                message: "Do you want to add TailwindCSS?",
                default: false,
            },
        ])

        const projectName = answers?.projectName;
        const useTs = answers.language === 'TypeScript';
        const useTailwind = options.tailwind || answers.useTailwind;
        console.log(chalk.green(`🚀 Creating React app: ${projectName}`));

        // 1. Create project folder
        fs.mkdirSync(projectName);
        process.chdir(projectName);

        // 2. Initialize package.json
        await execa("npm", ["init", "-y"]);

        // 3. Install dependencies
        const deps = ["react", "react-dom"];
        const devDeps = ["vite"];

        if (useTs) {
            devDeps.push("typescript", "@types/react", "@types/react-dom");
        }

        if (useTailwind) {
            devDeps.push("tailwindcss", "postcss", "autoprefixer");
        }
        console.log(chalk.blue("📦 Installing dependencies..."));
        await execa("npm", ["install", ...deps]);
        await execa("npm", ["install", "-D", ...devDeps]);

        // 4. Update package.json scripts
        let pkg = JSON.parse(fs.readFileSync("package.json", "utf-8"));
        pkg.scripts = {
            dev: "vite",
            build: "vite build",
            preview: "vite preview",
        };
        fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2));

        if (useTs) {
            console.log(chalk.magenta("🎨 Setting up Typescript..."));
        }
        // 5. Create entry files
        const ext = useTs ? "tsx" : "jsx";
        fs.writeFileSync(
            "index.html",
            `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>${projectName}</title></head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.${ext}"></script>
  </body>
</html>`
        );

        fs.mkdirSync("src");

        const appCode = `import React from "react";

export const App = () => {
  return <h1 className="text-2xl font-bold text-blue-500">Hello from ${projectName} 🚀</h1>;
};
`;
        const mainCode = `import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";

${options.tailwind ? `import "./index.css";` : ""}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
`;

        fs.writeFileSync(`src/App.${ext}`, appCode);
        fs.writeFileSync(`src/main.${ext}`, mainCode);

        // 6. Tailwind setup
        if (useTailwind) {
            console.log(chalk.magenta("🎨 Setting up TailwindCSS..."));

            // config files
            fs.writeFileSync(
                "tailwind.config.js",
                `export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
`
            );
            fs.writeFileSync(
                "postcss.config.js",
                `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
`
            );

            // css file
            fs.writeFileSync(
                "src/index.css",
                `@tailwind base;
@tailwind components;
@tailwind utilities;`
            );
        }

        console.log(chalk.green("\n✅ Project created successfully!"));
        console.log(`👉 cd ${projectName} && npm run dev\n`);
    });

program.parse();

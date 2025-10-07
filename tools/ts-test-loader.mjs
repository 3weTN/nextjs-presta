import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { extname, resolve as resolvePath } from "node:path";
import ts from "typescript";

const projectRoot = resolvePath(
  fileURLToPath(new URL("../", import.meta.url))
);

const tsCompilerOptions = {
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2020,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  esModuleInterop: true,
  jsx: ts.JsxEmit.ReactJSX,
  allowJs: true,
};

function isTypeScriptFile(url) {
  return url.endsWith(".ts") || url.endsWith(".tsx");
}

export async function resolve(specifier, context, defaultResolve) {
  if (specifier === "next/headers" || specifier === "next/headers.js") {
    const stubPath = resolvePath(projectRoot, "tests/stubs/next-headers.ts");
    return {
      url: pathToFileURL(stubPath).href,
      shortCircuit: true,
    };
  }

  if (specifier.startsWith("@/")) {
    const resolvedPath = resolvePath(projectRoot, "src", specifier.slice(2));
    return {
      url: pathToFileURL(resolvedPath).href,
      shortCircuit: true,
    };
  }

  const isRelative =
    specifier.startsWith("./") ||
    specifier.startsWith("../") ||
    specifier.startsWith("/");

  if (isRelative && extname(specifier) === "") {
    const baseURL = context.parentURL
      ? fileURLToPath(new URL(".", context.parentURL))
      : projectRoot;
    const candidate = resolvePath(baseURL, `${specifier}.ts`);
    return {
      url: pathToFileURL(candidate).href,
      shortCircuit: true,
    };
  }

  try {
    return await defaultResolve(specifier, context, defaultResolve);
  } catch (error) {
    const isRelativeSpecifier =
      specifier.startsWith("./") || specifier.startsWith("../") || specifier.startsWith("/");

    if (!isRelativeSpecifier) {
      throw error;
    }

    const withTsExtension = specifier.endsWith(".ts")
      ? specifier
      : `${specifier}.ts`;
    return defaultResolve(withTsExtension, context, defaultResolve);
  }
}

export async function load(url, context, defaultLoad) {
  if (!url.startsWith("file:")) {
    return defaultLoad(url, context, defaultLoad);
  }

  let filename = fileURLToPath(url);
  let source;
  let extension = extname(filename);

  if (extension === "") {
    for (const candidateExt of [".ts", ".tsx"]) {
      const candidatePath = `${filename}${candidateExt}`;
      try {
        source = await readFile(candidatePath, "utf8");
        filename = candidatePath;
        extension = candidateExt;
        break;
      } catch {
        // try next extension
      }
    }
  } else if (extension === ".ts" || extension === ".tsx") {
    source = await readFile(filename, "utf8");
  }

  if (!source || (extension !== ".ts" && extension !== ".tsx")) {
    return defaultLoad(url, context, defaultLoad);
  }

  const { outputText } = ts.transpileModule(source, {
    compilerOptions: tsCompilerOptions,
    fileName: filename,
    transformers: undefined,
    reportDiagnostics: false,
  });

  return {
    format: "module",
    shortCircuit: true,
    source: outputText,
  };
}

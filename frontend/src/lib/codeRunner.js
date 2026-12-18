import { createBrowserEngine } from '@wasm-oj/browser'
import { DEFAULT_DETERMINISM, DEFAULT_RESOURCE_POLICY } from '@wasm-oj/core'
import { browserSource as clangSource } from '@wasm-oj/toolchain-clang'
import { browserSource as javaSource } from '@wasm-oj/toolchain-java'
import { browserSource as javascriptSource } from '@wasm-oj/toolchain-javascript'
import { browserSource as pythonSource } from '@wasm-oj/toolchain-python'

const toolchainBaseUrl = '/toolchains/'
const toolchains = [
  clangSource(toolchainBaseUrl),
  javaSource(toolchainBaseUrl),
  javascriptSource(toolchainBaseUrl),
  pythonSource(toolchainBaseUrl),
]

let enginePromise

function getEngine() {
  if (!globalThis.crossOriginIsolated) {
    throw new Error('The local runner needs cross-origin isolation headers. Restart the Vite server after updating the project.')
  }

  if (!enginePromise) {
    enginePromise = createBrowserEngine({ toolchains })
      .then(async engine => {
        await engine.ready()
        return engine
      })
      .catch(error => {
        enginePromise = undefined
        throw error
      })
  }

  return enginePromise
}

function pythonLiteral(value) {
  if (Array.isArray(value)) {
    return `[${value.map(pythonLiteral).join(', ')}]`
  }
  if (value === null) return 'None'
  if (typeof value === 'string') return JSON.stringify(value)
  return String(value)
}

function javaType(value) {
  if (Array.isArray(value)) return `${javaType(value[0] ?? 0)}[]`
  if (typeof value === 'string') return 'String'
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'number') return Number.isInteger(value) ? 'int' : 'double'
  return 'Object'
}

function javaLiteral(value) {
  if (Array.isArray(value)) {
    const type = value.length ? javaType(value[0]) : 'int'
    return `new ${type}[]{${value.map(javaLiteral).join(', ')}}`
  }
  if (typeof value === 'string') return JSON.stringify(value)
  if (value === null) return 'null'
  return String(value)
}

function cppType(value) {
  if (Array.isArray(value)) return `vector<${cppType(value[0] ?? 0)}>`
  if (typeof value === 'string') return 'string'
  if (typeof value === 'boolean') return 'bool'
  if (typeof value === 'number') return Number.isInteger(value) ? 'int' : 'double'
  return 'nullptr_t'
}

function cppLiteral(value) {
  if (Array.isArray(value)) {
    const type = value.length ? cppType(value[0]) : 'int'
    return `vector<${type}>{${value.map(cppLiteral).join(', ')}}`
  }
  if (typeof value === 'string') return JSON.stringify(value)
  if (value === null) return 'nullptr'
  if (value === true) return 'true'
  if (value === false) return 'false'
  return String(value)
}

function buildProgram(problem, language, code) {
  if (language === 'JavaScript') {
    const cases = JSON.stringify(problem.testCases.map(test => test.args))
    return {
      entry: 'main.js',
      language: 'javascript',
      source: `${code}
const solution = typeof ${problem.functionName} === 'function' ? ${problem.functionName} : null;
if (!solution) throw new Error('Define the ${problem.functionName} function.');
for (const args of ${cases}) console.log(JSON.stringify(solution(...args)));
`,
    }
  }

  if (language === 'Python') {
    const calls = problem.testCases
      .map(test => `print(json.dumps(${problem.functionName}(*${pythonLiteral(test.args)}), separators=(",", ":"), ensure_ascii=False))`)
      .join('\n')
    return {
      entry: 'main.py',
      language: 'python',
      source: `import json

${code}

${calls}
`,
    }
  }

  if (language === 'Java') {
    const invocations = problem.testCases.map(test => {
      const args = test.args.map(javaLiteral).join(', ')
      return `System.out.println(toJson(solution.${problem.functionName}(${args})));`
    }).join('\n        ')

    return {
      entry: 'Main.java',
      language: 'java',
      source: `import java.util.*;

${code}

public class Main {
    public static void main(String[] args) {
        Solution solution = new Solution();
        ${invocations}
    }

    private static String quote(String value) {
        return "\\"" + value.replace("\\\\", "\\\\\\\\")
            .replace("\\"", "\\\\\\"")
            .replace("\\b", "\\\\b")
            .replace("\\f", "\\\\f")
            .replace("\\n", "\\\\n")
            .replace("\\r", "\\\\r")
            .replace("\\t", "\\\\t") + "\\"";
    }

    private static String toJson(Object value) {
        if (value == null) return "null";
        if (value instanceof Optional<?>) {
            Optional<?> optional = (Optional<?>) value;
            return optional.isPresent() ? toJson(optional.get()) : "null";
        }
        if (value instanceof String) return quote((String) value);
        if (value instanceof Number || value instanceof Boolean) return value.toString();
        if (value instanceof int[]) {
            int[] values = (int[]) value;
            StringBuilder output = new StringBuilder("[");
            for (int i = 0; i < values.length; i++) {
                if (i > 0) output.append(",");
                output.append(toJson(values[i]));
            }
            return output.append("]").toString();
        }
        if (value instanceof Object[]) {
            Object[] values = (Object[]) value;
            StringBuilder output = new StringBuilder("[");
            for (int i = 0; i < values.length; i++) {
                if (i > 0) output.append(",");
                output.append(toJson(values[i]));
            }
            return output.append("]").toString();
        }
        if (value instanceof Iterable<?>) {
            StringBuilder output = new StringBuilder("[");
            for (Object item : (Iterable<?>) value) {
                if (output.length() > 1) output.append(",");
                output.append(toJson(item));
            }
            return output.append("]").toString();
        }
        return quote(value.toString());
    }
}
`,
    }
  }

  const invocations = problem.testCases.map((test, index) => {
    const argNames = test.args.map((value, argumentIndex) => {
      const name = `argument${index}_${argumentIndex}`
      return `${cppType(value)} ${name} = ${cppLiteral(value)};`
    })
    const args = test.args.map((_, argumentIndex) => `argument${index}_${argumentIndex}`).join(', ')
    return `${argNames.join('\n        ')}
        auto result${index} = solution.${problem.functionName}(${args});
        printJson(result${index});
        cout << endl;`
  }).join('\n        ')

  return {
    entry: 'main.cpp',
    language: 'cpp',
    source: `#include <iostream>
#include <optional>
#include <string>
#include <type_traits>
#include <vector>
using namespace std;

${code}

void printJson(const string& value) {
    cout << "\\"";
    for (char character : value) {
        switch (character) {
            case '\\\\': cout << "\\\\\\\\"; break;
            case '"': cout << "\\\\\\""; break;
            case '\\n': cout << "\\\\n"; break;
            case '\\r': cout << "\\\\r"; break;
            case '\\t': cout << "\\\\t"; break;
            default: cout << character;
        }
    }
    cout << "\\"";
}

void printJson(bool value) {
    cout << (value ? "true" : "false");
}

template <typename T>
void printJson(const optional<T>& value) {
    if (value.has_value()) printJson(*value);
    else cout << "null";
}

template <typename T>
void printJson(const vector<T>& values) {
    cout << "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i) cout << ",";
        if constexpr (is_same_v<T, bool>) {
            printJson(static_cast<bool>(values[i]));
        } else if constexpr (is_arithmetic_v<T>) {
            cout << values[i];
        } else {
            printJson(values[i]);
        }
    }
    cout << "]";
}

template <typename T>
void printJson(const T& value) {
    static_assert(is_arithmetic_v<T>, "Return a number, boolean, string, vector, or optional value.");
    cout << value;
}

int main() {
    Solution solution;
    ${invocations}
    return 0;
}
`,
  }
}

function normalizeLine(line) {
  try {
    return JSON.stringify(JSON.parse(line))
  } catch {
    return line.trim()
  }
}

function describeBuildFailure(build) {
  const diagnostics = build.diagnostics
    .filter(diagnostic => diagnostic.severity === 'error')
    .map(diagnostic => `${diagnostic.file}:${diagnostic.line}: ${diagnostic.message}`)
  return diagnostics.join('\n') || build.stderr || 'Compilation failed.'
}

export async function runCodingSolution(problem, language, code) {
  const engine = await getEngine()
  const program = buildProgram(problem, language, code)
  const build = await engine.compile({
    language: program.language,
    target: 'wasip1',
    optimization: 'release',
    entry: program.entry,
    name: `CodeQuest ${problem.title}`,
    projectId: `codequest-${problem.id}-${program.language}`,
    files: { [program.entry]: program.source },
  })

  if (!build.success || !build.artifact) {
    throw new Error(describeBuildFailure(build))
  }

  const result = await engine.run(build.artifact, {
    args: [],
    stdin: '',
    env: {},
    determinism: DEFAULT_DETERMINISM,
    resources: DEFAULT_RESOURCE_POLICY,
  })

  if (result.code !== 0 || result.termination !== 'exited') {
    throw new Error(result.stderr || result.trapMessage || `Program stopped: ${result.termination}.`)
  }

  const actualLines = result.stdout.trim().split(/\r?\n/).filter(Boolean)
  if (actualLines.length !== problem.testCases.length) {
    throw new Error(`Expected ${problem.testCases.length} output lines, got ${actualLines.length}.${result.stderr ? `\n${result.stderr}` : ''}`)
  }

  return problem.testCases.map((test, index) => {
    const actual = normalizeLine(actualLines[index])
    const expected = JSON.stringify(test.expected)
    return {
      index: index + 1,
      passed: actual === expected,
      actual: actualLines[index],
    }
  })
}

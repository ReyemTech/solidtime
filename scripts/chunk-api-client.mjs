import { readFileSync, writeFileSync } from 'node:fs';
import ts from 'typescript';

const file = process.argv[2] ?? 'resources/js/packages/api/src/openapi.json.client.ts';
let source = readFileSync(file, 'utf8');
const syntax = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const endpoints = syntax.statements.find(
    (statement) =>
        ts.isVariableStatement(statement) &&
        statement.declarationList.declarations.some(
            (declaration) => declaration.name.getText(syntax) === 'endpoints'
        )
);
const declaration = endpoints?.declarationList.declarations[0];
if (
    !declaration ||
    !ts.isCallExpression(declaration.initializer) ||
    declaration.initializer.expression.getText(syntax) !== 'makeApi' ||
    !ts.isArrayLiteralExpression(declaration.initializer.arguments[0])
) {
    throw new Error(
        'Generated client has an unexpected endpoints definition; review the generator output.'
    );
}

const definitions = declaration.initializer.arguments[0].elements.map((element) =>
    element.getText(syntax)
);
if (definitions.length === 0) throw new Error('Generated client has no API endpoints.');
const chunks = [];
for (let i = 0; i < definitions.length; i += 10) chunks.push(definitions.slice(i, i + 10));
const names = chunks.map((_, index) => `endpoints${index + 1}`);
const chunked = [
    '// Split endpoint definitions to keep generated TypeScript declarations within compiler limits.',
    ...chunks.map(
        (chunk, index) => `const ${names[index]} = makeApi([\n${chunk.join(',\n')},\n]);`
    ),
    `type Endpoints = [${names.map((name) => `...typeof ${name}`).join(', ')}];`,
    `const endpoints: Endpoints = [${names.map((name) => `...${name}`).join(', ')}];`,
].join('\n\n');
source = source.slice(0, endpoints.getStart(syntax)) + chunked + source.slice(endpoints.end);

const replacements = [
    [
        'import { makeApi, Zodios, type ZodiosOptions }',
        'import { makeApi, Zodios, type ZodiosInstance, type ZodiosOptions }',
    ],
    [
        "export const api = new Zodios('/api', endpoints);",
        "export type ApiClient = ZodiosInstance<typeof endpoints>;\n\nexport const api: ApiClient = new Zodios('/api', endpoints);",
    ],
    [
        'export function createApiClient(baseUrl: string, options?: ZodiosOptions) {',
        'export function createApiClient(baseUrl: string, options?: ZodiosOptions): ApiClient {',
    ],
];
for (const [before, after] of replacements) {
    if (!source.includes(before))
        throw new Error(`Generated client is missing expected text: ${before}`);
    source = source.replace(before, after);
}

// The generator may emit an unused schema for an excluded invoice download operation.
if ((source.match(/\bInvoiceDownloadRequest\b/g) ?? []).length === 1) {
    const updated = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TS
    );
    const invoice = updated.statements.find(
        (statement) =>
            ts.isVariableStatement(statement) &&
            statement.declarationList.declarations.length === 1 &&
            statement.declarationList.declarations[0].name.getText(updated) ===
                'InvoiceDownloadRequest'
    );
    if (!invoice) throw new Error('Unable to identify the unused invoice schema.');
    source =
        source.slice(0, invoice.getStart(updated)) +
        source.slice(invoice.end).replace(/^\r?\n/, '');
}
writeFileSync(file, source);

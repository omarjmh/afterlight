# Afterlight for MCP Apps

Run one local stdio server with a single read-only tool named `afterlight`. A client with [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview) support can render the interactive answer inside the chat. Text-only clients receive an initial calculation or explanation in both the text content and the structured summary.

## Connect

Keep this folder with its sibling `core`, `src` and `roam` folders and the parent `validate.mjs`. Use Node.js 24 or later. From the unpacked project root run

```sh
npm ci --prefix mcp --ignore-scripts
```

Configure your host to start Node directly over stdio. Replace both paths with absolute paths on your machine. For clients that accept an `mcpServers` object, use

```json
{
  "mcpServers": {
    "afterlight": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/project/mcp/server.mjs"]
    }
  }
}
```

Reload the client and try “Why do star trails curve?” or “How does pendulum length affect its period?” The model decides whether to use the tool. Remove the server entry and reload to disconnect.

This package has no HTTP listener or remote endpoint. It does not connect directly to a hosted chat product that requires a remote server. The host supplies its own model. Its data and billing policies still apply.

## Terminal clients

For a text summary in Codex CLI or Claude Code, run the matching command from the unpacked project directory. These commands register a persistent server with that client.

```sh
codex mcp add afterlight -- node "$PWD/mcp/server.mjs"
claude mcp add --transport stdio --scope user afterlight -- node "$PWD/mcp/server.mjs"
```

For OpenCode 1.19.6, merge the following entry into the project's opencode.json and substitute the absolute path before starting the client.

```json
{
  "mcp": {
    "afterlight": {
      "type": "local",
      "command": ["node", "/absolute/path/to/project/mcp/server.mjs"],
      "enabled": true
    }
  }
}
```

Use the portable skill instead if you want an HTML file from a text-only client.

## Behavior

The server bundles the trusted interface when a host first requests the UI resource. No model-generated code runs. The server and iframe validate the scene separately. The interface starts on complete tool arguments, ignores partial input and preserves edits on equivalent result delivery. Controls update locally. Moving them does not send the adjustments back to the model. Reloading the entire iframe resets the view.

## Checks

`npm test --prefix mcp` runs the official MCP client against the server over stdio. The browser test skips unless `PLAYWRIGHT` points to an installed Playwright package with Chromium available.

```sh
PLAYWRIGHT=/absolute/path/to/node_modules/playwright npm test --prefix mcp
```

The browser test uses the official AppBridge in a test host with a sandboxed iframe. It checks resizing, keyboard updates, duplicate results, cancellation and phone-width layout. This checks protocol behavior independently of individual desktop products.

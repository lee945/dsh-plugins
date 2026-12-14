/**
 * Host half of the MCP panel bundle.
 *
 * The panel is a browser surface: it drives the shipped `@deepseek-ai/dsh-mcp-manager`
 * (`ctx.remote.mcpManager`) and the settings ConfigForms service, both of which
 * already exist in the Web/Desktop composition. This row therefore registers
 * nothing on the Host; it exists so the Loader has an entry to mount and the
 * client module system serves `./client`.
 */
export function apply() {}

import { describe,it,expect } from 'vitest';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

describe('real SDK stdio discovery of product MCP contracts',()=>{
  it('publishes the same eleven tools with validated project scenario and environment inputs',async()=>{
    const env=Object.fromEntries(Object.entries(process.env).filter((entry):entry is [string,string]=>entry[1]!==undefined));
    const transport=new StdioClientTransport({command:process.execPath,args:[resolve('node_modules/tsx/dist/cli.mjs'),resolve('apps/mcp-server/src/index.ts')],env:{...env,ALTERNATEOS_MCP_TOKEN:'synthetic-schema-test-token',ALTERNATEOS_PROJECT_ID:randomUUID()},stderr:'pipe'});
    const client=new Client({name:'alternateos-product-contract-test',version:'1.0.0'});
    try{await client.connect(transport);const tools=(await client.listTools()).tools;expect(tools).toHaveLength(11);expect(tools.every(t=>t.inputSchema.additionalProperties===false)).toBe(true);const create=tools.find(t=>t.name==='create_scenario')!;expect(create.inputSchema.properties).toHaveProperty('journey');expect(create.inputSchema.properties).toHaveProperty('rules');expect(create.inputSchema.properties).toHaveProperty('environmentId');expect(tools.find(t=>t.name==='verify_fix')!.inputSchema.properties).toHaveProperty('environmentId');expect(tools.find(t=>t.name==='execute_timeline')!.inputSchema.properties).toHaveProperty('config');}finally{await client.close();}
  });
});

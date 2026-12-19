import { pathToFileURL } from 'node:url';
import { createGameServer,runServer } from './app.mjs';
import { serverConfig } from './config.mjs';

export function createStandaloneServer(overrides={}){
 return createGameServer({...serverConfig(process.env,[],true),...overrides});
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 runServer(true).catch(error=>{console.error(error.message);process.exitCode=1;});
}
